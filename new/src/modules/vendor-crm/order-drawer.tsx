"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import type { Locale } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import type { Order } from "@/domain/types";
import { formatDate, formatPrice, localDate } from "@/shared/lib/format";
import { cn } from "@/shared/lib/cn";
import { loadCrmOrder, updateCrmOrderStage, type CrmComment } from "@/modules/vendor-crm/api";
import { updateOrder } from "@/modules/workspace/orders.api";
import type { CrmProfile, CrmProfileField } from "@/modules/vendor-crm/types";
import { crmDangerBtn, crmGhostBtn, crmPrimaryBtn, crmStatusBar, crmStatusTone } from "@/modules/vendor-crm/crm-ui";
import { ConflictNote, isBad, loadConflicts, parseAmount, timeRange, useConflicts, type Conflicts, type Slot } from "@/modules/vendor-crm/conflicts";
import { crmTexts } from "@/modules/vendor-crm/texts";
import { changeText, nextStages, stageName, stageOf, vendorNextStatuses } from "@/modules/vendor-crm/profiles";

const input = "mt-1 w-full rounded-xl border border-[#e7ddd2] bg-white px-3 py-2 text-sm text-ink";
const label = "text-xs text-ink-soft";

type DetailValue = string | number | boolean;

function timeAgo(iso: string | null | undefined, locale: Locale) {
  if (!iso) return "";
  const date = new Date(iso);
  return `${localDate(date, locale, { day: "numeric", month: "short" })} ${date.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}`;
}

/**
 * The order itself, opened from the board or the list: the funnel as a stepper, client contacts,
 * the event, the profile's own fields (editable), money, notes and the timeline.
 * Everything saves through the same order API the cards use, so the board stays in sync.
 */
export function CrmOrderDrawer({
  locale,
  dictionary,
  token,
  orderId,
  profile,
  onClose,
  onChanged,
}: {
  locale: Locale;
  dictionary: Dictionary;
  token: string;
  orderId: number | null;
  profile?: CrmProfile;
  onClose: () => void;
  onChanged: (order: Order) => void;
}) {
  const [order, setOrder] = useState<Order | null>(null);
  const [comments, setComments] = useState<CrmComment[]>([]);
  const [details, setDetails] = useState<Record<string, DetailValue>>({});
  const [event, setEvent] = useState({ date: "", time: "", end: "", guests: "", total: "" });
  const [agreed, setAgreed] = useState("");
  const [checked, setChecked] = useState<{ key: string; conflicts: Conflicts | null }>({ key: "", conflicts: null });
  const [payAmount, setPayAmount] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const t = crmTexts(locale);

  // Clashes matter only while the date or time differs from what is already saved.
  const moved = Boolean(order && (event.date !== order.eventDate || event.time !== (order.eventTime ?? "") || event.end !== (order.eventEndTime ?? "")));
  const slot: Slot | null = editing && moved && order ? { date: event.date, time: event.time, endTime: event.end, orderId: Number(order.id) } : null;
  const live = useConflicts(token, slot);
  const conflicts = live.conflicts ?? (live.key && checked.key === live.key ? checked.conflicts : null);
  const confirmed = agreed !== "" && agreed === live.key;

  useEffect(() => {
    if (!orderId) return;
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset the panel for the newly opened order before its data arrives
    setOrder(null);
    setError("");
    setEditing(false);
    loadCrmOrder(token, orderId).then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setOrder(result.order);
      setComments(result.comments);
      setDetails({ ...(result.order.details ?? {}) });
      setEvent({ date: result.order.eventDate, time: result.order.eventTime ?? "", end: result.order.eventEndTime ?? "", guests: String(result.order.guestCount || ""), total: String(result.order.totalAmount) });
      setPayAmount("");
      setNote("");
    });
    return () => {
      cancelled = true;
    };
  }, [orderId, token]);

  useEffect(() => {
    if (!orderId) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [orderId, onClose]);

  if (!orderId) return null;

  async function refresh(updated: Order) {
    setOrder(updated);
    onChanged(updated);
    const result = await loadCrmOrder(token, updated.id ? Number(updated.id) : orderId!);
    if (result.ok) setComments(result.comments);
  }

  async function run(action: () => Promise<{ ok: true; order: Order } | { ok: false; message: string }>) {
    if (busy) return;
    setBusy(true);
    setError("");
    const result = await action();
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    await refresh(result.order);
  }

  async function saveEvent() {
    if (!order || busy) return;
    const total = parseAmount(event.total);
    const problem = event.end && !event.time ? t.endNeedsStart : event.end && event.end === event.time ? t.sameTime : total === null ? t.badAmount : "";
    setError(problem);
    if (problem || total === null) return;
    if (slot && !confirmed) {
      setBusy(true);
      const fresh = await loadConflicts(token, slot);
      setBusy(false);
      if (isBad(fresh)) {
        setChecked({ key: live.key, conflicts: fresh });
        setAgreed(live.key);
        return;
      }
    }
    await run(async () => {
      const r = await updateOrder(
        order.id,
        {
          ...(moved ? { event_date: event.date || undefined, event_time: event.time || null, event_end_time: event.end || null, force: true } : {}),
          guest_count: event.guests === "" ? undefined : Number(event.guests),
          total_amount: total,
        },
        token,
      );
      if (r.ok) setEditing(false);
      return r;
    });
  }

  const stage = order && profile ? stageOf(profile, order) : undefined;
  const steps = order && profile ? nextStages(profile, order) : [];
  const canCancel = order ? (vendorNextStatuses[order.status] ?? []).includes("cancelled") : false;
  const paid = order?.amountPaid ?? 0;
  const due = order ? Math.max(0, order.totalAmount - paid) : 0;
  const dirtyDetails = order ? JSON.stringify(details) !== JSON.stringify(order.details ?? {}) : false;

  function fieldInput(field: CrmProfileField) {
    const value = details[field.key];
    const text = field.label[locale] || field.label.ru;
    const set = (v: DetailValue) => setDetails((c) => ({ ...c, [field.key]: v }));
    if (field.type === "bool") {
      return (
        <label key={field.key} className="flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={Boolean(value)} onChange={(e) => set(e.target.checked)} className="rounded border-[#e7ddd2]" />
          {text}
        </label>
      );
    }
    if (field.type === "select") {
      return (
        <label key={field.key} className={label}>
          {text}
          <select value={String(value ?? "")} onChange={(e) => set(e.target.value)} className={input}>
            <option value="">—</option>
            {(field.options ?? []).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label[locale] || o.label.ru}
              </option>
            ))}
          </select>
        </label>
      );
    }
    if (field.type === "textarea") {
      return (
        <label key={field.key} className={cn(label, "sm:col-span-2")}>
          {text}
          <textarea rows={2} value={String(value ?? "")} onChange={(e) => set(e.target.value)} className={input} />
        </label>
      );
    }
    return (
      <label key={field.key} className={label}>
        {text}
        <input
          type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
          value={String(value ?? "")}
          onChange={(e) => set(field.type === "number" ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value)}
          className={input}
        />
      </label>
    );
  }

  return (
    <div className="fixed inset-0 z-[70] flex justify-end bg-black/30 backdrop-blur-[2px]" onClick={onClose}>
      <aside
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-[30rem] flex-col overflow-hidden bg-[#fbf8f4] shadow-2xl"
        role="dialog"
        aria-modal="true"
      >
        {!order ? (
          <div className="flex flex-1 items-center justify-center text-sm text-ink-soft">{error || dictionary.invitations.loading}</div>
        ) : (
          <>
            <header className="flex items-start justify-between gap-3 border-b border-[#eadfd2] bg-white px-5 py-4">
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-[0.16em] text-[#a08155]">
                  {profile ? profile.noun[locale] : dictionary.vendor.orders} · {order.number}
                </p>
                <h2 className="mt-1 truncate text-lg font-semibold text-ink">{order.clientName}</h2>
                <p className="text-sm text-ink-soft">{order.serviceTitle?.[locale]}</p>
              </div>
              <button type="button" onClick={onClose} aria-label={dictionary.vendor.crmClose} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f3ece3] text-ink hover:bg-[#eadfd2]">
                <X className="h-4 w-4" aria-hidden />
              </button>
            </header>

            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {profile ? (
                <section>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#a08155]">{dictionary.vendor.crmFunnel}</p>
                  <ol className="flex flex-wrap gap-1.5">
                    {profile.stages
                      .filter((s) => s.status !== "cancelled")
                      .map((s) => {
                        const current = s.code === stage?.code;
                        const reachable = steps.some((n) => n.code === s.code);
                        return (
                          <li key={s.code}>
                            <button
                              type="button"
                              disabled={busy || (!reachable && !current)}
                              onClick={() => reachable && run(() => updateCrmOrderStage(token, Number(order.id), { stage: s.code }))}
                              className={cn(
                                "rounded-lg px-2.5 py-1 text-xs font-medium ring-1 transition",
                                current ? "bg-[#1c1614] text-white ring-[#1c1614]" : reachable ? "bg-white text-ink ring-[#c9b48f] hover:bg-[#f7f1ea]" : "bg-white/60 text-ink-soft ring-[#eadfd2]",
                              )}
                            >
                              {stageName(s, locale)}
                            </button>
                          </li>
                        );
                      })}
                  </ol>
                  {order.status === "cancelled" ? (
                    <p className={cn("mt-2 inline-block rounded-md px-2 py-0.5 text-xs ring-1", crmStatusTone.cancelled)}>{dictionary.status.cancelled}</p>
                  ) : null}
                </section>
              ) : null}

              <section className="rounded-2xl bg-white p-4 ring-1 ring-[#eadfd2]">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a08155]">{dictionary.vendor.crmEvent}</p>
                  <button type="button" onClick={() => setEditing((v) => !v)} className="text-xs font-medium text-[#8c6a38] hover:underline">
                    {editing ? dictionary.vendor.crmClose : dictionary.vendor.crmEdit}
                  </button>
                </div>
                {editing ? (
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <label className={cn(label, "col-span-2")}>
                      {dictionary.vendor.crmEventDate}
                      <input type="date" value={event.date} onChange={(e) => setEvent({ ...event, date: e.target.value })} className={input} />
                    </label>
                    <label className={label}>
                      {t.start}
                      <input name="from" type="time" value={event.time} onChange={(e) => setEvent({ ...event, time: e.target.value })} className={input} />
                    </label>
                    <label className={label}>
                      {t.end}
                      <input name="to" type="time" value={event.end} onChange={(e) => setEvent({ ...event, end: e.target.value })} className={input} />
                    </label>
                    <div className="col-span-2 empty:hidden">
                      <ConflictNote conflicts={conflicts} date={event.date} time={event.time} locale={locale} />
                    </div>
                    <label className={label}>
                      {t.guests}
                      <input type="number" min={0} value={event.guests} onChange={(e) => setEvent({ ...event, guests: e.target.value })} className={input} />
                    </label>
                    <label className={label}>
                      {dictionary.vendor.crmTotal}
                      <input inputMode="decimal" value={event.total} onChange={(e) => setEvent({ ...event, total: e.target.value })} className={input} />
                    </label>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void saveEvent()}
                      className={cn(crmPrimaryBtn, "col-span-2")}
                    >
                      {confirmed && isBad(conflicts) ? t.saveAnyway : dictionary.vendor.crmSave}
                    </button>
                  </div>
                ) : (
                  <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
                    <div>
                      <dt className="text-xs text-ink-soft">{dictionary.vendor.crmEventDate}</dt>
                      <dd className="font-medium text-ink">
                        {formatDate(order.eventDate, locale)}
                        {order.eventTime ? ` · ${timeRange(order.eventTime, order.eventEndTime)}` : ""}
                      </dd>
                    </div>
                    {order.guestCount ? (
                      <div>
                        <dt className="text-xs text-ink-soft">{t.guests}</dt>
                        <dd className="font-medium text-ink">{order.guestCount}</dd>
                      </div>
                    ) : null}
                    {order.hours ? (
                      <div>
                        <dt className="text-xs text-ink-soft">{dictionary.vendor.crmDuration}</dt>
                        <dd className="font-medium text-ink">
                          {order.hours} {dictionary.vendor.crmHoursShort}
                        </dd>
                      </div>
                    ) : null}
                    <div>
                      <dt className="text-xs text-ink-soft">{dictionary.vendor.crmClientPhone}</dt>
                      <dd>
                        <a href={`tel:${order.clientPhone.replace(/\s+/g, "")}`} className="font-medium text-[#8c6a38] hover:underline">
                          {order.clientPhone}
                        </a>
                      </dd>
                    </div>
                  </dl>
                )}
              </section>

              {profile && profile.fields.length > 0 ? (
                <section className="rounded-2xl bg-white p-4 ring-1 ring-[#eadfd2]">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a08155]">{dictionary.vendor.crmDetails}</p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">{profile.fields.map(fieldInput)}</div>
                  {dirtyDetails ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => run(() => updateCrmOrderStage(token, Number(order.id), { details: Object.fromEntries(Object.entries(details).filter(([, v]) => v !== "")) }))}
                      className={cn(crmPrimaryBtn, "mt-3")}
                    >
                      {dictionary.vendor.crmSave}
                    </button>
                  ) : null}
                </section>
              ) : null}

              <section className="rounded-2xl bg-white p-4 ring-1 ring-[#eadfd2]">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a08155]">{dictionary.vendor.crmPayment}</p>
                <div className="mt-2 grid grid-cols-3 gap-2 text-center">
                  {[
                    [dictionary.vendor.crmTotal, order.totalAmount, "text-ink"],
                    [dictionary.vendor.crmPaid, paid, "text-emerald-700"],
                    [dictionary.vendor.crmDue, due, due > 0 ? "text-rose-700" : "text-ink-soft"],
                  ].map(([title, value, tone]) => (
                    <div key={String(title)} className="rounded-xl bg-[#faf7f3] px-2 py-2">
                      <p className="text-[11px] text-ink-soft">{title}</p>
                      <p className={cn("text-sm font-semibold tabular-nums", String(tone))}>{formatPrice(Number(value), locale)}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#eadfd2]">
                  <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${order.totalAmount ? Math.min(100, Math.round((paid / order.totalAmount) * 100)) : 0}%` }} />
                </div>
                {order.status !== "cancelled" ? (
                  <div className="mt-3 flex gap-2">
                    <input
                      inputMode="decimal"
                      placeholder={dictionary.vendor.crmAmount}
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      className="min-w-0 flex-1 rounded-xl border border-[#e7ddd2] bg-white px-3 py-2 text-sm"
                    />
                    <button
                      type="button"
                      disabled={busy || !payAmount}
                      onClick={() =>
                        run(async () => {
                          const amount = parseAmount(payAmount);
                          if (!amount) return { ok: false as const, message: t.badAmount };
                          const r = await updateOrder(order.id, { amount_paid: Math.min(order.totalAmount, paid + amount) }, token);
                          if (r.ok) setPayAmount("");
                          return r;
                        })
                      }
                      className={crmPrimaryBtn}
                    >
                      {dictionary.vendor.crmPayIn}
                    </button>
                    {due > 0 ? (
                      <button type="button" disabled={busy} onClick={() => run(() => updateOrder(order.id, { amount_paid: order.totalAmount, payment_status: "paid" }, token))} className={crmGhostBtn}>
                        {dictionary.status.paid}
                      </button>
                    ) : null}
                  </div>
                ) : null}
              </section>

              <section className="rounded-2xl bg-white p-4 ring-1 ring-[#eadfd2]">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a08155]">{dictionary.vendor.crmTimeline}</p>
                <div className="mt-2 flex gap-2">
                  <input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={dictionary.vendor.crmAddNote}
                    className="min-w-0 flex-1 rounded-xl border border-[#e7ddd2] bg-white px-3 py-2 text-sm"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && note.trim()) {
                        e.preventDefault();
                        run(async () => {
                          const r = await updateOrder(order.id, { vendor_note: note.trim() }, token);
                          if (r.ok) setNote("");
                          return r;
                        });
                      }
                    }}
                  />
                  <button
                    type="button"
                    disabled={busy || !note.trim()}
                    onClick={() =>
                      run(async () => {
                        const r = await updateOrder(order.id, { vendor_note: note.trim() }, token);
                        if (r.ok) setNote("");
                        return r;
                      })
                    }
                    className={crmGhostBtn}
                  >
                    +
                  </button>
                </div>
                {order.notes ? <p className="mt-2 rounded-xl bg-[#faf7f3] px-3 py-2 text-xs leading-5 text-ink-soft">{order.notes}</p> : null}
                <ol className="mt-3 space-y-2 border-l border-[#eadfd2] pl-3">
                  {comments.length === 0 ? <li className="text-xs text-ink-soft">—</li> : null}
                  {comments.map((c) => (
                    <li key={c.id} className="relative text-xs">
                      <span className={cn("absolute -left-[0.95rem] top-1.5 h-1.5 w-1.5 rounded-full", c.kind === "note" ? "bg-[#8c6a38]" : crmStatusBar.confirmed)} />
                      <p className={cn("whitespace-pre-line leading-5", c.kind === "note" ? "text-ink" : "text-ink-soft")}>{c.kind === "note" ? c.body : changeText(c.body, locale, dictionary, profile)}</p>
                      <p className="text-[11px] text-ink-soft/80">
                        {timeAgo(c.createdAt, locale)}
                        {c.author ? ` · ${c.author}` : ""}
                      </p>
                    </li>
                  ))}
                </ol>
              </section>

              {error ? <p className="text-sm text-rose-700">{error}</p> : null}
            </div>

            <footer className="flex flex-wrap items-center gap-2 border-t border-[#eadfd2] bg-white px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              {steps[0] ? (
                <button type="button" disabled={busy} onClick={() => run(() => updateCrmOrderStage(token, Number(order.id), { stage: steps[0].code }))} className={crmPrimaryBtn}>
                  {dictionary.vendor.crmNextStep}: {stageName(steps[0], locale)}
                </button>
              ) : null}
              {canCancel ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (confirm(`${dictionary.vendor.reject}?`)) run(() => updateOrder(order.id, { status: "cancelled" }, token));
                  }}
                  className={crmDangerBtn}
                >
                  {dictionary.vendor.reject}
                </button>
              ) : null}
            </footer>
          </>
        )}
      </aside>
    </div>
  );
}
