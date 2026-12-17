"use client";

import { use, useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/modules/auth/auth-context";
import { loadCrmOverview, loadCrmCalendar, updateCrmOrderStage } from "@/modules/vendor-crm/api";
import { useCrmCabinet } from "@/modules/vendor-crm/profiles";
import { CrmLeadLink } from "@/modules/vendor-crm/lead-link";
import { VendorCrmOverviewPanel } from "@/modules/vendor-crm/overview-panel";
import type { CrmCalendarDay, CrmOverview } from "@/modules/vendor-crm/types";
import { listOrders, updateOrderPayment, updateOrderStatus } from "@/modules/workspace/orders.api";
import { loadSubscriptionCabinet } from "@/modules/workspace/subscriptions.api";
import type { Order, OrderStatus, PaymentStatus, VendorSubscription } from "@/domain/types";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { localizedPath } from "@/shared/lib/paths";
import { Button } from "@/shared/ui/primitives";
import { WorkspaceShell } from "@/shared/ui/workspace-shell";

function todayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function currentMonth() {
  return todayIso().slice(0, 7);
}

export default function VendorCrmHomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = use(params);
  const locale = isLocale(rawLocale) ? rawLocale : "ru";
  const dictionary = getDictionary(locale);
  const { token, ready } = useAuth();
  const { profiles, vendor } = useCrmCabinet(token);
  const [overview, setOverview] = useState<CrmOverview | null>(null);
  const [days, setDays] = useState<CrmCalendarDay[]>([]);
  const [allOrders, setAllOrders] = useState<Order[]>([]);
  const [subscription, setSubscription] = useState<VendorSubscription | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = useCallback(async () => {
    if (!token) return;
    const [overviewResult, calendarResult, subscriptionResult, orders] = await Promise.all([
      loadCrmOverview(token),
      loadCrmCalendar(token, currentMonth()),
      loadSubscriptionCabinet(token),
      listOrders(token, 1000),
    ]);
    setAllOrders(orders);
    if (overviewResult.ok) setOverview(overviewResult.overview);
    if (calendarResult.ok) setDays(calendarResult.days);
    if (subscriptionResult.ok) setSubscription(subscriptionResult.current);
  }, [token]);

  useEffect(() => {
    if (!ready || !token) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch data when auth is ready
    void reload();
  }, [ready, token, reload]);

  const today = useMemo(() => days.find((day) => day.date === todayIso()) ?? null, [days]);
  const pending = useMemo(
    () =>
      days
        .flatMap((day) => day.orders.map((order) => ({ ...order, eventDate: day.date })))
        .filter((order) => order.status === "pending")
        .slice(0, 8),
    [days],
  );

  async function onStatus(orderId: number, status: OrderStatus) {
    if (!token || busy) return;
    setBusy(true);
    const result = await updateOrderStatus(String(orderId), status, token);
    setBusy(false);
    if (result.ok) await reload();
    else alert(result.message);
  }

  async function onPayment(orderId: number, payment: PaymentStatus, amountPaid?: number) {
    if (!token || busy) return;
    setBusy(true);
    const result = await updateOrderPayment(String(orderId), payment, token, amountPaid);
    setBusy(false);
    if (result.ok) await reload();
    else alert(result.message);
  }

  async function onStage(orderId: number, stage: string) {
    if (!token || busy) return;
    setBusy(true);
    const result = await updateCrmOrderStage(token, orderId, { stage });
    setBusy(false);
    if (result.ok) await reload();
    else alert(result.message);
  }

  return (
    <WorkspaceShell locale={locale} dictionary={dictionary} mode="vendor">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">{dictionary.vendor.crmOverview}</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-soft">{dictionary.vendor.crmHomeHint}</p>
        </div>
        <Button href={localizedPath(locale, "/vendor/calendar")} className="rounded-xl px-4 py-2 text-sm">
          {dictionary.vendor.crmOpenCalendar}
        </Button>
      </div>

      <article className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 ring-1 ring-[#e7ddd2]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a08155]">{dictionary.vendor.currentPlan}</p>
          <p className="mt-1 text-sm font-medium">
            {subscription?.plan?.name
              ? `${subscription.plan.name} · ${dictionary.status[subscription.status]}`
              : dictionary.vendor.noPlan}
          </p>
        </div>
        <Button href={localizedPath(locale, "/vendor/subscriptions")} variant="line" className="rounded-xl px-3 py-1.5 text-sm">
          {dictionary.vendor.subscription}
        </Button>
      </article>

      <div className="mb-5">
        <CrmLeadLink locale={locale} dictionary={dictionary} vendorSlug={vendor?.slug} />
      </div>

      <VendorCrmOverviewPanel
        locale={locale}
        dictionary={dictionary}
        overview={overview}
        today={today}
        pending={pending}
        allOrders={allOrders.map((o) => ({
          id: Number(o.id),
          number: o.number,
          status: o.status,
          stage: o.stage,
          details: o.details,
          crmProfile: o.crmProfile,
          paymentStatus: o.paymentStatus,
          amountPaid: o.amountPaid,
          clientName: o.clientName,
          clientPhone: o.clientPhone,
          eventTime: o.eventTime,
          guestCount: o.guestCount,
          totalAmount: o.totalAmount,
          serviceTitle: o.serviceTitle ?? { ru: "", uz: "", en: "" },
        }))}
        busy={busy}
        profiles={profiles}
        onStatus={onStatus}
        onStage={onStage}
        onPayment={onPayment}
      />
    </WorkspaceShell>
  );
}
