"use client";

import { use, useCallback, useEffect, useState } from "react";
import { useAuth } from "@/modules/auth/auth-context";
import { blockCrmDate, loadCrmCalendar, unblockCrmDate, updateCrmOrderStage } from "@/modules/vendor-crm/api";
import { profileFor, useCrmProfiles } from "@/modules/vendor-crm/profiles";
import { CrmMonthCalendar } from "@/modules/vendor-crm/month-calendar";
import { CrmOrderDrawer } from "@/modules/vendor-crm/order-drawer";
import type { CrmCalendarDay } from "@/modules/vendor-crm/types";
import { updateOrderPayment, updateOrderStatus } from "@/modules/workspace/orders.api";
import type { OrderStatus, PaymentStatus } from "@/domain/types";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { WorkspaceShell } from "@/shared/ui/workspace-shell";

function currentMonth() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
}

export default function VendorCrmCalendarPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = use(params);
  const locale = isLocale(rawLocale) ? rawLocale : "ru";
  const dictionary = getDictionary(locale);
  const { token, ready } = useAuth();
  const profiles = useCrmProfiles(token);
  const [month, setMonth] = useState(currentMonth);
  const [days, setDays] = useState<CrmCalendarDay[]>([]);
  const [busy, setBusy] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);
  const openOrder = days.flatMap((day) => day.orders).find((order) => order.id === openId);

  const reload = useCallback(async () => {
    if (!token) return;
    setBusy(true);
    const result = await loadCrmCalendar(token, month);
    setBusy(false);
    if (result.ok) setDays(result.days);
  }, [token, month]);

  useEffect(() => {
    if (!ready || !token) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch data when auth is ready
    void reload();
  }, [ready, token, reload]);

  async function onToggleBlock(day: CrmCalendarDay) {
    if (!token || busy) return;
    setBusy(true);
    const result =
      day.status === "blocked" ? await unblockCrmDate(token, day.date) : await blockCrmDate(token, day.date);
    setBusy(false);
    if (result.ok) await reload();
    else alert(result.error.message);
  }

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
      <CrmMonthCalendar
        locale={locale}
        dictionary={dictionary}
        month={month}
        days={days}
        busy={busy}
        profiles={profiles}
        onMonthChange={setMonth}
        onToggleBlock={onToggleBlock}
        onOpenOrder={setOpenId}
        onStatus={onStatus}
        onStage={onStage}
        onPayment={onPayment}
        onCreated={reload}
      />
      {token ? (
        <CrmOrderDrawer
          locale={locale}
          dictionary={dictionary}
          token={token}
          orderId={openId}
          profile={profileFor(profiles, openOrder?.crmProfile)}
          onClose={() => setOpenId(null)}
          onChanged={reload}
        />
      ) : null}
    </WorkspaceShell>
  );
}
