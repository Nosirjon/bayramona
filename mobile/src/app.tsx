import { Component, useEffect, useState, type ComponentType, type ReactNode } from "react";
import AnalyticsPage from "@/app/[locale]/vendor/analytics/page";
import CalendarPage from "@/app/[locale]/vendor/calendar/page";
import OrdersPage from "@/app/[locale]/vendor/orders/page";
import ServicesPage from "@/app/[locale]/vendor/services/page";
import EditServicePage from "@/app/[locale]/vendor/services/[slug]/page";
import NewServicePage from "@/app/[locale]/vendor/services/new/page";
import SettingsPage from "@/app/[locale]/vendor/settings/page";
import { AuthProvider, useAuth } from "@/modules/auth/auth-context";
import { DeleteAccount } from "@/modules/auth/delete-account";
import { useCrmTheme } from "@/modules/vendor-crm/theme";
import { isLocale, type Locale } from "@/shared/i18n/config";
import { localizedPath } from "@/shared/lib/paths";
import { Button } from "@/shared/ui/primitives";
import { Login } from "./login";
import { introMayEnd, introOver } from "./intro";
import { openOutside, paintSystemBars, SITE } from "./native";
import { navigate, refresh, startLocale, usePath, useVersion } from "./router";
import { usePush } from "./push";
import { appTexts } from "./texts";

type Params = { locale: string; slug: string };
type Page = ComponentType<{ params: Promise<Params> }>;

const pages: Array<[RegExp, Page]> = [
  [/^\/vendor\/orders$/, OrdersPage as Page],
  [/^\/vendor\/calendar$/, CalendarPage as Page],
  [/^\/vendor\/analytics$/, AnalyticsPage as Page],
  [/^\/vendor\/settings$/, SettingsPage as Page],
  [/^\/vendor\/services$/, ServicesPage as Page],
  [/^\/vendor\/services\/new$/, NewServicePage as Page],
  [/^\/vendor\/services\/([^/]+)$/, EditServicePage as Page],
];

/** The site's pages take their params as a promise; an already settled one renders at once. */
const settled = new Map<string, Promise<Params>>();
function paramsFor(locale: string, slug: string) {
  const key = `${locale}/${slug}`;
  let promise = settled.get(key);
  if (!promise) {
    const value = { locale, slug };
    promise = Object.assign(Promise.resolve(value), { status: "fulfilled", value });
    settled.set(key, promise);
  }
  return promise;
}

class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    introMayEnd();
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="grid min-h-dvh place-items-center p-6">
        <Button onClick={() => window.location.replace("/")}>BayramonaCRM ↻</Button>
      </div>
    );
  }
}

function ClientNotice({ locale }: { locale: Locale }) {
  const { logout } = useAuth();
  const t = appTexts[locale];
  return (
    <main className="app-page mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-5">
      <h1 className="text-2xl font-bold text-ink">{t.clientTitle}</h1>
      <p className="text-ink-soft">{t.clientText}</p>
      <Button onClick={() => void openOutside(SITE + localizedPath(locale))}>{t.openSite}</Button>
      <Button
        variant="line"
        onClick={() => {
          logout();
          navigate(localizedPath(locale, "/auth/login"), true);
        }}
      >
        {t.anotherNumber}
      </Button>
      <DeleteAccount locale={locale} />
    </main>
  );
}

function Offline({ locale }: { locale: Locale }) {
  const [offline, setOffline] = useState(!navigator.onLine);
  useEffect(() => {
    const down = () => setOffline(true);
    const up = () => {
      setOffline(false);
      if (!document.querySelector('[role="dialog"], .fixed.inset-0, form')) refresh();
    };
    window.addEventListener("offline", down);
    window.addEventListener("online", up);
    return () => {
      window.removeEventListener("offline", down);
      window.removeEventListener("online", up);
    };
  }, []);
  if (!offline) return null;
  return (
    <p role="status" className="app-offline fixed inset-x-3 z-50 rounded-2xl bg-ink px-4 py-3 text-center text-sm text-white shadow-lg">
      {appTexts[locale].offline}
    </p>
  );
}

function Screen() {
  const path = usePath();
  const version = useVersion();
  const { user, ready } = useAuth();
  const dark = useCrmTheme() === "dark";
  const first = path.split("/")[1];
  const locale = isLocale(first) ? first : startLocale();
  const rest = path.slice(first.length + 1);
  const inCabinet = isLocale(first) && rest.startsWith("/vendor/");
  usePush(locale);

  const [opened, setOpened] = useState(false);
  useEffect(() => void introOver.then(() => setOpened(true)), []);

  useEffect(() => {
    const shown = dark && Boolean(user) && inCabinet;
    // The opening is light: the phone's bars change together with the screen, not before it.
    if (shown && !opened) return;
    document.documentElement.classList.toggle("app-dark", shown);
    void paintSystemBars(shown);
  }, [dark, user, inCabinet, opened]);

  const match = isLocale(first) ? pages.map(([pattern, Page]) => ({ Page, found: rest.match(pattern) })).find((item) => item.found) : undefined;
  const isLogin = isLocale(first) && rest === "/auth/login";

  useEffect(() => {
    if (ready && !match && !isLogin) navigate(localizedPath(locale, user ? "/vendor/services" : "/auth/login"), true);
  }, [ready, match, isLogin, locale, user]);

  const placed = ready && Boolean(match || isLogin);
  useEffect(() => {
    if (placed) introMayEnd();
  }, [placed]);

  if (!ready) return null;
  let content: ReactNode = null;
  if (user && user.role !== "vendor") content = <ClientNotice locale={locale} />;
  else if (isLogin) content = <Login locale={locale} />;
  else if (match) content = <match.Page key={`${path}:${version}`} params={paramsFor(locale, match.found?.[1] ?? "")} />;

  return (
    <>
      {content}
      <Offline locale={locale} />
    </>
  );
}

export function App() {
  return (
    <Guard>
      <AuthProvider>
        <Screen />
      </AuthProvider>
    </Guard>
  );
}
