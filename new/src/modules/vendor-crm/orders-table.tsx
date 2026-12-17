"use client";

import type { Order } from "@/domain/types";
import type { Locale } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import { formatPrice } from "@/shared/lib/format";
import { cn } from "@/shared/lib/cn";
import type { CrmProfile } from "@/modules/vendor-crm/types";
import { timeRange } from "@/modules/vendor-crm/conflicts";
import { shortDate } from "@/modules/vendor-crm/pipeline-board";
import { nextStages, profileFor, stageName, stageOf, vendorNextStatuses } from "@/modules/vendor-crm/profiles";
import { crmTexts } from "@/modules/vendor-crm/texts";
import { crmGhostBtn, crmStatusTone } from "@/modules/vendor-crm/crm-ui";

function longDate(iso: string, locale: Locale) {
  return `${shortDate(iso, locale)} ${iso.slice(0, 4)}`;
}

/** Orders as a table on a computer and as cards on a phone; the status is changed right in the row. */
export function CrmOrdersTable({
  orders,
  profiles,
  locale,
  dictionary,
  busyId,
  onOpen,
  onPay,
  onStage,
}: {
  orders: Order[];
  profiles: CrmProfile[];
  locale: Locale;
  dictionary: Dictionary;
  busyId: number | null;
  onOpen: (id: number) => void;
  onPay: (order: Order) => void;
  onStage: (order: Order, stage: string) => void;
}) {
  const t = crmTexts(locale);
  if (orders.length === 0) {
    return <p className="rounded-2xl bg-white px-4 py-10 text-center text-sm text-ink-soft ring-1 ring-[#e7ddd2]">{t.noOrders}</p>;
  }
  // On a phone each cell becomes a "label: value" line of the card.
  const cell = "flex items-start justify-between gap-4 py-1 text-right md:table-cell md:border-t md:border-[#eee5da] md:px-3 md:py-2.5 md:text-left md:align-middle";
  const name = "shrink-0 text-xs text-ink-soft md:hidden";

  return (
    <div className="md:overflow-x-auto md:rounded-2xl md:bg-white md:ring-1 md:ring-[#e7ddd2]">
      <table className="block w-full text-sm md:table">
        <thead className="hidden bg-[#faf7f3] text-left text-[11px] uppercase tracking-wider text-ink-soft md:table-header-group">
          <tr>
            {[t.client, t.date, t.service, t.sum, t.paid, t.status, ""].map((title, i) => (
              <th key={i} className="px-3 py-2.5 font-bold">
                {title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="block space-y-2.5 md:table-row-group">
          {orders.map((order) => {
            const id = Number(order.id);
            const profile = profileFor(profiles, order.crmProfile);
            const stage = stageOf(profile, order);
            const canCancel = (vendorNextStatuses[order.status] ?? []).includes("cancelled");
            const options = profile
              ? profile.stages.filter((s) => s === stage || nextStages(profile, order).includes(s) || (canCancel && s.status === "cancelled"))
              : [];
            const paid = order.amountPaid ?? 0;
            const due = order.status === "cancelled" ? 0 : Math.max(0, order.totalAmount - paid);
            return (
              <tr key={order.id} data-order={order.id} className="block rounded-2xl bg-white p-3.5 ring-1 ring-[#e7ddd2] md:table-row md:bg-transparent md:p-0 md:ring-0">
                <td className="block pb-1.5 md:table-cell md:border-t md:border-[#eee5da] md:px-3 md:py-2.5">
                  <b className="block text-base md:text-sm">{order.clientName}</b>
                  <a href={`tel:${order.clientPhone.replace(/\s+/g, "")}`} className="whitespace-nowrap text-xs text-ink-soft hover:underline">
                    {order.clientPhone}
                  </a>
                </td>
                <td className={cell}>
                  <span className={name}>{t.date}</span>
                  <span className="whitespace-nowrap">
                    {longDate(order.eventDate, locale)}
                    {order.eventTime ? <span className="block text-xs text-ink-soft">{timeRange(order.eventTime, order.eventEndTime)}</span> : null}
                  </span>
                </td>
                <td className={cell}>
                  <span className={name}>{t.service}</span>
                  <span>{order.serviceTitle?.[locale]}</span>
                </td>
                <td className={cell}>
                  <span className={name}>{t.sum}</span>
                  <span className="whitespace-nowrap tabular-nums">{formatPrice(order.totalAmount, locale)}</span>
                </td>
                <td className={cell}>
                  <span className={name}>{t.paid}</span>
                  <span className="whitespace-nowrap tabular-nums">
                    {formatPrice(paid, locale)}
                    {due > 0 ? (
                      <span className="block text-xs text-rose-700">
                        {t.debt} {formatPrice(due, locale)}
                      </span>
                    ) : null}
                  </span>
                </td>
                <td className={cn(cell, "items-center")}>
                  <span className={name}>{t.status}</span>
                  {options.length > 1 ? (
                    <select
                      aria-label={`${t.status}: ${order.clientName}`}
                      disabled={busyId !== null}
                      value={stage?.code ?? ""}
                      onChange={(e) => onStage(order, e.target.value)}
                      className={cn("max-w-[11rem] rounded-lg px-2 py-1.5 text-[13px] font-semibold ring-1", crmStatusTone[order.status])}
                    >
                      {options.map((s) => (
                        <option key={s.code} value={s.code}>
                          {stageName(s, locale)}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className={cn("inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ring-1", crmStatusTone[order.status])}>
                      {stage ? stageName(stage, locale) : dictionary.status[order.status]}
                    </span>
                  )}
                </td>
                <td className="flex gap-2 pt-2.5 md:table-cell md:whitespace-nowrap md:border-t md:border-[#eee5da] md:px-3 md:py-2.5">
                  <button type="button" disabled={due === 0 || busyId !== null} onClick={() => onPay(order)} className={cn(crmGhostBtn, "flex-1 md:mr-2")}>
                    {t.addPayment}
                  </button>
                  <button type="button" onClick={() => onOpen(id)} className={cn(crmGhostBtn, "flex-1")}>
                    {t.open}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
