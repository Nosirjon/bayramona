"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/modules/auth/auth-context";
import { createCrmOrder } from "@/modules/vendor-crm/api";
import { profileFor, stageName, useCrmProfiles } from "@/modules/vendor-crm/profiles";
import { coreFieldsFor, ProfileFieldInput, type DetailValue } from "@/modules/vendor-crm/profile-fields";
import { ConflictNote, isBad, loadConflicts, parseAmount, useConflicts, type Conflicts, type Slot } from "@/modules/vendor-crm/conflicts";
import { CrmDialog } from "@/modules/vendor-crm/dialog";
import { crmTexts } from "@/modules/vendor-crm/texts";
import { listVendorServices } from "@/modules/workspace/vendor-services.api";
import type { Service } from "@/domain/types";
import type { Locale } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import { crmGhostBtn, crmGoldBtn, crmInput, crmLabel } from "@/modules/vendor-crm/crm-ui";

type Props = { locale: Locale; dictionary: Dictionary; defaultDate?: string; onCreated?: () => void };

/** Button that opens the new order dialog. */
export function CrmNewOrderButton({ label, ...props }: Props & { label?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className={crmGoldBtn} onClick={() => setOpen(true)}>
        {label ?? `+ ${crmTexts(props.locale).newOrder}`}
      </button>
      {open ? <CrmOrderDialog {...props} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

/**
 * Manual booking (phone, Instagram, walk-in). The form follows the CRM profile of the chosen
 * service: its built-in fields, its own request fields and its funnel stage. A clash with another
 * order is shown right away; the vendor can still save it with a second press.
 */
export function CrmOrderDialog({ locale, dictionary, defaultDate, onCreated, onClose }: Props & { onClose: () => void }) {
  const { token } = useAuth();
  const t = crmTexts(locale);
  const profiles = useCrmProfiles(token);
  const [services, setServices] = useState<Service[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [agreed, setAgreed] = useState("");
  const [checked, setChecked] = useState<{ key: string; conflicts: Conflicts | null }>({ key: "", conflicts: null });
  const [details, setDetails] = useState<Record<string, DetailValue>>({});
  const [form, setForm] = useState({
    service_slug: "",
    name: "",
    phone: "",
    date: defaultDate ?? "",
    time: "",
    end_time: "",
    days: "",
    guests: "",
    quantity: "1",
    notes: "",
    total_amount: "",
    amount_paid: "",
    stage: "",
    notify_sms: true,
  });
  const set = (patch: Partial<typeof form>) => setForm((current) => ({ ...current, ...patch }));

  useEffect(() => {
    if (!token) return;
    listVendorServices(token).then((result) => {
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setServices(result.services);
      setForm((current) => ({ ...current, service_slug: current.service_slug || result.services[0]?.slug || "" }));
    });
  }, [token]);

  const selected = services.find((item) => item.slug === form.service_slug);
  const profile = profileFor(profiles, selected?.crmProfile);
  const core = coreFieldsFor(profile, selected?.serviceType);
  const stages = (profile?.stages ?? []).filter((stage) => stage.status !== "cancelled");

  const slot: Slot = { date: form.date, time: form.time, endTime: form.end_time, serviceSlug: form.service_slug };
  const live = useConflicts(token, form.service_slug ? slot : null);
  const conflicts = live.conflicts ?? (checked.key === live.key ? checked.conflicts : null);
  const confirmed = agreed !== "" && agreed === live.key;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!token || busy) return;
    const total = parseAmount(form.total_amount);
    const paid = parseAmount(form.amount_paid);
    const problem =
      form.end_time && !form.time ? t.endNeedsStart : form.end_time && form.end_time === form.time ? t.sameTime : total === null || paid === null ? t.badAmount : "";
    setError(problem);
    if (problem || total === null || paid === null) return;

    setBusy(true);
    if (!confirmed) {
      // Checked again at the moment of saving: the note above may still be loading.
      const fresh = await loadConflicts(token, slot);
      if (isBad(fresh)) {
        setChecked({ key: live.key, conflicts: fresh });
        setAgreed(live.key);
        setBusy(false);
        return;
      }
    }
    const cleanDetails = Object.fromEntries(Object.entries(details).filter(([, v]) => v !== "" && v !== undefined));
    const result = await createCrmOrder(token, {
      service_slug: form.service_slug,
      name: form.name,
      phone: form.phone,
      date: form.date,
      time: form.time || undefined,
      end_time: form.end_time || undefined,
      days: core.has("days") && form.days ? Number(form.days) : undefined,
      guests: core.has("guests") && form.guests ? Number(form.guests) : undefined,
      quantity: core.has("quantity") && form.quantity ? Number(form.quantity) : undefined,
      notes: form.notes || undefined,
      total_amount: total,
      amount_paid: paid,
      status: "confirmed",
      stage: form.stage || undefined,
      details: profile && Object.keys(cleanDetails).length ? cleanDetails : undefined,
      notify_sms: form.notify_sms,
      force: true,
    });
    setBusy(false);
    if (!result.ok) {
      setError(result.fields ? Object.values(result.fields)[0]?.[0] || result.message : result.message);
      return;
    }
    onCreated?.();
    onClose();
  }

  const wide = `${crmLabel} col-span-2`;
  const half = `${crmLabel} col-span-2 sm:col-span-1`;
  return (
    <CrmDialog title={t.newOrder} closeLabel={t.cancel} onClose={onClose}>
      <form onSubmit={submit} className="grid grid-cols-2 gap-3">
        <label className={wide}>
          {t.client}
          <input name="client" required maxLength={160} value={form.name} onChange={(e) => set({ name: e.target.value })} className={crmInput} />
        </label>
        <label className={wide}>
          {dictionary.vendor.crmClientPhone}
          <input name="phone" type="tel" required placeholder="+998" value={form.phone} onChange={(e) => set({ phone: e.target.value })} className={crmInput} />
        </label>
        <label className={core.has("guests") ? crmLabel : wide}>
          {dictionary.vendor.crmEventDate}
          <input name="date" required type="date" value={form.date} onChange={(e) => set({ date: e.target.value })} className={crmInput} />
        </label>
        {core.has("guests") ? (
          <label className={crmLabel}>
            {t.guests}
            <input name="guests" type="number" min={0} value={form.guests} onChange={(e) => set({ guests: e.target.value })} className={crmInput} />
          </label>
        ) : null}
        <label className={crmLabel}>
          {t.start}
          <input name="from" type="time" value={form.time} onChange={(e) => set({ time: e.target.value })} className={crmInput} />
        </label>
        <label className={crmLabel}>
          {t.end}
          <input name="to" type="time" value={form.end_time} onChange={(e) => set({ end_time: e.target.value })} className={crmInput} />
        </label>
        <div className="col-span-2 empty:hidden">
          <ConflictNote conflicts={conflicts} date={form.date} time={form.time} locale={locale} />
        </div>
        <label className={wide}>
          {t.service}
          <select name="service" required value={form.service_slug} onChange={(e) => set({ service_slug: e.target.value, stage: "" })} className={crmInput}>
            {services.map((item) => (
              <option key={item.id} value={item.slug}>
                {item.title[locale] || item.title.ru}
              </option>
            ))}
          </select>
        </label>
        {core.has("days") ? (
          <label className={core.has("quantity") ? crmLabel : wide}>
            {t.days}
            <input type="number" min={1} max={30} value={form.days} onChange={(e) => set({ days: e.target.value })} className={crmInput} />
          </label>
        ) : null}
        {core.has("quantity") ? (
          <label className={core.has("days") ? crmLabel : wide}>
            {t.quantity}
            <input type="number" min={1} max={500} value={form.quantity} onChange={(e) => set({ quantity: e.target.value })} className={crmInput} />
          </label>
        ) : null}
        <label className={half}>
          {t.amount}
          <input name="amount" inputMode="decimal" value={form.total_amount} onChange={(e) => set({ total_amount: e.target.value })} className={crmInput} />
          <span className="mt-1 block text-xs font-normal text-ink-soft">{t.amountHint}</span>
        </label>
        <label className={half}>
          {t.paidNow}
          <input name="paid" inputMode="decimal" value={form.amount_paid} onChange={(e) => set({ amount_paid: e.target.value })} className={crmInput} />
        </label>
        {stages.length > 0 ? (
          <label className={wide}>
            {t.status}
            <select name="status" value={form.stage || (stages.find((s) => s.status === "confirmed") ?? stages[0]).code} onChange={(e) => set({ stage: e.target.value })} className={crmInput}>
              {stages.map((stage) => (
                <option key={stage.code} value={stage.code}>
                  {stageName(stage, locale)}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        {profile?.fields.map((field) => (
          <ProfileFieldInput key={field.key} field={field} value={details[field.key]} locale={locale} onChange={(v) => setDetails((c) => ({ ...c, [field.key]: v }))} inputClass={crmInput} labelClass={wide} />
        ))}
        <label className={wide}>
          {dictionary.vendor.crmNotes}
          <textarea name="note" value={form.notes} onChange={(e) => set({ notes: e.target.value })} rows={2} className={crmInput} />
        </label>
        <label className="col-span-2 flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={form.notify_sms} onChange={(e) => set({ notify_sms: e.target.checked })} className="rounded border-[#e7ddd2]" />
          {dictionary.vendor.crmNotifySms}
        </label>
        {error ? (
          <p role="alert" className="col-span-2 text-sm text-rose-700">
            {error}
          </p>
        ) : null}
        <div className="col-span-2 flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className={crmGhostBtn}>
            {t.cancel}
          </button>
          <button type="submit" disabled={busy || !form.service_slug} className={crmGoldBtn}>
            {confirmed && isBad(conflicts) ? t.saveAnyway : t.save}
          </button>
        </div>
      </form>
    </CrmDialog>
  );
}
