"use client";

import Link from "next/link";
import type { Locale } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import type { OrderStatus, PaymentStatus } from "@/domain/types";
import { formatPrice } from "@/shared/lib/format";
import { localizedPath } from "@/shared/lib/paths";
import type { CrmCalendarDay, CrmOverview, CrmProfile } from "@/modules/vendor-crm/types";
import { VendorCrmDayAgenda } from "@/modules/vendor-crm/day-agenda";
import { CrmOrderCard } from "@/modules/vendor-crm/order-card";
import { profileFor } from "@/modules/vendor-crm/profiles";
import { CrmFunnelStrip } from "@/modules/vendor-crm/funnel-strip";

function Pct({ value, dictionary }: { value: number | null; dictionary: Dictionary }) {
  if (value === null) return <span className="text-ink-soft">{dictionary.vendor.crmNoCompare}</span>;
  const positive = value >= 0;
  return (
    <span className={positive ? "text-emerald-700" : "text-rose-700"}>
      {positive ? "+" : ""}
      {value}% {dictionary.vendor.crmVsPrevMonth}
    </span>
  );
}

export function VendorCrmOverviewPanel({
  locale,
  dictionary,
  overview,
  today,
  pending,
  allOrders,
  busy,
  profiles,
  onStatus,
  onStage,
  onPayment,
}: {
  locale: Locale;
  dictionary: Dictionary;
  overview: CrmOverview | null;
  today: CrmCalendarDay | null;
  pending: CrmCalendarDay["orders"];
  /** Every open order of the vendor, for the funnel strip. */
  allOrders?: CrmCalendarDay["orders"];
  busy?: boolean;
  profiles?: CrmProfile[];
  onStatus?: (orderId: number, status: OrderStatus) => void;
  onStage?: (orderId: number, stage: string) => void;
  onPayment?: (orderId: number, payment: PaymentStatus, amountPaid?: number) => void;
}) {
  if (!overview) {
    return <p className="mt-6 text-ink-soft">{dictionary.dashboard.empty}</p>;
  }

  const kpis = [
    {
      label: dictionary.vendor.crmCollected,
      value: formatPrice(overview.collected?.current ?? 0, locale),
      meta: <Pct value={overview.collected?.changePct ?? null} dictionary={dictionary} />,
    },
    {
      label: dictionary.vendor.crmProfit,
      value: formatPrice(overview.profit?.current ?? 0, locale),
      meta: <Pct value={overview.profit?.changePct ?? null} dictionary={dictionary} />,
    },
    {
      label: dictionary.vendor.crmExpenses,
      value: formatPrice(overview.expenses?.current ?? 0, locale),
      meta: <Pct value={overview.expenses?.changePct ?? null} dictionary={dictionary} />,
    },
    {
      label: dictionary.vendor.crmRevenue,
      value: formatPrice(overview.revenue.current, locale),
      meta: <Pct value={overview.revenue.changePct} dictionary={dictionary} />,
    },
    {
      label: dictionary.vendor.crmBookings,
      value: String(overview.bookings.current),
      meta: <Pct value={overview.bookings.changePct} dictionary={dictionary} />,
    },
    {
      label: dictionary.vendor.crmPending,
      value: String(overview.pendingOrders),
      meta: (
        <Link href={localizedPath(locale, "/vendor/orders")} className="text-[#8c6a38] hover:underline">
          {dictionary.vendor.orders}
        </Link>
      ),
    },
  ];

  const funnelProfiles = (profiles ?? []).filter((p) => (allOrders ?? []).some((o) => (o.crmProfile || "general") === p.id));

  return (
    <div className="space-y-5">
      {funnelProfiles.map((profile) => (
        <CrmFunnelStrip key={profile.id} locale={locale} dictionary={dictionary} profile={profile} orders={(allOrders ?? []).filter((o) => (o.crmProfile || "general") === profile.id)} />
      ))}
      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
        {kpis.map((kpi) => (
          <article key={kpi.label} className="rounded-2xl bg-white px-3.5 py-3 ring-1 ring-[#e7ddd2]">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a08155]">{kpi.label}</p>
            <p className="mt-1.5 text-xl font-semibold tabular-nums tracking-tight text-ink">{kpi.value}</p>
            <p className="mt-1 text-xs">{kpi.meta}</p>
          </article>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(280px,0.85fr)]">
        <section className="min-w-0">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-ink">{dictionary.vendor.crmTodayAgenda}</h2>
            <Link
              href={localizedPath(locale, "/vendor/calendar")}
              className="rounded-xl bg-white px-3 py-1.5 text-xs font-medium text-ink ring-1 ring-[#e7ddd2] hover:bg-[#faf7f3]"
            >
              {dictionary.vendor.crmOpenCalendar}
            </Link>
          </div>
          {today ? (
            <VendorCrmDayAgenda locale={locale} dictionary={dictionary} day={today} busy={busy} profiles={profiles} onStatus={onStatus} onStage={onStage} onPayment={onPayment} dense />
          ) : (
            <p className="rounded-2xl bg-white px-4 py-8 text-center text-sm text-ink-soft ring-1 ring-[#e7ddd2]">
              {dictionary.dashboard.empty}
            </p>
          )}
        </section>

        <aside className="space-y-4">
          <section className="rounded-2xl bg-white p-4 ring-1 ring-[#e7ddd2]">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-ink">{dictionary.vendor.crmInbox}</h2>
              {pending.length ? (
                <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
                  {pending.length}
                </span>
              ) : null}
            </div>
            <div className="space-y-2">
              {pending.length === 0 ? <p className="py-4 text-center text-sm text-ink-soft">{dictionary.vendor.crmInboxEmpty}</p> : null}
              {pending.map((order) => (
                <CrmOrderCard
                  key={order.id}
                  locale={locale}
                  dictionary={dictionary}
                  order={order}
                  busy={busy}
                  compact
                  profile={profileFor(profiles ?? [], order.crmProfile)}
                  onStatus={onStatus}
                  onStage={onStage}
                  onPayment={onPayment}
                />
              ))}
            </div>
          </section>

          <section className="grid gap-2">
            {[
              ["/vendor/calendar", dictionary.vendor.crmCalendar, dictionary.vendor.crmCalendarHint],
              ["/vendor/finance", dictionary.vendor.crmFinance, dictionary.vendor.crmFinanceHint],
              ["/vendor/clients", dictionary.vendor.crmClients, dictionary.vendor.crmClientsHint],
            ].map(([href, title, hint]) => (
              <Link
                key={href}
                href={localizedPath(locale, href)}
                className="rounded-2xl bg-white px-4 py-3 ring-1 ring-[#e7ddd2] transition hover:bg-[#faf7f3]"
              >
                <p className="text-sm font-medium text-ink">{title}</p>
                <p className="mt-1 text-xs leading-5 text-ink-soft">{hint}</p>
              </Link>
            ))}
          </section>
        </aside>
      </div>
    </div>
  );
}
