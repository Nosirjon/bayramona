"use client";

import { useSyncExternalStore } from "react";

export type CrmTheme = "light" | "dark";

const KEY = "bayramona.crm.theme";
const EVENT = "bayramona-crm-theme";

function read(): CrmTheme {
  try {
    return window.localStorage.getItem(KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(EVENT, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(EVENT, notify);
  };
}

/** Theme of the vendor cabinet, kept per device. The public site always stays light. */
export function useCrmTheme(): CrmTheme {
  return useSyncExternalStore(subscribe, read, () => "light");
}

export function setCrmTheme(theme: CrmTheme) {
  try {
    window.localStorage.setItem(KEY, theme);
  } catch {
    /* private mode: the theme is not remembered */
  }
  window.dispatchEvent(new Event(EVENT));
}
