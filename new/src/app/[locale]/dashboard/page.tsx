"use client";

import { use, useEffect, useState } from "react";
import { useAuth } from "@/modules/auth/auth-context";
import { DeleteAccount } from "@/modules/auth/delete-account";
import { plannerStore } from "@/modules/planner/store";
import { listOrders } from "@/modules/workspace/orders.api";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { formatPrice } from "@/shared/lib/format";
import { Button } from "@/shared/ui/primitives";
import { WorkspaceShell } from "@/shared/ui/workspace-shell";
import { localizedPath } from "@/shared/lib/paths";

export default function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  const dictionary = getDictionary(isLocale(locale) ? locale : "ru");
  const { user, token, ready } = useAuth();
  const [events] = useState(() => plannerStore.events());
  const [budget] = useState(() => plannerStore.budget());
  const [guests] = useState(() => plannerStore.guests());
  const [orderCount, setOrderCount] = useState(0);

  useEffect(() => {
    if (!ready || !token) return;
    let cancelled = false;
    listOrders(token).then((orders) => {
      if (!cancelled) setOrderCount(orders.length);
    });
    return () => {
      cancelled = true;
    };
  }, [ready, token]);
  const spent = budget.reduce((sum, item) => sum + item.actual, 0);
  const planned = budget.reduce((sum, item) => sum + item.planned, 0);

  return (
    <WorkspaceShell locale={isLocale(locale) ? locale : "ru"} dictionary={dictionary} mode="client">
      <p className="text-xs uppercase tracking-[0.25em] text-gold">{dictionary.dashboard.welcome}</p>
      <h1 className="mt-2 font-display text-4xl">{user?.name}</h1>
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          [dictionary.dashboard.upcoming, events[0]?.title ?? "—"],
          [dictionary.dashboard.spent, formatPrice(spent, locale)],
          [dictionary.dashboard.remaining, formatPrice(planned - spent, locale)],
        ].map(([label, value]) => (
          <article key={label} className="rounded-3xl bg-gradient-to-br from-white to-brand-soft/50 p-5 ring-1 ring-white/80 shadow-sm">
            <p className="text-xs uppercase tracking-widest text-ink-soft">{label}</p>
            <p className="mt-3 font-display text-3xl">{value}</p>
          </article>
        ))}
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button href={localizedPath(locale, "/dashboard/events")}>{dictionary.dashboard.events}</Button>
        <Button href={localizedPath(locale, "/dashboard/guests")} variant="line">
          {dictionary.dashboard.guests} · {guests.filter((item) => item.rsvp === "yes").length}
        </Button>
        <Button href={localizedPath(locale, "/dashboard/orders")} variant="line">
          {dictionary.dashboard.orders} · {orderCount}
        </Button>
      </div>
      <div className="mt-10">
        <DeleteAccount locale={isLocale(locale) ? locale : "ru"} />
      </div>
    </WorkspaceShell>
  );
}
