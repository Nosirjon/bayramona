"use client";

import { use, useState } from "react";
import { plannerStore } from "@/modules/planner/store";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { formatDate, formatPrice } from "@/shared/lib/format";
import { Button } from "@/shared/ui/primitives";
import { WorkspaceShell } from "@/shared/ui/workspace-shell";
import type { PlannerEvent } from "@/domain/types";

export default function EventsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  const dictionary = getDictionary(isLocale(locale) ? locale : "ru");
  const [items, setItems] = useState(plannerStore.events());
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");

  function add() {
    if (!title || !date) return;
    const event: PlannerEvent = {
      id: `e-${Date.now()}`,
      title,
      eventType: "wedding",
      date,
      time: "16:00",
      location: "Ташкент",
      guestCount: 100,
      budget: 100000000,
      status: "planning",
    };
    const next = [event, ...items];
    plannerStore.saveEvents(next);
    setItems(next);
    setTitle("");
    setDate("");
  }

  return (
    <WorkspaceShell locale={isLocale(locale) ? locale : "ru"} dictionary={dictionary} mode="client">
      <h1 className="font-display text-4xl">{dictionary.dashboard.events}</h1>
      <div className="mt-6 flex flex-col gap-3 rounded-3xl bg-white p-4 ring-1 ring-line sm:flex-row">
        <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder={dictionary.dashboard.createEvent} className="flex-1 rounded-2xl border border-line px-4 py-3" />
        <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="rounded-2xl border border-line px-4 py-3" />
        <Button onClick={add}>{dictionary.dashboard.add}</Button>
      </div>
      <div className="mt-6 space-y-3">
        {items.length === 0 ? <p className="text-sm text-ink-soft">{dictionary.dashboard.empty}</p> : null}
        {items.map((item) => (
          <article key={item.id} className="flex items-center justify-between rounded-3xl bg-white p-5 ring-1 ring-line">
            <div>
              <h3 className="font-display text-2xl">{item.title}</h3>
              <p className="text-sm text-ink-soft">
                {formatDate(item.date, locale)} · {item.location}
              </p>
            </div>
            <p className="text-sm">{formatPrice(item.budget, locale)}</p>
          </article>
        ))}
      </div>
    </WorkspaceShell>
  );
}
