"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft, PenLine, Share2 } from "lucide-react";
import { useAuth } from "@/modules/auth/auth-context";
import { InvitationShareSheet } from "@/modules/workspace/invitation-share";
import { listInvitationRsvps, loadInvitation, type InvitationRsvp } from "@/modules/workspace/invitations.api";
import { isLocale, type Locale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { cn } from "@/shared/lib/cn";
import { localDate } from "@/shared/lib/format";
import { localizedPath } from "@/shared/lib/paths";
import { Container } from "@/shared/ui/primitives";
import type { Invitation } from "@/domain/types";

type Filter = "all" | "yes" | "maybe" | "no";

export default function InvitationGuestsPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: rawLocale, slug } = use(params);
  const locale: Locale = isLocale(rawLocale) ? rawLocale : "ru";
  const dictionary = getDictionary(locale);
  const copy = dictionary.invitations;
  const { user, token, ready } = useAuth();
  const router = useRouter();
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [rsvps, setRsvps] = useState<InvitationRsvp[] | null>(null);
  const [blocked, setBlocked] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    if (!ready) return;
    if (!user || !token) {
      router.replace(localizedPath(locale, "/auth/login"));
      return;
    }
    let cancelled = false;
    Promise.all([loadInvitation(slug, token), listInvitationRsvps(slug, token)]).then(([result, items]) => {
      if (cancelled) return;
      if (!result?.isOwner) {
        setBlocked(true);
        return;
      }
      setInvitation(result.invitation);
      setRsvps(items);
    });
    return () => {
      cancelled = true;
    };
  }, [ready, user, token, slug, locale, router]);

  const stats = useMemo(() => {
    const list = rsvps ?? [];
    return {
      yes: list.filter((item) => item.status === "yes").length,
      maybe: list.filter((item) => item.status === "maybe").length,
      no: list.filter((item) => item.status === "no").length,
      guests: list.filter((item) => item.status === "yes").reduce((sum, item) => sum + item.guestsCount, 0),
    };
  }, [rsvps]);

  const visible = useMemo(() => (rsvps ?? []).filter((item) => filter === "all" || item.status === filter), [rsvps, filter]);

  if (!ready || (!invitation && !blocked)) {
    return (
      <Container className="py-20">
        <p className="text-center text-sm text-ink-soft">{copy.loading}</p>
      </Container>
    );
  }
  if (blocked || !invitation) {
    return (
      <Container className="py-20">
        <p className="text-center text-sm text-ink-soft">{copy.notFoundLead}</p>
      </Container>
    );
  }

  const statusLabel: Record<InvitationRsvp["status"], string> = { yes: copy.rsvpYes, maybe: copy.rsvpMaybe, no: copy.rsvpNo };
  const statusClass: Record<InvitationRsvp["status"], string> = {
    yes: "bg-[#e9f3e4] text-[#3f6b2f]",
    maybe: "bg-champagne text-[#8a6a38]",
    no: "bg-[#f6e3e3] text-[#8a3b3b]",
  };
  const filters: Array<{ id: Filter; label: string; count: number }> = [
    { id: "all", label: copy.all, count: (rsvps ?? []).length },
    { id: "yes", label: copy.rsvpYes, count: stats.yes },
    { id: "maybe", label: copy.rsvpMaybe, count: stats.maybe },
    { id: "no", label: copy.rsvpNo, count: stats.no },
  ];

  return (
    <Container className="py-6 sm:py-10">
      <div className="flex flex-wrap items-center gap-3">
        <Link href={localizedPath(locale, "/invitations")} className="inline-flex min-h-10 items-center gap-1 rounded-full px-3 text-sm text-ink-soft hover:bg-black/5 hover:text-ink">
          <ChevronLeft className="h-4 w-4" aria-hidden />
          {copy.my}
        </Link>
        <div className="min-w-0 flex-1">
          <p className="text-xs uppercase tracking-[0.28em] text-gold">{copy.guestsTitle}</p>
          <h1 className="mt-1 truncate font-display text-3xl text-ink sm:text-4xl">{invitation.title}</h1>
        </div>
        <Link href={localizedPath(locale, `/invitations/${slug}/edit`)} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-white px-4 text-sm hover:bg-brand-soft">
          <PenLine className="h-4 w-4" aria-hidden />
          {copy.edit}
        </Link>
        <button type="button" onClick={() => setShareOpen(true)} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-brand-grad px-4 text-sm text-white shadow-glow hover:brightness-105">
          <Share2 className="h-4 w-4" aria-hidden />
          {copy.share}
        </button>
      </div>
      <p className="mt-3 text-sm text-ink-soft">{copy.guestsLead}</p>

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          [copy.totalGuests, stats.guests],
          [copy.rsvpYes, stats.yes],
          [copy.rsvpMaybe, stats.maybe],
          [copy.rsvpNo, stats.no],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-[1.4rem] bg-white/80 p-5 ring-1 ring-line/80">
            <dt className="text-xs uppercase tracking-[0.18em] text-ink-soft">{label}</dt>
            <dd className="mt-2 font-display text-4xl text-ink">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 flex flex-wrap gap-2">
        {filters.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={cn("rounded-full px-4 py-2 text-sm transition", filter === item.id ? "chip-on" : "bg-white/80 text-ink-soft ring-1 ring-line/80 hover:text-ink")}
          >
            {item.label} · {item.count}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-white/70 px-5 py-6 text-center text-sm text-ink-soft ring-1 ring-line/80">{copy.guestsEmpty}</p>
      ) : (
        <ul className="mt-6 grid gap-3 md:grid-cols-2">
          {visible.map((item) => (
            <li key={item.id} className="rounded-[1.4rem] bg-white/85 p-5 ring-1 ring-line/80">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-display text-2xl text-ink">{item.name}</p>
                  <p className="mt-1 text-sm text-ink-soft">
                    {copy.rsvpGuests}: {item.guestsCount}
                    {item.phone ? (
                      <>
                        {" · "}
                        <a href={`tel:${item.phone.replace(/[^\d+]/g, "")}`} className="text-brand">
                          {item.phone}
                        </a>
                      </>
                    ) : null}
                  </p>
                </div>
                <span className={cn("shrink-0 rounded-full px-3 py-1 text-xs", statusClass[item.status])}>{statusLabel[item.status]}</span>
              </div>
              {item.note ? <p className="mt-3 rounded-xl bg-brand-soft/50 px-3 py-2 text-sm text-ink">{item.note}</p> : null}
              {item.createdAt ? (
                <p className="mt-3 text-xs text-ink-soft">
                  {localDate(new Date(item.createdAt), locale, { day: "numeric", month: "short" })}, {new Date(item.createdAt).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" })}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {shareOpen ? <InvitationShareSheet invitation={invitation} locale={locale} dictionary={dictionary} onClose={() => setShareOpen(false)} /> : null}
    </Container>
  );
}
