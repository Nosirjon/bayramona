"use client";

import { CatalogImage } from "@/shared/ui/catalog-image";
import Link from "next/link";
import { use, useEffect, useMemo, useState } from "react";
import { notFound } from "next/navigation";
import { CalendarDays, Check, Clock, MapPin, Package, Users } from "lucide-react";
import { getCategory, getService, getVendor } from "@/modules/catalog/catalog.repository";
import { loadService } from "@/modules/catalog/catalog.api";
import { VendorContacts } from "@/modules/catalog/vendor-contacts";
import { useAuth } from "@/modules/auth/auth-context";
import { maskPhoneInput } from "@/modules/auth/phone";
import { createOrder } from "@/modules/workspace/orders.api";
import type { Service, ServiceType } from "@/domain/types";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { formatServicePrice } from "@/shared/lib/format";
import { localizedPath } from "@/shared/lib/paths";
import { cn } from "@/shared/lib/cn";
import { Button, Container } from "@/shared/ui/primitives";
import { PhoneInput } from "@/shared/ui/phone-input";

const typeKey: Record<ServiceType, "typeDaily" | "typeHourly" | "typePiece" | "typePerGuest" | "typeCustom"> = {
  daily: "typeDaily",
  hourly: "typeHourly",
  piece: "typePiece",
  per_guest: "typePerGuest",
  custom: "typeCustom",
};

const fieldClass =
  "mt-1.5 w-full rounded-2xl border border-line bg-[#fbf6ef] px-4 py-3 text-base text-ink outline-none transition placeholder:text-ink-soft/70 focus:border-brand/40 focus:ring-2 focus:ring-brand/15";

function RequiredMark() {
  return (
    <span className="ml-0.5 font-medium text-red-600" aria-hidden>
      *
    </span>
  );
}

function bookingFields(type: ServiceType) {
  return {
    time: type !== "custom",
    timeRequired: type === "per_guest" || type === "hourly" || type === "daily",
    guests: type === "per_guest" || type === "daily",
    guestsRequired: type === "per_guest",
    hours: type === "hourly",
    days: type === "daily",
    quantity: type === "piece",
  };
}

function notesHint(type: ServiceType, dictionary: ReturnType<typeof getDictionary>) {
  if (type === "piece") return dictionary.service.notesPiece;
  if (type === "hourly") return dictionary.service.notesHourly;
  if (type === "daily") return dictionary.service.notesDaily;
  if (type === "custom") return dictionary.service.notesCustom;
  return dictionary.service.notesPlaceholder;
}

function addDaysIso(days: number) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + Math.max(0, days));
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function weekdayIndex(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  const js = new Date(year, month - 1, day).getDay();
  return js === 0 ? 6 : js - 1;
}

const weekdayLabels: Record<string, string[]> = {
  ru: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
  uz: ["Du", "Se", "Ch", "Pa", "Ju", "Sh", "Ya"],
  en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
};

export default function BookingPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: rawLocale, slug } = use(params);
  const locale = isLocale(rawLocale) ? rawLocale : "ru";
  const dictionary = getDictionary(locale);
  const { user, token } = useAuth();
  const [service, setService] = useState<Service | null>(() => getService(slug) ?? null);
  const [vendor, setVendor] = useState(() => getVendor(getService(slug)?.vendorId ?? "") ?? null);
  const [loaded, setLoaded] = useState(false);
  const fields = bookingFields(service?.serviceType ?? "custom");
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    date: "",
    time: fields.timeRequired ? "16:00" : "",
    guests: fields.guestsRequired ? 100 : 0,
    hours: 6,
    days: 1,
    quantity: 1,
    notes: "",
  });

  useEffect(() => {
    let cancelled = false;
    loadService(slug).then((data) => {
      if (cancelled) return;
      if (data?.service) setService(data.service);
      if (data?.vendor) setVendor(data.vendor);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (!user) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- prefill form once the user is known
    setForm((current) => ({
      ...current,
      name: current.name || user.name,
      phone: current.phone || maskPhoneInput(user.phone),
      email: current.email || user.email,
    }));
  }, [user]);

  const vendorCard = vendor ?? (service ? getVendor(service.vendorId) : undefined);
  const category = service ? getCategory(service.categoryId) : undefined;
  const price = service ? formatServicePrice(service, locale, dictionary.catalog) : null;
  const minDate = useMemo(() => addDaysIso(service?.advanceBookingDays ?? 1), [service?.advanceBookingDays]);
  const allowedDays = service?.availableDays ?? [];
  const dayNames = weekdayLabels[locale] ?? weekdayLabels.ru;

  if (loaded && !service) notFound();
  if (!service) {
    return (
      <Container className="py-16">
        <p className="text-center text-ink-soft">…</p>
      </Container>
    );
  }

  function patch<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!service || busy) return;
    if (allowedDays.length > 0 && !allowedDays.includes(weekdayIndex(form.date))) {
      setError(dictionary.service.dateUnavailable);
      return;
    }
    setBusy(true);
    setError("");
    const extras = [
      fields.time && form.time ? `${dictionary.service.time}: ${form.time}` : "",
      fields.hours ? `${dictionary.service.hours}: ${form.hours}` : "",
      fields.days ? `${dictionary.service.days}: ${form.days}` : "",
      fields.quantity ? `${dictionary.service.quantity}: ${form.quantity}` : "",
      fields.guests && form.guests ? `${dictionary.service.guests}: ${form.guests}` : "",
    ].filter(Boolean);
    const result = await createOrder(
      service.slug,
      {
        name: form.name,
        phone: form.phone,
        email: form.email || undefined,
        date: form.date,
        time: fields.time && form.time ? form.time : undefined,
        guests: fields.guests ? form.guests : undefined,
        hours: fields.hours ? form.hours : undefined,
        days: fields.days ? form.days : undefined,
        quantity: fields.quantity ? form.quantity : undefined,
        notes: [...extras, form.notes].filter(Boolean).join("\n") || undefined,
      },
      token,
      locale,
    );
    setBusy(false);
    if (!result.ok) {
      setError(result.fields?.date?.[0] || result.fields?.time?.[0] || result.fields?.phone?.[0] || result.message);
      return;
    }
    setSent(result.order.number);
  }

  const serviceHref = localizedPath(locale, `/services/${service.slug}`);

  if (sent) {
    return (
      <Container className="py-16 lg:py-24">
        <div className="mx-auto max-w-lg rounded-[1.6rem] bg-white/85 p-8 text-center shadow-[0_8px_28px_rgba(0,0,0,0.08)] ring-1 ring-white/80 sm:p-12">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-soft text-brand">
            <Check className="h-6 w-6" />
          </span>
          <p className="mt-5 text-xs uppercase tracking-[0.22em] text-gold">{dictionary.service.order}</p>
          <p className="mt-2 font-display text-3xl tabular-nums">{sent}</p>
          <h1 className="mt-4 font-display text-3xl leading-tight sm:text-4xl">{dictionary.service.success}</h1>
          <p className="mt-3 text-sm text-ink-soft">{service.title[locale]}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button href={localizedPath(locale, "/dashboard/orders")}>{dictionary.service.toOrders}</Button>
            <Button href={serviceHref} variant="line">
              {dictionary.service.back}
            </Button>
          </div>
        </div>
      </Container>
    );
  }

  if (service.bookingMethod === "phone") {
    return (
      <Container className="py-8 lg:py-10">
        <nav className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
          <Link href={localizedPath(locale, "/services")} className="hover:text-ink">
            {dictionary.nav.services}
          </Link>
          <span>/</span>
          <Link href={serviceHref} className="hover:text-ink">
            {service.title[locale]}
          </Link>
          <span>/</span>
          <span className="text-ink">{dictionary.service.booking}</span>
        </nav>
        <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_380px] lg:items-start">
          <div className="rounded-[1.6rem] bg-white/85 p-6 shadow-[0_8px_28px_rgba(0,0,0,0.08)] ring-1 ring-white/80 sm:p-8">
            <p className="text-xs uppercase tracking-[0.2em] text-gold">{category?.name[locale]}</p>
            <h1 className="mt-2 font-display text-4xl leading-tight">{dictionary.service.call}</h1>
            <p className="mt-3 text-ink-soft">{dictionary.service.phoneOnly}</p>
            {vendorCard ? (
              <div className="mt-8 max-w-sm">
                <VendorContacts
                  vendor={vendorCard}
                  showPhoneLabel={dictionary.service.showPhone}
                  instagramLabel={dictionary.service.instagram}
                  telegramLabel={dictionary.service.telegram}
                />
              </div>
            ) : null}
            <Link href={serviceHref} className="mt-8 inline-block text-sm text-ink-soft hover:text-ink">
              ← {dictionary.service.back}
            </Link>
          </div>
          <aside className="h-fit rounded-[1.6rem] bg-white/85 p-6 shadow-[0_8px_28px_rgba(0,0,0,0.08)] ring-1 ring-white/80">
            <p className="text-xs uppercase tracking-[0.2em] text-gold">{dictionary.service.summary}</p>
            <div className="relative mt-4 h-40 overflow-hidden rounded-2xl">
              <CatalogImage src={service.images[0]} alt={service.title[locale]} sizes="380px" className="object-cover" />
            </div>
            <h2 className="mt-4 font-display text-2xl leading-tight">{service.title[locale]}</h2>
            <div className="mt-4">
              {price?.showFrom ? (
                <p className="text-xs uppercase tracking-widest text-ink-soft">{dictionary.catalog.from}</p>
              ) : null}
              <p className={cn("font-display text-3xl", price?.showFrom ? "mt-1" : undefined)}>{price?.amount}</p>
              {price?.note ? <p className="mt-1 text-sm text-ink-soft">{price.note}</p> : null}
            </div>
          </aside>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-8 lg:py-10">
      <nav className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
        <Link href={localizedPath(locale, "/services")} className="hover:text-ink">
          {dictionary.nav.services}
        </Link>
        <span>/</span>
        <Link href={serviceHref} className="hover:text-ink">
          {service.title[locale]}
        </Link>
        <span>/</span>
        <span className="text-ink">{dictionary.service.booking}</span>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_380px] lg:items-start">
        <form
          onSubmit={onSubmit}
          className="rounded-[1.6rem] bg-white/85 p-6 shadow-[0_8px_28px_rgba(0,0,0,0.08)] ring-1 ring-white/80 sm:p-8"
        >
          <p className="text-xs uppercase tracking-[0.2em] text-gold">{category?.name[locale]}</p>
          <h1 className="mt-2 font-display text-4xl leading-tight">{dictionary.service.booking}</h1>
          <p className="mt-2 text-ink-soft">{service.title[locale]}</p>
          {error ? (
            <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>
          ) : null}

          <section className="mt-8">
            <h2 className="font-display text-2xl">{dictionary.service.contact}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                {dictionary.service.name}
                <RequiredMark />
                <input required value={form.name} onChange={(event) => patch("name", event.target.value)} className={fieldClass} />
              </label>
              <label className="block text-sm">
                {dictionary.service.phone}
                <RequiredMark />
                <PhoneInput
                  required
                  value={form.phone}
                  onChange={(value) => patch("phone", value)}
                  className={fieldClass}
                />
              </label>
              <label className="block text-sm sm:col-span-2">
                {dictionary.service.email}
                <input
                  type="email"
                  value={form.email}
                  onChange={(event) => patch("email", event.target.value)}
                  className={fieldClass}
                />
              </label>
            </div>
          </section>

          <section className="mt-8">
            <h2 className="font-display text-2xl">{dictionary.service.event}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm">
                {dictionary.service.date}
                <RequiredMark />
                <input
                  required
                  type="date"
                  min={minDate}
                  value={form.date}
                  onChange={(event) => {
                    patch("date", event.target.value);
                    setError("");
                  }}
                  className={fieldClass}
                />
                {allowedDays.length > 0 && allowedDays.length < 7 ? (
                  <span className="mt-1 block text-xs text-ink-soft">
                    {dictionary.service.availableDays}: {allowedDays.map((day) => dayNames[day]).join(", ")}
                  </span>
                ) : null}
              </label>
              {fields.time ? (
                <label className="block text-sm">
                  {dictionary.service.time}
                  {fields.timeRequired ? <RequiredMark /> : null}
                  <input
                    required={fields.timeRequired}
                    type="time"
                    min={service.availableFrom || undefined}
                    max={service.availableTo || undefined}
                    value={form.time}
                    onChange={(event) => patch("time", event.target.value)}
                    className={fieldClass}
                  />
                </label>
              ) : null}
              {fields.guests ? (
                <label className="block text-sm">
                  {dictionary.service.guests}
                  {fields.guestsRequired ? <RequiredMark /> : null}
                  <input
                    required={fields.guestsRequired}
                    type="number"
                    min={fields.guestsRequired ? 10 : 0}
                    max={800}
                    value={form.guests || ""}
                    onChange={(event) => patch("guests", Number(event.target.value))}
                    className={fieldClass}
                  />
                </label>
              ) : null}
              {fields.hours ? (
                <label className="block text-sm">
                  {dictionary.service.hours}
                  <RequiredMark />
                  <input
                    required
                    type="number"
                    min={1}
                    max={24}
                    value={form.hours}
                    onChange={(event) => patch("hours", Number(event.target.value))}
                    className={fieldClass}
                  />
                </label>
              ) : null}
              {fields.days ? (
                <label className="block text-sm">
                  {dictionary.service.days}
                  <RequiredMark />
                  <input
                    required
                    type="number"
                    min={1}
                    max={14}
                    value={form.days}
                    onChange={(event) => patch("days", Number(event.target.value))}
                    className={fieldClass}
                  />
                </label>
              ) : null}
              {fields.quantity ? (
                <label className="block text-sm">
                  {dictionary.service.quantity}
                  <RequiredMark />
                  <input
                    required
                    type="number"
                    min={1}
                    max={500}
                    value={form.quantity}
                    onChange={(event) => patch("quantity", Number(event.target.value))}
                    className={fieldClass}
                  />
                </label>
              ) : null}
            </div>
          </section>

          <section className="mt-8">
            <h2 className="font-display text-2xl">{dictionary.service.notes}</h2>
            <textarea
              value={form.notes}
              onChange={(event) => patch("notes", event.target.value)}
              placeholder={notesHint(service.serviceType, dictionary)}
              className={cn(fieldClass, "mt-4 min-h-32")}
            />
          </section>

          <p className="mt-6 text-sm text-ink-soft">{dictionary.service.notice}</p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Link href={serviceHref} className="text-sm text-ink-soft hover:text-ink">
              ← {dictionary.service.back}
            </Link>
            <Button type="submit" disabled={busy}>
              {busy ? dictionary.service.sending : dictionary.service.submit}
            </Button>
          </div>
        </form>

        <aside className="h-fit rounded-[1.6rem] bg-white/85 p-6 shadow-[0_8px_28px_rgba(0,0,0,0.08)] ring-1 ring-white/80 lg:sticky lg:top-24">
          <p className="text-xs uppercase tracking-[0.2em] text-gold">{dictionary.service.summary}</p>
          <div className="relative mt-4 h-40 overflow-hidden rounded-2xl">
            <CatalogImage src={service.images[0]} alt={service.title[locale]} sizes="380px" className="object-cover" />
          </div>
          <h2 className="mt-4 font-display text-2xl leading-tight">{service.title[locale]}</h2>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-brand-soft px-3 py-1 text-ink">{dictionary.service[typeKey[service.serviceType]]}</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#fbf6ef] px-3 py-1 text-ink-soft">
              <MapPin className="h-3.5 w-3.5" />
              {service.city}
            </span>
          </div>
          <div className="mt-5 border-t border-line/80 pt-4">
            {price?.showFrom ? (
              <p className="text-xs uppercase tracking-widest text-ink-soft">{dictionary.catalog.from}</p>
            ) : null}
            <p className={cn("font-display text-3xl", price?.showFrom ? "mt-1" : undefined)}>{price?.amount}</p>
            {price?.note ? <p className="mt-1 text-sm text-ink-soft">{price.note}</p> : null}
          </div>
          <ul className="mt-5 space-y-2 text-sm text-ink-soft">
            {form.date ? (
              <li className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-gold" />
                {form.date}
                {fields.time && form.time ? ` · ${form.time}` : ""}
              </li>
            ) : (
              <li className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-gold" />
                {dictionary.service.date}
              </li>
            )}
            {fields.guests && form.guests ? (
              <li className="flex items-center gap-2">
                <Users className="h-4 w-4 text-gold" />
                {form.guests} {dictionary.service.guests.toLowerCase()}
              </li>
            ) : null}
            {fields.hours ? (
              <li className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-gold" />
                {form.hours} {dictionary.service.hours.toLowerCase()}
              </li>
            ) : null}
            {fields.days ? (
              <li className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-gold" />
                {form.days} {dictionary.service.days.toLowerCase()}
              </li>
            ) : null}
            {fields.quantity ? (
              <li className="flex items-center gap-2">
                <Package className="h-4 w-4 text-gold" />
                {form.quantity} {dictionary.service.quantity.toLowerCase()}
              </li>
            ) : null}
          </ul>
          {vendorCard ? (
            <Link
              href={localizedPath(locale, `/vendors/${vendorCard.slug}`)}
              className="mt-6 flex items-center gap-3 rounded-2xl bg-[#fbf6ef] p-3 ring-1 ring-line/70"
            >
              <div className="relative h-12 w-12 overflow-hidden rounded-full">
                <CatalogImage src={vendorCard.coverImage} alt="" sizes="48px" className="object-cover" objectPosition={vendorCard.coverFocus} />
              </div>
              <span className="min-w-0">
                <span className="block text-xs uppercase tracking-widest text-ink-soft">{dictionary.service.vendor}</span>
                <span className="block truncate font-medium text-ink">{vendorCard.name}</span>
              </span>
            </Link>
          ) : null}
          <p className="mt-4 text-xs leading-5 text-ink-soft">{dictionary.service.notice}</p>
        </aside>
      </div>
    </Container>
  );
}
