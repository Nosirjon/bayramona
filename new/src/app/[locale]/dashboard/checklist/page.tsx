"use client";

import { use, useState } from "react";
import { plannerStore } from "@/modules/planner/store";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { Button } from "@/shared/ui/primitives";
import { WorkspaceShell } from "@/shared/ui/workspace-shell";
import type { ChecklistItem } from "@/domain/types";

export default function ChecklistPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  const dictionary = getDictionary(isLocale(locale) ? locale : "ru");
  const [items, setItems] = useState(plannerStore.checklist());
  const [title, setTitle] = useState("");

  function add() {
    if (!title) return;
    const item: ChecklistItem = {
      id: `t-${Date.now()}`,
      title,
      category: "Другое",
      dueDate: new Date().toISOString().slice(0, 10),
      done: false,
      priority: "medium",
    };
    const next = [item, ...items];
    plannerStore.saveChecklist(next);
    setItems(next);
    setTitle("");
  }

  function toggle(id: string) {
    const next = items.map((item) => (item.id === id ? { ...item, done: !item.done } : item));
    plannerStore.saveChecklist(next);
    setItems(next);
  }

  return (
    <WorkspaceShell locale={isLocale(locale) ? locale : "ru"} dictionary={dictionary} mode="client">
      <h1 className="font-display text-4xl">{dictionary.dashboard.checklist}</h1>
      <div className="mt-6 flex gap-3">
        <input value={title} onChange={(event) => setTitle(event.target.value)} className="flex-1 rounded-2xl border border-line px-4 py-3" />
        <Button onClick={add}>{dictionary.dashboard.add}</Button>
      </div>
      <div className="mt-6 space-y-2">
        {items.length === 0 ? <p className="text-sm text-ink-soft">{dictionary.dashboard.empty}</p> : null}
        {items.map((item) => (
          <label key={item.id} className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 ring-1 ring-line">
            <input type="checkbox" checked={item.done} onChange={() => toggle(item.id)} />
            <span className={item.done ? "text-ink-soft line-through" : ""}>{item.title}</span>
            <span className="ml-auto text-xs text-ink-soft">{item.category}</span>
          </label>
        ))}
      </div>
    </WorkspaceShell>
  );
}
