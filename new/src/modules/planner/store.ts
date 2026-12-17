"use client";

import type { BudgetItem, ChecklistItem, Guest, PlannerEvent } from "@/domain/types";

/** v2 keys drop Madina demo seeds that lived under bayramona.events / guests / budget / checklist */
const KEYS = {
  events: "bayramona.events.v2",
  guests: "bayramona.guests.v2",
  budget: "bayramona.budget.v2",
  checklist: "bayramona.checklist.v2",
};

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

export const plannerStore = {
  events: () => read<PlannerEvent[]>(KEYS.events, []),
  saveEvents: (items: PlannerEvent[]) => write(KEYS.events, items),
  addEvent: (event: PlannerEvent) => {
    plannerStore.saveEvents([event, ...plannerStore.events()]);
    return event;
  },
  guests: () => read<Guest[]>(KEYS.guests, []),
  saveGuests: (items: Guest[]) => write(KEYS.guests, items),
  budget: () => read<BudgetItem[]>(KEYS.budget, []),
  saveBudget: (items: BudgetItem[]) => write(KEYS.budget, items),
  addBudgetItems: (items: BudgetItem[]) => {
    plannerStore.saveBudget([...items, ...plannerStore.budget()]);
  },
  checklist: () => read<ChecklistItem[]>(KEYS.checklist, []),
  saveChecklist: (items: ChecklistItem[]) => write(KEYS.checklist, items),
};
