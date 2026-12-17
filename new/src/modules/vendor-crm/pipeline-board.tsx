"use client";

import { useState } from "react";
import type { Locale } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import { formatCount, formatPrice } from "@/shared/lib/format";
import { cn } from "@/shared/lib/cn";
import type { CrmCalendarOrder, CrmProfile, CrmStage } from "@/modules/vendor-crm/types";
import { crmStatusBar, crmStatusTone } from "@/modules/vendor-crm/crm-ui";
import { detailLines, nextStages, profileFor, stageName, stageOf } from "@/modules/vendor-crm/profiles";

export type PipelineOrder = CrmCalendarOrder & { eventDate: string };

/** "21 гость", "3 гостя", "50 гостей". */
export function guestsLabel(count: number, locale: Locale, { vendor }: Dictionary) {
  return formatCount(count, locale, vendor.crmGuestsOne, vendor.crmGuestsFew, vendor.crmGuestsShort);
}

const coreStatuses = ["pending", "confirmed", "in_progress", "completed", "cancelled"] as const;

const monthShort: Record<Locale, string[]> = {
  ru: ["янв", "фев", "мар", "апр", "мая", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"],
  uz: ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};

export function shortDate(iso: string, locale: Locale) {
  const [, m, d] = iso.split("-").map(Number);
  return `${d}${locale === "uz" ? "-" : " "}${monthShort[locale][m - 1]}`;
}

function paymentDot(order: CrmCalendarOrder) {
  if (order.paymentStatus === "paid") return "bg-emerald-500";
  if (order.paymentStatus === "partial") return "bg-amber-500";
  return "bg-stone-300";
}

/** A compact card on the board: when, who, the one detail that matters, money. */
function BoardCard({
  order,
  profile,
  showStage,
  locale,
  dictionary,
  onOpen,
  draggable,
}: {
  order: PipelineOrder;
  profile: CrmProfile | undefined;
  /** Name the order's own stage on the card: on the shared board the column only shows the status. */
  showStage: boolean;
  locale: Locale;
  dictionary: Dictionary;
  onOpen: (order: PipelineOrder) => void;
  draggable: boolean;
}) {
  const lead = detailLines(profile, order, locale)[0];
  const due = Math.max(0, order.totalAmount - (order.amountPaid ?? (order.paymentStatus === "paid" ? order.totalAmount : 0)));
  const today = new Date().toISOString().slice(0, 10);
  const isPast = order.eventDate < today && order.status !== "completed" && order.status !== "cancelled";
  return (
    <button
      type="button"
      draggable={draggable}
      onDragStart={(event) => {
        event.dataTransfer.setData("text/plain", String(order.id));
        event.dataTransfer.effectAllowed = "move";
      }}
      onClick={() => onOpen(order)}
      className={cn(
        "group relative w-full rounded-xl bg-white p-2.5 text-left ring-1 ring-[#e7ddd2] transition hover:ring-[#c9b48f] hover:shadow-[0_10px_24px_-18px_rgba(28,22,20,0.5)]",
        draggable && "cursor-grab active:cursor-grabbing",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className={cn("rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums", isPast ? "bg-rose-50 text-rose-700" : "bg-[#f7f1ea] text-[#8c6a38]")}>
          {shortDate(order.eventDate, locale)}
          {order.eventTime ? ` · ${order.eventTime}` : ""}
        </span>
        <span className="flex items-center gap-1 text-[11px] text-ink-soft">
          <span className={cn("h-1.5 w-1.5 rounded-full", paymentDot(order))} />
          {dictionary.status[(order.paymentStatus ?? "unpaid") as keyof Dictionary["status"]]}
        </span>
      </div>
      <p className="mt-1.5 truncate text-sm font-medium text-ink">
        {order.clientName}
        {order.source === "lead" ? <span className="ml-1.5 rounded bg-[#f3ece3] px-1 py-0.5 text-[10px] font-normal text-[#8c6a38]">{dictionary.vendor.sourceLead}</span> : null}
      </p>
      <p className="truncate text-xs text-ink-soft">
        {lead ? lead.value : order.serviceTitle[locale]}
        {order.guestCount ? ` · ${guestsLabel(order.guestCount, locale, dictionary)}` : ""}
      </p>
      {showStage ? (
        <p className="truncate text-[11px] text-[#8c6a38]">
          {[profile?.noun[locale] || profile?.noun.ru, stageName(stageOf(profile, order), locale)].filter(Boolean).join(" · ")}
        </p>
      ) : null}
      <div className="mt-1.5 flex items-baseline justify-between gap-2">
        <span className="text-sm font-semibold tabular-nums text-ink">{formatPrice(order.totalAmount, locale)}</span>
        {due > 0 && order.paymentStatus !== "unpaid" ? <span className="text-[11px] tabular-nums text-rose-700">−{formatPrice(due, locale)}</span> : null}
      </div>
    </button>
  );
}

/**
 * Kanban of one profile's funnel: a column per stage with count and sum. Cards drag between
 * columns (only to stages the vendor may move to) or open the order drawer on click.
 * Closed columns (done, lost) are collapsed by default so the board stays about live work.
 * Without a profile it is the shared board of a vendor who works in several categories: the
 * columns are the core statuses, and every order still moves through its own profile's stages.
 */
export function PipelineBoard({
  locale,
  dictionary,
  profile,
  profiles,
  orders,
  busy,
  onOpen,
  onStage,
}: {
  locale: Locale;
  dictionary: Dictionary;
  profile?: CrmProfile;
  profiles: CrmProfile[];
  orders: PipelineOrder[];
  busy?: boolean;
  onOpen: (order: PipelineOrder) => void;
  onStage: (orderId: number, stage: string) => void;
}) {
  const [showClosed, setShowClosed] = useState(false);
  const [dragOver, setDragOver] = useState<string | null>(null);
  const [dragging, setDragging] = useState<PipelineOrder | null>(null);

  const own = (order: PipelineOrder) => profile ?? profileFor(profiles, order.crmProfile);
  const stages: CrmStage[] = profile?.stages ?? coreStatuses.map((status) => ({ code: status, status, name: { ru: dictionary.status[status], uz: dictionary.status[status], en: dictionary.status[status] } }));
  const columns = stages.map((stage) => ({
    stage,
    closed: stage.status === "completed" || stage.status === "cancelled",
    orders: orders
      .filter((order) => (profile ? stageOf(profile, order)?.code : order.status) === stage.code)
      .sort((a, b) => (a.eventDate + (a.eventTime ?? "")).localeCompare(b.eventDate + (b.eventTime ?? ""))),
  }));
  const closedCount = columns.filter((c) => c.closed).reduce((n, c) => n + c.orders.length, 0);
  const visible = columns.filter((c) => !c.closed || showClosed);

  /** The stage an order gets when dropped on a column; undefined when it may not go there. */
  function dropStage(order: PipelineOrder | null, column: CrmStage): string | undefined {
    const mine = order ? own(order) : undefined;
    if (!order || !mine || (!profile && order.status === column.status)) return undefined;
    const fits = (stage: CrmStage) => (profile ? stage.code === column.code : stage.status === column.status);
    if (column.status === "cancelled") return order.status !== "cancelled" && order.status !== "completed" ? mine.stages.find(fits)?.code : undefined;
    return nextStages(mine, order).find(fits)?.code;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-ink-soft">{dictionary.vendor.crmStageHint}</p>
        {closedCount > 0 ? (
          <button type="button" onClick={() => setShowClosed((v) => !v)} className="text-xs font-medium text-[#8c6a38] hover:underline">
            {showClosed ? dictionary.vendor.crmHideClosed : `${dictionary.vendor.crmShowClosed} (${closedCount})`}
          </button>
        ) : null}
      </div>
      <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6">
        <div className="flex min-w-max gap-3">
          {visible.map(({ stage, orders: items }) => {
            const sum = items.reduce((n, o) => n + o.totalAmount, 0);
            const target = dropStage(dragging, stage);
            const droppable = target !== undefined;
            return (
              <section
                key={stage.code}
                onDragOver={(event) => {
                  if (!droppable) return;
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  setDragOver(stage.code);
                }}
                onDragLeave={() => setDragOver((v) => (v === stage.code ? null : v))}
                onDrop={(event) => {
                  event.preventDefault();
                  setDragOver(null);
                  const id = Number(event.dataTransfer.getData("text/plain"));
                  if (id && target && !busy) onStage(id, target);
                  setDragging(null);
                }}
                className={cn(
                  "flex w-[17rem] shrink-0 flex-col rounded-2xl bg-[#f7f1ea]/70 p-2 ring-1 transition",
                  dragOver === stage.code ? "bg-[#f3eadf] ring-[#1c1614]" : "ring-[#eadfd2]",
                  dragging && !droppable && "opacity-50",
                )}
              >
                <header className="flex items-center justify-between gap-2 px-1 pb-2 pt-0.5">
                  <div className="flex items-center gap-1.5">
                    <span className={cn("h-2 w-2 rounded-full", crmStatusBar[stage.status] ?? "bg-stone-300")} />
                    <h3 className="text-sm font-semibold text-ink">{stageName(stage, locale)}</h3>
                    <span className={cn("rounded-md px-1.5 py-0.5 text-[11px] font-semibold ring-1", crmStatusTone[stage.status] ?? crmStatusTone.pending)}>{items.length}</span>
                  </div>
                  {sum > 0 ? <span className="text-[11px] tabular-nums text-ink-soft">{formatPrice(sum, locale)}</span> : null}
                </header>
                <div className="flex min-h-[6rem] flex-1 flex-col gap-2" onDragEnd={() => setDragging(null)}>
                  {items.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-[#dccfbf] px-3 py-5 text-center text-xs text-ink-soft">
                      {dragOver === stage.code ? dictionary.vendor.crmDropHere : dictionary.vendor.crmEmptyStage}
                    </p>
                  ) : null}
                  {items.map((order) => (
                    <div key={order.id} onDragStart={() => setDragging(order)} onDragEnd={() => setDragging(null)}>
                      <BoardCard order={order} profile={own(order)} showStage={!profile} locale={locale} dictionary={dictionary} onOpen={onOpen} draggable={!busy && order.status !== "cancelled" && order.status !== "completed"} />
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
