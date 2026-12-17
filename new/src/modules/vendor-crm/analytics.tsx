"use client";

import { useEffect, useRef, useState } from "react";
import { apiFetch } from "@/shared/api/client";
import type { OrderStatus, Translated } from "@/domain/types";
import type { Locale } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import { formatCount, formatPrice, localDate } from "@/shared/lib/format";
import { cn } from "@/shared/lib/cn";
import { shortDate } from "@/modules/vendor-crm/pipeline-board";
import { crmTexts, fill, type CrmTexts } from "@/modules/vendor-crm/texts";
import { crmStatusTone } from "@/modules/vendor-crm/crm-ui";

export type AnalyticsPeriod = "month" | "prev" | "3m" | "year" | "all";
export const analyticsPeriods: AnalyticsPeriod[] = ["month", "prev", "3m", "year", "all"];

type Totals = { orders: number; live: number; total: number; paid: number; average: number; accepted: number; decided: number; accepted_pct: number };
export type Analytics = {
  period: AnalyticsPeriod;
  current: Totals;
  previous: Totals | null;
  money: { received: number; expected: number; uncertain: number; expected_count: number; uncertain_count: number };
  debtors: Array<{ id: number; client_name: string; event_date: string; service_title: Translated; paid: number; due: number }>;
  chart: Array<{ from: string; to: string; count: number; total: number }>;
  statuses: Array<{ status: OrderStatus; count: number }>;
  services: Array<{ service_title: Translated; count: number; total: number }>;
};

export async function loadCrmAnalytics(token: string, period: AnalyticsPeriod) {
  const result = await apiFetch<{ analytics: Analytics }>(`/vendor/crm/analytics?period=${period}`, { token });
  return result.ok ? { ok: true as const, analytics: result.data.analytics } : { ok: false as const, message: result.error.message };
}

/** A number that counts from its previous value to the new one, so a change of period is visible. */
function Counter({ value, format }: { value: number; format: (value: number) => string }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    if (start === value) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const began = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const k = still ? 1 : Math.max(0, Math.min(1, (now - began) / 700));
      const next = k < 1 ? start + (value - start) * (1 - Math.pow(1 - k, 3)) : value;
      from.current = next;
      setShown(next);
      if (k < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <span data-value={value}>{format(Math.round(shown))}</span>;
}

function Bar({ value, max, className }: { value: number; max: number; className?: string }) {
  return (
    <span className={cn("block h-2.5 flex-1 overflow-hidden rounded-full bg-[#f3ebe3]", className)}>
      <i className="block h-full rounded-full bg-[linear-gradient(90deg,#d4b07a,#8c6a38)] transition-[width] duration-700" style={{ width: `${max && value ? Math.max(2, Math.round((value / max) * 100)) : 0}%` }} />
    </span>
  );
}

function Compare({ now, before, show, t, share = true }: { now: number; before: number | undefined; show: (value: number) => string; t: CrmTexts; share?: boolean }) {
  if (before === undefined) return null;
  const same = now === before || (share && before > 0 && Math.abs(now - before) / before < 0.005);
  const up = now > before;
  const diff = share && before ? ` ${Math.abs(Math.round(((now - before) / before) * 100))}%` : "";
  return (
    <p className="mt-1.5 text-xs text-ink-soft">
      <b className={same ? "" : up ? "text-emerald-700" : "text-rose-700"}>{same ? "=" : `${up ? "↑" : "↓"}${diff}`}</b> {t.was} {show(before)}
    </p>
  );
}

const card = "rounded-2xl bg-white p-4 ring-1 ring-[#e7ddd2]";
const caption = "text-[11px] font-bold uppercase tracking-[0.1em] text-[#8c6a38]";
const row = "grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 border-t border-[#eee5da] py-2 text-[13px] sm:flex";

export function CrmAnalyticsView({ data, locale, dictionary }: { data: Analytics; locale: Locale; dictionary: Dictionary }) {
  const t = crmTexts(locale);
  const { current: a, previous, money, period } = data;
  const price = (value: number) => formatPrice(value, locale);
  const plain = (value: number) => String(value);
  const pcs = (count: number) => formatCount(count, locale, t.pcsOne, t.pcs, t.pcs);
  const was = previous && previous.orders > 0 ? previous : null;
  const diff = was ? a.total - was.total : 0;
  const best = data.services[0];
  const summary = a.live
    ? [
        fill(t.sMain, { when: t.when[period], n: a.live, sum: price(a.total) }),
        was && was.total && diff ? fill(diff > 0 ? t.sMore : t.sLess, { diff: price(Math.abs(diff)), than: t.than[period] }) : "",
        best ? fill(t.sBest, { name: best.service_title[locale] || best.service_title.ru }) : "",
      ]
        .filter(Boolean)
        .join(" ")
    : fill(t.sNone, { when: t.when[period] });

  const whole = money.received + money.expected + money.uncertain;
  const share = (value: number) => `${whole ? (value / whole) * 100 : 0}%`;
  const byWeek = period === "month" || period === "prev";
  const chartMax = Math.max(0, ...data.chart.map((part) => part.total));
  const statusMax = Math.max(0, ...data.statuses.map((item) => item.count));
  const partLabel = (part: Analytics["chart"][number]) =>
    byWeek
      ? `${Number(part.from.slice(8))}–${Number(part.to.slice(8))}`
      : localDate(new Date(`${part.from}T00:00`), locale, { month: "long" });

  return (
    <div className="space-y-4">
      <section className={card}>
        <p data-summary className="max-w-[75ch] text-[17px] font-semibold leading-relaxed text-ink">
          {summary}
        </p>
        {was && Math.max(a.total, was.total) > 0 ? (
          <div className="mt-3 space-y-2.5">
            {(
              [
                [t.periods[period], a.total, ""],
                [t.before[period], was.total, "crm-bar-was"],
              ] as const
            ).map(([label, value, tone]) => (
              <div key={label} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-[13px] sm:flex">
                <span className="font-semibold sm:w-40">{label}</span>
                <span className="col-span-2 row-start-2 sm:order-none sm:flex-1">
                  <Bar value={value} max={Math.max(a.total, was.total)} className={cn("h-[18px]", tone)} />
                </span>
                <b className="whitespace-nowrap text-right tabular-nums sm:w-40">
                  <Counter value={value} format={price} />
                </b>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      <section className={card}>
        <h2 className="font-bold text-ink">{t.money}</h2>
        <p className="mt-0.5 text-xs text-ink-soft">{t.moneyHint}</p>
        <div className="mt-3 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-4">
          {(
            [
              [t.received, money.received, t.receivedHint, "text-emerald-700"],
              [t.expected, money.expected, `${t.expectedHint} · ${pcs(money.expected_count)}`, "text-amber-800"],
              [t.uncertain, money.uncertain, `${t.uncertainHint} · ${pcs(money.uncertain_count)}`, "text-ink"],
              [t.totalPeriod, whole, t.totalHint, "text-ink"],
            ] as const
          ).map(([label, value, hint, tone]) => (
            <div key={label}>
              <p className={caption}>{label}</p>
              <p className={cn("mt-1 text-xl font-bold tabular-nums", tone)}>
                <Counter value={value} format={price} />
              </p>
              <p className="text-xs text-ink-soft">{hint}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex h-2.5 overflow-hidden rounded-md bg-[#f3ebe3]">
          <i className="bg-[#2e9e6a] transition-[width] duration-700" style={{ width: share(money.received) }} />
          <i className="bg-[#e0a33b] transition-[width] duration-700" style={{ width: share(money.expected) }} />
          <i className="bg-[#cfc3b5] transition-[width] duration-700" style={{ width: share(money.uncertain) }} />
        </div>
        {data.debtors.length ? (
          <div className="mt-4">
            <p className={caption}>{t.debtors}</p>
            {data.debtors.map((item) => (
              <div key={item.id} className="mt-2 flex flex-wrap items-center gap-x-3 border-t border-[#eee5da] pt-2 text-sm">
                <span className="min-w-0 flex-1 basis-52">
                  <b>{item.client_name}</b>{" "}
                  <span className="text-ink-soft">
                    · {shortDate(item.event_date, locale)} · {item.service_title[locale]}
                  </span>
                </span>
                <span className="text-[13px] text-ink-soft">
                  {t.advance} {price(item.paid)}
                </span>
                <b className="ml-auto tabular-nums text-amber-800">{price(item.due)}</b>
              </div>
            ))}
            {money.expected_count > data.debtors.length ? (
              <p className="mt-2 border-t border-[#eee5da] pt-2 text-[13px] text-ink-soft">
                {t.moreDebtors} {money.expected_count - data.debtors.length}
              </p>
            ) : null}
          </div>
        ) : (
          <p className="mt-3 text-[13px] text-ink-soft">{t.noDebts}</p>
        )}
      </section>

      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 xl:grid-cols-4">
        {(
          [
            [t.kOrders, a.orders, plain, `${t.kLive}: ${a.live}`, was?.orders, true],
            [t.kSum, a.total, price, `${t.kReceived}: ${price(a.paid)}`, was?.total, true],
            [t.kAvg, a.average, price, t.kAvgHint, was?.average, true],
            [t.kAccepted, a.accepted_pct, (v: number) => `${v}%`, `${a.accepted} / ${a.decided}`, was?.accepted_pct, false],
          ] as const
        ).map(([label, value, format, hint, before, asShare]) => (
          <article key={label} className={card}>
            <p className={caption}>{label}</p>
            <p className="mt-1 text-[22px] font-bold tabular-nums text-ink">
              <Counter value={value} format={format} />
            </p>
            <p className="text-xs text-ink-soft">{hint}</p>
            <Compare now={value} before={before} show={format} t={t} share={asShare} />
          </article>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <section className={card}>
          <h2 className="font-bold text-ink">{byWeek ? t.byWeek : t.byMonth}</h2>
          <p className="mb-2 mt-0.5 text-xs text-ink-soft">{period === "all" ? t.byDate12 : t.byDate}</p>
          {data.chart.map((part) => (
            <div key={part.from} className={row}>
              <span className="capitalize sm:w-20">{partLabel(part)}</span>
              <span className="col-span-2 row-start-2 sm:flex-1">
                <Bar value={part.total} max={chartMax} />
              </span>
              <span className="whitespace-nowrap text-right font-bold tabular-nums sm:w-48">
                {price(part.total)}{" "}
                <span className="font-normal text-ink-soft">
                  · {pcs(part.count)}
                </span>
              </span>
            </div>
          ))}
        </section>
        <section className={card}>
          <h2 className="mb-2 font-bold text-ink">{t.byStatus}</h2>
          {data.statuses.map((item) => (
            <div key={item.status} className="flex items-center gap-3 border-t border-[#eee5da] py-2 text-[13px]">
              <span className="w-32 shrink-0">
                <span className={cn("inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ring-1", crmStatusTone[item.status])}>{dictionary.status[item.status]}</span>
              </span>
              <Bar value={item.count} max={statusMax} />
              <b className="w-8 text-right tabular-nums">{item.count}</b>
            </div>
          ))}
        </section>
      </div>

      <section className={card}>
        <h2 className="mb-2 font-bold text-ink">{t.top}</h2>
        {data.services.length === 0 ? <p className="py-6 text-center text-sm text-ink-soft">{t.noPeriod}</p> : null}
        {data.services.map((item, index) => (
          <div key={`${item.service_title.ru}-${index}`} className={row}>
            <span className="min-w-0 sm:w-56">{item.service_title[locale] || item.service_title.ru}</span>
            <span className="col-span-2 row-start-2 sm:flex-1">
              <Bar value={item.total} max={data.services[0].total} />
            </span>
            <span className="whitespace-nowrap text-right font-bold tabular-nums sm:w-48">
              {price(item.total)}{" "}
              <span className="font-normal text-ink-soft">
                · {pcs(item.count)}
              </span>
            </span>
          </div>
        ))}
      </section>
    </div>
  );
}
