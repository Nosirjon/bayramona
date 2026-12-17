"use client";

import { useState } from "react";
import { cn } from "@/shared/lib/cn";
import type { Dictionary } from "@/shared/i18n/dictionaries";

export type RsvpStatus = "yes" | "maybe" | "no";

export type RsvpPayload = { name: string; phone: string; guestsCount: number; note: string; status: RsvpStatus };

/**
 * Guest reply form. In `preview` mode it renders the same markup but never submits,
 * so the studio shows exactly what guests will see. Colours come from the `--inv-*` theme variables.
 */
export function InvitationRsvpForm({
  dictionary,
  onSubmit,
  preview = false,
  accentClass,
  softClass,
  dark = false,
}: {
  dictionary: Dictionary;
  onSubmit?: (payload: RsvpPayload) => Promise<boolean>;
  preview?: boolean;
  accentClass: string;
  softClass: string;
  dark?: boolean;
}) {
  const copy = dictionary.invitations;
  const [status, setStatus] = useState<RsvpStatus>("yes");
  const [form, setForm] = useState({ name: "", phone: "", guestsCount: 1, note: "" });
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");

  const field =
    "w-full min-w-0 rounded-2xl border border-(--inv-line) bg-transparent px-3.5 py-3 text-base outline-none transition placeholder:opacity-50 focus:border-(--inv-accent)";
  const muted = dark ? "bg-white/8" : "bg-black/[0.04]";

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (preview) return;
    if (!onSubmit) {
      setState("done");
      return;
    }
    setState("sending");
    const ok = await onSubmit({ ...form, status });
    setState(ok ? "done" : "error");
  }

  return (
    <div className="text-left">
      <p className={cn("text-[10px] uppercase tracking-[0.34em]", accentClass)}>{copy.rsvpKicker}</p>
      <h2 className="mt-2 inv-display text-3xl">{copy.rsvpTitle}</h2>
      <p className={cn("mt-2 text-sm", softClass)}>{copy.rsvpLead}</p>
      {state === "done" ? (
        <div className={cn("mt-6 rounded-2xl px-5 py-6 text-center text-sm", muted)}>
          <p className="inv-display text-2xl">{copy.rsvpThanksTitle}</p>
          <p className={cn("mt-1", softClass)}>{copy.rsvpThanks}</p>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-6 space-y-3">
          <div className="grid grid-cols-1 gap-2 @xs:grid-cols-3">
            {(
              [
                ["yes", copy.rsvpYes],
                ["maybe", copy.rsvpMaybe],
                ["no", copy.rsvpNo],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setStatus(id)}
                className={cn(
                  "whitespace-nowrap rounded-full px-2 py-2.5 text-sm tracking-wide transition",
                  status === id ? "bg-(--inv-accent) text-(--inv-on-accent) shadow-[0_10px_22px_-12px_rgba(0,0,0,0.5)]" : cn("ring-1 ring-(--inv-line)", muted),
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <input
            required
            value={form.name}
            onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
            placeholder={copy.rsvpName}
            className={field}
          />
          <div className="grid grid-cols-[1fr_4.5rem] gap-2.5">
            <input
              value={form.phone}
              inputMode="tel"
              onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
              placeholder={copy.rsvpPhone}
              className={field}
            />
            <label className="block">
              <span className="sr-only">{copy.rsvpGuests}</span>
              <input
                type="number"
                min={1}
                max={20}
                value={form.guestsCount}
                onChange={(event) => setForm((current) => ({ ...current, guestsCount: Number(event.target.value) || 1 }))}
                aria-label={copy.rsvpGuests}
                className={field}
              />
            </label>
          </div>
          <textarea
            rows={2}
            value={form.note}
            onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
            placeholder={copy.rsvpNote}
            className={field}
          />
          {state === "error" ? <p className="text-sm text-red-600">{copy.rsvpError}</p> : null}
          <button
            type="submit"
            disabled={state === "sending"}
            className="inline-flex min-h-11 w-full items-center justify-center whitespace-nowrap rounded-full bg-(--inv-accent) px-3 py-3 text-[13px] uppercase tracking-[0.1em] text-(--inv-on-accent) shadow-[0_14px_30px_-14px_rgba(0,0,0,0.55)] transition hover:brightness-105 disabled:opacity-50 @sm:text-sm @sm:tracking-[0.18em]"
          >
            {copy.rsvpSend}
          </button>
        </form>
      )}
    </div>
  );
}
