"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  Check,
  MapPin,
  PenLine,
  Search,
  Users,
  Wallet,
} from "lucide-react";
import { loadCategories, loadCities, loadEventTypes, loadServices } from "@/modules/catalog/catalog.api";
import { filterCatalog, getService, listCategories, listEventTypes } from "@/modules/catalog/catalog.repository";
import { eventTypeIcon } from "@/modules/catalog/event-type-icons";
import { cityLabel, cityValue, defaultCity, fallbackCities, readStoredCity, saveStoredCity } from "@/modules/catalog/city";
import { useAuth } from "@/modules/auth/auth-context";
import { isValidPhone } from "@/modules/auth/phone";
import { plannerStore } from "@/modules/planner/store";
import { createOrder } from "@/modules/workspace/orders.api";
import { constructorStore, defaultDraft } from "@/modules/workspace/store";
import type { CatalogCity, Category, ConstructorDraft, EventType, Service } from "@/domain/types";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { formatDate, formatPrice } from "@/shared/lib/format";
import { localizedPath } from "@/shared/lib/paths";
import { cn } from "@/shared/lib/cn";
import { Button, Container } from "@/shared/ui/primitives";
import { PhoneInput } from "@/shared/ui/phone-input";
import { ServiceCard } from "@/shared/ui/service-card";

const STEPS = ["step1", "step2", "step3", "step4"] as const;

const fieldClass =
  "mt-1.5 w-full rounded-2xl border border-line bg-[#fbf6ef] px-4 py-3 text-base text-ink outline-none transition placeholder:text-ink-soft/70 focus:border-brand/40 focus:ring-2 focus:ring-brand/15";

const cardClass = "rounded-[1.6rem] bg-white/85 p-6 shadow-[0_8px_28px_rgba(0,0,0,0.08)] ring-1 ring-white/80 sm:p-8";

function RequiredMark() {
  return (
    <span className="ml-0.5 font-medium text-red-600" aria-hidden>
      *
    </span>
  );
}

function tomorrow() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  return date.toISOString().slice(0, 10);
}

function isDayReady(draft: ConstructorDraft) {
  const named = draft.eventTypeId === "other" ? Boolean(draft.eventTitle.trim()) : Boolean(draft.eventTypeId);
  return Boolean(named && draft.eventDate && draft.location && draft.guestCount >= 5 && draft.budget > 0);
}

function isTeamReady(draft: ConstructorDraft) {
  return draft.serviceIds.length > 0 || draft.helpMe;
}

function acceptsOnlineBooking(service: Service) {
  return service.bookingMethod === "form" || service.bookingMethod === "both";
}

function orderPayloadFor(
  service: Service,
  draft: ConstructorDraft,
  notes: string,
  meta: { source: "constructor" | "help"; packageCode: string },
) {
  const payload: {
    name: string;
    phone: string;
    email?: string;
    date: string;
    time?: string;
    guests?: number;
    hours?: number;
    days?: number;
    quantity?: number;
    notes?: string;
    source: "constructor" | "help";
    package_code: string;
  } = {
    name: draft.contactName.trim(),
    phone: draft.contactPhone.trim(),
    email: draft.contactEmail.trim() || undefined,
    date: draft.eventDate,
    guests: draft.guestCount,
    notes,
    source: meta.source,
    package_code: meta.packageCode,
  };

  if (service.serviceType !== "custom") {
    payload.time = "16:00";
  }
  if (service.serviceType === "hourly") payload.hours = 6;
  if (service.serviceType === "daily") payload.days = 1;
  if (service.serviceType === "piece") payload.quantity = Math.max(1, service.minQuantity ?? 1);

  return payload;
}

export function EventConstructor({ locale: rawLocale }: { locale: string }) {
  const locale = isLocale(rawLocale) ? rawLocale : "ru";
  const dictionary = getDictionary(locale);
  const copy = dictionary.constructor;
  const { user, token } = useAuth();
  const [cities, setCities] = useState<CatalogCity[]>(fallbackCities);
  const [eventTypes, setEventTypes] = useState<EventType[]>(() => listEventTypes());
  const [categories, setCategories] = useState<Category[]>(() => listCategories());
  const [services, setServices] = useState<Service[]>([]);
  const [catalogReady, setCatalogReady] = useState(false);
  const [draft, setDraft] = useState<ConstructorDraft>(defaultDraft);
  const [farthest, setFarthest] = useState(1);
  const [query, setQuery] = useState("");
  const [cityFilter, setCityFilter] = useState("");
  const [categorySlug, setCategorySlug] = useState("");
  const [sort, setSort] = useState<"popular" | "price" | "name">("popular");
  const [hint, setHint] = useState("");
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<{ number: string; help: boolean; partial: boolean; count: number } | null>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  const minDate = useMemo(() => tomorrow(), []);

  useEffect(() => {
    const stored = constructorStore.get();
    const preferred = readStoredCity();
    if (!stored.eventDate && stored.serviceIds.length === 0 && preferred) {
      stored.location = preferred;
    }
    stored.location = stored.location || defaultCity;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate draft from client-only storage
    setDraft(stored);
    setFarthest(Math.min(4, Math.max(1, stored.step)));
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadServices(), loadCategories(), loadEventTypes(), loadCities()]).then(
      ([allServices, allCategories, allEventTypes, allCities]) => {
        if (cancelled) return;
        setServices(allServices.filter((item) => item.isActive && acceptsOnlineBooking(item)));
        setCategories(allCategories);
        setEventTypes(allEventTypes);
        if (allCities.length) setCities(allCities);
        setCatalogReady(true);
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!user) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- prefill contacts once the user is known
    setDraft((current) => {
      if (current.contactName && current.contactPhone) return current;
      const next = {
        ...current,
        contactName: current.contactName || user.name,
        contactPhone: current.contactPhone || user.phone,
        contactEmail: current.contactEmail || user.email,
      };
      constructorStore.save(next);
      return next;
    });
  }, [user]);

  useEffect(() => {
    if (!hint) return;
    const node = alertRef.current;
    if (!node) return;
    node.focus();
    node.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [hint]);

  const catalog = useMemo(
    () =>
      filterCatalog(
        services,
        {
          query,
          category: categorySlug || undefined,
          city: cityFilter || undefined,
          sort,
        },
        categories,
      ),
    [services, query, categorySlug, cityFilter, sort, categories],
  );
  const selected = useMemo(
    () => draft.serviceIds.map((id) => services.find((item) => item.id === id)).filter((item): item is Service => Boolean(item)),
    [draft.serviceIds, services],
  );
  const total = selected.reduce((sum, item) => sum + item.price, 0);
  const remaining = draft.budget - total;
  const overBudget = remaining < 0;
  const eventType = eventTypes.find((item) => item.id === draft.eventTypeId);
  const eventLabel = draft.eventTitle.trim() || eventType?.name[locale] || copy.chooseType;

  const categoryCounts = useMemo(() => {
    const all = filterCatalog(services, { query, city: cityFilter || undefined }, categories);
    const map = new Map<string, number>();
    for (const service of all) {
      map.set(service.categoryId, (map.get(service.categoryId) ?? 0) + 1);
    }
    return map;
  }, [services, query, cityFilter, categories]);

  const visibleCategories = categories.filter(
    (item) => (categoryCounts.get(item.id) ?? 0) > 0 || categorySlug === item.slug,
  );

  function categoryName(categoryId: string) {
    return categories.find((item) => item.id === categoryId || item.slug === categoryId)?.name[locale] ?? "";
  }

  useEffect(() => {
    if (!catalogReady) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- drop services that left the catalog
    setDraft((current) => {
      const serviceIds = current.serviceIds.filter((id) => services.some((item) => item.id === id));
      if (serviceIds.length === current.serviceIds.length) return current;
      const next = { ...current, serviceIds, helpMe: serviceIds.length === 0 || current.helpMe };
      constructorStore.save(next);
      return next;
    });
  }, [catalogReady, services]);

  function patch(next: Partial<ConstructorDraft>) {
    setDraft((current) => {
      const value = { ...current, ...next };
      constructorStore.save(value);
      return value;
    });
    setHint("");
    if (next.step !== undefined || next.serviceIds !== undefined) {
      setConfirmEmpty(false);
    }
  }

  function goTo(step: number) {
    if (step < 1 || step > 4 || step > farthest) return;
    patch({ step });
  }

  function advanceTo(step: number, extra: Partial<ConstructorDraft> = {}) {
    setFarthest((current) => Math.max(current, step));
    patch({ ...extra, step });
  }

  function goNext() {
    if (draft.step === 1 && !isDayReady(draft)) {
      setHint(draft.eventTypeId === "other" && !draft.eventTitle.trim() ? copy.needName : copy.needEvent);
      return;
    }
    if (draft.step === 2 && draft.serviceIds.length === 0) {
      setConfirmEmpty(true);
      setHint(copy.needServices);
      return;
    }
    advanceTo(Math.min(4, draft.step + 1));
  }

  function continueWithoutServices() {
    setConfirmEmpty(false);
    advanceTo(3, { helpMe: true });
  }

  function askHelp() {
    if (!isDayReady(draft)) {
      setHint(copy.needEvent);
      return;
    }
    setConfirmEmpty(false);
    setFarthest(4);
    patch({ helpMe: true, step: 4 });
  }

  function toggleService(id: string) {
    const serviceIds = draft.serviceIds.includes(id)
      ? draft.serviceIds.filter((item) => item !== id)
      : [...draft.serviceIds, id];
    patch({ serviceIds, helpMe: serviceIds.length === 0 });
  }

  async function submitPackage() {
    const helpOnly = draft.helpMe && selected.length === 0;
    if (!isDayReady(draft) || (!selected.length && !draft.helpMe) || !draft.contactName.trim() || !draft.contactPhone.trim()) return;
    if (!isValidPhone(draft.contactPhone)) {
      setHint(copy.errorPhone);
      return;
    }

    const stamp = Date.now();
    const number = `PK-${String(stamp).slice(-6)}`;
    const typeName = eventLabel;
    const helpService =
      services.find((item) => item.slug === "podbor-paketa" || item.id === "s17") ??
      getService("s17") ??
      getService("podbor-paketa");
    const toOrder = selected.length ? selected : helpService ? [helpService] : [];
    if (!toOrder.length) {
      setHint(copy.errorSubmit);
      return;
    }

    const notes = [
      typeName,
      `${copy.city}: ${draft.location}`,
      helpOnly ? copy.helpNote : "",
      `${copy.budget}: ${formatPrice(draft.budget, locale)}`,
      draft.notes.trim(),
    ]
      .filter(Boolean)
      .join("\n");

    setBusy(true);
    setHint("");

    const created: Service[] = [];
    let failures = 0;
    const source = helpOnly ? ("help" as const) : ("constructor" as const);
    for (const service of toOrder) {
      const result = await createOrder(
        service.slug,
        orderPayloadFor(service, draft, notes, { source, packageCode: number }),
        token,
        locale,
      );
      if (result.ok) created.push(service);
      else failures += 1;
    }

    if (!created.length) {
      setHint(copy.errorSubmit);
      setBusy(false);
      return;
    }

    plannerStore.addEvent({
      id: `e-${stamp}`,
      title: `${typeName} · ${formatDate(draft.eventDate, locale)}`,
      eventType: draft.eventTypeId,
      date: draft.eventDate,
      time: "16:00",
      location: draft.location,
      guestCount: draft.guestCount,
      budget: draft.budget,
      status: "planning",
    });
    plannerStore.addBudgetItems(
      helpOnly
        ? [
            {
              id: `b-${stamp}-package`,
              title: copy.helpRecap,
              category: copy.package,
              planned: draft.budget,
              actual: 0,
              status: "planned" as const,
            },
          ]
        : created.map((service) => ({
            id: `b-${stamp}-${service.id}`,
            title: service.title[locale],
            category: categoryName(service.categoryId),
            planned: service.price,
            actual: 0,
            status: "planned" as const,
          })),
    );

    constructorStore.clear();
    setSent({ number, help: helpOnly, partial: failures > 0, count: created.length });
    setBusy(false);
  }

  const leads = [copy.step1Lead, copy.step2Lead, copy.step3Lead, copy.step4Lead];

  if (sent) {
    return (
      <Container className="py-16 lg:py-24">
        <div className="mx-auto max-w-lg rounded-[1.6rem] bg-white/85 p-8 text-center shadow-[0_8px_28px_rgba(0,0,0,0.08)] ring-1 ring-white/80 sm:p-12">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-soft text-brand">
            <Check className="h-6 w-6" />
          </span>
          <p className="mt-5 text-xs uppercase tracking-[0.22em] text-gold">{copy.package}</p>
          <p className="mt-2 font-display text-3xl tabular-nums">{sent.number}</p>
          <h1 className="mt-4 font-display text-3xl leading-tight sm:text-4xl">{sent.help ? copy.successHelp : copy.success}</h1>
          <p className="mt-3 text-sm text-ink-soft">
            {sent.help ? copy.helpRecap : `${copy.selected}: ${sent.count}`}
          </p>
          {sent.partial ? <p className="mt-3 text-sm text-amber-800">{copy.partialSuccess}</p> : null}
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button href={localizedPath(locale, "/dashboard/orders")}>{copy.toOrders}</Button>
            <Button href={localizedPath(locale, "/dashboard/events")} variant="line">
              {dictionary.nav.dashboard}
            </Button>
          </div>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-8 lg:py-10">
      <p className="text-xs uppercase tracking-[0.28em] text-gold">{copy.title}</p>
      <h1 className="mt-3 max-w-2xl font-display text-4xl leading-tight sm:text-5xl">{copy.lead}</h1>

      <ol className="mt-8 grid grid-cols-4 gap-2 sm:gap-3">
        {STEPS.map((key, index) => {
          const step = index + 1;
          const active = draft.step === step;
          const done = farthest > step && (step === 1 ? isDayReady(draft) : step === 2 || step === 3 ? isTeamReady(draft) : false);
          const locked = step > farthest;
          return (
            <li key={key}>
              <button
                type="button"
                disabled={locked}
                onClick={() => goTo(step)}
                className={cn(
                  "flex w-full flex-col items-center gap-2 rounded-2xl px-2 py-3 text-center ring-1 transition sm:flex-row sm:px-3",
                  active && "bg-brand-soft ring-brand/25",
                  !active && !locked && "bg-white/80 ring-line hover:ring-brand/20",
                  locked && "cursor-not-allowed bg-white/50 ring-line/70 opacity-55",
                )}
              >
                <span
                  className={cn(
                    "grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-medium",
                    active || done ? "chip-on" : "bg-[#fbf6ef] text-ink-soft",
                  )}
                >
                  {done && !active ? <Check className="h-4 w-4" /> : step}
                </span>
                <span className="hidden text-sm sm:block">{copy[key]}</span>
                <span className="text-xs text-ink-soft sm:hidden">{copy[key]}</span>
              </button>
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-sm text-ink-soft">
        {copy.stepLabel} {draft.step} {copy.of} 4 · {leads[draft.step - 1]}
      </p>

      <div className="sticky top-[4.25rem] z-40 mt-6 flex items-center justify-between gap-3 rounded-2xl bg-white/90 px-3 py-2.5 shadow-[0_8px_28px_rgba(0,0,0,0.06)] ring-1 ring-white/80 backdrop-blur-xl">
        {draft.step > 1 ? (
          <Button variant="line" className="min-h-11 px-5 py-2.5" onClick={() => goTo(draft.step - 1)}>
            {copy.back}
          </Button>
        ) : (
          <span className="w-16 shrink-0 sm:w-24" />
        )}
        <div className="min-w-0 flex-1 text-center lg:hidden">
          {draft.step >= 2 ? (
            <p className="truncate text-xs text-ink-soft sm:text-sm">
              <span className="font-medium text-ink">
                {copy.selected}: {selected.length}
              </span>
              <span className="mx-1.5 text-line">·</span>
              <span className={overBudget ? "font-medium text-red-700" : undefined}>
                {copy.remaining}: {formatPrice(remaining, locale)}
              </span>
            </p>
          ) : draft.budget > 0 ? (
            <p className="truncate text-xs text-ink-soft sm:text-sm">
              {copy.budget}: {formatPrice(draft.budget, locale)}
            </p>
          ) : null}
        </div>
        {draft.step < 4 ? (
          <Button className="min-h-11 px-5 py-2.5" onClick={goNext}>
            {copy.next}
          </Button>
        ) : (
          <span className="w-16 shrink-0 sm:w-24" />
        )}
      </div>
      {hint ? (
        <div
          ref={alertRef}
          role="alert"
          tabIndex={-1}
          className="mt-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800 outline-none ring-1 ring-red-200/80"
        >
          {hint}
        </div>
      ) : null}
      {confirmEmpty && draft.step === 2 ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="constructor-confirm-empty-title"
          className="mt-3 rounded-[1.4rem] bg-brand-soft/90 px-5 py-4 ring-1 ring-brand/20"
        >
          <p id="constructor-confirm-empty-title" className="font-display text-xl">
            {copy.confirmEmptyTitle}
          </p>
          <p className="mt-2 text-sm text-ink-soft">{copy.confirmEmptyLead}</p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <Button className="min-h-11" onClick={continueWithoutServices}>
              {copy.confirmEmptyContinue}
            </Button>
            <Button variant="line" className="min-h-11" onClick={() => {
              setConfirmEmpty(false);
              setHint("");
            }}>
              {copy.confirmEmptyStay}
            </Button>
          </div>
        </div>
      ) : null}

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_320px] lg:items-start">
        <div>
          {draft.step === 1 ? (
            <div className="space-y-8">
              <section className={cardClass}>
                <h2 className="font-display text-2xl">
                  {copy.chooseType}
                  <RequiredMark />
                </h2>
                <div className="mt-5 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label={copy.chooseType}>
                  {eventTypes.map((type) => {
                    const Icon = eventTypeIcon(type.icon);
                    const active = draft.eventTypeId === type.id;
                    return (
                      <button
                        key={type.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => {
                          const presetNames = eventTypes.map((item) => item.name[locale]);
                          const custom = draft.eventTitle.trim() && !presetNames.includes(draft.eventTitle.trim());
                          patch({
                            eventTypeId: type.id,
                            eventTitle: custom ? draft.eventTitle : type.name[locale],
                          });
                        }}
                        className={cn(
                          "flex min-h-[4.5rem] cursor-pointer items-start gap-3 rounded-2xl p-4 text-left ring-1 transition",
                          active ? "bg-brand-soft ring-brand/30" : "bg-[#fbf6ef] ring-line hover:ring-brand/20",
                        )}
                      >
                        <span
                          aria-hidden
                          className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full", active ? "chip-on" : "bg-white text-brand")}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <span>
                          <span className="block font-display text-xl leading-tight">{type.name[locale]}</span>
                          <span className="mt-1 block text-sm text-ink-soft">{type.description[locale]}</span>
                        </span>
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    role="radio"
                    aria-checked={draft.eventTypeId === "other"}
                    onClick={() => {
                      const presetNames = eventTypes.map((item) => item.name[locale]);
                      const keep = draft.eventTitle.trim() && !presetNames.includes(draft.eventTitle.trim());
                      patch({ eventTypeId: "other", eventTitle: keep ? draft.eventTitle : "" });
                    }}
                    className={cn(
                      "flex min-h-[4.5rem] cursor-pointer items-start gap-3 rounded-2xl p-4 text-left ring-1 transition",
                      draft.eventTypeId === "other" ? "bg-brand-soft ring-brand/30" : "bg-[#fbf6ef] ring-line hover:ring-brand/20",
                    )}
                  >
                    <span
                      aria-hidden
                      className={cn(
                        "grid h-10 w-10 shrink-0 place-items-center rounded-full",
                        draft.eventTypeId === "other" ? "chip-on" : "bg-white text-brand",
                      )}
                    >
                      <PenLine className="h-4 w-4" />
                    </span>
                    <span>
                      <span className="block font-display text-xl leading-tight">{copy.otherType}</span>
                      <span className="mt-1 block text-sm text-ink-soft">{copy.otherTypeLead}</span>
                    </span>
                  </button>
                </div>
                <label className="mt-5 block text-sm">
                  {copy.eventName}
                  {draft.eventTypeId === "other" ? <RequiredMark /> : null}
                  <input
                    required={draft.eventTypeId === "other"}
                    value={draft.eventTitle}
                    onChange={(event) => patch({ eventTitle: event.target.value })}
                    placeholder={eventType?.name[locale] ?? copy.eventNamePlaceholder}
                    className={fieldClass}
                  />
                </label>
              </section>

              <section className={cardClass}>
                <h2 className="font-display text-2xl">{copy.details}</h2>
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm">
                    {copy.date}
                    <RequiredMark />
                    <input
                      required
                      type="date"
                      min={minDate}
                      value={draft.eventDate}
                      onChange={(event) => patch({ eventDate: event.target.value })}
                      className={fieldClass}
                    />
                  </label>
                  <label className="block text-sm">
                    {copy.city}
                    <RequiredMark />
                    <select
                      value={draft.location}
                      onChange={(event) => {
                        saveStoredCity(event.target.value);
                        patch({ location: event.target.value });
                      }}
                      className={fieldClass}
                    >
                      {cities.map((city) => (
                        <option key={city.slug} value={cityValue(city)}>
                          {cityLabel(city, locale)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm">
                    {copy.guests}
                    <RequiredMark />
                    <input
                      required
                      type="number"
                      inputMode="numeric"
                      min={5}
                      max={800}
                      value={draft.guestCount || ""}
                      onChange={(event) => patch({ guestCount: Number(event.target.value) })}
                      className={fieldClass}
                    />
                  </label>
                  <label className="block text-sm">
                    {copy.budget}
                    <RequiredMark />
                    <input
                      required
                      type="number"
                      inputMode="numeric"
                      min={1}
                      step={100000}
                      value={draft.budget || ""}
                      onChange={(event) => patch({ budget: Number(event.target.value) })}
                      className={fieldClass}
                    />
                    {draft.budget > 0 ? (
                      <span className="mt-1.5 block text-xs text-ink-soft">{formatPrice(draft.budget, locale)}</span>
                    ) : null}
                  </label>
                </div>
              </section>
            </div>
          ) : null}

          {draft.step === 2 ? (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 rounded-[1.4rem] bg-brand-soft/80 px-5 py-4 ring-1 ring-brand/15 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-display text-xl">{copy.helpTitle}</p>
                  <p className="mt-1 text-sm text-ink-soft">{copy.helpLead}</p>
                </div>
                <Button className="min-h-11 shrink-0" onClick={askHelp}>
                  {copy.helpAction}
                </Button>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <label className="relative min-w-0 flex-1">
                  <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder={dictionary.catalog.search}
                    className="w-full rounded-full border border-line bg-white/80 py-3 pl-11 pr-4 text-base outline-none focus:border-brand"
                  />
                </label>
                <label className="relative w-full sm:w-48">
                  <MapPin className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
                  <select
                    value={cityFilter}
                    onChange={(event) => setCityFilter(event.target.value)}
                    className="w-full appearance-none rounded-full border border-line bg-white/80 py-3 pl-11 pr-8 text-base outline-none focus:border-brand"
                  >
                    <option value="">{dictionary.catalog.allCities}</option>
                    {cities.map((city) => (
                      <option key={city.slug} value={cityValue(city)}>
                        {cityLabel(city, locale)}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm text-ink-soft">
                  {catalog.length} {dictionary.catalog.results} · {copy.selected}: {selected.length}
                </p>
                <div className="flex flex-wrap gap-2">
                  {(["popular", "price", "name"] as const).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSort(key)}
                      className={cn(
                        "min-h-11 cursor-pointer rounded-full px-3.5 py-2 text-sm",
                        sort === key ? "chip-on" : "bg-white/80 text-ink-soft ring-1 ring-line",
                      )}
                    >
                      {key === "popular"
                        ? dictionary.catalog.sortPopular
                        : key === "price"
                          ? dictionary.catalog.sortPrice
                          : dictionary.catalog.sortName}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setCategorySlug("")}
                  className={cn(
                    "min-h-11 cursor-pointer rounded-full px-3.5 py-2 text-sm",
                    !categorySlug ? "chip-on" : "bg-white/80 text-ink-soft ring-1 ring-line",
                  )}
                >
                  {dictionary.catalog.allCategories}
                </button>
                {visibleCategories.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => setCategorySlug(category.slug)}
                    className={cn(
                      "min-h-11 cursor-pointer rounded-full px-3.5 py-2 text-sm",
                      categorySlug === category.slug ? "chip-on" : "bg-white/80 text-ink-soft ring-1 ring-line",
                    )}
                  >
                    {category.name[locale]}
                    <span className="ml-1.5 tabular-nums text-xs opacity-70">{categoryCounts.get(category.id) ?? 0}</span>
                  </button>
                ))}
              </div>
              {catalogReady && catalog.length === 0 ? (
                <div className={cn(cardClass, "text-sm text-ink-soft")}>
                  {dictionary.catalog.empty}
                  <button
                    type="button"
                    className="mt-3 block min-h-11 text-ink underline"
                    onClick={() => {
                      setQuery("");
                      setCityFilter("");
                      setCategorySlug("");
                    }}
                  >
                    {dictionary.catalog.reset}
                  </button>
                </div>
              ) : !catalogReady ? (
                <div className={cn(cardClass, "text-sm text-ink-soft")} aria-live="polite">
                  {copy.loadingCatalog}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                  {catalog.map((service) => {
                    const active = draft.serviceIds.includes(service.id);
                    return (
                      <ServiceCard
                        key={service.id}
                        service={service}
                        locale={locale}
                        dictionary={dictionary}
                        variant="compact"
                        selected={active}
                        onToggle={() => toggleService(service.id)}
                        actionLabel={active ? copy.remove : copy.add}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          ) : null}

          {draft.step === 3 ? (
            <section className={cardClass}>
              {selected.length === 0 ? (
                <div>
                  <p className="font-display text-2xl">{copy.helpTitle}</p>
                  <p className="mt-2 text-sm text-ink-soft">{copy.emptyEstimate}</p>
                  <p className="mt-4 font-display text-3xl">{formatPrice(draft.budget, locale)}</p>
                  <Button className="mt-6" onClick={askHelp}>
                    {copy.helpAction}
                  </Button>
                </div>
              ) : (
                <ul className="space-y-3">
                  {selected.map((item) => {
                    return (
                      <li key={item.id} className="flex gap-3 border-b border-line py-3 last:border-0">
                        <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl">
                          <Image src={item.images[0] || "/logo.svg"} alt="" fill sizes="80px" className="object-cover" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <Link
                            href={localizedPath(locale, `/services/${item.slug}`)}
                            className="block truncate font-medium hover:text-brand"
                          >
                            {item.title[locale]}
                          </Link>
                          <p className="text-sm text-ink-soft">{item.vendorName}</p>
                          <p className="mt-1 text-sm">{formatPrice(item.price, locale)}</p>
                        </div>
                        <button type="button" onClick={() => toggleService(item.id)} className="self-start text-sm text-ink-soft hover:text-ink">
                          {copy.remove}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
              <div className="mt-6 flex items-end justify-between gap-4">
                <span className="font-display text-2xl">{copy.total}</span>
                <span className="font-display text-3xl">{formatPrice(total, locale)}</span>
              </div>
              <p className={cn("mt-2 text-sm", overBudget ? "text-red-700" : "text-ink-soft")}>
                {copy.remaining}: {formatPrice(remaining, locale)}
              </p>
              {overBudget ? <p className="mt-3 text-sm text-red-700">{copy.overBudget}</p> : null}
            </section>
          ) : null}

          {draft.step === 4 ? (
            <form
              className={cardClass}
              onSubmit={(event) => {
                event.preventDefault();
                if (!busy) void submitPackage();
              }}
            >
              <h2 className="font-display text-2xl">{copy.contact}</h2>
              {draft.helpMe && selected.length === 0 ? (
                <p className="mt-3 rounded-2xl bg-brand-soft px-4 py-3 text-sm text-ink">{copy.helpLead}</p>
              ) : null}
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className="block text-sm">
                  {dictionary.service.name}
                  <RequiredMark />
                  <input required value={draft.contactName} onChange={(event) => patch({ contactName: event.target.value })} className={fieldClass} />
                </label>
                <label className="block text-sm">
                  {dictionary.service.phone}
                  <RequiredMark />
                  <PhoneInput
                    required
                    value={draft.contactPhone}
                    onChange={(value) => patch({ contactPhone: value })}
                    className={fieldClass}
                  />
                </label>
                <label className="block text-sm sm:col-span-2">
                  {dictionary.service.email}
                  <input
                    type="email"
                    value={draft.contactEmail}
                    onChange={(event) => patch({ contactEmail: event.target.value })}
                    className={fieldClass}
                  />
                </label>
              </div>
              <label className="mt-4 block text-sm">
                {copy.notes}
                <textarea
                  value={draft.notes}
                  onChange={(event) => patch({ notes: event.target.value })}
                  placeholder={dictionary.service.notesPlaceholder}
                  className={cn(fieldClass, "min-h-28")}
                />
              </label>
              <p className="mt-4 text-sm text-ink-soft">{copy.notice}</p>
              <Button type="submit" className="mt-6 w-full" disabled={busy}>
                {busy ? copy.submitting : copy.submit}
              </Button>
            </form>
          ) : null}
        </div>

        <aside className={cn(cardClass, "h-fit lg:sticky lg:top-[9.5rem]")}>
          <p className="text-xs uppercase tracking-[0.2em] text-gold">{copy.recap}</p>
          <h2 className="mt-3 font-display text-2xl leading-tight">{eventLabel}</h2>
          <ul className="mt-5 space-y-2 text-sm text-ink-soft">
            <li className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-gold" />
              {draft.eventDate ? formatDate(draft.eventDate, locale) : copy.date}
            </li>
            <li className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-gold" />
              {draft.location || copy.city}
            </li>
            <li className="flex items-center gap-2">
              <Users className="h-4 w-4 text-gold" />
              {draft.guestCount || "—"} · {copy.guests.toLowerCase()}
            </li>
            <li className="flex items-center gap-2">
              <Wallet className="h-4 w-4 text-gold" />
              {draft.budget ? formatPrice(draft.budget, locale) : copy.budget}
            </li>
          </ul>
          <div className="mt-5 border-t border-line/80 pt-4">
            {draft.helpMe && selected.length === 0 ? (
              <>
                <p className="text-sm text-ink-soft">{copy.helpRecap}</p>
                <p className="mt-2 font-display text-3xl">{formatPrice(draft.budget, locale)}</p>
              </>
            ) : (
              <>
                <p className="text-sm text-ink-soft">
                  {copy.selected}: {selected.length}
                </p>
                <p className="mt-2 font-display text-3xl">{formatPrice(total, locale)}</p>
                <p className={cn("mt-1 text-sm", overBudget ? "text-red-700" : "text-ink-soft")}>
                  {copy.remaining}: {formatPrice(remaining, locale)}
                </p>
              </>
            )}
          </div>
          {selected.length > 0 ? (
            <ul className="mt-4 space-y-1.5 text-sm">
              {selected.slice(0, 6).map((item) => (
                <li key={item.id} className="flex justify-between gap-3">
                  <span className="truncate">{item.title[locale]}</span>
                  <span className="shrink-0 text-ink-soft">{formatPrice(item.price, locale)}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </aside>
      </div>
    </Container>
  );
}
