"use client";

import { use, useMemo } from "react";
import { listCategories, listVendors, catalogStats } from "@/modules/catalog/catalog.repository";
import { listUsers } from "@/modules/auth/session";
import { orderStore } from "@/modules/workspace/store";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { WorkspaceShell } from "@/shared/ui/workspace-shell";

export default function AdminPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  const dictionary = getDictionary(isLocale(locale) ? locale : "ru");
  const stats = catalogStats();
  const users = useMemo(() => listUsers(), []);
  const vendors = listVendors();
  const categories = listCategories();
  const orders = useMemo(() => orderStore.list(), []);

  return (
    <WorkspaceShell locale={isLocale(locale) ? locale : "ru"} dictionary={dictionary} mode="admin">
      <h1 className="font-display text-4xl">{dictionary.admin.title}</h1>
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {[
          [dictionary.stats.services, stats.services],
          [dictionary.admin.vendors, vendors.length],
          [dictionary.admin.users, users.length],
        ].map(([label, value]) => (
          <article key={String(label)} className="rounded-3xl bg-gradient-to-br from-white to-brand-soft/50 p-5 ring-1 ring-white/80 shadow-sm">
            <p className="text-xs uppercase tracking-widest text-ink-soft">{label}</p>
            <p className="mt-2 font-display text-4xl">{value}</p>
          </article>
        ))}
      </div>
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section className="rounded-3xl bg-gradient-to-br from-white to-brand-soft/50 p-5 ring-1 ring-white/80 shadow-sm">
          <h2 className="font-display text-2xl">{dictionary.admin.users}</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {users.map((user) => (
              <li key={user.id} className="flex justify-between">
                <span>{user.name}</span>
                <span className="text-ink-soft">{user.role}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-3xl bg-gradient-to-br from-white to-brand-soft/50 p-5 ring-1 ring-white/80 shadow-sm">
          <h2 className="font-display text-2xl">{dictionary.admin.categories}</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {categories.map((category) => (
              <li key={category.id}>{category.name[isLocale(locale) ? locale : "ru"]}</li>
            ))}
          </ul>
        </section>
      </div>
      <p className="mt-6 text-sm text-ink-soft">
        {dictionary.admin.orders}: {orders.length}
      </p>
    </WorkspaceShell>
  );
}
