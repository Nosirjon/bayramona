"use client";

import { use, useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { loadLeadForm, submitLead, type LeadForm } from "@/modules/vendor-crm/api";
import { profileFor } from "@/modules/vendor-crm/profiles";
import { coreFieldsFor, ProfileFieldInput, type DetailValue } from "@/modules/vendor-crm/profile-fields";
import { maskPhoneInput } from "@/modules/auth/phone";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { cn } from "@/shared/lib/cn";

const input = "mt-1.5 w-full rounded-2xl border border-line bg-[#fbf6ef] px-4 py-3 text-base text-ink outline-none transition placeholder:text-ink-soft/70 focus:border-brand/40 focus:ring-2 focus:ring-brand/15";
const label = "block text-sm font-medium text-ink";

/**
 * The vendor's public request page (bayramona.uz/{locale}/b/{vendor}). Shared from Instagram,
 * Telegram or a business card; what the client fills in follows the service's CRM profile and
 * lands on the vendor's board as a new lead. No account, no catalogue, just the form.
 */
export default function VendorLeadPage({ params }: { params: Promise<{ locale: string; vendor: string }> }) {
  const { locale: rawLocale, vendor: vendorSlug } = use(params);
  const locale = isLocale(rawLocale) ? rawLocale : "ru";
  const dictionary = getDictionary(locale);
  const copy = dictionary.vendor;
  const [form, setForm] = useState<LeadForm | null>(null);
  const [missing, setMissing] = useState(false);
  const [serviceSlug, setServiceSlug] = useState("");
  const [fields, setFields] = useState({ name: "", phone: "+998", date: "", time: "", guests: "", hours: "", days: "", quantity: "1", notes: "" });
  const [details, setDetails] = useState<Record<string, DetailValue>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadLeadForm(vendorSlug, locale).then((result) => {
      if (cancelled) return;
      if (!result.ok || result.form.services.length === 0) {
        setMissing(true);
        return;
      }
      setForm(result.form);
      setServiceSlug(result.form.services[0].slug);
    });
    return () => {
      cancelled = true;
    };
  }, [vendorSlug, locale]);

  const service = form?.services.find((s) => s.slug === serviceSlug);
  const profile = form ? profileFor(form.profiles, service?.crmProfile) : undefined;
  const core = coreFieldsFor(profile, service?.serviceType);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!form || busy) return;
    setBusy(true);
    setError("");
    const clean = Object.fromEntries(Object.entries(details).filter(([, v]) => v !== "" && v !== undefined));
    const result = await submitLead(
      form.vendor.slug,
      {
        service_slug: serviceSlug,
        name: fields.name,
        phone: fields.phone,
        date: fields.date,
        time: core.has("time") && fields.time ? fields.time : undefined,
        guests: core.has("guests") && fields.guests ? Number(fields.guests) : undefined,
        hours: core.has("hours") && fields.hours ? Number(fields.hours) : undefined,
        days: core.has("days") && fields.days ? Number(fields.days) : undefined,
        quantity: core.has("quantity") && fields.quantity ? Number(fields.quantity) : undefined,
        notes: fields.notes || undefined,
        details: Object.keys(clean).length ? clean : undefined,
      },
      locale,
    );
    setBusy(false);
    if (!result.ok) {
      setError(result.fields ? Object.values(result.fields)[0]?.[0] || result.message : result.message);
      return;
    }
    setDone(result.number);
  }

  const shell = (children: React.ReactNode) => (
    <main className="min-h-[100svh] bg-[#f6f1ea] px-4 py-8 sm:py-14">
      <div className="mx-auto w-full max-w-lg">{children}</div>
      <p className="mx-auto mt-8 max-w-lg text-center text-xs text-ink-soft">{copy.leadPowered}</p>
    </main>
  );

  if (missing) {
    return shell(<p className="rounded-3xl bg-white px-6 py-12 text-center text-sm text-ink-soft ring-1 ring-line">{copy.leadNotFound}</p>);
  }
  if (!form) {
    return shell(<p className="rounded-3xl bg-white px-6 py-12 text-center text-sm text-ink-soft ring-1 ring-line">{dictionary.invitations.loading}</p>);
  }
  if (done) {
    return shell(
      <div className="rounded-3xl bg-white px-6 py-12 text-center ring-1 ring-line">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" aria-hidden />
        <h1 className="mt-4 font-display text-3xl text-ink">{copy.leadDone}</h1>
        <p className="mt-2 text-sm text-ink-soft">{copy.leadDoneHint.replace("{number}", done)}</p>
        <button
          type="button"
          onClick={() => {
            setDone(null);
            setFields((f) => ({ ...f, name: "", phone: "+998", date: "", time: "", notes: "" }));
            setDetails({});
          }}
          className="mt-6 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-ink ring-1 ring-line hover:bg-[#faf7f3]"
        >
          {copy.leadAgain}
        </button>
      </div>,
    );
  }

  return shell(
    <form onSubmit={submit} className="overflow-hidden rounded-3xl bg-white ring-1 ring-line">
      <div className="relative bg-[#1c1614] px-6 py-6 text-white">
        {form.vendor.coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element -- remote cover from the vendor's own storage
          <img src={form.vendor.coverImage} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
        ) : null}
        <div className="relative">
          <p className="text-xs uppercase tracking-[0.22em] text-white/70">{copy.leadTitle}</p>
          <h1 className="mt-1 font-display text-3xl">{form.vendor.name}</h1>
          {form.vendor.city ? <p className="mt-1 text-sm text-white/70">{form.vendor.city}</p> : null}
        </div>
      </div>

      <div className="space-y-4 px-6 py-6">
        <p className="text-sm text-ink-soft">{copy.leadIntro}</p>

        {form.services.length > 1 ? (
          <label className={label}>
            {copy.leadService}
            <select value={serviceSlug} onChange={(e) => setServiceSlug(e.target.value)} className={input}>
              {form.services.map((s) => (
                <option key={s.slug} value={s.slug}>
                  {s.title[locale]}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <p className="rounded-2xl bg-[#fbf6ef] px-4 py-3 text-sm text-ink">{service?.title[locale]}</p>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <label className={label}>
            {copy.crmEventDate}
            <input required type="date" min={new Date().toISOString().slice(0, 10)} value={fields.date} onChange={(e) => setFields({ ...fields, date: e.target.value })} className={input} />
          </label>
          {core.has("time") ? (
            <label className={label}>
              {copy.crmEventTime}
              <input type="time" value={fields.time} onChange={(e) => setFields({ ...fields, time: e.target.value })} className={input} />
            </label>
          ) : null}
          {core.has("guests") ? (
            <label className={label}>
              {copy.leadGuests}
              <input type="number" min={1} value={fields.guests} onChange={(e) => setFields({ ...fields, guests: e.target.value })} className={input} />
            </label>
          ) : null}
          {core.has("hours") ? (
            <label className={label}>
              {copy.crmDuration} ({copy.crmHoursShort})
              <input type="number" min={1} max={24} value={fields.hours} onChange={(e) => setFields({ ...fields, hours: e.target.value })} className={input} />
            </label>
          ) : null}
          {core.has("days") ? (
            <label className={label}>
              {copy.crmDaysShort}
              <input type="number" min={1} max={30} value={fields.days} onChange={(e) => setFields({ ...fields, days: e.target.value })} className={input} />
            </label>
          ) : null}
          {core.has("quantity") ? (
            <label className={label}>
              {copy.crmQtyShort}
              <input type="number" min={1} value={fields.quantity} onChange={(e) => setFields({ ...fields, quantity: e.target.value })} className={input} />
            </label>
          ) : null}
          {profile?.fields.map((field) => (
            <ProfileFieldInput
              key={field.key}
              field={field}
              value={details[field.key]}
              locale={locale}
              onChange={(v) => setDetails((c) => ({ ...c, [field.key]: v }))}
              inputClass={input}
              labelClass={label}
              wide="sm:col-span-2"
            />
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className={label}>
            {copy.leadName}
            <input required value={fields.name} onChange={(e) => setFields({ ...fields, name: e.target.value })} className={input} />
          </label>
          <label className={label}>
            {copy.crmClientPhone}
            <input required inputMode="tel" value={fields.phone} onChange={(e) => setFields({ ...fields, phone: maskPhoneInput(e.target.value) })} className={input} />
          </label>
        </div>
        <label className={label}>
          {copy.crmNotes}
          <textarea rows={3} value={fields.notes} onChange={(e) => setFields({ ...fields, notes: e.target.value })} className={input} />
        </label>

        {error ? <p className="text-sm text-rose-700">{error}</p> : null}
        <button type="submit" disabled={busy} className={cn("w-full rounded-full bg-brand-grad px-6 py-3.5 text-base font-medium text-white shadow-glow transition hover:brightness-105 disabled:opacity-50")}>
          {copy.leadSend}
        </button>
      </div>
    </form>,
  );
}
