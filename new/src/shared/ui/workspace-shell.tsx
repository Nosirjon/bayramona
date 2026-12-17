"use client";

import { BrandLogo } from "@/shared/ui/brand-logo";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  CalendarDays,
  ChartColumn,
  CreditCard,
  LayoutDashboard,
  LayoutGrid,
  ClipboardList,
  Settings,
  Users,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/modules/auth/auth-context";
import type { Locale } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import { cabinetHref } from "@/shared/lib/admin";
import { localizedPath } from "@/shared/lib/paths";
import { cn } from "@/shared/lib/cn";
import { SHOW_MORE_SECTIONS } from "@/modules/vendor-crm/sections";
import { crmTexts } from "@/modules/vendor-crm/texts";
import { useCrmTheme } from "@/modules/vendor-crm/theme";

type NavItem = { href: string; label: string; icon?: React.ReactNode; group?: string };

export function WorkspaceShell({
  locale,
  dictionary,
  mode,
  children,
}: {
  locale: Locale;
  dictionary: Dictionary;
  mode: "client" | "vendor" | "admin";
  children: React.ReactNode;
}) {
  const { user, ready, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const theme = useCrmTheme();
  const texts = crmTexts(locale);

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      router.replace(localizedPath(locale, "/auth/login"));
      return;
    }
    if (mode === "admin" && user.role === "admin") {
      window.location.assign(cabinetHref(locale, "admin"));
      return;
    }
    if (mode === "admin" && user.role !== "admin") router.replace(localizedPath(locale, "/dashboard"));
    if (mode === "vendor" && user.role === "client") router.replace(localizedPath(locale, "/dashboard"));
  }, [ready, user, mode, locale, router]);

  const crm = mode === "vendor";

  const links: NavItem[] =
    mode === "admin"
      ? [{ href: cabinetHref(locale, "admin"), label: dictionary.admin.title }]
      : mode === "vendor"
        ? [
            { href: "/vendor/services", label: dictionary.vendor.services, icon: <LayoutGrid className="h-4 w-4" />, group: "work" },
            { href: "/vendor/orders", label: dictionary.vendor.orders, icon: <ClipboardList className="h-4 w-4" />, group: "work" },
            { href: "/vendor/calendar", label: dictionary.vendor.crmCalendar, icon: <CalendarDays className="h-4 w-4" />, group: "work" },
            { href: "/vendor/analytics", label: texts.analytics, icon: <ChartColumn className="h-4 w-4" />, group: "work" },
            { href: "/vendor/settings", label: texts.settings, icon: <Settings className="h-4 w-4" />, group: "work" },
            { href: "/vendor", label: dictionary.vendor.crmOverview, icon: <LayoutDashboard className="h-4 w-4" />, group: "more" },
            { href: "/vendor/finance", label: dictionary.vendor.crmFinance, icon: <Wallet className="h-4 w-4" />, group: "more" },
            { href: "/vendor/clients", label: dictionary.vendor.crmClients, icon: <Users className="h-4 w-4" />, group: "more" },
            { href: "/vendor/subscriptions", label: dictionary.vendor.subscription, icon: <CreditCard className="h-4 w-4" />, group: "more" },
          ]
        : [
            { href: "/dashboard", label: dictionary.dashboard.welcome },
            { href: "/dashboard/events", label: dictionary.dashboard.events },
            { href: "/dashboard/guests", label: dictionary.dashboard.guests },
            { href: "/dashboard/budget", label: dictionary.dashboard.budget },
            { href: "/dashboard/checklist", label: dictionary.dashboard.checklist },
            { href: "/dashboard/orders", label: dictionary.dashboard.orders },
          ];

  if (!ready || !user) {
    return <div className="flex min-h-screen items-center justify-center text-ink-soft">…</div>;
  }

  function isActive(href: string) {
    if (href === "/vendor") return pathname.endsWith("/vendor");
    if (href === "/dashboard") return pathname.endsWith("/dashboard");
    return pathname.includes(href);
  }

  function renderLinks(items: NavItem[]) {
    return items.map((item) => {
      const active = isActive(item.href);
      return (
        <Link
          key={item.href}
          href={item.href.startsWith("http") ? item.href : localizedPath(locale, item.href)}
          className={cn(
            "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm transition",
            active ? "bg-[#1c1614] text-white shadow-sm" : "text-ink-soft hover:bg-[#f3ebe3] hover:text-ink",
          )}
        >
          {item.icon ? <span className={cn(active ? "text-white/90" : "text-ink-soft")}>{item.icon}</span> : null}
          <span>{item.label}</span>
        </Link>
      );
    });
  }

  const mobileWork = crm ? links.filter((item) => item.group === "work") : [];
  // On a phone the other sections open from the settings page.
  const moreActive = crm && links.some((item) => item.group === "more" && isActive(item.href));

  return (
    <div className={cn(crm && "crm-ui min-h-screen bg-[#f7f1ea]", crm && theme === "dark" && "crm-dark")}>
      {crm ? (
        <header className="sticky top-0 z-30 border-b border-[#e4d8cb] bg-[#fffdfb]/92 backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-4 px-4 sm:px-6">
            <Link href={localizedPath(locale, "/vendor/orders")} className="inline-flex items-center gap-2.5">
              <BrandLogo place="crm" tone={theme === "dark" ? "light" : "dark"} priority />
              <span className="rounded-md bg-[#1c1614] px-1.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-white">
                CRM
              </span>
            </Link>
            <div className="flex items-center gap-2 text-sm">
              <div className="hidden max-w-[12rem] truncate rounded-xl bg-[#f7f1ea] px-3 py-1.5 text-ink-soft ring-1 ring-[#e7ddd2] sm:block">
                {user.name || user.email}
              </div>
              <Link
                href={localizedPath(locale)}
                className="hidden rounded-xl px-3 py-1.5 text-ink-soft ring-1 ring-[#e7ddd2] transition hover:bg-white sm:inline-flex"
              >
                {dictionary.vendor.crmToSite}
              </Link>
              <button
                type="button"
                onClick={() => {
                  logout();
                  router.replace(localizedPath(locale, "/auth/login"));
                }}
                className="rounded-xl bg-[#1c1614] px-3 py-1.5 text-white"
              >
                {dictionary.nav.logout}
              </button>
            </div>
          </div>
        </header>
      ) : null}

      <div
        className={cn(
          "mx-auto grid px-4 sm:px-6",
          crm
            ? "max-w-[1400px] gap-5 py-5 pb-24 md:grid-cols-[220px_minmax(0,1fr)] md:pb-5"
            : "max-w-6xl gap-8 py-10 md:grid-cols-[220px_1fr]",
        )}
      >
        <aside
          className={cn(
            "h-fit",
            crm
              ? "hidden rounded-2xl bg-white p-3 ring-1 ring-[#e7ddd2] md:sticky md:top-[4.25rem] md:block"
              : "space-y-1 rounded-3xl bg-gradient-to-b from-white to-[#fbf6ef] p-4 ring-1 ring-white/80 shadow-sm",
          )}
        >
          {crm ? (
            <div className="space-y-4">
              <div className="space-y-0.5">{renderLinks(links.filter((item) => item.group === "work"))}</div>
              {SHOW_MORE_SECTIONS ? (
                <div>
                  <p className="mb-1.5 px-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#a08155]">{texts.more}</p>
                  <div className="space-y-0.5">{renderLinks(links.filter((item) => item.group === "more"))}</div>
                </div>
              ) : null}
            </div>
          ) : (
            <div className="space-y-1">
              <p className="mb-2 px-4 text-xs uppercase tracking-[0.18em] text-gold">{dictionary.brand}</p>
              {renderLinks(links)}
            </div>
          )}
        </aside>
        <section className={cn(crm && "min-w-0")}>{children}</section>
      </div>

      {crm ? (
          <nav className="fixed inset-x-0 bottom-0 z-30 rounded-t-[1.25rem] border-t border-[#ead9bd] bg-[#fffdfb]/95 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-10px_30px_rgba(28,22,20,0.10)] backdrop-blur-xl md:hidden">
            {/* The same look as the site's own bottom menu (mobile-nav.tsx). */}
            <div className="mx-auto flex h-14 max-w-lg px-1.5">
              {mobileWork.map((item) => {
                const active = isActive(item.href) || (item.href === "/vendor/settings" && moreActive);
                return (
                  <Link
                    key={item.href}
                    href={localizedPath(locale, item.href)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex flex-auto flex-col items-center justify-end gap-1 whitespace-nowrap px-0.5 text-[0.625rem] leading-none transition-colors min-[360px]:text-[0.6875rem]",
                      active ? "font-semibold text-[#8c6a38]" : "font-medium text-ink-soft",
                    )}
                  >
                    <span
                      className={cn(
                        "grid h-7 w-12 place-items-center rounded-full transition-colors [&>svg]:h-[1.15rem] [&>svg]:w-[1.15rem]",
                        active ? "chip-on shadow-[0_4px_12px_rgba(140,106,56,0.32)] [&>svg]:stroke-[2.1]" : "[&>svg]:stroke-[1.7]",
                      )}
                    >
                      {item.icon}
                    </span>
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </nav>
      ) : null}
    </div>
  );
}
