"use client";

import type { Locale } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import type { OrderStatus, PaymentStatus } from "@/domain/types";
import { formatPrice } from "@/shared/lib/format";
import { cn } from "@/shared/lib/cn";
import { timeRange } from "@/modules/vendor-crm/conflicts";
import type { CrmCalendarOrder, CrmProfile } from "@/modules/vendor-crm/types";
import { crmDangerBtn, crmGhostBtn, crmPrimaryBtn, crmStatusBar, crmStatusTone } from "@/modules/vendor-crm/crm-ui";
import { detailLines, nextStages, stageName, stageOf, vendorNextStatuses } from "@/modules/vendor-crm/profiles";
import { guestsLabel } from "@/modules/vendor-crm/pipeline-board";

function actionLabel(status: OrderStatus, dictionary: Dictionary) {
  if (status === "confirmed") return dictionary.vendor.confirm;
  if (status === "completed") return dictionary.vendor.complete;
  if (status === "cancelled") return dictionary.vendor.reject;
  if (status === "in_progress") return dictionary.vendor.crmStartWork;
  return status;
}

function actionClass(status: OrderStatus) {
  if (status === "cancelled") return crmDangerBtn;
  if (status === "confirmed" || status === "completed" || status === "in_progress") return crmPrimaryBtn;
  return crmGhostBtn;
}

/**
 * One order in the cabinet. With a CRM profile the card speaks the vendor's language: the funnel
 * stage instead of a raw status, "next step" buttons along the funnel, and the profile's own fields.
 * Without one (profiles not loaded yet) it falls back to the core statuses.
 */
export function CrmOrderCard({
  locale,
  dictionary,
  order,
  profile,
  busy,
  compact,
  onOpen,
  onStatus,
  onStage,
  onPayment,
}: {
  locale: Locale;
  dictionary: Dictionary;
  order: CrmCalendarOrder;
  profile?: CrmProfile;
  busy?: boolean;
  compact?: boolean;
  onOpen?: (orderId: number) => void;
  onStatus?: (orderId: number, status: OrderStatus) => void;
  onStage?: (orderId: number, stage: string) => void;
  onPayment?: (orderId: number, payment: PaymentStatus, amountPaid?: number) => void;
}) {
  const statusKey = order.status as keyof Dictionary["status"];
  const paymentKey = (order.paymentStatus ?? "unpaid") as keyof Dictionary["status"];
  const due = Math.max(0, order.totalAmount - (order.amountPaid ?? (order.paymentStatus === "paid" ? order.totalAmount : 0)));
  const stage = stageOf(profile, order);
  const steps = profile ? nextStages(profile, order) : [];
  const canCancel = (vendorNextStatuses[order.status] ?? []).includes("cancelled");
  const statusActions = (vendorNextStatuses[order.status] ?? []) as OrderStatus[];
  const details = detailLines(profile, order, locale);
  const useStages = Boolean(profile && onStage);

  return (
    <article
      className={cn(
        "relative overflow-hidden rounded-2xl bg-white shadow-[0_10px_30px_-24px_rgba(28,22,20,0.45)] ring-1 ring-[#e7ddd2]",
        compact ? "pl-3 pr-3 py-2.5" : "pl-3.5 pr-4 py-3",
        order.status === "cancelled" && "opacity-70",
      )}
    >
      <span className={cn("absolute inset-y-0 left-0 w-1", crmStatusBar[order.status] ?? "bg-stone-300")} />
      <div className="flex flex-wrap items-center gap-1.5">
        <span className={cn("rounded-md px-1.5 py-0.5 text-xs font-medium ring-1", crmStatusTone[order.status] ?? crmStatusTone.pending)}>
          {stage ? stageName(stage, locale) : (dictionary.status[statusKey] ?? order.status)}
        </span>
        {order.paymentStatus ? (
          <span className="rounded-md bg-[#faf7f3] px-1.5 py-0.5 text-xs text-ink-soft ring-1 ring-[#e7ddd2]">
            {dictionary.status[paymentKey] ?? order.paymentStatus}
          </span>
        ) : null}
        {order.source === "lead" ? <span className="rounded-md bg-[#f3ece3] px-1.5 py-0.5 text-xs text-[#8c6a38]">{dictionary.vendor.sourceLead}</span> : null}
        <span className="text-xs text-ink-soft">{order.number}</span>
      </div>

      <div className={cn("mt-1.5 flex flex-wrap items-start justify-between gap-3", compact ? "gap-2" : "")}>
        <div className="min-w-0">
          <p className={cn("font-medium leading-snug text-ink", compact ? "text-sm" : "text-sm")}>
            {order.eventTime ? <span className="tabular-nums text-[#8c6a38]">{timeRange(order.eventTime, order.eventEndTime)} · </span> : null}
            {onOpen ? (
              <button type="button" onClick={() => onOpen(order.id)} className="text-left underline-offset-2 hover:text-[#8c6a38] hover:underline">
                {order.serviceTitle[locale] || dictionary.vendor.services}
              </button>
            ) : (
              order.serviceTitle[locale] || dictionary.vendor.services
            )}
          </p>
          <p className="mt-0.5 truncate text-sm text-ink-soft">
            {order.clientName}
            {order.clientPhone ? (
              <>
                <span className="text-ink-soft/70"> · </span>
                <a
                  href={`tel:${order.clientPhone.replace(/\s+/g, "")}`}
                  className="text-[#8c6a38] underline-offset-2 hover:underline"
                  onClick={(event) => event.stopPropagation()}
                >
                  {order.clientPhone}
                </a>
              </>
            ) : null}
          </p>
          <p className="mt-0.5 text-xs text-ink-soft">
            {order.hours ? `${order.hours} ${dictionary.vendor.crmHoursShort}` : null}
            {order.hours && order.guestCount ? " · " : null}
            {order.guestCount ? guestsLabel(order.guestCount, locale, dictionary) : null}
            {order.days ? `${order.hours || order.guestCount ? " · " : ""}${order.days} ${dictionary.vendor.crmDaysShort}` : null}
            {order.quantity && order.quantity > 1
              ? `${order.hours || order.guestCount || order.days ? " · " : ""}×${order.quantity}`
              : null}
            {!order.hours && !order.guestCount && !order.days && !order.quantity ? dictionary.vendor.crmNoTimeSet : null}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-sm font-semibold tabular-nums text-ink">{formatPrice(order.totalAmount, locale)}</p>
          {due > 0 && order.paymentStatus !== "unpaid" ? (
            <p className="text-xs tabular-nums text-rose-700">
              {dictionary.vendor.crmDue}: {formatPrice(due, locale)}
            </p>
          ) : null}
        </div>
      </div>

      {details.length > 0 && !compact ? (
        <dl className="mt-2 grid gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
          {details.map((line) => (
            <div key={line.key} className="flex min-w-0 gap-1.5">
              <dt className="shrink-0 text-ink-soft">{line.label}:</dt>
              <dd className="min-w-0 truncate text-ink">{line.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}

      {order.notes && !compact ? (
        <p className="mt-2 rounded-xl bg-[#faf7f3] px-2.5 py-1.5 text-xs leading-5 text-ink-soft">{order.notes}</p>
      ) : null}

      {useStages && (steps.length > 0 || canCancel) ? (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
          {steps.length > 0 ? <span className="mr-1 text-xs uppercase tracking-wider text-ink-soft">{dictionary.vendor.crmNextStep}</span> : null}
          {steps.map((step, i) => (
            <button
              key={step.code}
              type="button"
              disabled={busy}
              onClick={() => onStage?.(order.id, step.code)}
              className={i === 0 ? crmPrimaryBtn : crmGhostBtn}
            >
              {stageName(step, locale)}
            </button>
          ))}
          {canCancel ? (
            <button type="button" disabled={busy} onClick={() => onStatus?.(order.id, "cancelled")} className={crmDangerBtn}>
              {dictionary.vendor.reject}
            </button>
          ) : null}
        </div>
      ) : onStatus && statusActions.length ? (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {statusActions.map((status) => (
            <button key={status} type="button" disabled={busy} onClick={() => onStatus(order.id, status)} className={actionClass(status)}>
              {actionLabel(status, dictionary)}
            </button>
          ))}
        </div>
      ) : null}

      {onPayment && order.status !== "cancelled" ? (
        <div className="mt-2 flex flex-wrap gap-1.5 border-t border-[#f0e8de] pt-2">
          <span className="mr-1 self-center text-xs uppercase tracking-wider text-ink-soft">{dictionary.vendor.crmPayment}</span>
          {(["unpaid", "partial", "paid"] as PaymentStatus[]).map((payment) => (
            <button
              key={payment}
              type="button"
              disabled={busy || order.paymentStatus === payment}
              onClick={() =>
                onPayment(
                  order.id,
                  payment,
                  payment === "paid" ? order.totalAmount : payment === "unpaid" ? 0 : Math.round(order.totalAmount / 2),
                )
              }
              className={order.paymentStatus === payment ? crmPrimaryBtn : crmGhostBtn}
            >
              {dictionary.status[payment]}
            </button>
          ))}
        </div>
      ) : null}
    </article>
  );
}
