import type { Locale } from "@/shared/i18n/config";

export type InvitationMusicPreset = {
  id: string;
  src: string;
  name: Record<Locale, string>;
  credit: string;
};

/** Public-domain piano (Wikimedia Commons), encoded for phones. Guests start playback themselves. */
export const invitationMusicPresets: InvitationMusicPreset[] = [
  {
    id: "nocturne",
    src: "/music/nocturne.m4a",
    name: { ru: "Ноктюрн", uz: "Noktyurn", en: "Nocturne" },
    credit: "Chopin — Nocturne Op. 9 No. 2",
  },
  {
    id: "waltz",
    src: "/music/waltz.m4a",
    name: { ru: "Вальс", uz: "Vals", en: "Waltz" },
    credit: "Chopin — Waltz in E minor",
  },
  // Kevin MacLeod (incompetech.com), CC BY 3.0 — attribution kept in the credit line.
  {
    id: "gymnopedie",
    src: "/music/gymnopedie.m4a",
    name: { ru: "Гимнопедия", uz: "Gimnopediya", en: "Gymnopédie" },
    credit: "Satie — Gymnopédie No. 1 · Kevin MacLeod (CC BY 3.0)",
  },
  {
    id: "canon",
    src: "/music/canon.m4a",
    name: { ru: "Канон", uz: "Kanon", en: "Canon in D" },
    credit: "Pachelbel — Canon in D · Kevin MacLeod (CC BY 3.0)",
  },
];

export function musicPresetFor(url?: string | null) {
  if (!url) return null;
  return invitationMusicPresets.find((item) => item.src === url) ?? null;
}

export function youtubeIdFromUrl(url?: string | null) {
  if (!url) return "";
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, "");
    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0] ?? "";
      return /^[\w-]{11}$/.test(id) ? id : "";
    }
    if (host === "youtube.com" || host === "music.youtube.com") {
      const id = parsed.searchParams.get("v") ?? "";
      return /^[\w-]{11}$/.test(id) ? id : "";
    }
  } catch {
    return "";
  }
  return "";
}

export function isPlayableAudioUrl(url?: string | null) {
  if (!url) return false;
  if (url.startsWith("/music/")) return true;
  if (youtubeIdFromUrl(url)) return true;
  return /^https?:\/\/\S+$/i.test(url);
}
