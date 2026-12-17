"use client";

import type { CSSProperties, ReactNode } from "react";
import type { Invitation } from "@/domain/types";
import { InvitationCoverPhoto } from "@/modules/workspace/invitation-cover-photo";
import {
  invitationMapEmbedSrc,
  invitationMapLink,
  invitationMapQuery,
  useInvitationCountdown,
} from "@/modules/workspace/invitation-widgets";
import { isLocale, type Locale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { uzCopy } from "@/shared/i18n/uzbek";
import { formatDate, localDate } from "@/shared/lib/format";
import { cn } from "@/shared/lib/cn";

const NIKOH_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Italianno&family=Noto+Naskh+Arabic:wght@500;600&display=swap";

const bodyStyle: CSSProperties = {
  fontFamily: '"Cormorant Garamond", Georgia, "Times New Roman", serif',
};

const scriptStyle: CSSProperties = {
  fontFamily: 'Italianno, "Cormorant Garamond", Georgia, serif',
};

const arabicStyle: CSSProperties = {
  fontFamily: '"Noto Naskh Arabic", "Cormorant Garamond", serif',
};

const compassSvg = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><g fill="none" stroke="#c6a15a" stroke-opacity="0.35" stroke-width="1"><circle cx="80" cy="80" r="34"/><circle cx="80" cy="80" r="6"/><path d="M80 36v88M36 80h88M51 51l58 58M109 51L51 109"/></g></svg>`,
);

export const nikohBackdrop: CSSProperties = {
  backgroundColor: "#f5ead0",
  backgroundImage: `url("data:image/svg+xml,${compassSvg}")`,
  backgroundSize: "168px 168px",
};

const copy = uzCopy({
  ru: {
    eyebrow: "Приглашение на никах",
    bismillah: "Бисмиллахир Рахманир Рахим",
    greeting: "Ассалому алайкум",
    dear: "Дорогой наш гость",
    fallback:
      "Нам очень хотелось бы видеть вас рядом в этот благословенный вечер — одного из самых близких людей в нашей жизни.",
    verseTitle: "Благословенное слово",
    verse:
      "«Из Его знамений — то, что Он сотворил для вас супруг из вас самих, чтобы вы находили в них покой, и установил между вами любовь и милость. Воистину, в этом — знамения для людей размышляющих.»",
    verseSource: "Сура Ар-Рум, 21 аят",
    countdownKicker: "Долгожданный день",
    countdownTitle: "До нашего торжества",
    today: "Сегодня наш счастливый день!",
    hostsKicker: "С глубоким уважением",
    hostsTitle: "Приглашают",
    groom: "Жених",
    bride: "Невеста",
    detailsKicker: "Подробности",
    detailsTitle: "Когда и где",
    date: "Дата",
    time: "Время",
    place: "Место",
    closing: "Пусть ваш визит наполнит наши сердца светом.",
    await: "Мы будем вас ждать",
    families: "Семьи жениха и невесты",
    evening: "Вечерняя церемония",
    day: "Дневная церемония",
    morning: "Утренняя церемония",
  },
  uz: {
    eyebrow: "Nikoh toʻyi taklifnomasi",
    bismillah: "Bismillahir Rahmonir Rahim",
    greeting: "Assalomu alaykum",
    dear: "Aziz mehmonimiz",
    fallback:
      "Sizni eng yaqin insonlarimizdan biri sifatida hayotimizning bu muborak oqshomida yonimizda koʻrishni juda istardik.",
    verseTitle: "Muborak kalom",
    verse:
      "«Sizlar uchun oʻzingizdan juftlar yaratganligi va u bilan oromga ega boʻlishingiz uchun oralaringizga muhabbat va rahmat solib qoʻyganligi Uning oyatlaridandir. Albatta, bunda tafakkur qiluvchi qavm uchun oyatlar bordir.»",
    verseSource: "Rum surasi, 21-oyat",
    countdownKicker: "Murodbaxsh",
    countdownTitle: "Toʻyimizgacha",
    today: "Bugun bizning baxtli kunimiz!",
    hostsKicker: "Chuqur ehtirom bilan",
    hostsTitle: "Taklif etuvchilar",
    groom: "Kuyov",
    bride: "Kelin",
    detailsKicker: "Tafsilotlar",
    detailsTitle: "Qachon va qayerda",
    date: "Sana",
    time: "Vaqt",
    place: "Joy",
    closing: "Tashrifingiz bilan qalblarimiz nurga toʻlsin.",
    await: "Sizni kutib qolamiz",
    families: "Kuyov va kelin oilalari",
    evening: "Kechki marosim",
    day: "Kunduzgi marosim",
    morning: "Ertalabki marosim",
  },
  en: {
    eyebrow: "Nikoh invitation",
    bismillah: "Bismillahir Rahmanir Rahim",
    greeting: "Assalomu alaykum",
    dear: "Dear guest",
    fallback: "We would be honoured to have you beside us on this blessed evening, as one of the people closest to our hearts.",
    verseTitle: "Blessed word",
    verse:
      "“And of His signs is that He created for you from yourselves mates that you may find tranquillity in them; and He placed between you affection and mercy. Indeed in that are signs for a people who give thought.”",
    verseSource: "Surah Ar-Rum, verse 21",
    countdownKicker: "The awaited day",
    countdownTitle: "Until our celebration",
    today: "Today is our happy day!",
    hostsKicker: "With deep respect",
    hostsTitle: "Your hosts",
    groom: "Groom",
    bride: "Bride",
    detailsKicker: "Details",
    detailsTitle: "When and where",
    date: "Date",
    time: "Time",
    place: "Place",
    closing: "May your visit fill our hearts with light.",
    await: "We will be waiting for you",
    families: "The families of the groom and bride",
    evening: "Evening ceremony",
    day: "Afternoon ceremony",
    morning: "Morning ceremony",
  },
} as const);

type NikohInvitationData = Pick<
  Invitation,
  "brideName" | "groomName" | "date" | "locationName" | "address" | "city" | "message" | "template"
> &
  Partial<Pick<Invitation, "coverImage" | "dressCode" | "schedule" | "mapUrl" | "countdownEnabled">>;

export function NikohInvitation({
  invitation,
  locale,
  compact = false,
  afterDetails,
}: {
  invitation: NikohInvitationData;
  locale: string;
  compact?: boolean;
  afterDetails?: ReactNode;
}) {
  const lang: Locale = isLocale(locale) ? locale : "ru";
  const text = copy[lang];
  const dictionary = getDictionary(lang).invitations;
  const countdown = useInvitationCountdown(invitation.countdownEnabled === false ? null : invitation.date);
  const when = dateParts(invitation.date, lang);
  const ceremony = when ? (when.hours >= 17 ? text.evening : when.hours >= 12 ? text.day : text.morning) : "";
  const message = invitation.message?.trim() || text.fallback;
  const placeLine = [invitation.address, invitation.city].filter(Boolean).join(", ");
  const mapQuery = invitationMapQuery(invitation);
  const mapHref = invitationMapLink(invitation.mapUrl, mapQuery);
  const schedule = (invitation.schedule || []).filter((item) => item.title?.trim());

  return (
    <article
      className={cn("relative text-[#2a1a0e]", compact ? "px-1 py-3" : "px-1 py-6 sm:py-10")}
      style={{ ...nikohBackdrop, ...bodyStyle }}
    >
      <link rel="stylesheet" href={NIKOH_FONTS_HREF} />
      <div className="mx-auto flex max-w-md flex-col items-center text-center">
        <div className="mb-6 flex gap-3" aria-hidden>
          <span className="h-2.5 w-2.5 rounded-full bg-[#3a2a22]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#3a2a22]" />
        </div>

        <p
          style={arabicStyle}
          className={cn("text-[1.65rem] leading-tight text-[#3a2a22]", compact && "text-2xl")}
          dir="rtl"
          lang="ar"
        >
          بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
        </p>
        <p className="mt-2 text-sm italic tracking-wide text-[#8a6a32]">{text.bismillah}</p>
        <p className="mt-5 text-[11px] uppercase tracking-[0.38em] text-[#9a7b45]">{text.eyebrow}</p>

        <div className={cn("relative mt-8 w-full", compact ? "max-w-[15rem]" : "max-w-[18rem]")}>
          <div className="mb-1 flex items-end justify-between px-2">
            <Karnay />
            <Karnay flip />
          </div>
          <div
            className="mx-auto flex aspect-square w-[86%] flex-col items-center justify-center rounded-full border-[3px] border-[#e6c98a] px-6 text-[#f8e7c4] shadow-[0_22px_40px_-24px_rgba(90,20,30,0.8)]"
            style={{
              backgroundColor: "#6e1c2a",
              backgroundImage:
                "linear-gradient(45deg, rgba(248,220,160,0.16) 25%, transparent 25%), linear-gradient(-45deg, rgba(248,220,160,0.16) 25%, transparent 25%), radial-gradient(circle at 50% 42%, #9a3040, #5c1522 72%)",
              backgroundSize: "16px 16px, 16px 16px, auto",
            }}
          >
            <p style={scriptStyle} className={cn( "leading-none text-[#f8e7c4]", compact ? "text-4xl" : "text-5xl")}>
              {invitation.groomName || "—"}
            </p>
            <p className="my-1 text-lg text-[#e6c98a]">&</p>
            <p style={scriptStyle} className={cn( "leading-none text-[#f8e7c4]", compact ? "text-4xl" : "text-5xl")}>
              {invitation.brideName || "—"}
            </p>
          </div>
        </div>

        {when ? (
          <div className={cn("mt-10 grid w-full grid-cols-[1fr_auto_1fr] items-center gap-3", compact && "mt-6")}>
            <div>
              <p className={cn("font-medium tracking-wide text-[#6b2430]", compact ? "text-2xl" : "text-4xl")}>{when.stamp}</p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.28em] text-[#9a7b45]">{when.weekday}</p>
            </div>
            <Clock />
            <div>
              <p className={cn("font-medium tracking-wide text-[#6b2430]", compact ? "text-2xl" : "text-4xl")}>
                {when.clock}
                <span className="ml-1 align-middle text-sm tracking-[0.14em]">{when.ampm}</span>
              </p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.28em] text-[#9a7b45]">{ceremony}</p>
            </div>
          </div>
        ) : null}

        <Ribbon className={compact ? "mt-8" : "mt-14"}>{text.greeting}</Ribbon>
        <h2 style={scriptStyle} className={cn( "mt-4 text-[#6b2430]", compact ? "text-4xl" : "text-6xl")}>{text.dear}</h2>
        <p className={cn("mt-4 max-w-sm italic leading-7 text-[#3a2a22]/90", compact ? "text-sm" : "text-lg")}>{message}</p>
        <div className="mt-6 h-px w-16 bg-[#c6a15a]" />

        <Ribbon className={compact ? "mt-8" : "mt-14"}>{text.verseTitle}</Ribbon>
        <blockquote
          className={cn(
            "mt-4 w-full border border-[#e4d3ae] bg-[#fbf6ea]/90 px-5 py-6 italic leading-7 text-[#3a2a22] shadow-[0_10px_24px_-20px_rgba(80,50,20,0.45)]",
            compact ? "text-sm" : "text-lg",
          )}
        >
          {text.verse}
          <footer className="mt-4 text-[11px] uppercase tracking-[0.22em] text-[#9a7b45] not-italic">— {text.verseSource}</footer>
        </blockquote>

        {countdown ? (
          <section className={cn("w-full py-10", compact ? "mt-6" : "mt-4")}>
            <Ribbon>{text.countdownKicker}</Ribbon>
            <h2 style={scriptStyle} className={cn( "mt-3 text-[#6b2430]", compact ? "text-4xl" : "text-5xl")}>{text.countdownTitle}</h2>
            {countdown.done ? (
              <p className="mt-5 text-lg italic text-[#8a6a32]">{text.today}</p>
            ) : (
              <div className="mt-6 grid grid-cols-4 gap-2 pr-12">
                {(
                  [
                    [countdown.days, dictionary.days],
                    [countdown.hours, dictionary.hours],
                    [countdown.minutes, dictionary.minutes],
                    [countdown.seconds, dictionary.seconds],
                  ] as const
                ).map(([value, label]) => (
                  <div key={label}>
                    <p className={cn("tabular-nums text-[#6b2430]", compact ? "text-2xl" : "text-4xl")}>{String(value).padStart(2, "0")}</p>
                    <p className="mt-1 text-[10px] uppercase tracking-[0.18em] text-[#9a7b45]">{label}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : null}

        <Ribbon className="mt-2">{text.hostsKicker}</Ribbon>
        <h2 style={scriptStyle} className={cn( "mt-3 text-[#6b2430]", compact ? "text-4xl" : "text-5xl")}>{text.hostsTitle}</h2>
        {invitation.coverImage ? (
          <div className={cn("mt-6 w-full overflow-hidden border border-[#e6c98a] bg-[#fbf6ea] p-2", compact ? "max-w-[16rem]" : "max-w-sm")}>
            <div className="relative aspect-[4/5] w-full overflow-hidden">
              <InvitationCoverPhoto src={invitation.coverImage} sizes={compact ? "240px" : "420px"} priority={!compact} />
            </div>
          </div>
        ) : null}
        <p className="mt-5 text-[10px] uppercase tracking-[0.32em] text-[#9a7b45]">{text.groom}</p>
        <p style={scriptStyle} className={cn( "text-[#6b2430]", compact ? "text-4xl" : "text-5xl")}>{invitation.groomName || "—"}</p>
        <p className="my-1 text-2xl text-[#c6a15a]">&</p>
        <p className="text-[10px] uppercase tracking-[0.32em] text-[#9a7b45]">{text.bride}</p>
        <p style={scriptStyle} className={cn( "text-[#6b2430]", compact ? "text-4xl" : "text-5xl")}>{invitation.brideName || "—"}</p>

        <Ribbon className={compact ? "mt-8" : "mt-14"}>{text.detailsKicker}</Ribbon>
        <h2 style={scriptStyle} className={cn( "mt-3 text-[#6b2430]", compact ? "text-4xl" : "text-5xl")}>{text.detailsTitle}</h2>
        <div className="relative mt-6 w-full border border-[#e4d3ae] bg-[#fbf6ea] px-5 py-5 text-left">
          <Corner className="left-1.5 top-1.5" />
          <Corner className="right-1.5 top-1.5" />
          <Corner className="bottom-1.5 left-1.5" />
          <Corner className="bottom-1.5 right-1.5" />
          {when ? <DetailRow label={text.date} value={`${formatDate(invitation.date, lang)} · ${when.weekday}`} /> : null}
          {when ? <DetailRow label={text.time} value={when.time24} /> : null}
          <DetailRow label={text.place} value={invitation.locationName || "—"} note={placeLine} />
          {invitation.dressCode ? <DetailRow label={dictionary.dressCode} value={invitation.dressCode} /> : null}
          {schedule.length > 0 ? (
            <div className="mt-4 border-t border-dashed border-[#e4d3ae] pt-4">
              <p className="text-[10px] uppercase tracking-[0.28em] text-[#9a7b45]">{dictionary.schedule}</p>
              <ol className="mt-2 space-y-2">
                {schedule.map((item, index) => (
                  <li key={`${item.title}-${index}`} className="grid grid-cols-[3.5rem_1fr] gap-3 text-base">
                    <span className="tabular-nums text-[#8a6a32]">{item.time || "—"}</span>
                    <span>
                      <span className="block">{item.title}</span>
                      {item.description ? <span className="block text-sm italic text-[#3a2a22]/70">{item.description}</span> : null}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
          {mapQuery && !compact ? (
            <div className="mt-4 overflow-hidden border border-[#e4d3ae]">
              <iframe
                title={dictionary.map}
                src={invitationMapEmbedSrc(mapQuery, lang, invitation.mapUrl)}
                className="h-52 w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          ) : null}
          {mapHref ? (
            <a href={mapHref} target="_blank" rel="noreferrer" className="mt-3 inline-flex text-sm text-[#8a6a32] underline decoration-[#c6a15a] underline-offset-4">
              {dictionary.openMap}
            </a>
          ) : null}
        </div>

        {afterDetails ? <div className="mt-8 w-full text-left">{afterDetails}</div> : null}

        <div className={cn("w-full border border-[#e4d3ae] bg-[#fbf6ea]/80 px-6 py-7", compact ? "mt-8" : "mt-12")}>
          <p style={scriptStyle} className={cn( "text-[#6b2430]", compact ? "text-3xl" : "text-4xl")}>{text.closing}</p>
        </div>
        <p className="mt-6 text-[11px] uppercase tracking-[0.32em] text-[#9a7b45]">— {text.await} —</p>
        <p className="mt-8 text-[11px] uppercase tracking-[0.28em] text-[#8a6a32]">— {text.families} —</p>
      </div>
    </article>
  );
}

function dateParts(iso: string | null | undefined, locale: string) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const pad = (value: number) => String(value).padStart(2, "0");
  const hours = date.getHours();
  const hour12 = hours % 12 || 12;
  return {
    stamp: `${pad(date.getDate())}·${pad(date.getMonth() + 1)}·${String(date.getFullYear()).slice(-2)}`,
    weekday: localDate(date, locale, { weekday: "long" }),
    clock: `${pad(hour12)}:${pad(date.getMinutes())}`,
    time24: `${pad(hours)}:${pad(date.getMinutes())}`,
    ampm: hours >= 12 ? "PM" : "AM",
    hours,
  };
}

function Ribbon({ children, className }: { children: string; className?: string }) {
  return (
    <div className={cn("flex items-center justify-center gap-3 text-[10px] uppercase tracking-[0.38em] text-[#9a7b45]", className)}>
      <span className="h-px w-8 bg-gradient-to-r from-transparent to-[#c6a15a] sm:w-12" />
      <span>{children}</span>
      <span className="h-px w-8 bg-gradient-to-l from-transparent to-[#c6a15a] sm:w-12" />
    </div>
  );
}

function Karnay({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 128 52" className={cn("h-9 w-[4.5rem] text-[#b8893d] sm:h-11 sm:w-24", flip && "-scale-x-100")} aria-hidden>
      <path d="M6 34c22-2 40-14 62-14 8 0 14 2 20 5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M82 20c12 1 28 8 40 12-10 8-24 9-40 3 2-6 2-11 0-15z" fill="currentColor" />
      <circle cx="10" cy="34" r="3.2" fill="currentColor" />
    </svg>
  );
}

function Clock() {
  return (
    <div className="relative h-14 w-14 rounded-full border border-[#c6a15a] text-[#8a6a32]" aria-hidden>
      <span className="absolute left-1/2 top-[18%] h-[30%] w-px -translate-x-1/2 bg-current" />
      <span className="absolute left-1/2 top-1/2 h-px w-[28%] origin-left -translate-y-1/2 rotate-90 bg-current" />
      <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#6b2430]" />
    </div>
  );
}

function Corner({ className }: { className?: string }) {
  return <span aria-hidden className={cn("absolute h-2 w-2 rotate-45 border border-[#c6a15a] bg-[#f5ead0]", className)} />;
}

function DetailRow({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="border-t border-dashed border-[#e4d3ae] py-3 first:border-t-0 first:pt-1">
      <p className="text-[10px] uppercase tracking-[0.28em] text-[#9a7b45]">{label}</p>
      <p className="mt-1 text-lg text-[#6b2430]">{value}</p>
      {note ? <p className="text-sm italic text-[#3a2a22]/75">{note}</p> : null}
    </div>
  );
}
