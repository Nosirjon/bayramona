"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { use } from "react";
import { ChevronRight, CreditCard, ExternalLink, LayoutDashboard, Moon, Sun, Users, Wallet } from "lucide-react";
import { useAuth } from "@/modules/auth/auth-context";
import { DeleteAccount } from "@/modules/auth/delete-account";
import { CrmLeadLink } from "@/modules/vendor-crm/lead-link";
import { useCrmCabinet } from "@/modules/vendor-crm/profiles";
import { setCrmTheme, useCrmTheme } from "@/modules/vendor-crm/theme";
import { SHOW_MORE_SECTIONS } from "@/modules/vendor-crm/sections";
import { crmTexts } from "@/modules/vendor-crm/texts";
import { isLocale, type Locale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { uzText } from "@/shared/i18n/uzbek";
import { cn } from "@/shared/lib/cn";
import { localizedPath, switchLocale } from "@/shared/lib/paths";
import { WorkspaceShell } from "@/shared/ui/workspace-shell";

const languages: Array<[Locale, string]> = [
  ["ru", "Русский"],
  ["uz", uzText("O‘zbekcha")],
  ["en", "English"],
];

function Segmented<T extends string>({ items, value, onPick }: { items: Array<[T, React.ReactNode]>; value: T; onPick: (value: T) => void }) {
  return (
    <div className="flex w-full gap-1 rounded-xl bg-[#f3ebe3] p-1 sm:w-auto">
      {items.map(([key, label]) => (
        <button
          key={key}
          type="button"
          data-pick={key}
          aria-pressed={value === key}
          onClick={() => onPick(key)}
          className={cn("inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-semibold", value === key ? "bg-white text-ink shadow-sm" : "text-ink-soft")}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function Row({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#eee5da] py-3.5 first:border-t-0">
      <div className="min-w-0 flex-1 basis-56">
        <b className="block text-[15px] text-ink">{title}</b>
        <span className="text-[13px] text-ink-soft">{hint}</span>
      </div>
      {children}
    </div>
  );
}

export default function VendorSettingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = use(params);
  const locale = isLocale(rawLocale) ? rawLocale : "ru";
  const dictionary = getDictionary(locale);
  const t = crmTexts(locale);
  const router = useRouter();
  const pathname = usePathname();
  const theme = useCrmTheme();
  const { token, user } = useAuth();
  const { vendor } = useCrmCabinet(token);

  const sections = [
    ...(SHOW_MORE_SECTIONS
      ? [
          { href: "/vendor", label: dictionary.vendor.crmOverview, Icon: LayoutDashboard },
          { href: "/vendor/finance", label: dictionary.vendor.crmFinance, Icon: Wallet },
          { href: "/vendor/clients", label: dictionary.vendor.crmClients, Icon: Users },
          { href: "/vendor/subscriptions", label: dictionary.vendor.subscription, Icon: CreditCard },
        ]
      : []),
    { href: "/", label: dictionary.vendor.crmToSite, Icon: ExternalLink },
  ];

  return (
    <WorkspaceShell locale={locale} dictionary={dictionary} mode="vendor">
      <h1 className="text-2xl font-bold tracking-tight text-ink">{t.settings}</h1>
      <p className="mb-4 mt-1 text-sm text-ink-soft">{t.settingsHint}</p>
      <div className="space-y-4">
        <section className="rounded-2xl bg-white px-4 py-1 ring-1 ring-[#e7ddd2]">
          <Row title={t.language} hint={t.languageHint}>
            <Segmented items={languages} value={locale} onPick={(next) => router.push(switchLocale(pathname, next))} />
          </Row>
          <Row title={t.theme} hint={t.themeHint}>
            <Segmented
              value={theme}
              onPick={setCrmTheme}
              items={[
                ["light", <><Sun key="i" className="h-3.5 w-3.5" aria-hidden /> {t.light}</>],
                ["dark", <><Moon key="i" className="h-3.5 w-3.5" aria-hidden /> {t.dark}</>],
              ]}
            />
          </Row>
          <Row title={t.phone} hint={t.phoneHint}>
            <b className="whitespace-nowrap text-sm tabular-nums">{user?.phone || t.noPhone}</b>
          </Row>
        </section>

        <CrmLeadLink locale={locale} dictionary={dictionary} vendorSlug={vendor?.slug} />

        <nav aria-label={t.otherSections} className="overflow-hidden rounded-2xl bg-white ring-1 ring-[#e7ddd2] md:hidden">
          {SHOW_MORE_SECTIONS ? (
            <p className="px-4 pb-1 pt-3 text-[11px] font-bold uppercase tracking-[0.12em] text-[#8c6a38]">{t.otherSections}</p>
          ) : null}
          {sections.map(({ href, label, Icon }) => (
            <Link key={href} href={localizedPath(locale, href)} className="flex items-center gap-3 border-t border-[#eee5da] px-4 py-3 text-sm font-semibold text-ink first-of-type:border-t-0">
              <Icon className="h-4 w-4 text-[#8c6a38]" aria-hidden />
              <span className="flex-1">{label}</span>
              <ChevronRight className="h-4 w-4 text-ink-soft" aria-hidden />
            </Link>
          ))}
        </nav>

        <DeleteAccount locale={locale} />
      </div>
    </WorkspaceShell>
  );
}
