"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, MessageCircle, PenLine, Send, Users, X } from "lucide-react";
import type { Invitation } from "@/domain/types";
import { invitationHeadline } from "@/modules/workspace/invitation-events";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import type { Locale } from "@/shared/i18n/config";
import { cn } from "@/shared/lib/cn";
import { localizedPath } from "@/shared/lib/paths";

type ShareInvitation = Pick<Invitation, "slug" | "brideName" | "groomName" | "isPublished"> & { title?: string | null };

export function invitationPublicUrl(locale: string, slug: string) {
  const origin = typeof window !== "undefined" ? window.location.origin : "https://bayramona.uz";
  return `${origin}${localizedPath(locale, `/invitations/${slug}`)}`;
}

/** Bottom sheet / dialog with the guest link, messenger buttons and a QR code. */
export function InvitationShareSheet({
  invitation,
  locale,
  dictionary,
  onClose,
  onContinue,
  title,
}: {
  invitation: ShareInvitation;
  locale: Locale;
  dictionary: Dictionary;
  onClose: () => void;
  /** Shown instead of a plain close when the sheet opens right after saving in the studio. */
  onContinue?: () => void;
  title?: string;
}) {
  const copy = dictionary.invitations;
  const url = invitationPublicUrl(locale, invitation.slug);
  const names = invitationHeadline(invitation);
  const text = `${copy.shareText} ${names}`;
  const [copied, setCopied] = useState(false);
  const draft = invitation.isPublished === false;

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt(copy.copyLink, url);
    }
  }

  const action = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm transition";
  const qr = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=6&data=${encodeURIComponent(url)}`;

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-ink/50 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose} role="presentation">
      <div
        role="dialog"
        aria-modal
        aria-label={copy.share}
        onClick={(event) => event.stopPropagation()}
        className="max-h-[92svh] w-full max-w-lg overflow-y-auto rounded-t-[2rem] bg-white p-6 text-ink shadow-glow sm:rounded-[2rem] sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.28em] text-gold">{copy.share}</p>
            <h2 className="mt-2 font-display text-3xl">{title ?? copy.shareTitle}</h2>
            <p className="mt-2 text-sm text-ink-soft">{draft ? copy.shareDraftLead : copy.shareLead}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-2 text-ink-soft hover:bg-black/5 hover:text-ink">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-6 flex items-center gap-2 rounded-2xl bg-brand-soft/70 p-2 pl-4 ring-1 ring-line/80">
          <span className="min-w-0 flex-1 truncate text-sm">{url}</span>
          <button type="button" onClick={copyLink} className={cn(action, "shrink-0 bg-white px-4 ring-1 ring-line/80 hover:bg-champagne")}>
            {copied ? <Check className="h-4 w-4 text-brand" /> : <Copy className="h-4 w-4" />}
            {copied ? copy.copied : copy.copyLink}
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <a
            href={`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`}
            target="_blank"
            rel="noreferrer"
            className={cn(action, "bg-[#2aabee] text-white hover:brightness-105")}
          >
            <Send className="h-4 w-4" /> Telegram
          </a>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`}
            target="_blank"
            rel="noreferrer"
            className={cn(action, "bg-[#25d366] text-white hover:brightness-105")}
          >
            <MessageCircle className="h-4 w-4" /> WhatsApp
          </a>
        </div>

        <div className="mt-6 grid items-center gap-5 rounded-2xl bg-[#fbf6ef] p-4 ring-1 ring-line/80 sm:grid-cols-[auto_1fr]">
          {/* eslint-disable-next-line @next/next/no-img-element -- third-party QR renderer */}
          <img src={qr} alt="QR" width={140} height={140} className="mx-auto h-[140px] w-[140px] rounded-xl bg-white p-2" />
          <div>
            <p className="font-display text-xl">{copy.shareQr}</p>
            <p className="mt-1 text-sm text-ink-soft">{names}</p>
            <a href={qr} download={`${invitation.slug}-qr.png`} target="_blank" rel="noreferrer" className="mt-3 inline-flex text-sm text-brand underline-offset-4 hover:underline">
              PNG
            </a>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          <a href={url} target="_blank" rel="noreferrer" className={cn(action, "border border-line bg-white hover:bg-brand-soft")}>
            <ExternalLink className="h-4 w-4" /> {copy.open}
          </a>
          <Link href={localizedPath(locale, `/invitations/${invitation.slug}/guests`)} className={cn(action, "border border-line bg-white hover:bg-brand-soft")}>
            <Users className="h-4 w-4" /> {copy.guests}
          </Link>
          {onContinue ? (
            <button type="button" onClick={onContinue} className={cn(action, "ml-auto text-ink-soft hover:text-ink")}>
              <PenLine className="h-4 w-4" /> {copy.shareContinue}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
