"use client";

import { use, useEffect, useState } from "react";
import { useAuth } from "@/modules/auth/auth-context";
import { listOrders, updateOrderStatus } from "@/modules/workspace/orders.api";
import type { Order } from "@/domain/types";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { formatPrice } from "@/shared/lib/format";
import { Button } from "@/shared/ui/primitives";
import { WorkspaceShell } from "@/shared/ui/workspace-shell";

export default function OrdersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = use(params);
  const locale = isLocale(rawLocale) ? rawLocale : "ru";
  const dictionary = getDictionary(locale);
  const { token, ready } = useAuth();
  const [items, setItems] = useState<Order[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!ready || !token) return;
    let cancelled = false;
    listOrders(token).then((orders) => {
      if (!cancelled) setItems(orders);
    });
    return () => {
      cancelled = true;
    };
  }, [ready, token]);

  async function cancel(id: string) {
    if (!token || busyId) return;
    setBusyId(id);
    const result = await updateOrderStatus(id, "cancelled", token);
    setBusyId(null);
    if (result.ok) {
      setItems((current) => current.map((item) => (item.id === id ? result.order : item)));
    }
  }

  return (
    <WorkspaceShell locale={locale} dictionary={dictionary} mode="client">
      <h1 className="font-display text-4xl">{dictionary.dashboard.orders}</h1>
      <div className="mt-6 space-y-3">
        {items.length === 0 ? <p className="text-ink-soft">{dictionary.dashboard.empty}</p> : null}
        {items.map((item) => (
          <article key={item.id} className="rounded-3xl bg-white p-5 ring-1 ring-line">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs text-ink-soft">{item.number}</p>
              {item.packageCode ? (
                <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs text-ink">
                  {dictionary.dashboard.package} {item.packageCode}
                </span>
              ) : null}
              {item.source === "help" ? (
                <span className="rounded-full bg-[#fbf6ef] px-2.5 py-0.5 text-xs text-ink-soft ring-1 ring-line">
                  {dictionary.dashboard.helpRequest}
                </span>
              ) : null}
              {item.source === "constructor" ? (
                <span className="rounded-full bg-[#fbf6ef] px-2.5 py-0.5 text-xs text-ink-soft ring-1 ring-line">
                  {dictionary.dashboard.fromConstructor}
                </span>
              ) : null}
            </div>
            <h3 className="mt-1 font-display text-2xl">
              {item.serviceTitle?.[locale] ?? item.serviceSlug ?? item.serviceId}
            </h3>
            <p className="mt-2 text-sm text-ink-soft">
              {item.eventDate}
              {item.eventTime ? ` · ${item.eventTime}` : ""} · {dictionary.status[item.status]} ·{" "}
              {formatPrice(item.totalAmount, locale)}
            </p>
            {item.status === "pending" ? (
              <Button
                variant="line"
                className="mt-4 px-4 py-2"
                disabled={busyId === item.id}
                onClick={() => cancel(item.id)}
              >
                {dictionary.dashboard.cancel}
              </Button>
            ) : null}
          </article>
        ))}
      </div>
    </WorkspaceShell>
  );
}
