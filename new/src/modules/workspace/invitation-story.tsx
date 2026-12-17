"use client";

import { Fragment, useEffect, useState, type ReactNode } from "react";
import { CalendarPlus, ChevronDown, MapPin } from "lucide-react";
import type { Invitation } from "@/domain/types";
import { googleCalendarUrl, icsDataUrl, invitationDateParts } from "@/modules/workspace/invitation-calendar";
import { InvitationCoverPhoto } from "@/modules/workspace/invitation-cover-photo";
import { NikohInvitation } from "@/modules/workspace/invitation-nikoh";
import {
  BotanicalSprig,
  DecoFan,
  Divider,
  Firework,
  FallingPetals,
  FrostFern,
  LaurelWreath,
  DoubleFrame,
  GirihStar,
  IkatBand,
  Moon,
  PineSprig,
  Snowflake,
  Sparkle,
  StringLights,
  SunArcs,
  SuzaniRosette,
} from "@/modules/workspace/invitation-ornaments";
import { InvitationRsvpForm, type RsvpPayload } from "@/modules/workspace/invitation-rsvp";
import { getInvitationEvent, invitationHeadline } from "@/modules/workspace/invitation-events";
import { getInvitationTemplate, invitationThemeStyle, type InvitationTemplate } from "@/modules/workspace/invitation-templates";
import { coordsFromMapUrl, invitationMapEmbedSrc, invitationMapLink, invitationMapQuery, useInvitationCountdown } from "@/modules/workspace/invitation-widgets";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import { cn } from "@/shared/lib/cn";

export type StoryInvitation = Pick<Invitation, "brideName" | "groomName" | "date" | "locationName" | "address" | "city" | "message" | "template"> &
  Partial<Pick<Invitation, "title" | "eventType" | "dressCode" | "schedule" | "mapUrl" | "countdownEnabled" | "rsvpEnabled">> & {
    coverImage?: string | null;
  };

type Copy = Dictionary["invitations"];
type DateParts = ReturnType<typeof invitationDateParts>;

function useDebounced<T>(value: T, delay: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(value), delay);
    return () => window.clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

/* ---------- Small shared pieces ---------- */

const ACCENT = "text-(--inv-accent)";
const SOFT = "text-(--inv-soft)";
const FOIL = "linear-gradient(115deg, #f6e3a8 0%, #d9b86a 38%, #fbf0cc 58%, #b8964c 100%)";
/* On light paper the foil has to be darker to read; the highlight stays a touch lighter than the base. */
const FOIL_LIGHT = "linear-gradient(115deg, #a8823f 0%, #d2ad62 40%, #8d6a2c 62%, #c59d52 100%)";

function Kicker({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn("text-[10px] uppercase tracking-[0.34em] @sm:text-[11px]", ACCENT, className)}>{children}</p>;
}

const photoShapes = {
  arch: "rounded-t-full rounded-b-[1.4rem] aspect-[3/4]",
  circle: "rounded-full aspect-square",
  rounded: "rounded-[2rem] aspect-[4/5]",
  oval: "rounded-full aspect-[3/4]",
} as const;

/** Responsive size for the names: scripts run large, capitals small, so long names still fit a phone. */
function nameSize(template: InvitationTemplate) {
  switch (template.nameStyle) {
    case "script":
      return "text-[3rem] @xs:text-[3.4rem] @sm:text-7xl";
    case "caps":
      return "text-[1.65rem] @xs:text-[1.95rem] @sm:text-4xl";
    default:
      return "text-[2.2rem] @xs:text-[2.6rem] @sm:text-6xl";
  }
}

/** The couple's names, stacked with an ampersand between, typeset per template. */
function Names({ invitation, template, className, foil = false }: { invitation: StoryInvitation; template: InvitationTemplate; className?: string; foil?: boolean }) {
  const style = template.nameStyle;
  const nameClass = cn(
    "block break-words text-balance",
    style === "script" && "inv-script font-normal leading-[1.05]",
    style === "italic" && "inv-display italic font-medium leading-[1]",
    style === "caps" && "inv-display uppercase tracking-[0.1em] leading-[1.08]",
    style === "serif" && "inv-display leading-[1.02]",
    template.ornament === "petals" && "inv-shimmer",
  );
  const ampClass = cn(
    "my-1 block",
    style === "script" ? "inv-script text-[0.55em]" : "inv-display italic text-[0.5em]",
    style === "caps" && "not-italic tracking-normal",
    foil ? "" : ACCENT,
  );
  const foilStyle = foil ? { backgroundImage: template.dark ? FOIL : FOIL_LIGHT, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" } : undefined;
  const pair = getInvitationEvent(invitation.eventType).pair;
  const second = pair ? invitation.groomName || "—" : invitation.groomName?.trim();
  return (
    <h1 className={cn("font-normal", className)}>
      <span className={nameClass} style={foilStyle}>
        {invitation.brideName || "—"}
      </span>
      {second ? (
        <>
          <span className={ampClass} style={foilStyle}>
            &
          </span>
          <span className={nameClass} style={foilStyle}>
            {second}
          </span>
        </>
      ) : null}
      {!pair && invitation.title?.trim() ? (
        <span className={cn("mt-3 block inv-display text-[0.42em] font-normal normal-case tracking-[0.12em]", ACCENT)}>{invitation.title.trim()}</span>
      ) : null}
    </h1>
  );
}

function DateLines({ parts, copy, className, soft = SOFT }: { parts: DateParts; copy: Copy; className?: string; soft?: string }) {
  if (!parts) return <p className={cn("inv-display text-lg", className)}>{copy.dateTbd}</p>;
  return (
    <div className={className}>
      <p className="inv-display text-xl leading-tight @sm:text-2xl">{parts.long}</p>
      <p className={cn("mt-1 text-sm capitalize tracking-wide", soft)}>
        {parts.weekday}
        {parts.hasTime ? ` · ${parts.time}` : ""}
      </p>
    </div>
  );
}

function Pill({ href, download, children }: { href: string; download?: string; children: ReactNode }) {
  return (
    <a
      href={href}
      download={download}
      target={download ? undefined : "_blank"}
      rel="noreferrer"
      className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-full border border-(--inv-line) px-3.5 py-2 text-sm tracking-wide transition hover:bg-(--inv-accent) hover:text-(--inv-on-accent)"
    >
      {children}
    </a>
  );
}

/* ---------- Hero decorations per ornament ---------- */

function HeroDecor({ template }: { template: InvitationTemplate }) {
  switch (template.ornament) {
    case "botanical":
      return (
        <div className={cn("pointer-events-none absolute inset-0", ACCENT)} aria-hidden>
          <BotanicalSprig className="absolute -left-10 -top-9 h-28 w-48 -rotate-[150deg] opacity-70 @sm:-left-6 @sm:h-32 @sm:w-56" />
          <BotanicalSprig className="absolute -bottom-8 -right-12 h-28 w-48 rotate-[12deg] opacity-70 @sm:-right-8 @sm:h-32 @sm:w-56" flip />
        </div>
      );
    case "sun":
      return (
        <div className={cn("pointer-events-none absolute inset-x-0 top-0 flex justify-center", ACCENT)} aria-hidden>
          <SunArcs className="w-[150%] max-w-[34rem] -translate-y-[38%] opacity-50" />
        </div>
      );
    case "sparkle":
      return (
        <div className={cn("pointer-events-none absolute inset-0", ACCENT)} aria-hidden>
          <Sparkle className="absolute left-[12%] top-[14%] h-4 w-4 opacity-70" />
          <Sparkle className="absolute left-[22%] top-[9%] h-2 w-2 opacity-50" />
          <Sparkle className="absolute right-[12%] top-[22%] h-3 w-3 opacity-60" />
          <Sparkle className="absolute bottom-[16%] left-[10%] h-2.5 w-2.5 opacity-50" />
          <Sparkle className="absolute bottom-[10%] right-[14%] h-5 w-5 opacity-70" />
        </div>
      );
    case "deco":
      return (
        <div className={cn("pointer-events-none absolute inset-0 text-(--inv-accent-2)", ACCENT)} aria-hidden>
          <DecoFan className="absolute left-1/2 top-0 w-[120%] max-w-[30rem] -translate-x-1/2 -translate-y-[55%] opacity-50" />
          <DecoFan className="absolute bottom-0 left-1/2 w-[120%] max-w-[30rem] -translate-x-1/2 translate-y-[55%] rotate-180 opacity-50" />
        </div>
      );
    case "ikat":
      return (
        <div className="pointer-events-none absolute inset-0 text-(--inv-accent-2)" aria-hidden>
          <IkatBand className="absolute inset-x-0 top-4 h-5 w-full opacity-70" />
          <IkatBand className="absolute inset-x-0 bottom-4 h-5 w-full opacity-70" />
        </div>
      );
    case "stars":
      return (
        <div className={cn("pointer-events-none absolute inset-0", ACCENT)} aria-hidden>
          <Moon className="absolute right-[10%] top-[8%] h-9 w-9 opacity-80" />
          <Sparkle className="absolute left-[12%] top-[14%] h-3 w-3 opacity-70" />
          <Sparkle className="absolute left-[30%] top-[7%] h-2 w-2 opacity-50" />
          <Sparkle className="absolute right-[28%] top-[20%] h-2 w-2 opacity-60" />
          <Sparkle className="absolute bottom-[14%] left-[14%] h-2.5 w-2.5 opacity-60" />
          <Sparkle className="absolute bottom-[9%] right-[16%] h-4 w-4 opacity-70" />
        </div>
      );
    case "snow":
      return (
        <div className="pointer-events-none absolute inset-0 text-(--inv-accent-2)" aria-hidden>
          <Snowflake className="absolute left-[5%] top-[3%] h-5 w-5 opacity-50" />
          <Snowflake className="absolute right-[6%] top-[2.5%] h-7 w-7 opacity-55" />
          <Snowflake className="absolute left-[6%] top-[34%] h-3.5 w-3.5 opacity-40" />
          <Snowflake className="absolute right-[5%] top-[48%] h-4 w-4 opacity-45" />
          <Snowflake className="absolute bottom-[20%] left-[8%] h-6 w-6 opacity-45" />
          <Snowflake className="absolute bottom-[8%] right-[9%] h-8 w-8 opacity-55" />
          <Sparkle className="absolute left-[16%] top-[20%] h-2 w-2 text-(--inv-accent) opacity-70" />
          <Sparkle className="absolute bottom-[26%] right-[18%] h-2.5 w-2.5 text-(--inv-accent) opacity-70" />
        </div>
      );
    case "suzani":
      return (
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <SuzaniRosette className="absolute -left-14 -top-14 h-44 w-44 text-(--inv-accent) opacity-[0.16] @sm:h-52 @sm:w-52" />
          <SuzaniRosette className="absolute -bottom-16 -right-16 h-48 w-48 text-(--inv-accent-2) opacity-[0.18] @sm:h-56 @sm:w-56" />
          <SuzaniRosette className="absolute right-[5%] top-[3%] h-8 w-8 text-(--inv-accent-2) opacity-50" />
          <SuzaniRosette className="absolute bottom-[16%] left-[9%] h-6 w-6 text-(--inv-accent) opacity-45" />
        </div>
      );
    case "garland":
      return (
        <div className="pointer-events-none absolute inset-0 text-(--inv-accent)" aria-hidden>
          <StringLights className="absolute inset-x-0 -top-1 w-full opacity-90" />
          <Sparkle className="absolute left-[10%] top-[40%] h-2 w-2 opacity-50" />
          <Sparkle className="absolute right-[8%] top-[52%] h-2.5 w-2.5 opacity-55" />
          <Sparkle className="absolute bottom-[12%] left-[14%] h-3 w-3 opacity-50" />
        </div>
      );
    case "frostfern":
      return (
        <div className="pointer-events-none absolute inset-0 text-(--inv-accent-2)" aria-hidden>
          <FrostFern className="absolute -left-2 -bottom-2 h-40 w-40 opacity-60 @sm:h-48 @sm:w-48" />
          <FrostFern className="absolute -right-2 -top-2 h-36 w-36 rotate-180 opacity-55 @sm:h-44 @sm:w-44" />
          <Snowflake className="absolute left-[8%] top-[6%] h-5 w-5 opacity-45" />
          <Snowflake className="absolute right-[12%] top-[40%] h-3.5 w-3.5 opacity-40" />
          <Snowflake className="absolute bottom-[26%] right-[8%] h-6 w-6 opacity-40" />
        </div>
      );
    case "fireworks":
      return (
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <Firework className="absolute -left-10 -top-8 h-44 w-44 text-(--inv-accent) opacity-70 @sm:h-52 @sm:w-52" />
          <Firework className="absolute -right-12 top-[10%] h-36 w-36 text-(--inv-accent-2) opacity-60 @sm:h-44 @sm:w-44" />
          <Firework className="absolute -bottom-10 right-[18%] h-28 w-28 text-(--inv-accent) opacity-45" />
          <Sparkle className="absolute left-[30%] top-[12%] h-2.5 w-2.5 text-(--inv-accent-2) opacity-80" />
          <Sparkle className="absolute left-[12%] top-[48%] h-2 w-2 text-(--inv-accent) opacity-70" />
          <Sparkle className="absolute bottom-[20%] left-[20%] h-3 w-3 text-(--inv-accent-2) opacity-70" />
        </div>
      );
    case "petals":
      return (
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <FallingPetals />
          <Sparkle className="inv-twinkle absolute left-[14%] top-[16%] h-2.5 w-2.5 text-(--inv-accent)" />
          <Sparkle className="inv-twinkle absolute right-[12%] top-[38%] h-2 w-2 text-(--inv-accent)" />
          <Sparkle className="inv-twinkle absolute bottom-[14%] left-[18%] h-3 w-3 text-(--inv-accent-2)" />
        </div>
      );
    case "pine":
      return (
        <div className="pointer-events-none absolute inset-0 text-(--inv-accent)" aria-hidden>
          <PineSprig className="absolute -left-8 -top-4 h-20 w-44 rotate-[200deg] opacity-80 @sm:h-24 @sm:w-52" />
          <PineSprig className="absolute -bottom-6 -right-10 h-20 w-44 rotate-[18deg] opacity-80 @sm:h-24 @sm:w-52" flip />
          <span className="absolute left-[12%] top-[32%] h-2 w-2 rounded-full bg-(--inv-accent-2) opacity-70" />
          <span className="absolute right-[10%] top-[18%] h-1.5 w-1.5 rounded-full bg-(--inv-accent-2) opacity-70" />
        </div>
      );
    case "watercolor":
      return (
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          <span className="absolute -left-10 top-10 h-40 w-40 rounded-full bg-(--inv-accent)/15 blur-2xl" />
          <span className="absolute -right-12 top-1/3 h-48 w-48 rounded-full bg-(--inv-accent-2)/25 blur-3xl" />
          <span className="absolute -bottom-10 left-1/4 h-36 w-36 rounded-full bg-(--inv-accent)/12 blur-2xl" />
        </div>
      );
    default:
      return null;
  }
}

/* ---------- Hero layouts ---------- */

type HeroProps = {
  invitation: StoryInvitation;
  template: InvitationTemplate;
  cover: string;
  copy: Copy;
  parts: DateParts;
  minHeight: string;
  kicker: string;
};

function HeroArch({ invitation, template, cover, copy, parts, minHeight, kicker }: HeroProps) {
  const shape = photoShapes[template.photoShape];
  return (
    <section className={cn("relative flex flex-col items-center justify-center overflow-hidden px-8 pb-14 pt-16 text-center @sm:px-12", minHeight)}>
      <HeroDecor template={template} />
      <Kicker className="relative">{kicker}</Kicker>
      <div className="relative mt-8 w-[68%] max-w-[15.5rem]">
        <div className={cn("absolute -inset-3 border border-(--inv-accent)/45", shape)} aria-hidden />
        <div className={cn("relative overflow-hidden shadow-[0_30px_50px_-30px_rgba(0,0,0,0.45)]", shape)}>
          <InvitationCoverPhoto src={cover} sizes="320px" priority />
        </div>
      </div>
      <Names invitation={invitation} template={template} className={cn("relative mt-9", nameSize(template))} />
      <Divider ornament={template.ornament} className="relative mt-6 w-44" />
      <DateLines parts={parts} copy={copy} className="relative mt-6" />
      {invitation.locationName ? <p className={cn("relative mt-1 text-sm", SOFT)}>{invitation.locationName}</p> : null}
      <ChevronDown className={cn("relative mt-10 h-5 w-5 animate-bounce opacity-60", ACCENT)} aria-hidden />
    </section>
  );
}

function HeroWreath({ invitation, template, cover, copy, parts, minHeight, kicker }: HeroProps) {
  return (
    <section className={cn("relative flex flex-col items-center justify-center overflow-hidden px-6 pb-14 pt-14 text-center @sm:px-10", minHeight)}>
      <Kicker className="relative">{kicker}</Kicker>
      <div className="relative mt-4 w-[88%] max-w-[20rem]">
        <LaurelWreath className={cn("absolute inset-0 h-full w-full", ACCENT)} />
        <div className="absolute inset-[17%] overflow-hidden rounded-full shadow-[0_30px_50px_-30px_rgba(0,0,0,0.4)] ring-4 ring-white/80">
          <InvitationCoverPhoto src={cover} sizes="320px" priority />
        </div>
        <div className="pb-[100%]" aria-hidden />
      </div>
      <Names invitation={invitation} template={template} foil className={cn("relative mt-6", nameSize(template))} />
      <Divider ornament={template.ornament} className="relative mt-5 w-44" />
      <DateLines parts={parts} copy={copy} className="relative mt-6" />
      {invitation.locationName ? <p className={cn("relative mt-1 text-sm", SOFT)}>{invitation.locationName}</p> : null}
      <ChevronDown className={cn("relative mt-10 h-5 w-5 animate-bounce opacity-60", ACCENT)} aria-hidden />
    </section>
  );
}

function HeroVellum({ invitation, template, cover, copy, parts, minHeight, kicker }: HeroProps) {
  return (
    <section className={cn("relative flex flex-col overflow-hidden px-5 pb-12 pt-5 @sm:px-8", minHeight)}>
      <div className="relative mx-auto w-[92%] max-w-[22rem]">
        <div className="inv-pebble relative aspect-[4/5] overflow-hidden shadow-[0_40px_60px_-40px_rgba(0,0,0,0.45)]">
          <InvitationCoverPhoto src={cover} sizes="400px" priority />
        </div>
        {/* A sheet of frosted vellum laid over the photo's lower edge. */}
        <div className="relative -mt-20 mx-3 rounded-[1.4rem] border border-white/70 bg-white/55 px-5 pb-7 pt-7 text-center shadow-[0_24px_50px_-30px_rgba(0,0,0,0.35)] backdrop-blur-xl @sm:px-7">
          <p className={cn("text-[10px] uppercase tracking-[0.34em]", ACCENT)} style={{ fontFamily: "var(--inv-font-body)" }}>
            {kicker}
          </p>
          <Names invitation={invitation} template={template} className={cn("mt-4", nameSize(template))} />
          <Divider ornament="line" className="mt-5" />
          <DateLines parts={parts} copy={copy} className="mt-5" />
          {invitation.locationName ? (
            <p className={cn("mt-1 text-xs uppercase tracking-[0.2em]", SOFT)} style={{ fontFamily: "var(--inv-font-body)" }}>
              {invitation.locationName}
            </p>
          ) : null}
        </div>
      </div>
      <ChevronDown className={cn("relative mx-auto mt-8 h-5 w-5 animate-bounce opacity-60", ACCENT)} aria-hidden />
    </section>
  );
}

function HeroFullbleed({ invitation, template, cover, copy, parts, minHeight, kicker }: HeroProps) {
  return (
    <section className={cn("relative flex items-end overflow-hidden", minHeight)}>
      <InvitationCoverPhoto src={cover} sizes="(min-width: 640px) 480px, 100vw" priority className="absolute inset-0" />
      <div className="absolute inset-0 bg-(--inv-bg)/15" aria-hidden />
      <div className="absolute inset-0 bg-gradient-to-t from-(--inv-bg) via-(--inv-bg)/45 to-transparent" aria-hidden />
      <DoubleFrame />
      <HeroDecor template={template} />
      <div className="relative w-full px-10 pb-16 pt-28 text-center @sm:px-14">
        {template.ornament === "girih" ? <GirihStar className={cn("mx-auto mb-5 h-10 w-10", ACCENT)} /> : null}
        <Kicker>{kicker}</Kicker>
        <Names invitation={invitation} template={template} foil className={cn("mt-5", nameSize(template))} />
        <Divider ornament={template.ornament} className="mx-auto mt-6 w-48" />
        <DateLines parts={parts} copy={copy} className="mt-6" />
        {invitation.locationName ? <p className={cn("mt-1 text-sm", SOFT)}>{invitation.locationName}</p> : null}
        <ChevronDown className={cn("mx-auto mt-8 h-5 w-5 animate-bounce opacity-60", ACCENT)} aria-hidden />
      </div>
    </section>
  );
}

function HeroEditorial({ invitation, template, cover, copy, parts, minHeight, kicker }: HeroProps) {
  return (
    <section className={cn("flex flex-col", minHeight)}>
      <div className="relative aspect-[4/5] w-full overflow-hidden">
        <InvitationCoverPhoto src={cover} sizes="(min-width: 640px) 480px, 100vw" priority />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-(--inv-bg) to-transparent" aria-hidden />
        {template.ornament === "pine" ? (
          // Fir sprigs rest on the faded bottom edge of the photo, clear of the text below.
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 text-(--inv-accent)" aria-hidden>
            <PineSprig className="absolute -left-4 bottom-0 h-16 w-36 -rotate-6 opacity-90" />
            <PineSprig className="absolute -right-4 bottom-0 h-16 w-36 rotate-6 opacity-90" flip />
          </div>
        ) : null}
      </div>
      <div className="flex flex-1 flex-col px-7 pb-12 pt-4 @sm:px-10">
        <div className={cn("flex items-center justify-between text-[10px] uppercase tracking-[0.3em]", SOFT)}>
          <span>{kicker}</span>
          <span>{parts ? parts.year : ""}</span>
        </div>
        <Names invitation={invitation} template={template} className={cn("mt-6", nameSize(template))} />
        <div className="mt-7 h-px bg-(--inv-line)" aria-hidden />
        <div className="mt-5 grid grid-cols-2 gap-5">
          <div>
            <Kicker>{copy.when}</Kicker>
            {parts ? (
              <>
                <p className="mt-2 inv-display text-lg leading-tight">
                  {parts.day} {parts.month}
                </p>
                <p className={cn("mt-0.5 text-sm capitalize", SOFT)}>
                  {parts.weekday}
                  {parts.hasTime ? ` · ${parts.time}` : ""}
                </p>
              </>
            ) : (
              <p className={cn("mt-2 text-sm", SOFT)}>{copy.dateTbd}</p>
            )}
          </div>
          <div>
            <Kicker>{copy.where}</Kicker>
            <p className="mt-2 inv-display text-lg leading-tight">{invitation.locationName || copy.placeTbd}</p>
            {invitation.city ? <p className={cn("mt-0.5 text-sm", SOFT)}>{invitation.city}</p> : null}
          </div>
        </div>
      </div>
    </section>
  );
}

function HeroFrame({ invitation, template, cover, copy, parts, minHeight, kicker }: HeroProps) {
  return (
    <section className={cn("flex items-center px-5 py-10 @sm:py-14", minHeight)}>
      <article className="relative mx-auto w-full max-w-[26rem] bg-[#f7f3ea] p-2.5 text-[#152238] shadow-[0_40px_70px_-35px_rgba(0,0,0,0.7)]">
        <div className="relative border border-[#152238]/70 px-6 pb-9 pt-8 text-center @sm:px-9">
          <div className="pointer-events-none absolute inset-1 border border-[#152238]/25" aria-hidden />
          <Kicker className="text-[#8a7340]">{kicker}</Kicker>
          <div className="relative mx-auto mt-6 w-[62%] max-w-[13rem]">
            <div className={cn("absolute -inset-2 border border-(--inv-accent)/70", photoShapes[template.photoShape])} aria-hidden />
            <div className={cn("relative overflow-hidden", photoShapes[template.photoShape])}>
              <InvitationCoverPhoto src={cover} sizes="260px" priority />
            </div>
          </div>
          <Names invitation={invitation} template={template} className={cn("mt-7", nameSize(template))} />
          <Divider ornament="line" className="mt-5" />
          <DateLines parts={parts} copy={copy} className="mt-5" soft="text-[#152238]/65" />
          {invitation.locationName ? <p className="mt-1 text-sm text-[#152238]/65">{invitation.locationName}</p> : null}
        </div>
      </article>
    </section>
  );
}

const heroes: Record<Exclude<InvitationTemplate["layout"], "nikoh">, (props: HeroProps) => ReactNode> = {
  arch: HeroArch,
  wreath: HeroWreath,
  vellum: HeroVellum,
  fullbleed: HeroFullbleed,
  editorial: HeroEditorial,
  frame: HeroFrame,
};

/* ---------- Sections ---------- */

function Section({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("py-7 @sm:py-9", className)}>{children}</section>;
}

function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("rounded-[1.6rem] bg-(--inv-surface) p-4 ring-1 ring-(--inv-line) backdrop-blur-sm @xs:p-5 @sm:p-7", className)}>{children}</div>;
}

/* ---------- The story ---------- */

export function InvitationStory({
  invitation,
  locale,
  dictionary,
  preview = false,
  onRsvp,
  className,
}: {
  invitation: StoryInvitation;
  locale: string;
  dictionary: Dictionary;
  /** Studio mode: shorter hero, debounced map, inert RSVP form. */
  preview?: boolean;
  onRsvp?: (payload: RsvpPayload) => Promise<boolean>;
  className?: string;
}) {
  const copy = dictionary.invitations;
  const template = getInvitationTemplate(invitation.template);
  const cover = invitation.coverImage || template.coverImage;
  const parts = invitationDateParts(invitation.date, locale);
  const countdown = useInvitationCountdown(invitation.countdownEnabled === false ? null : invitation.date);
  const rawMapQuery = invitationMapQuery(invitation);
  const mapQuery = useDebounced(rawMapQuery, preview ? 900 : 0);
  const mapHref = invitationMapLink(invitation.mapUrl, rawMapQuery);
  const schedule = (invitation.schedule || []).filter((item) => item.title?.trim());
  const minHeight = preview ? "min-h-[38rem]" : "min-h-[100svh]";
  const rsvpEnabled = invitation.rsvpEnabled !== false;

  const rsvpForm = rsvpEnabled ? (
    <InvitationRsvpForm dictionary={dictionary} onSubmit={onRsvp} preview={preview} accentClass={ACCENT} softClass={SOFT} dark={template.dark} />
  ) : null;

  if (template.layout === "nikoh") {
    return (
      <div className={cn("@container", className)} style={invitationThemeStyle(template)}>
        <NikohInvitation
          invitation={invitation}
          locale={locale}
          afterDetails={rsvpForm ? <div className="border border-[#e4d3ae] bg-[#fbf6ea] px-5 py-6 text-[#2a1a0e]">{rsvpForm}</div> : null}
        />
        <div className="h-24" />
      </div>
    );
  }

  const Hero = heroes[template.layout];
  const event = getInvitationEvent(invitation.eventType);
  const kicker = event.kicker[(["ru", "uz", "en"].includes(locale) ? locale : "ru") as "ru" | "uz" | "en"];
  const placeLine = [invitation.address, invitation.city].filter(Boolean).join(", ");

  return (
    <div
      className={cn("@container inv-body text-(--inv-ink)", className)}
      style={{ ...invitationThemeStyle(template), backgroundColor: template.theme.bg, backgroundImage: template.theme.bgImage }}
    >
      {template.fontsHref ? <link rel="stylesheet" href={template.fontsHref} /> : null}
      <Hero invitation={invitation} template={template} cover={cover} copy={copy} parts={parts} minHeight={minHeight} kicker={kicker} />

      <div className="mx-auto max-w-[30rem] px-4 pb-28 pt-4 @xs:px-6 @sm:px-8">
        {invitation.message?.trim() ? (
          <Section className="text-center">
            <Divider ornament={template.ornament} className="mx-auto w-44" />
            <p className="mx-auto mt-6 max-w-sm inv-display text-[1.45rem] italic leading-[1.5] text-balance @sm:text-[1.7rem]">{invitation.message}</p>
          </Section>
        ) : null}

        {countdown ? (
          <Section className="text-center">
            <Kicker>{copy.countdown}</Kicker>
            {countdown.done ? (
              <p className="mt-4 inv-display text-3xl">{copy.todayTitle}</p>
            ) : (
              <div className="mt-5 flex items-start justify-center">
                {(
                  [
                    [countdown.days, copy.days],
                    [countdown.hours, copy.hours],
                    [countdown.minutes, copy.minutes],
                    [countdown.seconds, copy.seconds],
                  ] as const
                ).map(([value, label], index) => (
                  <Fragment key={label}>
                    {index > 0 ? <span className={cn("mx-1 mt-1 inv-display text-2xl leading-none opacity-50 @xs:mx-2 @sm:mx-3 @sm:text-3xl", ACCENT)}>·</span> : null}
                    <div className="min-w-[2.6rem] text-center @xs:min-w-[3.4rem]">
                      {/* Seconds differ between the server render and hydration; the ticking interval corrects them at once. */}
                      <p className="inv-display text-[1.9rem] leading-none tabular-nums @xs:text-[2.4rem] @sm:text-5xl" suppressHydrationWarning>
                        {String(value).padStart(2, "0")}
                      </p>
                      <p className={cn("mt-2 text-[10px] uppercase tracking-[0.22em]", SOFT)}>{label}</p>
                    </div>
                  </Fragment>
                ))}
              </div>
            )}
          </Section>
        ) : null}

        <Section>
          <div className="text-center">
            <Kicker>{copy.detailsKicker}</Kicker>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 @xs:gap-5">
            <div className="border-r border-(--inv-line) pr-3 text-center @xs:pr-4">
              <Kicker className={SOFT}>{copy.when}</Kicker>
              {parts ? (
                <>
                  <p className="mt-3 inv-display text-[2.8rem] leading-none tabular-nums @xs:text-[3.4rem] @sm:text-6xl">{parts.day}</p>
                  <p className="mt-2 text-xs uppercase tracking-[0.24em]">{parts.month}</p>
                  <p className={cn("mt-2 text-sm capitalize", SOFT)}>
                    {parts.weekday}
                    {parts.hasTime ? ` · ${parts.time}` : ""}
                  </p>
                </>
              ) : (
                <p className={cn("mt-3 text-sm", SOFT)}>{copy.dateTbd}</p>
              )}
            </div>
            <div className="pl-1 text-center">
              <Kicker className={SOFT}>{copy.where}</Kicker>
              <p className="mt-3 inv-display text-lg leading-tight text-balance @xs:text-xl @sm:text-2xl">{invitation.locationName || copy.placeTbd}</p>
              {placeLine ? <p className={cn("mt-2 text-sm leading-5", SOFT)}>{placeLine}</p> : null}
            </div>
          </div>
          {mapQuery || coordsFromMapUrl(invitation.mapUrl) ? (
            <div className="mt-7 overflow-hidden rounded-[1.4rem] ring-1 ring-(--inv-line)">
              <iframe title={copy.map} src={invitationMapEmbedSrc(mapQuery, locale, invitation.mapUrl)} className="h-52 w-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
            </div>
          ) : null}
          <div className="mt-5 flex flex-wrap justify-center gap-1.5 @xs:gap-2">
            {mapHref ? (
              <Pill href={mapHref}>
                <MapPin className="h-4 w-4" aria-hidden />
                {copy.openMap}
              </Pill>
            ) : null}
            {parts ? (
              <Pill href={googleCalendarUrl(invitation)}>
                <CalendarPlus className="h-4 w-4" aria-hidden />
                {copy.addToCalendar}
              </Pill>
            ) : null}
            {parts ? (
              <Pill href={icsDataUrl(invitation)} download="invitation.ics">
                .ics
              </Pill>
            ) : null}
          </div>
        </Section>

        {schedule.length > 0 ? (
          <Section>
            <div className="text-center">
              <Kicker>{copy.schedule}</Kicker>
            </div>
            <ol className="mx-auto mt-6 max-w-sm">
              {schedule.map((item, index) => (
                <li key={`${item.title}-${index}`} className="grid grid-cols-[3rem_auto_1fr] gap-x-3 @xs:grid-cols-[3.6rem_auto_1fr] @xs:gap-x-4">
                  <span className={cn("pt-1 text-sm tabular-nums tracking-wide", ACCENT)}>{item.time || ""}</span>
                  <span className="flex flex-col items-center">
                    <span className="mt-2 h-2 w-2 rounded-full bg-(--inv-accent)" />
                    {index < schedule.length - 1 ? <span className="w-px flex-1 bg-(--inv-line)" /> : null}
                  </span>
                  <span className="pb-6">
                    <span className="block inv-display text-xl leading-tight @sm:text-2xl">{item.title}</span>
                    {item.description ? <span className={cn("mt-1 block text-sm", SOFT)}>{item.description}</span> : null}
                  </span>
                </li>
              ))}
            </ol>
          </Section>
        ) : null}

        {invitation.dressCode?.trim() ? (
          <Section className="text-center">
            <Kicker>{copy.dressCode}</Kicker>
            <p className="mt-3 inv-display text-3xl @sm:text-4xl">{invitation.dressCode}</p>
          </Section>
        ) : null}

        {rsvpForm ? (
          <Section>
            <Panel>{rsvpForm}</Panel>
          </Section>
        ) : null}

        <Section className="text-center">
          <Divider ornament={template.ornament} className="mx-auto w-44" />
          <Kicker className="mt-6">{copy.closingKicker}</Kicker>
          <p className={cn("mt-3", template.nameStyle === "script" ? "inv-script text-5xl @sm:text-6xl" : "inv-display text-3xl @sm:text-4xl")}>{copy.closingTitle}</p>
          <p className={cn("mt-4 text-sm", SOFT)}>
            {event.signed?.[locale as "ru" | "uz" | "en"] ?? copy.closingSigned} {invitationHeadline(invitation, false) || "—"}
          </p>
        </Section>
      </div>
    </div>
  );
}
