import { useSyncExternalStore } from "react";
import { defaultLocale, isLocale, type Locale } from "@/shared/i18n/config";

/** A small router over the browser history, enough for the cabinet's pages. */
const LOCALE_KEY = "bayramona.app.locale";
const listeners = new Set<() => void>();
let version = 0;

function changed() {
  const first = window.location.pathname.split("/")[1];
  if (isLocale(first)) {
    localStorage.setItem(LOCALE_KEY, first);
    document.documentElement.lang = first;
  }
  listeners.forEach((notify) => notify());
}

export function startLocale(): Locale {
  const saved = localStorage.getItem(LOCALE_KEY);
  if (saved && isLocale(saved)) return saved;
  const device = navigator.language.slice(0, 2).toLowerCase();
  return isLocale(device) ? device : defaultLocale;
}

export function navigate(to: string, replace = false) {
  const url = new URL(to, window.location.origin);
  const next = url.pathname + url.search + url.hash;
  if (next === window.location.pathname + window.location.search) {
    refresh();
  } else {
    window.history[replace ? "replaceState" : "pushState"](null, "", next);
  }
  window.scrollTo(0, 0);
  changed();
}

/** Mounts the current page anew, so it loads fresh data. */
export function refresh() {
  version += 1;
  changed();
}

window.addEventListener("popstate", changed);

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}

export const usePath = () => useSyncExternalStore(subscribe, () => window.location.pathname);
export const useSearch = () => useSyncExternalStore(subscribe, () => window.location.search);
export const useVersion = () => useSyncExternalStore(subscribe, () => version);
