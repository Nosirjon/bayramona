"use client";

import { useEffect, useState } from "react";
import { loadCrmProfiles } from "@/modules/vendor-crm/api";
import type { CrmCalendarOrder, CrmProfile, CrmStage } from "@/modules/vendor-crm/types";
import { crmTexts } from "@/modules/vendor-crm/texts";
import type { Locale } from "@/shared/i18n/config";
import { getDictionary, type Dictionary } from "@/shared/i18n/dictionaries";
import { formatDate } from "@/shared/lib/format";

/*
 * CRM profiles in the vendor cabinet. The core (orders, calendar, money) is the same for
 * everyone; a profile only changes wording, the funnel stages and the request fields.
 * Until profiles arrive (or when the API has none) the cabinet falls back to plain statuses.
 */

type Loaded = { profiles: CrmProfile[]; vendor: { slug: string; name: string } | null };
let cache: { token: string; promise: Promise<Loaded> } | null = null;

function fetchProfiles(token: string) {
  if (!cache || cache.token !== token) {
    cache = { token, promise: loadCrmProfiles(token).then((result) => (result.ok ? { profiles: result.profiles, vendor: result.vendor } : { profiles: [], vendor: null })) };
  }
  return cache.promise;
}

export function useCrmProfiles(token: string | null | undefined): CrmProfile[] {
  return useCrmCabinet(token).profiles;
}

/** Profiles plus the vendor's own identity (its slug makes the public request link). */
export function useCrmCabinet(token: string | null | undefined): Loaded {
  const [loaded, setLoaded] = useState<Loaded>({ profiles: [], vendor: null });
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    fetchProfiles(token).then((items) => {
      if (!cancelled) setLoaded(items);
    });
    return () => {
      cancelled = true;
    };
  }, [token]);
  return loaded;
}

export function profileFor(profiles: CrmProfile[], code: string | null | undefined): CrmProfile | undefined {
  return profiles.find((item) => item.id === (code || "general")) ?? profiles.find((item) => item.id === "general");
}

/** The stage an order is on: its own, else the profile's first stage for its core status. */
export function stageOf(profile: CrmProfile | undefined, order: Pick<CrmCalendarOrder, "status" | "stage">): CrmStage | undefined {
  if (!profile) return undefined;
  return profile.stages.find((s) => s.code === order.stage) ?? profile.stages.find((s) => s.status === order.status);
}

/** Core status transitions the vendor may make; mirrors Order::allowedNextStatusesFor on the API. */
export const vendorNextStatuses: Record<string, string[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["in_progress", "completed", "cancelled"],
  in_progress: ["completed", "cancelled"],
};

/**
 * Stages the vendor can move an order to from where it is: later stages that stay in the same
 * core status, plus stages whose status is an allowed next step. Cancelling stays a separate action.
 */
export function nextStages(profile: CrmProfile, order: Pick<CrmCalendarOrder, "status" | "stage">): CrmStage[] {
  const current = stageOf(profile, order);
  const index = current ? profile.stages.indexOf(current) : -1;
  const allowed = vendorNextStatuses[order.status] ?? [];
  return profile.stages.filter((stage, i) => {
    if (stage.status === "cancelled" || stage === current) return false;
    if (stage.status === order.status) return i > index;
    return allowed.includes(stage.status);
  });
}

export function stageName(stage: CrmStage | undefined, locale: Locale) {
  return stage?.name[locale] || stage?.name.ru || stage?.code || "";
}

/** The profile's extra fields with their values on an order, ready to show. */
export function detailLines(profile: CrmProfile | undefined, order: Pick<CrmCalendarOrder, "details">, locale: Locale) {
  if (!profile) return [];
  const details = order.details ?? {};
  return profile.fields
    .filter((field) => details[field.key] !== undefined && details[field.key] !== "" && details[field.key] !== null)
    .map((field) => {
      const raw = details[field.key];
      let value = String(raw);
      if (field.type === "select") value = field.options?.find((o) => o.value === raw)?.label[locale] ?? value;
      if (field.type === "bool") value = raw ? "✓" : "—";
      if (field.type === "date" && typeof raw === "string") value = formatDate(raw, locale);
      return { key: field.key, label: field.label[locale] || field.label.ru, value };
    });
}

const changeLabels: Record<string, (dictionary: Dictionary, locale: Locale) => string> = {
  Этап: (dictionary) => dictionary.vendor.crmStage,
  Статус: (_, locale) => crmTexts(locale).status,
  Оплата: (dictionary) => dictionary.vendor.crmPayment,
};

/** The server writes the order's history in Russian ("Статус: Ожидает → В работе"); here it is put into the page's language. */
export function changeText(body: string, locale: Locale, dictionary: Dictionary, profile: CrmProfile | undefined) {
  if (locale === "ru") return body;
  const russian = Object.entries(getDictionary("ru").status) as Array<[keyof Dictionary["status"], string]>;
  return body
    .split("\n")
    .map((line) => {
      const [, name, from, to] = line.match(/^([А-Яа-я]+): (.+) → (.+)$/) ?? [];
      if (!name || !changeLabels[name]) return line;
      const word = (value: string) => {
        if (name === "Этап") return stageName(profile?.stages.find((stage) => stage.name.ru === value), locale) || value;
        const key = russian.find(([, label]) => label === value)?.[0];
        return key ? dictionary.status[key] : value;
      };
      return `${changeLabels[name](dictionary, locale)}: ${word(from)} → ${word(to)}`;
    })
    .join("\n");
}
