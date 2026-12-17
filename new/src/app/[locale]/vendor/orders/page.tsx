"use client";

import { use, useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/modules/auth/auth-context";
import { CrmDialog } from "@/modules/vendor-crm/dialog";
import { CrmNewOrderButton } from "@/modules/vendor-crm/order-dialog";
import { CrmOrdersTable } from "@/modules/vendor-crm/orders-table";
import { CrmPaymentDialog } from "@/modules/vendor-crm/payment-dialog";
import { crmTexts } from "@/modules/vendor-crm/texts";
import { crmDangerBtn, crmGhostBtn } from "@/modules/vendor-crm/crm-ui";
import { CrmOrderDrawer } from "@/modules/vendor-crm/order-drawer";
import { PipelineBoard, type PipelineOrder } from "@/modules/vendor-crm/pipeline-board";
import { updateCrmOrderStage } from "@/modules/vendor-crm/api";
import { profileFor, useCrmCabinet } from "@/modules/vendor-crm/profiles";
import { listOrders } from "@/modules/workspace/orders.api";
import { listVendorServices } from "@/modules/workspace/vendor-services.api";
import type { Order } from "@/domain/types";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { WorkspaceShell } from "@/shared/ui/workspace-shell";
import { cn } from "@/shared/lib/cn";

function toPipelineOrder(order: Order): PipelineOrder {
  return {
    id: Number(order.id),
    number: order.number,
    status: order.status,
    stage: order.stage,
    details: order.details,
    crmProfile: order.crmProfile,
    source: order.source,
    paymentStatus: order.paymentStatus,
    amountPaid: order.amountPaid,
    clientName: order.clientName,
    clientPhone: order.clientPhone,
    eventDate: order.eventDate,
    eventTime: order.eventTime,
    eventEndTime: order.eventEndTime,
    hours: order.hours,
    days: order.days,
    quantity: order.quantity,
    guestCount: order.guestCount,
    notes: order.notes,
    totalAmount: order.totalAmount,
    serviceType: order.serviceType,
    serviceSlug: order.serviceSlug,
    serviceTitle: order.serviceTitle ?? { ru: "", uz: "", en: "" },
  };
}

type View = "board" | "list";
const VIEW_KEY = "bayramona.crm.orders.view";

type Tab = "all" | "new" | "active" | "done" | "cancelled";

function inTab(order: Order, tab: Tab) {
  if (tab === "all") return true;
  if (tab === "new") return order.status === "pending";
  if (tab === "active") return order.status === "confirmed" || order.status === "in_progress";
  return order.status === (tab === "done" ? "completed" : "cancelled");
}

/**
 * Orders as a table with status tabs, or as a board. The board follows the vendor's services: one
 * category gives its own stages (a venue sees banquets, a photographer sees shoots), several give
 * one shared board plus a board for each. Opening an order shows the drawer.
 */
export default function VendorOrdersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = use(params);
  const locale = isLocale(rawLocale) ? rawLocale : "ru";
  const dictionary = getDictionary(locale);
  const t = crmTexts(locale);
  const { token, ready } = useAuth();
  const { profiles } = useCrmCabinet(token);
  const [orders, setOrders] = useState<Order[]>([]);
  const [serviceTypes, setServiceTypes] = useState<string[]>([]);
  const [view, setView] = useState<View>("list");
  const [tab, setTab] = useState<Tab>("all");
  const [paying, setPaying] = useState<Order | null>(null);
  const [cancelling, setCancelling] = useState<{ order: Order; stage: string } | null>(null);
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);
  const [profileTab, setProfileTab] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(VIEW_KEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of a per-device preference
      if (saved === "list" || saved === "board") setView(saved);
    } catch {
      /* ignore */
    }
  }, []);

  function chooseView(next: View) {
    setView(next);
    try {
      window.localStorage.setItem(VIEW_KEY, next);
    } catch {
      /* ignore */
    }
  }

  const reload = useCallback(async () => {
    if (!token) return;
    setOrders(await listOrders(token, 1000));
  }, [token]);

  useEffect(() => {
    if (!ready || !token) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch data when auth is ready
    void reload();
  }, [ready, token, reload]);

  useEffect(() => {
    if (!ready || !token) return;
    let cancelled = false;
    listVendorServices(token).then((result) => {
      if (!cancelled && result.ok) setServiceTypes(result.services.map((service) => service.crmProfile || "general"));
    });
    return () => {
      cancelled = true;
    };
  }, [ready, token]);

  // A notification in the app leads to its order: /vendor/orders?order=12.
  useEffect(() => {
    const id = Number(new URLSearchParams(window.location.search).get("order"));
    if (!id) return;
    window.history.replaceState(window.history.state, "", window.location.pathname);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of the address
    setOpenId(id);
  }, []);

  function replace(updated: Order) {
    setOrders((current) => current.map((item) => (item.id === updated.id ? updated : item)));
  }

  // The vendor's lines of business: those of the services, and of orders whose service is gone.
  const boards = useMemo(() => {
    const codes = Array.from(new Set([...serviceTypes, ...orders.map((o) => o.crmProfile || "general")]));
    const found = codes.map((code) => profileFor(profiles, code)).filter((p): p is NonNullable<typeof p> => Boolean(p));
    return found.filter((p, i) => found.indexOf(p) === i);
  }, [orders, serviceTypes, profiles]);
  // Undefined with several lines of business: the shared board with all orders.
  const activeBoard = boards.length > 1 ? boards.find((b) => b.id === profileTab) : boards[0];

  const found = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders
      .filter(
        (order) =>
          !q ||
          order.clientName.toLowerCase().includes(q) ||
          order.clientPhone.toLowerCase().includes(q) ||
          order.number.toLowerCase().includes(q) ||
          (order.serviceTitle?.[locale] ?? "").toLowerCase().includes(q),
      )
      .sort((a, b) => b.eventDate.localeCompare(a.eventDate) || (a.eventTime ?? "").localeCompare(b.eventTime ?? ""));
  }, [orders, query, locale]);

  const boardOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders
      .filter((o) => !activeBoard || profileFor(profiles, o.crmProfile)?.id === activeBoard.id)
      .filter((o) => !q || o.clientName.toLowerCase().includes(q) || o.clientPhone.toLowerCase().includes(q) || o.number.toLowerCase().includes(q))
      .map(toPipelineOrder);
  }, [orders, activeBoard, profiles, query]);

  async function onStage(orderId: number, stage: string) {
    if (!token || busyId) return;
    setBusyId(orderId);
    const result = await updateCrmOrderStage(token, orderId, { stage });
    setBusyId(null);
    if (result.ok) return replace(result.order);
    alert(result.message);
    // The list may be out of date: show the order as it is now.
    void reload();
  }

  const tabs: Array<[Tab, string]> = [
    ["all", dictionary.vendor.crmFilterAll],
    ["new", t.stNew],
    ["active", t.stActive],
    ["done", t.stDone],
    ["cancelled", t.stCancelled],
  ];

  function pickStage(order: Order, stage: string) {
    const target = profileFor(profiles, order.crmProfile)?.stages.find((item) => item.code === stage);
    if (target?.status === "cancelled") setCancelling({ order, stage });
    else void onStage(Number(order.id), stage);
  }

  return (
    <WorkspaceShell locale={locale} dictionary={dictionary} mode="vendor">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">{dictionary.vendor.orders}</h1>
          <p className="mt-1 text-sm text-ink-soft">{t.ordersHint}</p>
        </div>
        <CrmNewOrderButton locale={locale} dictionary={dictionary} onCreated={reload} />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={dictionary.vendor.crmSearchOrders}
          className="min-w-[14rem] flex-1 rounded-xl border border-[#e7ddd2] bg-white px-3 py-2 text-sm"
        />
        <div className="inline-flex rounded-xl bg-white p-1 ring-1 ring-[#e7ddd2]">
          {(["list", "board"] as View[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => chooseView(item)}
              className={cn("rounded-lg px-3 py-1.5 text-xs font-medium", view === item ? "bg-[#1c1614] text-white" : "text-ink-soft")}
            >
              {item === "board" ? dictionary.vendor.crmBoard : dictionary.vendor.crmList}
            </button>
          ))}
        </div>
        {view === "board" && boards.length > 1 ? (
          <div className="inline-flex flex-wrap gap-1 rounded-xl bg-white p-1 ring-1 ring-[#e7ddd2]">
            {[undefined, ...boards].map((board) => (
              <button
                key={board?.id ?? "all"}
                type="button"
                data-board={board?.id ?? "all"}
                aria-pressed={activeBoard?.id === board?.id}
                onClick={() => setProfileTab(board?.id ?? null)}
                className={cn("rounded-lg px-3 py-1.5 text-xs font-medium", activeBoard?.id === board?.id ? "bg-[#1c1614] text-white" : "text-ink-soft")}
              >
                {board ? board.name[locale] || board.name.ru : dictionary.vendor.crmFilterAll}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {view === "list" ? (
        <div className="mb-4 flex flex-wrap gap-1.5">
          {tabs.map(([id, label]) => (
            <button
              key={id}
              type="button"
              data-tab={id}
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
              className={cn("min-h-9 rounded-full px-3.5 text-[13px] font-semibold ring-1", tab === id ? "bg-[#1c1614] text-white ring-[#1c1614]" : "bg-white text-ink-soft ring-[#e7ddd2]")}
            >
              {label} · {found.filter((order) => inTab(order, id)).length}
            </button>
          ))}
        </div>
      ) : null}

      {view === "board" && boards.length ? (
        <PipelineBoard
          locale={locale}
          dictionary={dictionary}
          profile={activeBoard}
          profiles={profiles}
          orders={boardOrders}
          busy={busyId !== null}
          onOpen={(order) => setOpenId(order.id)}
          onStage={onStage}
        />
      ) : view === "board" ? (
        <p className="rounded-2xl bg-white px-4 py-10 text-center text-sm text-ink-soft ring-1 ring-[#e7ddd2]">{dictionary.dashboard.empty}</p>
      ) : (
        <CrmOrdersTable
          orders={found.filter((order) => inTab(order, tab))}
          profiles={profiles}
          locale={locale}
          dictionary={dictionary}
          busyId={busyId}
          onOpen={setOpenId}
          onPay={setPaying}
          onStage={pickStage}
        />
      )}

      {paying && token ? <CrmPaymentDialog order={paying} token={token} locale={locale} onClose={() => setPaying(null)} onSaved={replace} /> : null}
      {cancelling ? (
        <CrmDialog title={t.cancelOrder} closeLabel={t.cancel} onClose={() => setCancelling(null)}>
          <p className="text-sm text-ink-soft">
            <b className="text-ink">{cancelling.order.clientName}</b>. {t.cancelOrderHint}
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" className={crmGhostBtn} onClick={() => setCancelling(null)}>
              {t.cancel}
            </button>
            <button
              type="button"
              className={crmDangerBtn}
              onClick={() => {
                void onStage(Number(cancelling.order.id), cancelling.stage);
                setCancelling(null);
              }}
            >
              {t.yesCancel}
            </button>
          </div>
        </CrmDialog>
      ) : null}

      {token ? (
        <CrmOrderDrawer
          locale={locale}
          dictionary={dictionary}
          token={token}
          orderId={openId}
          profile={profileFor(profiles, orders.find((o) => Number(o.id) === openId)?.crmProfile)}
          onClose={() => setOpenId(null)}
          onChanged={replace}
        />
      ) : null}
    </WorkspaceShell>
  );
}
