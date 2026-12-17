import { App as NativeApp } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { Capacitor, registerPlugin, SystemBars, SystemBarsStyle } from "@capacitor/core";
import { SplashScreen } from "@capacitor/splash-screen";
import { navigate, refresh } from "./router";

export const SITE = "https://bayramona.uz";
export const platform = Capacitor.getPlatform();
export const isNative = Capacitor.isNativePlatform();

export async function openOutside(url: string) {
  if (isNative) await Browser.open({ url });
  else window.open(url, "_blank", "noopener");
}

const inApp = /^\/(ru|uz|en)\/(vendor|auth)(\/|$)/;

/** Links to the cabinet stay in the app, everything else on the web opens in the browser. */
function onLinkClick(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0) return;
  const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
  if (!link || !/^https?:$/.test(link.protocol)) return;
  event.preventDefault();
  if (link.origin === window.location.origin) {
    if (inApp.test(link.pathname) && link.target !== "_blank") navigate(link.pathname + link.search);
    else void openOutside(SITE + link.pathname + link.search);
  } else {
    void openOutside(link.href);
  }
}

export const dialogOpen = () => Boolean(document.querySelector('[role="dialog"], .fixed.inset-0'));

export function startNative() {
  document.addEventListener("click", onLinkClick);
  if (!isNative) return;

  void NativeApp.addListener("backButton", ({ canGoBack }) => {
    // An open window closes first, as the Esc key does on the site.
    if (dialogOpen()) window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    else if (canGoBack) window.history.back();
    else void NativeApp.exitApp();
  });

  // The keyboard shrinks the page: keep the field being filled in above it.
  window.addEventListener("resize", () => {
    const field = document.activeElement;
    if (field?.matches("input, textarea")) field.scrollIntoView({ block: "center" });
  });

  // Back after a break: show fresh orders, but never throw away a form being filled in.
  let leftAt = 0;
  void NativeApp.addListener("appStateChange", ({ isActive }) => {
    if (!isActive) {
      leftAt = Date.now();
      return;
    }
    void paintSystemBars(darkBars);
    const form = /\/vendor\/services\/.+|\/auth\//.test(window.location.pathname);
    if (leftAt && Date.now() - leftAt > 60_000 && !dialogOpen() && !form) refresh();
  });
}

export function hideSplash() {
  if (isNative) void SplashScreen.hide({ fadeOutDuration: 0 });
}

const Paper = registerPlugin<{ set(options: { color: string }): Promise<void>; notificationSettings(): Promise<void> }>("Paper");
let darkBars = false;

export async function openNotificationSettings() {
  if (platform === "android") await Paper.notificationSettings().catch(() => undefined);
}

/** Icons of the phone's own bars and, on Android, the colour behind them. */
export async function paintSystemBars(dark: boolean) {
  darkBars = dark;
  if (!isNative) return;
  await SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => undefined);
  if (platform === "android") await Paper.set({ color: dark ? "#141110" : "#fffdfb" }).catch(() => undefined);
}