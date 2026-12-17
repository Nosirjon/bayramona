"use client";

import { use, useState } from "react";
import { plannerStore } from "@/modules/planner/store";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { localizedPath } from "@/shared/lib/paths";
import { Button } from "@/shared/ui/primitives";
import { WorkspaceShell } from "@/shared/ui/workspace-shell";
import type { Guest, RsvpStatus } from "@/domain/types";

export default function GuestsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  const dictionary = getDictionary(isLocale(locale) ? locale : "ru");
  const [items, setItems] = useState(plannerStore.guests());
  const [name, setName] = useState("");
  const eventId = plannerStore.events()[0]?.id;

  function add() {
    if (!name || !eventId) return;
    const guest: Guest = {
      id: `g-${Date.now()}`,
      eventId,
      name,
      phone: "",
      group: "Гости",
      rsvp: "pending",
    };
    const next = [guest, ...items];
    plannerStore.saveGuests(next);
    setItems(next);
    setName("");
  }

  function setRsvp(id: string, rsvp: RsvpStatus) {
    const next = items.map((item) => (item.id === id ? { ...item, rsvp } : item));
    plannerStore.saveGuests(next);
    setItems(next);
  }

  return (
    <WorkspaceShell locale={isLocale(locale) ? locale : "ru"} dictionary={dictionary} mode="client">
      <h1 className="font-display text-4xl">{dictionary.dashboard.guests}</h1>
      {!eventId ? (
        <p className="mt-6 text-sm text-ink-soft">
          {dictionary.dashboard.empty}{" "}
          <a href={localizedPath(locale, "/dashboard/events")} className="text-ink underline-offset-2 hover:underline">
            {dictionary.dashboard.events}
          </a>
        </p>
      ) : (
        <div className="mt-6 flex gap-3">
          <input value={name} onChange={(event) => setName(event.target.value)} className="flex-1 rounded-2xl border border-line px-4 py-3" />
          <Button onClick={add}>{dictionary.dashboard.add}</Button>
        </div>
      )}
      <div className="mt-6 space-y-2">
        {items.length === 0 ? <p className="text-sm text-ink-soft">{dictionary.dashboard.empty}</p> : null}
        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 ring-1 ring-line">
            <div>
              <p className="font-medium">{item.name}</p>
              <p className="text-xs text-ink-soft">{item.group}</p>
            </div>
            <select value={item.rsvp} onChange={(event) => setRsvp(item.id, event.target.value as RsvpStatus)} className="rounded-full border border-line px-3 py-1 text-sm">
              <option value="pending">{dictionary.status.pending}</option>
              <option value="yes">{dictionary.status.yes}</option>
              <option value="no">{dictionary.status.no}</option>
              <option value="maybe">{dictionary.status.maybe}</option>
            </select>
          </div>
        ))}
      </div>
    </WorkspaceShell>
  );
}
