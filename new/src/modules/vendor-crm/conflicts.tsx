"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/shared/api/client";
import { cn } from "@/shared/lib/cn";
import type { Locale } from "@/shared/i18n/config";
import { crmTexts, fill } from "@/modules/vendor-crm/texts";
import { shortDate } from "@/modules/vendor-crm/pipeline-board";

type Clash = { id: number; client_name: string; event_date: string; event_time?: string | null; event_end_time?: string | null };
export type Conflicts = { blocked: boolean; hit: Clash[]; tight: Clash[]; near: Clash[]; capacity: number | null };

export type Slot = { date: string; time: string; endTime: string; serviceSlug?: string; orderId?: number };

export function timeRange(start?: string | null, end?: string | null) {
  if (!start) return "";
  return end ? `${start}–${end}` : start;
}

/** Amount typed by hand: "1 500 000", "1,5 млн", "500 тыс". Empty gives undefined, nonsense gives null. */
export function parseAmount(value: string): number | null | undefined {
  const text = value.toLowerCase().replace(/\s/g, "");
  if (!text) return undefined;
  const short = text.match(/^(\d+(?:[.,]\d+)?)(млн|mln|тыс|ming)/);
  if (short) return Math.round(parseFloat(short[1].replace(",", ".")) * (/^(млн|mln)$/.test(short[2]) ? 1e6 : 1e3));
  if (!/^\d[\d.,]*(сум|so‘m|so'm|söm|uzs)?$/.test(text)) return null;
  return Number(text.replace(/[.,]\d{1,2}(?=\D*$)/, "").replace(/\D/g, ""));
}

export async function loadConflicts(token: string, slot: Slot): Promise<Conflicts | null> {
  const query = new URLSearchParams({ date: slot.date });
  if (slot.time) query.set("time", slot.time);
  if (slot.time && slot.endTime) query.set("end_time", slot.endTime);
  if (slot.serviceSlug) query.set("service_slug", slot.serviceSlug);
  if (slot.orderId) query.set("order_id", String(slot.orderId));
  const result = await apiFetch<{ conflicts: Conflicts }>(`/vendor/crm/conflicts?${query}`, { token });
  return result.ok ? result.data.conflicts : null;
}

/** Something the vendor has to agree to before saving; orders that merely share the day are not. */
export function isBad(conflicts: Conflicts | null) {
  return Boolean(conflicts && (conflicts.blocked || conflicts.hit.length || conflicts.tight.length));
}

/** Looks up clashes while the form is being filled in. Pass null to switch it off. */
export function useConflicts(token: string | null | undefined, slot: Slot | null) {
  const key = slot && slot.date ? JSON.stringify(slot) : "";
  const [found, setFound] = useState<{ key: string; conflicts: Conflicts | null }>({ key: "", conflicts: null });
  useEffect(() => {
    if (!token || !key) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      loadConflicts(token, JSON.parse(key) as Slot).then((conflicts) => {
        if (!cancelled) setFound({ key, conflicts });
      });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [token, key]);
  return { key, conflicts: key && found.key === key ? found.conflicts : null };
}

export function ConflictNote({ conflicts, date, time, locale }: { conflicts: Conflicts | null; date: string; time: string; locale: Locale }) {
  const t = crmTexts(locale);
  if (!conflicts) return null;
  const names = (list: Clash[]) =>
    list
      .map((o) => `${o.client_name}, ${o.event_date !== date ? `${shortDate(o.event_date, locale)} ` : ""}${timeRange(o.event_time, o.event_end_time) || t.noTime}`)
      .join("; ");
  const { hit, tight, near, blocked, capacity } = conflicts;
  const text = hit.length
    ? `${capacity ? fill(t.hallFull, { n: capacity }) : time && hit[0].event_time ? t.hitTime : t.hitDay} ${names(hit)}`
    : blocked
      ? t.dayClosed
      : tight.length
        ? `${t.tight} ${names(tight)}`
        : near.length
          ? `${t.near} ${names(near)}. ${capacity ? fill(t.hallFree, { n: near.length, max: capacity }) : t.nearOk}`
          : "";
  if (!text) return null;
  return (
    <p role="alert" data-conflict={isBad(conflicts) ? "bad" : "info"} className={cn("rounded-xl px-3 py-2.5 text-[13px] font-semibold leading-snug", isBad(conflicts) ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-800")}>
      {text}
    </p>
  );
}
