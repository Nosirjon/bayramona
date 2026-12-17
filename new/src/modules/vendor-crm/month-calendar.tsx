"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Locale } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import type { OrderStatus, PaymentStatus } from "@/domain/types";
import { formatDate, formatPrice, localDate } from "@/shared/lib/format";
import { cn } from "@/shared/lib/cn";
import type { CrmCalendarDay, CrmProfile } from "@/modules/vendor-crm/types";
import { VendorCrmDayAgenda } from "@/modules/vendor-crm/day-agenda";
import { timeRange } from "@/modules/vendor-crm/conflicts";
import { CrmDialog } from "@/modules/vendor-crm/dialog";
import { CrmOrderDialog } from "@/modules/vendor-crm/order-dialog";
import { profileFor, stageName, stageOf } from "@/modules/vendor-crm/profiles";
import { crmTexts } from "@/modules/vendor-crm/texts";
import { crmGhostBtn, crmGoldBtn, crmPrimaryBtn, crmStatusTone } from "@/modules/vendor-crm/crm-ui";

function isoOf(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/**
 * The month at a glance: every order is written in its day. A day opens its orders with the
 * "close the day" switch; an order opens the drawer. On a phone the names move to the list below.
 */
export function CrmMonthCalendar({
  locale,
  dictionary,
  month,
  days,
  busy,
  profiles,
  onMonthChange,
  onToggleBlock,
  onOpenOrder,
  onStatus,
  onStage,
  onPayment,
  onCreated,
}: {
  locale: Locale;
  dictionary: Dictionary;
  month: string;
  days: CrmCalendarDay[];
  busy?: boolean;
  profiles: CrmProfile[];
  onMonthChange: (month: string) => void;
  onToggleBlock: (day: CrmCalendarDay) => Promise<void> | void;
  onOpenOrder: (id: number) => void;
  onStatus: (orderId: number, status: OrderStatus) => void;
  onStage: (orderId: number, stage: string) => void;
  onPayment: (orderId: number, payment: PaymentStatus, amountPaid?: number) => void;
  onCreated: () => void;
}) {
  const t = crmTexts(locale);
  const [openDay, setOpenDay] = useState<string | null>(null);
  const [newDate, setNewDate] = useState<string | null>(null);
  const today = isoOf(new Date());

  const [year, mon] = month.split("-").map(Number);
  const first = new Date(year, mon - 1, 1);
  const pad = (first.getDay() + 6) % 7;
  const shift = (delta: number) => onMonthChange(isoOf(new Date(year, mon - 1 + delta, 1)).slice(0, 7));
  // `days` lags behind `month` while the next month loads.
  const shown = days[0]?.date.startsWith(month) ? days : [];
  const orders = shown.flatMap((day) => day.orders.map((order) => ({ order, date: day.date })));
  const busyDays = shown.filter((day) => day.orders.length > 0).length;
  const closedDays = shown.filter((day) => day.status === "blocked").length;
  const freeDays = shown.filter((day) => day.status !== "blocked" && day.orders.length === 0).length;
  const selected = openDay ? shown.find((day) => day.date === openDay) : undefined;
  const monthName = localDate(first, locale, { month: "long", year: "numeric" });

  const summary: Array<[string, string | number]> = [
    [t.calOrders, orders.length],
    [t.calBusy, busyDays],
    [t.calFree, freeDays],
    [t.calClosed, closedDays],
    [t.calSum, formatPrice(orders.reduce((sum, { order }) => sum + order.totalAmount, 0), locale)],
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-72">
          <h1 className="text-2xl font-bold tracking-tight text-ink">{dictionary.vendor.crmCalendar}</h1>
          <p className="mt-1 text-sm text-ink-soft">{t.calendarHint}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={crmGhostBtn} aria-label={t.prevMonth} onClick={() => shift(-1)}>
            <ChevronLeft className="h-4 w-4" aria-hidden />
          </button>
          <p className="min-w-[8.5rem] text-center text-sm font-bold first-letter:uppercase" data-month={month}>
            {monthName}
          </p>
          <button type="button" className={crmGhostBtn} aria-label={t.nextMonth} onClick={() => shift(1)}>
            <ChevronRight className="h-4 w-4" aria-hidden />
          </button>
          <button type="button" className={crmGhostBtn} onClick={() => onMonthChange(today.slice(0, 7))}>
            {dictionary.vendor.crmToday}
          </button>
          <button type="button" className={crmGoldBtn} onClick={() => setNewDate(month === today.slice(0, 7) ? today : `${month}-01`)}>
            {t.addBooking}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {summary.map(([label, value]) => (
          <span key={label} className="rounded-full bg-white px-3 py-1.5 text-[13px] text-ink ring-1 ring-[#e7ddd2]">
            {label}: <b className="tabular-nums">{value}</b>
          </span>
        ))}
      </div>

      <section className={cn("grid grid-cols-7 overflow-hidden rounded-2xl bg-white ring-1 ring-[#e7ddd2] transition-opacity", busy && "opacity-60")}>
        {dictionary.vendor.weekDays.map((day) => (
          <div key={day} className="bg-[#faf7f3] px-1 py-2 text-center text-[11px] font-bold uppercase tracking-wider text-ink-soft sm:px-2.5 sm:text-left">
            {day}
          </div>
        ))}
        {Array.from({ length: pad }, (_, i) => (
          <div key={`pad-${i}`} className="border-t border-[#eee5da] bg-[#faf7f3]" />
        ))}
        {shown.map((day, index) => {
          const blocked = day.status === "blocked";
          const weekend = (pad + index) % 7 > 4;
          const isToday = day.date === today;
          return (
            <div
              key={day.date}
              data-day={day.date}
              className={cn(
                "relative flex min-h-[3.6rem] min-w-0 flex-col gap-1 border-l border-t border-[#eee5da] p-1 sm:min-h-[6rem] sm:p-1.5",
                day.orders.length ? "bg-[#e8f6ee]" : blocked ? "crm-blocked" : "bg-white hover:bg-[#faf7f3]",
              )}
            >
              <button
                type="button"
                className="absolute inset-0"
                aria-label={`${formatDate(day.date, locale)}: ${day.orders.length ? `${t.calOrders.toLowerCase()} ${day.orders.length}` : blocked ? t.closed : dictionary.vendor.crmStatusFree}`}
                onClick={() => setOpenDay(day.date)}
              />
              <span
                className={cn(
                  "pointer-events-none grid h-6 w-6 place-items-center rounded-full text-xs font-bold tabular-nums",
                  isToday ? "bg-[#1c1614] text-white" : day.orders.length ? "bg-[#2e9e6a] text-white" : weekend ? "text-rose-700" : "text-ink",
                )}
              >
                {Number(day.date.slice(8))}
              </span>
              {day.orders.map((order) => (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => onOpenOrder(order.id)}
                  className={cn(
                    "relative hidden w-full min-w-0 rounded-md border border-l-[3px] bg-white px-1.5 py-0.5 text-left text-[11px] font-bold leading-tight sm:block",
                    order.status === "pending" ? "border-[#cfddf6] border-l-[#2f62c8] text-[#2f62c8]" : "border-[#bfe3ce] border-l-[#2e9e6a] text-[#1f5e40]",
                  )}
                >
                  <span className="block truncate">{order.clientName}</span>
                  <span className="block truncate text-[10px] font-semibold opacity-80">
                    {[timeRange(order.eventTime, order.eventEndTime), order.serviceTitle[locale]].filter(Boolean).join(" ")}
                  </span>
                </button>
              ))}
              <span className="pointer-events-none flex flex-wrap gap-0.5 sm:hidden">
                {day.orders.map((order) => (
                  <i key={order.id} className={cn("h-1 w-4 rounded-full", order.status === "pending" ? "bg-[#2f62c8]" : "bg-[#2e9e6a]")} />
                ))}
              </span>
              {blocked && day.orders.length === 0 ? <span className="pointer-events-none hidden text-[11px] text-ink-soft sm:block">{t.closed}</span> : null}
            </div>
          );
        })}
        {Array.from({ length: (7 - ((pad + shown.length) % 7)) % 7 }, (_, i) => (
          <div key={`tail-${i}`} className="border-l border-t border-[#eee5da] bg-[#faf7f3]" />
        ))}
      </section>

      <section className="rounded-2xl bg-white p-4 ring-1 ring-[#e7ddd2] sm:hidden">
        <h2 className="text-sm font-bold text-ink">{t.monthOrders}</h2>
        {orders.length === 0 ? <p className="py-4 text-center text-sm text-ink-soft">{t.noMonthOrders}</p> : null}
        {orders.map(({ order, date }) => {
          const stage = stageOf(profileFor(profiles, order.crmProfile), order);
          return (
            <button key={order.id} type="button" onClick={() => onOpenOrder(order.id)} className="flex w-full items-center gap-3 border-t border-[#eee5da] py-2.5 text-left first-of-type:mt-2">
              <span className="w-7 shrink-0 text-center text-lg font-bold tabular-nums">{Number(date.slice(8))}</span>
              <span className="min-w-0 flex-1">
                <b className="block truncate text-sm">{order.clientName}</b>
                <span className="block truncate text-xs text-ink-soft">{[timeRange(order.eventTime, order.eventEndTime), order.serviceTitle[locale]].filter(Boolean).join(" · ")}</span>
              </span>
              <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ring-1", crmStatusTone[order.status])}>
                {stage ? stageName(stage, locale) : dictionary.status[order.status as keyof Dictionary["status"]]}
              </span>
            </button>
          );
        })}
      </section>

      <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-ink-soft">
        {(
          [
            ["bg-[#e8f6ee] border-[#bfe3ce]", t.legendBusy],
            ["bg-white border-[#bfe3ce] border-l-[3px] border-l-[#2e9e6a]", t.legendConfirmed],
            ["bg-white border-[#cfddf6] border-l-[3px] border-l-[#2f62c8]", t.legendNew],
            ["crm-blocked border-[#e7ddd2]", t.legendClosed],
          ] as const
        ).map(([tone, label]) => (
          <span key={label} className="inline-flex items-center gap-2">
            <i className={cn("h-4 w-4 rounded border", tone)} />
            {label}
          </span>
        ))}
      </div>

      {selected ? (
        <CrmDialog
          title={localDate(new Date(`${selected.date}T00:00`), locale, { weekday: "long", day: "numeric", month: "long" }).replace(/^./, (letter) => letter.toUpperCase())}
          closeLabel={t.cancel}
          onClose={() => setOpenDay(null)}
        >
          <div className="space-y-3">
            <VendorCrmDayAgenda locale={locale} dictionary={dictionary} day={selected} busy={busy} profiles={profiles} onStatus={onStatus} onStage={onStage} onPayment={onPayment} dense />
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" disabled={busy} className={selected.status === "blocked" ? crmPrimaryBtn : crmGhostBtn} onClick={() => onToggleBlock(selected)}>
                {selected.status === "blocked" ? t.openDay : t.closeDay}
              </button>
              <button
                type="button"
                className={crmGoldBtn}
                onClick={() => {
                  setNewDate(selected.date);
                  setOpenDay(null);
                }}
              >
                {t.addBooking}
              </button>
            </div>
          </div>
        </CrmDialog>
      ) : null}
      {newDate ? <CrmOrderDialog locale={locale} dictionary={dictionary} defaultDate={newDate} onCreated={onCreated} onClose={() => setNewDate(null)} /> : null}
    </div>
  );
}
