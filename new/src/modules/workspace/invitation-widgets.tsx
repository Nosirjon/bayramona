"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/shared/lib/cn";
import { musicPresetFor, youtubeIdFromUrl } from "@/modules/workspace/invitation-music";
import { MUSIC_START_EVENT } from "@/modules/workspace/invitation-opener";

export function useInvitationCountdown(iso?: string | null) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!iso) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [iso]);

  return useMemo(() => {
    if (!iso) return null;
    const target = new Date(iso).getTime();
    if (Number.isNaN(target)) return null;
    const diff = Math.max(0, target - now);
    return {
      days: Math.floor(diff / 86_400_000),
      hours: Math.floor((diff % 86_400_000) / 3_600_000),
      minutes: Math.floor((diff % 3_600_000) / 60_000),
      seconds: Math.floor((diff % 60_000) / 1000),
      done: diff <= 0,
    };
  }, [iso, now]);
}

export function InvitationCountdown({
  parts,
  title,
  labels,
  accentClass,
  softClass,
}: {
  parts: { days: number; hours: number; minutes: number; seconds: number };
  title: string;
  labels: { days: string; hours: string; minutes: string; seconds: string };
  accentClass: string;
  softClass: string;
}) {
  const cells = [
    [parts.days, labels.days],
    [parts.hours, labels.hours],
    [parts.minutes, labels.minutes],
    [parts.seconds, labels.seconds],
  ] as const;

  return (
    <div>
      <p className={cn("text-xs uppercase tracking-[0.22em]", accentClass)}>{title}</p>
      <div className="mt-4 grid grid-cols-4 gap-2">
        {cells.map(([value, label]) => (
          <div key={label} className="rounded-2xl bg-black/5 px-2 py-3 text-center">
            {/* Seconds differ between the server render and hydration; the interval corrects them at once. */}
            <p className="font-display text-2xl tabular-nums sm:text-3xl" suppressHydrationWarning>
              {String(value).padStart(2, "0")}
            </p>
            <p className={cn("mt-1 text-[10px] uppercase tracking-widest", softClass)}>{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function invitationMapQuery(parts: { locationName?: string | null; address?: string | null; city?: string | null }) {
  return [parts.locationName, parts.address, parts.city].map((item) => item?.trim()).filter(Boolean).join(", ");
}

export type MapCoords = { lat: number; lng: number };

function validCoords(lat: number, lng: number): MapCoords | null {
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && (lat !== 0 || lng !== 0) ? { lat, lng } : null;
}

/** Reads a pin out of a Yandex, Google or 2GIS maps link (or our own "lat,lng"). Short links give null. */
export function coordsFromMapUrl(url: string | null | undefined): MapCoords | null {
  if (!url) return null;
  const text = decodeURIComponent(url.trim());
  const plain = text.match(/^(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)$/);
  if (plain) return validCoords(Number(plain[1]), Number(plain[2]));
  try {
    const parsed = new URL(text);
    const host = parsed.hostname;
    const params = parsed.searchParams;
    if (/yandex\./.test(host)) {
      // Yandex puts longitude first: pt=69.279,41.311 / ll=69.279,41.311
      const point = params.get("pt") || params.get("ll");
      const m = point?.match(/(-?\d+\.?\d*),(-?\d+\.?\d*)/);
      if (m) return validCoords(Number(m[2]), Number(m[1]));
    }
    if (/2gis\./.test(host)) {
      const m = (params.get("m") || parsed.pathname).match(/(-?\d{2,3}\.\d+)[,%2C]+(-?\d{2}\.\d+)/);
      if (m) return validCoords(Number(m[2]), Number(m[1]));
    }
    if (/google\.|goo\.gl|maps\.app/.test(host)) {
      const at = parsed.pathname.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
      if (at) return validCoords(Number(at[1]), Number(at[2]));
      const q = params.get("q") || params.get("query") || params.get("ll") || params.get("destination");
      const m = q?.match(/^(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)$/);
      if (m) return validCoords(Number(m[1]), Number(m[2]));
    }
    const generic = text.match(/(-?\d{2}\.\d{3,})\s*,\s*(-?\d{2,3}\.\d{3,})/);
    if (generic) return validCoords(Number(generic[1]), Number(generic[2]));
  } catch {
    return null;
  }
  return null;
}

/** A Yandex Maps link to an exact point; opens the maps app on phones. */
export function mapUrlForCoords({ lat, lng }: MapCoords) {
  const pt = `${lng.toFixed(6)},${lat.toFixed(6)}`;
  return `https://yandex.ru/maps/?pt=${pt}&ll=${pt}&z=17&l=map`;
}

/** Guest-side map: an exact pin when the link carries coordinates, otherwise a search by name and address. */
export function invitationMapEmbedSrc(query: string, locale: string, mapUrl?: string | null) {
  const lang = locale === "uz" ? "uz_UZ" : locale === "en" ? "en_US" : "ru_RU";
  const coords = coordsFromMapUrl(mapUrl);
  if (coords) {
    const pt = `${coords.lng.toFixed(6)},${coords.lat.toFixed(6)}`;
    return `https://yandex.ru/map-widget/v1/?ll=${pt}&pt=${pt},pm2rdm&z=17&lang=${lang}`;
  }
  return `https://yandex.ru/map-widget/v1/?text=${encodeURIComponent(query)}&z=16&lang=${lang}`;
}

export function invitationMapLink(mapUrl: string | null | undefined, query: string) {
  if (mapUrl) return mapUrl;
  if (!query) return "";
  return `https://yandex.ru/maps/?text=${encodeURIComponent(query)}`;
}

export function InvitationMap({
  query,
  mapUrl,
  locale,
  title,
  openLabel,
  className,
  compact = false,
}: {
  query: string;
  mapUrl?: string | null;
  locale: string;
  title: string;
  openLabel: string;
  className?: string;
  compact?: boolean;
}) {
  const href = invitationMapLink(mapUrl, query);
  if (!query && !href) return null;

  return (
    <div className={className}>
      <h2 className={cn("font-display", compact ? "text-xl" : "text-3xl")}>{title}</h2>
      {query ? <p className="mt-3 text-sm opacity-75">{query}</p> : null}
      {query ? (
        <div className="mt-5 overflow-hidden rounded-2xl ring-1 ring-current/10">
          <iframe
            title={title}
            src={invitationMapEmbedSrc(query, locale, mapUrl)}
            className={cn("w-full border-0", compact ? "h-40" : "h-56")}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      ) : null}
      {href ? (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-flex rounded-full border border-current/20 px-5 py-2.5 text-sm transition hover:bg-black/5"
        >
          {openLabel}
        </a>
      ) : null}
    </div>
  );
}

export function InvitationMusicPlayer({
  src,
  playLabel,
  pauseLabel,
  floating = false,
  appearance = "bar",
  positionClass,
  autoStart = false,
}: {
  src?: string | null;
  playLabel: string;
  pauseLabel: string;
  floating?: boolean;
  appearance?: "bar" | "seal" | "dot";
  /** Overrides the floating placement (e.g. `absolute` inside a phone frame). */
  positionClass?: string;
  /** Guest page: begin playing on the envelope tap or the first gesture on the page. */
  autoStart?: boolean;
}) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [youtubeOn, setYoutubeOn] = useState(false);
  const preset = musicPresetFor(src);
  const youtubeId = youtubeIdFromUrl(src);
  const label = preset?.name ? preset.credit : youtubeId ? "YouTube" : playLabel;

  const [lastSrc, setLastSrc] = useState(src);
  if (lastSrc !== src) {
    setLastSrc(src);
    setPlaying(false);
    setYoutubeOn(false);
  }

  useEffect(() => {
    audioRef.current?.pause();
  }, [src]);

  // Guest page: start on the envelope tap, and as a fallback on the first tap or key anywhere.
  // Browsers only allow sound after a user gesture, so these are the moments it can begin.
  useEffect(() => {
    if (!autoStart || !src) return;
    const start = () => {
      if (youtubeId) {
        setYoutubeOn(true);
        setPlaying(true);
        return;
      }
      const audio = audioRef.current;
      if (!audio || !audio.paused) return;
      audio.play().then(() => setPlaying(true)).catch(() => {});
    };
    const onGesture = () => {
      start();
      cleanupGesture();
    };
    const cleanupGesture = () => {
      window.removeEventListener("pointerup", onGesture);
      window.removeEventListener("keydown", onGesture);
    };
    window.addEventListener(MUSIC_START_EVENT, start);
    window.addEventListener("pointerup", onGesture);
    window.addEventListener("keydown", onGesture);
    return () => {
      window.removeEventListener(MUSIC_START_EVENT, start);
      cleanupGesture();
    };
  }, [autoStart, src, youtubeId]);

  if (!src) return null;

  function toggle() {
    if (youtubeId) {
      setYoutubeOn((current) => !current);
      setPlaying((current) => !current);
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
      return;
    }
    audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }

  const seal = appearance === "seal" || appearance === "dot";

  return (
    <div
      className={cn(
        positionClass
          ? positionClass
          : floating
          ? seal
            ? "fixed bottom-[5.4rem] right-4 z-[60] md:bottom-8 md:right-8"
            : "fixed bottom-[5.4rem] left-1/2 z-[60] -translate-x-1/2 md:bottom-5"
          : "relative",
      )}
    >
      {youtubeId ? null : <audio ref={audioRef} src={src} loop preload="none" onPause={() => setPlaying(false)} />}
      {youtubeOn && youtubeId ? (
        <iframe
          title={label}
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&loop=1&playlist=${youtubeId}&controls=0&modestbranding=1&rel=0`}
          className="pointer-events-none absolute h-px w-px opacity-0"
          allow="autoplay"
        />
      ) : null}
      <button
        type="button"
        onClick={toggle}
        aria-label={playing ? pauseLabel : playLabel}
        className={cn(
          appearance === "seal"
            ? "flex h-12 w-12 items-center justify-center rounded-full bg-[#8a6a32] text-[#f8e7c4] shadow-[0_10px_24px_-12px_rgba(80,50,20,0.7)]"
            : appearance === "dot"
              ? cn(
                  "flex h-12 w-12 items-center justify-center rounded-full bg-[#1c1614]/90 text-white shadow-glow ring-1 ring-white/20 backdrop-blur",
                  playing && "animate-pulse",
                )
              : "flex items-center gap-3 rounded-full bg-[#1c1614] py-2 pl-2 pr-4 text-left text-white shadow-glow",
        )}
      >
        {seal ? (
          <span aria-hidden className="text-lg leading-none">
            {playing ? "II" : "♪"}
          </span>
        ) : (
          <>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-grad text-xs">
              {playing ? "II" : "▶"}
            </span>
            <span className="min-w-0">
              <span className="block text-[10px] uppercase tracking-[0.18em] text-white/60">{playing ? pauseLabel : playLabel}</span>
              <span className="block max-w-[12rem] truncate text-sm">{preset?.credit || label}</span>
            </span>
          </>
        )}
      </button>
    </div>
  );
}
