"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Link as LinkIcon, Music2, Pause, Play, Upload, VolumeX } from "lucide-react";
import { invitationMusicPresets, isPlayableAudioUrl, musicPresetFor, youtubeIdFromUrl } from "@/modules/workspace/invitation-music";
import { uploadInvitationAudio } from "@/modules/workspace/invitations.api";
import type { Locale } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import { cn } from "@/shared/lib/cn";

const fieldClass = "w-full rounded-xl border border-line bg-white px-3.5 py-3 text-base outline-none transition focus:border-brand";

function isOwnTrack(url: string) {
  return /\/storage\/invitations\/audio\//.test(url);
}

/**
 * Picks the invitation music: built-in melodies (with a listen button), the couple's own
 * uploaded track, a link, or nothing. One shared <audio> element previews whichever is playing.
 */
export function InvitationMusicPicker({
  value,
  onChange,
  token,
  locale,
  dictionary,
}: {
  value: string;
  onChange: (url: string) => void;
  token?: string | null;
  locale: Locale;
  dictionary: Dictionary;
}) {
  const copy = dictionary.invitations;
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playingSrc, setPlayingSrc] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [ownName, setOwnName] = useState("");
  const [linkOpen, setLinkOpen] = useState(() => Boolean(value) && !musicPresetFor(value) && !isOwnTrack(value));
  const [linkDraft, setLinkDraft] = useState(() => (value && !musicPresetFor(value) && !isOwnTrack(value) ? value : ""));

  const own = isOwnTrack(value) ? value : "";
  const isLink = Boolean(value) && !musicPresetFor(value) && !own;

  useEffect(() => () => audioRef.current?.pause(), []);

  function stop() {
    audioRef.current?.pause();
    setPlayingSrc("");
  }

  function listen(src: string) {
    const audio = audioRef.current;
    if (!audio) return;
    if (playingSrc === src) {
      stop();
      return;
    }
    audio.src = src;
    audio.currentTime = 0;
    audio
      .play()
      .then(() => setPlayingSrc(src))
      .catch(() => setPlayingSrc(""));
  }

  async function pickFile(file: File | undefined | null) {
    if (!file || !token) return;
    setError("");
    if (!/^(audio\/(mpeg|mp4|x-m4a|aac|ogg|wav|x-wav)|video\/mp4)$/.test(file.type) && !/\.(mp3|m4a|aac|ogg|oga|wav)$/i.test(file.name)) {
      setError(copy.musicBadType);
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setError(copy.musicTooBig);
      return;
    }
    stop();
    setUploading(true);
    const result = await uploadInvitationAudio(file, token);
    setUploading(false);
    if (!result.ok) {
      setError(result.message || copy.musicUploadError);
      return;
    }
    setOwnName(file.name);
    setLinkOpen(false);
    onChange(result.url);
  }

  const row = (active: boolean) =>
    cn("flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left ring-1 transition", active ? "bg-brand-soft ring-brand" : "bg-white ring-line/80 hover:ring-brand/40");

  const check = (active: boolean) => (
    <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full", active ? "bg-brand text-white" : "bg-black/5 text-transparent")}>
      <Check className="h-3.5 w-3.5" aria-hidden />
    </span>
  );

  function listenButton(src: string) {
    const on = playingSrc === src;
    return (
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          listen(src);
        }}
        aria-label={on ? copy.musicStop : copy.musicListen}
        className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full transition", on ? "bg-ink text-white" : "bg-black/5 text-ink hover:bg-black/10")}
      >
        {on ? <Pause className="h-4 w-4" aria-hidden /> : <Play className="ml-0.5 h-4 w-4" aria-hidden />}
      </button>
    );
  }

  return (
    <div className="space-y-2">
      <audio ref={audioRef} preload="none" onEnded={() => setPlayingSrc("")} onPause={() => setPlayingSrc("")} />

      <button type="button" onClick={() => { stop(); onChange(""); }} className={row(!value)} aria-pressed={!value}>
        {check(!value)}
        <VolumeX className="h-4 w-4 shrink-0 text-ink-soft" aria-hidden />
        <span className="flex-1 text-sm text-ink">{copy.musicNone}</span>
      </button>

      {invitationMusicPresets.map((item) => {
        const active = value === item.src;
        return (
          <div key={item.id} role="button" tabIndex={0} onClick={() => onChange(item.src)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onChange(item.src)} className={row(active)} aria-pressed={active}>
            {check(active)}
            <span className="min-w-0 flex-1">
              <span className="block font-display text-base text-ink">{item.name[locale]}</span>
              <span className="block truncate text-[11px] text-ink-soft">{item.credit}</span>
            </span>
            {listenButton(item.src)}
          </div>
        );
      })}

      {/* Own uploaded track */}
      <div className={cn(row(Boolean(own)), "cursor-default")}>
        {check(Boolean(own))}
        <span className="min-w-0 flex-1">
          <span className="block font-display text-base text-ink">{copy.musicOwn}</span>
          <span className="block truncate text-[11px] text-ink-soft">{uploading ? copy.musicUploading : own ? ownName || own.split("/").pop() : copy.musicUploadHint}</span>
        </span>
        {own ? listenButton(own) : null}
        <label className={cn("inline-flex min-h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-sm", own ? "border border-line bg-white hover:bg-brand-soft" : "bg-brand-grad text-white shadow-glow")}>
          <input type="file" accept="audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/ogg,.mp3,.m4a,.aac,.ogg" className="sr-only" disabled={uploading} onChange={(event) => pickFile(event.target.files?.[0])} />
          <Upload className="h-4 w-4" aria-hidden />
          {own ? copy.musicReplace : copy.musicUpload}
        </label>
      </div>

      {/* Link */}
      <div className={cn(row(isLink), "flex-wrap cursor-default")}>
        <button type="button" onClick={() => setLinkOpen((v) => !v)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          {check(isLink)}
          <LinkIcon className="h-4 w-4 shrink-0 text-ink-soft" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block font-display text-base text-ink">{copy.musicCustom}</span>
            <span className="block truncate text-[11px] text-ink-soft">{isLink ? (youtubeIdFromUrl(value) ? "YouTube" : value) : copy.musicLinkHint}</span>
          </span>
        </button>
        {isLink && !youtubeIdFromUrl(value) ? listenButton(value) : null}
        {linkOpen ? (
          <input
            type="url"
            autoFocus
            value={linkDraft}
            placeholder={copy.musicUrl}
            onChange={(event) => {
              const next = event.target.value.trim();
              setLinkDraft(event.target.value);
              if (isPlayableAudioUrl(next) && !next.startsWith("/music/")) onChange(next);
            }}
            className={cn(fieldClass, "basis-full")}
          />
        ) : null}
      </div>

      {error ? <p className="text-sm text-red-700">{error}</p> : null}
      <p className="flex items-center gap-1.5 text-xs text-ink-soft">
        <Music2 className="h-3.5 w-3.5" aria-hidden />
        {copy.musicLead}
      </p>
    </div>
  );
}
