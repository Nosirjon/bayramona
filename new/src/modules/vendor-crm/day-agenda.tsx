"use client";

import { useMemo } from "react";
import type { Locale } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import type { OrderStatus, PaymentStatus } from "@/domain/types";
import { cn } from "@/shared/lib/cn";
import type { CrmCalendarDay, CrmCalendarOrder, CrmProfile } from "@/modules/vendor-crm/types";
import { CrmOrderCard } from "@/modules/vendor-crm/order-card";
import { profileFor } from "@/modules/vendor-crm/profiles";

const DAY_START = 8;
const DAY_END = 22;
const HOURS = Array.from({ length: DAY_END - DAY_START }, (_, i) => DAY_START + i);

function parseHour(time?: string | null) {
  if (!time) return null;
  const [h] = time.split(":").map(Number);
  return Number.isFinite(h) ? h : null;
}

function durationHours(order: CrmCalendarOrder) {
  return Math.max(1, Number(order.hours) || 2);
}

/** In the short form an order outside 08:00–22:00 must not disappear. */
function outsideHours(hour: number) {
  return hour < DAY_START || hour >= DAY_END;
}

export function VendorCrmDayAgenda({
  locale,
  dictionary,
  day,
  busy,
  profiles,
  onStatus,
  onStage,
  onPayment,
  dense,
}: {
  locale: Locale;
  dictionary: Dictionary;
  day: CrmCalendarDay;
  busy?: boolean;
  profiles?: CrmProfile[];
  onStatus?: (orderId: number, status: OrderStatus) => void;
  onStage?: (orderId: number, stage: string) => void;
  onPayment?: (orderId: number, payment: PaymentStatus, amountPaid?: number) => void;
  dense?: boolean;
}) {
  const timed = useMemo(() => {
    return day.orders
      .map((order) => {
        const start = parseHour(order.eventTime);
        return { order, start, span: durationHours(order) };
      })
      .filter((item) => item.start !== null) as Array<{ order: CrmCalendarOrder; start: number; span: number }>;
  }, [day.orders]);

  const untimed = day.orders.filter((order) => !order.eventTime);
  const nowHour = new Date().getHours();
  const occupiedHours = useMemo(() => new Set(timed.map((item) => item.start)), [timed]);
  const extraHours = [...occupiedHours].filter(outsideHours);
  const visibleHours = [...(dense ? HOURS.filter((hour) => occupiedHours.has(hour)) : HOURS), ...extraHours].sort((a, b) => a - b);
  const freeCount = HOURS.filter((hour) => !occupiedHours.has(hour)).length;

  return (
    <div className="space-y-3">
      {dense && day.orders.length === 0 ? (
        <p className="rounded-2xl bg-white px-4 py-8 text-center text-sm text-ink-soft ring-1 ring-[#e7ddd2]">
          {day.status === "blocked" ? dictionary.vendor.crmDayBlockedEmpty : dictionary.vendor.crmNoOrdersOnDay}
        </p>
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-[#e7ddd2]">
          <div className="flex items-center justify-between gap-3 border-b border-[#eee5da] bg-[#faf7f3] px-4 py-2.5">
            <p className="text-sm font-medium text-ink">{dictionary.vendor.crmDayTimeline}</p>
            <p className="text-xs tabular-nums text-ink-soft">
              {dense
                ? `${day.orders.length} · ${freeCount} ${dictionary.vendor.crmSlotsFree}`
                : `${DAY_START}:00–${DAY_END}:00 · ${day.orders.length}`}
            </p>
          </div>
          <div>
            {visibleHours.length === 0 && dense ? (
              <p className="px-4 py-6 text-center text-sm text-ink-soft">{dictionary.vendor.crmNoOrdersOnDay}</p>
            ) : null}
            {visibleHours.map((hour) => {
              const slotOrders = timed.filter((item) => item.start === hour);
              const isNow = hour === nowHour;
              return (
                <div
                  key={hour}
                  className={cn(
                    "grid grid-cols-[56px_1fr] border-b border-[#f0e8de] last:border-0",
                    isNow && "bg-[#fff8f0]",
                  )}
                >
                  <div
                    className={cn(
                      "px-2 py-2.5 text-right text-xs tabular-nums",
                      isNow ? "font-semibold text-[#8c6a38]" : "text-ink-soft",
                    )}
                  >
                    {String(hour).padStart(2, "0")}:00
                  </div>
                  <div className={cn("space-y-2 border-l border-[#f0e8de] px-3 py-2", dense ? "min-h-[3.25rem]" : "min-h-[3.75rem]")}>
                    {slotOrders.length === 0 ? (
                      <div className="flex h-full min-h-[2rem] items-center">
                        <span className="text-xs text-ink-soft/55">{dictionary.vendor.crmSlotFree}</span>
                      </div>
                    ) : (
                      slotOrders.map(({ order, span }) => (
                        <div key={order.id}>
                          <CrmOrderCard
                            locale={locale}
                            dictionary={dictionary}
                            order={order}
                            busy={busy}
                            compact={dense}
                            profile={profileFor(profiles ?? [], order.crmProfile)}
                            onStatus={onStatus}
                            onStage={onStage}
                            onPayment={onPayment}
                          />
                          {!dense ? (
                            <p className="mt-1 text-xs text-ink-soft">
                              {dictionary.vendor.crmDuration}: {span} {dictionary.vendor.crmHoursShort}
                            </p>
                          ) : null}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {untimed.length ? (
        <section className="space-y-2">
          <h3 className="text-xs font-medium uppercase tracking-wider text-ink-soft">{dictionary.vendor.crmNoTimeSet}</h3>
          {untimed.map((order) => (
            <CrmOrderCard
              key={order.id}
              locale={locale}
              dictionary={dictionary}
              order={order}
              busy={busy}
              compact={dense}
              profile={profileFor(profiles ?? [], order.crmProfile)}
              onStatus={onStatus}
              onStage={onStage}
              onPayment={onPayment}
            />
          ))}
        </section>
      ) : null}

      {!dense && day.orders.length === 0 ? (
        <p className="rounded-2xl bg-white px-4 py-8 text-center text-sm text-ink-soft ring-1 ring-[#e7ddd2]">
          {day.status === "blocked" ? dictionary.vendor.crmDayBlockedEmpty : dictionary.vendor.crmNoOrdersOnDay}
        </p>
      ) : null}
    </div>
  );
}
