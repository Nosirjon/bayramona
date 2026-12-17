"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, PenLine, Share2, Users } from "lucide-react";
import { useAuth } from "@/modules/auth/auth-context";
import { loadInvitation, submitInvitationRsvp } from "@/modules/workspace/invitations.api";
import { InvitationShareSheet } from "@/modules/workspace/invitation-share";
import { InvitationStory } from "@/modules/workspace/invitation-story";
import { getInvitationTemplate, isDarkInvitationTemplate } from "@/modules/workspace/invitation-templates";
import { InvitationMusicPlayer } from "@/modules/workspace/invitation-widgets";
import { InvitationOpener } from "@/modules/workspace/invitation-opener";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { cn } from "@/shared/lib/cn";
import { localizedPath } from "@/shared/lib/paths";
import type { Invitation } from "@/domain/types";

/**
 * The guest page. `initial` is the published invitation (or a demo) fetched on the server, so a guest
 * sees the envelope with the first paint. Signed-in visitors re-fetch with their token: the owner gets
 * the toolbar, and an unpublished draft (no `initial`) shows only to its owner.
 */
export function InvitationGuestView({ locale, slug, initial }: { locale: "ru" | "uz" | "en"; slug: string; initial: Invitation | null }) {
  const dictionary = getDictionary(locale);
  const copy = dictionary.invitations;
  const { token, ready } = useAuth();
  const [invitation, setInvitation] = useState<Invitation | null>(initial);
  const [isOwner, setIsOwner] = useState(false);
  const [loading, setLoading] = useState(!initial);
  const [missing, setMissing] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    if (!ready) return;
    if (!token) {
      // A guest: the server already gave us the page, or there is nothing to show.
      // eslint-disable-next-line react-hooks/set-state-in-effect -- settle the missing/loading flags once auth is known
      setMissing(!initial);
      setLoading(false);
      return;
    }
    let cancelled = false;
    loadInvitation(slug, token).then((result) => {
      if (cancelled) return;
      if (result) {
        setInvitation(result.invitation);
        setIsOwner(result.isOwner);
        setMissing(false);
      } else {
        setMissing(!initial);
      }
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [slug, token, ready, initial]);

  if (loading) {
    return (
      <div className="flex min-h-[100svh] items-center justify-center bg-[#f7f3ee]">
        <p className="text-sm text-ink-soft">{copy.loading}</p>
      </div>
    );
  }
  if (missing || !invitation) {
    notFound();
    return null;
  }

  const template = getInvitationTemplate(invitation.template);
  const dark = isDarkInvitationTemplate(template.id);
  const nikoh = template.layout === "nikoh";
  const isDemo = !/^\d+$/.test(invitation.id);

  async function onRsvp(payload: { name: string; phone: string; guestsCount: number; note: string; status: "yes" | "maybe" | "no" }) {
    if (!invitation || isDemo) return true;
    const result = await submitInvitationRsvp(invitation.slug, payload);
    return result.ok;
  }

  const ownerBarLink = "inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition hover:bg-black/5";

  return (
    <div className={cn("min-h-[100svh]", nikoh ? "bg-[#f5ead0]" : template.pageClass)}>
      {isOwner ? (
        <div className="sticky top-0 z-50 border-b border-line/70 bg-white/90 text-ink backdrop-blur">
          <div className="mx-auto flex max-w-3xl items-center gap-1 px-2 py-1.5 sm:px-4">
            <Link href={localizedPath(locale, "/invitations")} className={ownerBarLink}>
              <ChevronLeft className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">{copy.my}</span>
            </Link>
            <span className="mx-auto truncate text-xs text-ink-soft">
              {invitation.isPublished === false ? copy.unpublishedNote : copy.previewLabel}
            </span>
            <Link href={localizedPath(locale, `/invitations/${invitation.slug}/guests`)} className={ownerBarLink}>
              <Users className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">{copy.guests}</span>
            </Link>
            <Link href={localizedPath(locale, `/invitations/${invitation.slug}/edit`)} className={ownerBarLink}>
              <PenLine className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">{copy.edit}</span>
            </Link>
            <button type="button" onClick={() => setShareOpen(true)} className={cn(ownerBarLink, "bg-brand-grad text-white shadow-glow hover:brightness-105")}>
              <Share2 className="h-4 w-4" aria-hidden />
              {copy.share}
            </button>
          </div>
        </div>
      ) : null}

      <InvitationStory invitation={invitation} locale={locale} dictionary={dictionary} onRsvp={onRsvp} />

      <footer className={cn("px-4 pb-24 text-center text-[11px] tracking-wide", nikoh ? "bg-[#f5ead0] text-[#8a6a32]" : dark ? "text-white/50" : "text-ink-soft")}>
        {copy.madeOn}{" "}
        <Link href={localizedPath(locale, "/invitations")} className="underline decoration-current/40 underline-offset-4 hover:decoration-current">
          Bayramona
        </Link>
      </footer>

      <InvitationMusicPlayer
        src={invitation.musicUrl}
        playLabel={copy.play}
        pauseLabel={copy.pause}
        floating
        appearance={nikoh ? "seal" : "dot"}
        positionClass="fixed bottom-5 right-4 z-[60] md:bottom-8 md:right-8"
        autoStart
      />

      <InvitationOpener invitation={invitation} locale={locale} dictionary={dictionary} />

      {isOwner && shareOpen ? (
        <InvitationShareSheet invitation={invitation} locale={locale} dictionary={dictionary} onClose={() => setShareOpen(false)} />
      ) : null}
    </div>
  );
}
