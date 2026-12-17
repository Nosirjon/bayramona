"use client";

import { use, useState } from "react";
import { plannerStore } from "@/modules/planner/store";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { formatPrice } from "@/shared/lib/format";
import { Button } from "@/shared/ui/primitives";
import { WorkspaceShell } from "@/shared/ui/workspace-shell";
import type { BudgetItem } from "@/domain/types";

export default function BudgetPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  const dictionary = getDictionary(isLocale(locale) ? locale : "ru");
  const [items, setItems] = useState(plannerStore.budget());
  const [title, setTitle] = useState("");
  const [planned, setPlanned] = useState(0);
  const spent = items.reduce((sum, item) => sum + item.actual, 0);
  const total = items.reduce((sum, item) => sum + item.planned, 0);

  function add() {
    if (!title) return;
    const item: BudgetItem = { id: `b-${Date.now()}`, title, category: "Другое", planned, actual: 0, status: "planned" };
    const next = [...items, item];
    plannerStore.saveBudget(next);
    setItems(next);
    setTitle("");
  }

  return (
    <WorkspaceShell locale={isLocale(locale) ? locale : "ru"} dictionary={dictionary} mode="client">
      <h1 className="font-display text-4xl">{dictionary.dashboard.budget}</h1>
      <p className="mt-2 text-ink-soft">
        {dictionary.dashboard.spent}: {formatPrice(spent, locale)} · {dictionary.dashboard.remaining}: {formatPrice(total - spent, locale)}
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <input value={title} onChange={(event) => setTitle(event.target.value)} className="flex-1 rounded-2xl border border-line px-4 py-3" />
        <input type="number" value={planned || ""} onChange={(event) => setPlanned(Number(event.target.value))} className="rounded-2xl border border-line px-4 py-3" />
        <Button onClick={add}>{dictionary.dashboard.add}</Button>
      </div>
      <div className="mt-6 overflow-hidden rounded-3xl bg-white ring-1 ring-line">
        {items.length === 0 ? <p className="px-5 py-4 text-sm text-ink-soft">{dictionary.dashboard.empty}</p> : null}
        {items.map((item) => (
          <div key={item.id} className="grid grid-cols-3 border-b border-line px-5 py-4 last:border-0">
            <span>{item.title}</span>
            <span className="text-ink-soft">{formatPrice(item.planned, locale)}</span>
            <span>{formatPrice(item.actual, locale)}</span>
          </div>
        ))}
      </div>
    </WorkspaceShell>
  );
}
