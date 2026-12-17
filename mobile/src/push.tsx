import { useEffect, useState } from "react";
import { PushNotifications } from "@capacitor/push-notifications";
import { BellRing } from "lucide-react";
import { useAuth } from "@/modules/auth/auth-context";
import { crmGhostBtn } from "@/modules/vendor-crm/crm-ui";
import type { Locale } from "@/shared/i18n/config";
import { localizedPath } from "@/shared/lib/paths";
import { dialogOpen, isNative, openNotificationSettings, platform } from "./native";
import { navigate, refresh, startLocale } from "./router";
import { appTexts } from "./texts";
import { apiFetch } from "./overrides/client";

/** Set at build time: without the Firebase file Android closes the app on the first call to Firebase. */
const available = isNative && process.env.BAYRAMONA_PUSH === "on";

let session: { token: string; locale: Locale } | null = null;
let address = "";

function tellServer() {
  if (!session || !address) return;
  void apiFetch("/push-device", {
    method: "PUT",
    token: session.token,
    locale: session.locale,
    body: JSON.stringify({ token: address, platform, locale: session.locale }),
  });
}

/** Called once at startup, so a notification that opened the app is not lost. */
export function startPush() {
  if (!available) return;
  void PushNotifications.addListener("registration", ({ value }) => {
    address = value;
    tellServer();
  });
  void PushNotifications.addListener("pushNotificationReceived", () => {
    if (window.location.pathname.endsWith("/vendor/orders") && !dialogOpen()) refresh();
  });
  void PushNotifications.addListener("pushNotificationActionPerformed", ({ notification }) => {
    const id = Number(notification.data?.order_id);
    navigate(localizedPath(startLocale(), `/vendor/orders${id ? `?order=${id}` : ""}`));
    void PushNotifications.removeAllDeliveredNotifications().catch(() => undefined);
    refresh();
  });
}

async function register(locale: Locale) {
  if (platform === "android") {
    // Importance 4: with a sound and on top of the screen.
    await PushNotifications.createChannel({ id: "orders", name: appTexts[locale].pushChannel, importance: 4, visibility: 1, vibration: true });
  }
  await PushNotifications.register();
}

/** Asks for permission once a vendor has signed in and keeps the server aware of this phone. */
export function usePush(locale: Locale) {
  const { user, token } = useAuth();
  const vendorToken = user?.role === "vendor" ? token : null;
  useEffect(() => {
    if (!available || !vendorToken) {
      session = null;
      return;
    }
    session = { token: vendorToken, locale };
    tellServer();
    void (async () => {
      let { receive } = await PushNotifications.checkPermissions();
      if (receive === "prompt") ({ receive } = await PushNotifications.requestPermissions());
      if (receive === "granted") await register(locale);
    })().catch(() => undefined);
  }, [vendorToken, locale]);
}

/** The row in the settings: whether notifications reach this phone, and how to turn them on. */
export function PushRow({ locale }: { locale: Locale }) {
  const t = appTexts[locale];
  const [state, setState] = useState("");

  useEffect(() => {
    if (!available) return;
    const check = () => void PushNotifications.checkPermissions().then(({ receive }) => setState(receive));
    const back = () => {
      if (document.visibilityState === "visible") check();
    };
    check();
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, []);

  if (!state) return null;
  const on = state === "granted";

  async function turnOn() {
    const { receive } = await PushNotifications.requestPermissions();
    setState(receive);
    if (receive === "granted") await register(locale);
    // The phone asks only so many times; after that the answer changes in its own settings.
    else if (receive === "denied") await openNotificationSettings();
  }

  return (
    <section className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-white p-4 ring-1 ring-[#e7ddd2]">
      <BellRing className="h-5 w-5 shrink-0 text-[#8c6a38]" aria-hidden />
      <div className="min-w-0 flex-1 basis-44">
        <b className="block text-[15px] text-ink">{t.pushTitle}</b>
        <span className="text-[13px] text-ink-soft">{on ? t.pushOn : t.pushOff}</span>
      </div>
      <button type="button" onClick={() => void (on ? openNotificationSettings() : turnOn())} className={crmGhostBtn}>
        {on ? t.pushSetUp : t.pushTurnOn}
      </button>
    </section>
  );
}
