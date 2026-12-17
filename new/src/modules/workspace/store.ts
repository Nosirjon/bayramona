import type { ConstructorDraft, Invitation, Order } from "@/domain/types";
import { demoInvitations } from "@/data/seed";

function read<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  const raw = localStorage.getItem(key);
  if (!raw) {
    localStorage.setItem(key, JSON.stringify(fallback));
    return fallback;
  }
  return JSON.parse(raw) as T;
}

function write<T>(key: string, value: T) {
  localStorage.setItem(key, JSON.stringify(value));
}

export const defaultDraft: ConstructorDraft = {
  step: 1,
  eventTypeId: "wedding",
  eventTitle: "",
  eventDate: "",
  location: "Ташкент",
  guestCount: 120,
  budget: 150000000,
  serviceIds: [],
  helpMe: false,
  notes: "",
  contactName: "",
  contactPhone: "",
  contactEmail: "",
};

export const constructorStore = {
  get: () => ({ ...defaultDraft, ...read("bayramona.constructor", defaultDraft) }),
  save: (draft: ConstructorDraft) => write("bayramona.constructor", draft),
  clear: () => write("bayramona.constructor", defaultDraft),
};

export const orderStore = {
  list: () => read<Order[]>("bayramona.orders", []),
  add: (order: Order) => {
    const items = orderStore.list();
    items.unshift(order);
    write("bayramona.orders", items);
    return order;
  },
  update: (id: string, patch: Partial<Order>) => {
    const items = orderStore.list().map((item) => (item.id === id ? { ...item, ...patch } : item));
    write("bayramona.orders", items);
  },
};

export const invitationStore = {
  list: (userId?: string) => {
    if (!userId) return [] as Invitation[];
    return read<Invitation[]>(`bayramona.invitations.v2.${userId}`, []);
  },
  save: (userId: string, items: Invitation[]) => write(`bayramona.invitations.v2.${userId}`, items),
  get: (slug: string, userId?: string) => {
    const mine = userId ? invitationStore.list(userId).find((item) => item.slug === slug) : undefined;
    if (mine) return mine;
    const demo = demoInvitations.find((item) => item.slug === slug);
    if (demo) return demo;
    if (typeof window === "undefined") return undefined;
    for (let index = 0; index < localStorage.length; index += 1) {
      const key = localStorage.key(index);
      if (!key?.startsWith("bayramona.invitations.v2.")) continue;
      try {
        const items = JSON.parse(localStorage.getItem(key) || "[]") as Invitation[];
        const match = items.find((item) => item.slug === slug);
        if (match) return match;
      } catch {
        /* ignore */
      }
    }
    return undefined;
  },
};
