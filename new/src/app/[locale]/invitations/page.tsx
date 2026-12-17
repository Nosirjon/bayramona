"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/modules/auth/auth-context";
import { InvitationStory } from "@/modules/workspace/invitation-story";
import { getInvitationTemplate } from "@/modules/workspace/invitation-templates";
import { CopyLinkButton, FaqList, PhoneFrame, TemplateShowcase } from "@/modules/workspace/invitations-landing";
import { deleteInvitation, listMyInvitations } from "@/modules/workspace/invitations.api";
import { demoInvitations } from "@/data/seed";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { formatDate } from "@/shared/lib/format";
import { localizedPath } from "@/shared/lib/paths";
import { Button, Container, SectionHeading } from "@/shared/ui/primitives";
import { CalendarClock, Link2, MailCheck, MapPin, Music2, Timer } from "lucide-react";
import type { Invitation } from "@/domain/types";

export default function InvitationsMarketingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = use(params);
  const locale = isLocale(rawLocale) ? rawLocale : "ru";
  const dictionary = getDictionary(locale);
  const { user, token, ready } = useAuth();
  const canCreate = Boolean(user && token && user.isActive !== false);
  const [mine, setMine] = useState<Invitation[]>([]);
  const example = demoInvitations[0];

  useEffect(() => {
    if (!user || !token) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- clear list on logout
      setMine([]);
      return;
    }
    let cancelled = false;
    listMyInvitations(token).then((items) => {
      if (!cancelled) setMine(items);
    });
    return () => {
      cancelled = true;
    };
  }, [user, token]);

  const copy = dictionary.invitations;

  async function onDelete(item: Invitation) {
    if (!token || !window.confirm(copy.deleteConfirm)) return;
    const ok = await deleteInvitation(item.slug, token);
    if (ok) setMine((current) => current.filter((row) => row.id !== item.id));
  }

  const createHref = localizedPath(locale, "/invitations/new");
  const exampleHref = localizedPath(locale, `/invitations/${example.slug}`);
  const createHrefFor = (templateId: string) => localizedPath(locale, `/invitations/new?theme=${templateId}`);

  const features = [
    { icon: Music2, title: copy.fMusic, text: copy.fMusicText },
    { icon: MapPin, title: copy.fMap, text: copy.fMapText },
    { icon: Timer, title: copy.fCountdown, text: copy.fCountdownText },
    { icon: MailCheck, title: copy.fRsvp, text: copy.fRsvpText },
    { icon: CalendarClock, title: copy.fProgram, text: copy.fProgramText },
    { icon: Link2, title: copy.fLink, text: copy.fLinkText },
  ];
  const steps = [
    [copy.how1, copy.how1Text],
    [copy.how2, copy.how2Text],
    [copy.how3, copy.how3Text],
  ];
  const faq = [
    { q: copy.faq1q, a: copy.faq1a },
    { q: copy.faq2q, a: copy.faq2a },
    { q: copy.faq3q, a: copy.faq3a },
    { q: copy.faq4q, a: copy.faq4a },
    { q: copy.faq5q, a: copy.faq5a },
  ];

  const mySection =
    ready && canCreate ? (
      <section id="mine" className="scroll-mt-24 pb-14">
        <Container>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading align="left" title={copy.my} />
            <Button href={createHref} className="px-5 py-2.5">
              {copy.create}
            </Button>
          </div>
          {mine.length === 0 ? (
            <p className="mt-6 rounded-2xl bg-white/70 px-5 py-4 text-sm text-ink-soft ring-1 ring-line/80">{copy.emptyMine}</p>
          ) : (
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              {mine.map((item) => {
                const stats = item.rsvpStats;
                return (
                  <article key={item.id} className="rounded-[1.6rem] bg-gradient-to-br from-white to-brand-soft/50 p-6 ring-1 ring-white/80 sm:p-7">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs uppercase tracking-[0.2em] text-gold">{item.city || getInvitationTemplate(item.template).name[locale]}</p>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] ${item.isPublished === false ? "bg-champagne text-ink-soft" : "bg-[#e9f3e4] text-[#3f6b2f]"}`}>
                        {item.isPublished === false ? copy.draft : copy.published}
                      </span>
                    </div>
                    <h3 className="mt-2 font-display text-3xl">{item.title}</h3>
                    <p className="mt-2 text-sm text-ink-soft">
                      {item.date ? formatDate(item.date, locale) : ""} · {item.locationName}
                    </p>
                    <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm">
                      <div className="flex gap-1.5">
                        <dt className="text-ink-soft">{copy.views}:</dt>
                        <dd className="text-ink">{item.viewCount ?? 0}</dd>
                      </div>
                      {item.rsvpEnabled !== false ? (
                        <div className="flex gap-1.5">
                          <dt className="text-ink-soft">{copy.coming}:</dt>
                          <dd className="text-ink">
                            {stats?.yes ?? 0}
                            {stats?.guests ? ` · ${stats.guests} ${copy.rsvpGuests.toLowerCase()}` : ""}
                          </dd>
                        </div>
                      ) : null}
                    </dl>
                    <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                      <Link href={localizedPath(locale, `/invitations/${item.slug}/edit`)} className="text-brand">
                        {copy.edit}
                      </Link>
                      <Link href={localizedPath(locale, `/invitations/${item.slug}/guests`)} className="text-ink-soft hover:text-ink">
                        {copy.guests}
                      </Link>
                      <Link href={localizedPath(locale, `/invitations/${item.slug}`)} className="text-ink-soft hover:text-ink">
                        {copy.open}
                      </Link>
                      <CopyLinkButton slug={item.slug} locale={locale} label={copy.copyLink} doneLabel={copy.copied} />
                      <button type="button" onClick={() => onDelete(item)} className="ml-auto text-ink-soft/70 transition hover:text-red-700">
                        {copy.delete}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </Container>
      </section>
    ) : null;

  return (
    <>
      <section className="relative overflow-hidden py-12 sm:py-16 lg:py-20">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_20%_0%,rgb(209_176_122/0.28),transparent_50%),radial-gradient(ellipse_at_90%_40%,rgb(241_228_210/0.55),transparent_45%)]"
        />
        <Container className="relative grid items-center gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.8fr)]">
          <div>
            <p className="text-xs uppercase tracking-[0.32em] text-gold">{copy.eyebrow}</p>
            <h1 className="mt-4 max-w-xl font-display text-4xl leading-[1.08] text-ink sm:text-5xl lg:text-6xl">
              {copy.heroTitle}
              <span className="mt-1 block bg-brand-grad bg-clip-text pb-[0.2em] italic text-transparent">{copy.heroAccent}</span>
            </h1>
            <p className="mt-5 max-w-md text-base text-ink-soft">{copy.heroLead}</p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              {user && !canCreate ? (
                <p className="text-sm text-ink-soft">{copy.inactive}</p>
              ) : (
                <Button href={createHref}>{copy.create}</Button>
              )}
              <Button href={exampleHref} variant="line">
                {copy.example}
              </Button>
            </div>
            {ready && !user ? <p className="mt-3 max-w-sm text-xs text-ink-soft">{copy.needAuth}</p> : null}

            <ul className="mt-8 flex flex-wrap gap-2">
              {[copy.chipNoApp, copy.chipOneLink, copy.chipPhone].map((chip) => (
                <li key={chip} className="rounded-full bg-white/80 px-3.5 py-1.5 text-xs text-ink-soft ring-1 ring-line/80">
                  {chip}
                </li>
              ))}
            </ul>
          </div>

          <PhoneFrame scroll screenClass={getInvitationTemplate(example.template).pageClass}>
            <InvitationStory invitation={example} locale={locale} dictionary={dictionary} preview />
          </PhoneFrame>
        </Container>
      </section>

      {mySection}

      <section className="pb-16 pt-4">
        <Container>
          <SectionHeading title={copy.featuresTitle} lead={copy.featuresLead} />
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, text }) => (
              <li key={title} className="rounded-[1.4rem] bg-white/80 p-6 ring-1 ring-line/80">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-soft text-brand">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-2xl text-ink">{title}</h3>
                <p className="mt-1.5 text-sm leading-6 text-ink-soft">{text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section className="bg-gradient-to-b from-transparent via-brand-soft/60 to-transparent py-16">
        <Container>
          <SectionHeading title={copy.showcaseTitle} lead={copy.showcaseLead} />
          <TemplateShowcase example={example} locale={locale} dictionary={dictionary} createHrefFor={createHrefFor} />
        </Container>
      </section>

      <section className="py-16">
        <Container>
          <SectionHeading align="left" title={copy.how} lead={copy.howLead} />
          <ol className="mt-8 overflow-hidden rounded-[1.6rem] bg-white/80 ring-1 ring-line/80 md:grid md:grid-cols-3">
            {steps.map(([title, text], index) => (
              <li
                key={title}
                className="border-b border-line/70 px-6 py-6 last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0"
              >
                <p className="text-xs uppercase tracking-[0.22em] text-gold">0{index + 1}</p>
                <h3 className="mt-2 font-display text-2xl">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-soft">{text}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section className="pb-16">
        <Container className="max-w-3xl">
          <SectionHeading title={copy.faqTitle} />
          <div className="mt-8">
            <FaqList items={faq} />
          </div>
        </Container>
      </section>

      <section className="pb-20">
        <Container>
          <div className="relative overflow-hidden rounded-[1.8rem] bg-gradient-to-br from-white via-[#fbf6ef] to-brand-soft px-6 py-10 text-center ring-1 ring-line/80 sm:px-12 sm:py-14">
            <h2 className="font-display text-3xl text-ink sm:text-5xl">{copy.ctaTitle}</h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-ink-soft sm:text-base">{copy.ctaText}</p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              {user && !canCreate ? <p className="text-sm text-ink-soft">{copy.inactive}</p> : <Button href={createHref}>{copy.create}</Button>}
            </div>
            <p className="mt-6 text-sm text-ink-soft">
              {copy.needVenue}{" "}
              <Link href={localizedPath(locale, "/services")} className="text-brand underline-offset-4 hover:underline">
                {copy.ctaVendors}
              </Link>
            </p>
          </div>
        </Container>
      </section>
    </>
  );
}
