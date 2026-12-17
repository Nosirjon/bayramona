"use client";

import { use, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/modules/auth/auth-context";
import { loadCrmClients } from "@/modules/vendor-crm/api";
import type { CrmClient } from "@/modules/vendor-crm/types";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { formatPrice } from "@/shared/lib/format";
import { WorkspaceShell } from "@/shared/ui/workspace-shell";

export default function VendorClientsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = use(params);
  const locale = isLocale(rawLocale) ? rawLocale : "ru";
  const dictionary = getDictionary(locale);
  const { token, ready } = useAuth();
  const [clients, setClients] = useState<CrmClient[]>([]);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!ready || !token) return;
    loadCrmClients(token).then((result) => {
      if (result.ok) setClients(result.clients);
    });
  }, [ready, token]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (client) =>
        client.name.toLowerCase().includes(q) ||
        client.phone.toLowerCase().includes(q) ||
        (client.email ?? "").toLowerCase().includes(q),
    );
  }, [clients, query]);

  return (
    <WorkspaceShell locale={locale} dictionary={dictionary} mode="vendor">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">{dictionary.vendor.crmClients}</h1>
          <p className="mt-1 text-sm text-ink-soft">{dictionary.vendor.crmClientsHint}</p>
        </div>
        <p className="text-sm tabular-nums text-ink-soft">
          {filtered.length} {dictionary.vendor.crmClientsCount}
        </p>
      </div>

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={dictionary.vendor.crmSearchClients}
        className="mb-4 w-full rounded-xl border border-[#e7ddd2] bg-white px-3 py-2 text-sm"
      />

      <div className="space-y-2">
        {filtered.length === 0 ? (
          <p className="rounded-2xl bg-white px-4 py-10 text-center text-sm text-ink-soft ring-1 ring-[#e7ddd2]">
            {dictionary.dashboard.empty}
          </p>
        ) : null}
        {filtered.map((client) => (
          <article key={client.phoneDigits} className="rounded-2xl bg-white px-4 py-3 ring-1 ring-[#e7ddd2]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-medium text-ink">{client.name}</p>
                <p className="mt-0.5 text-sm text-ink-soft">
                  <a href={`tel:${client.phone.replace(/\s+/g, "")}`} className="text-[#8c6a38] hover:underline">
                    {client.phone}
                  </a>
                  {client.email ? ` · ${client.email}` : ""}
                </p>
                <p className="mt-1 text-xs text-ink-soft">
                  {client.ordersCount} {dictionary.vendor.crmOrdersShort}
                  {client.activeOrders ? ` · ${client.activeOrders} ${dictionary.vendor.crmActiveShort}` : ""}
                  {client.lastEventDate ? ` · ${client.lastEventDate}` : ""}
                </p>
              </div>
              <div className="text-right text-sm">
                <p className="font-semibold tabular-nums text-ink">{formatPrice(client.totalPaid, locale)}</p>
                {client.totalDue > 0 ? (
                  <p className="mt-0.5 text-xs tabular-nums text-rose-700">
                    {dictionary.vendor.crmDue}: {formatPrice(client.totalDue, locale)}
                  </p>
                ) : (
                  <p className="mt-0.5 text-xs text-ink-soft">{dictionary.vendor.crmSettled}</p>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </WorkspaceShell>
  );
}
