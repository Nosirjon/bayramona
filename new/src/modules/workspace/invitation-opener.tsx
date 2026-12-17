"use client";

import { useEffect, useState } from "react";
import { Mail, Music2 } from "lucide-react";
import { invitationDateParts } from "@/modules/workspace/invitation-calendar";
import { getInvitationEvent, invitationHeadline } from "@/modules/workspace/invitation-events";
import { invitationOpenedKey as openedKey } from "@/modules/workspace/invitation-opener-guard";
import { getInvitationTemplate, invitationThemeStyle } from "@/modules/workspace/invitation-templates";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import type { Invitation } from "@/domain/types";
import { cn } from "@/shared/lib/cn";

/** Fired when the guest opens the envelope; the music player starts on it (a real user gesture). */
export const MUSIC_START_EVENT = "bayramona:music-start";

/**
 * The "envelope": a full-screen cover the guest taps to open the invitation.
 * Browsers refuse to play sound without a gesture, so this tap is what starts the music.
 */
export function InvitationOpener({ invitation, locale, dictionary }: { invitation: Invitation; locale: string; dictionary: Dictionary }) {
  const copy = dictionary.invitations;
  const template = getInvitationTemplate(invitation.template);
  const event = getInvitationEvent(invitation.eventType);
  const parts = invitationDateParts(invitation.date, locale);
  // "closed" → shown, "opening" → fading out, "open" → gone. Rendered closed on the server so the
  // invitation never flashes before the envelope. A return visit in the same tab hides it before the
  // first paint (`invitationOpenerGuard` in the route layout) and removes it once hydrated.
  const [state, setState] = useState<"closed" | "opening" | "open">("closed");

  useEffect(() => {
    let seen = false;
    try {
      seen = window.sessionStorage.getItem(openedKey(invitation.slug)) === "1";
    } catch {
      // Storage may be unavailable; show the envelope every time then.
    }
    if (seen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of sessionStorage
      setState("open");
    }
  }, [invitation.slug]);

  function open() {
    if (state !== "closed") return;
    try {
      window.sessionStorage.setItem(openedKey(invitation.slug), "1");
    } catch {
      // Ignore: the envelope just shows again next time.
    }
    window.dispatchEvent(new Event(MUSIC_START_EVENT));
    setState("opening");
    window.setTimeout(() => setState("open"), 650);
  }

  if (state === "open") return null;

  const headline = invitationHeadline(invitation, false) || invitation.title;
  const nikoh = template.layout === "nikoh";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={copy.openInvitation}
      style={{ ...invitationThemeStyle(template), backgroundColor: nikoh ? "#f5ead0" : template.theme.bg, backgroundImage: template.theme.bgImage }}
      className={cn(
        "inv-opener fixed inset-0 z-[80] flex flex-col items-center justify-center px-6 text-center transition-opacity duration-700 inv-body text-(--inv-ink)",
        state === "opening" && "pointer-events-none opacity-0",
      )}
    >
      {template.fontsHref ? <link rel="stylesheet" href={template.fontsHref} /> : null}
      <p className="text-[11px] uppercase tracking-[0.3em] text-(--inv-accent)">{event.kicker[locale as "ru" | "uz" | "en"]}</p>
      <h1 className="inv-display mt-5 max-w-md text-balance text-4xl leading-tight sm:text-5xl">{headline}</h1>
      {parts ? <p className="mt-4 text-sm tracking-[0.18em] text-(--inv-soft)">{parts.long}</p> : null}

      <button
        type="button"
        onClick={open}
        autoFocus
        className="mt-12 inline-flex min-h-14 items-center gap-3 rounded-full bg-(--inv-accent) px-8 text-base text-(--inv-on-accent) shadow-[0_18px_40px_-18px_rgba(0,0,0,0.5)] transition hover:brightness-105 active:scale-[0.98]"
      >
        <Mail className="h-5 w-5" aria-hidden />
        {copy.openInvitation}
      </button>
      {invitation.musicUrl ? (
        <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-(--inv-soft)">
          <Music2 className="h-3.5 w-3.5" aria-hidden />
          {copy.openWithMusic}
        </p>
      ) : null}
    </div>
  );
}
