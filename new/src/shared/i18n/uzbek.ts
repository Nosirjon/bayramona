/*
 * Uzbek in the alphabet of the law of 21 October 2026: o‘ g‘ sh ch are written ö ğ ş ç.
 * Texts are kept in the former spelling and rewritten on the way to the screen, so the switch is
 * one setting. On everywhere; NEXT_PUBLIC_UZ_ALPHABET=old brings the former spelling back.
 */
const enabled = process.env.NEXT_PUBLIC_UZ_ALPHABET !== "old";

// Links, addresses, @names and {placeholders} stay as they are.
const untouched = /https?:\/\/\S+|\S*@\S+|\{\w+\}/;
const letters: Array<[RegExp, string]> = [
  [/o[‘’ʻ`']/g, "ö"],
  [/O[‘’ʻ`']/g, "Ö"],
  [/g[‘’ʻ`']/g, "ğ"],
  [/G[‘’ʻ`']/g, "Ğ"],
  [/sh/g, "ş"],
  [/S[hH]/g, "Ş"],
  [/ch/g, "ç"],
  [/C[hH]/g, "Ç"],
];

export function newSpelling(text: string) {
  return text
    .split(new RegExp(`(${untouched.source})`))
    .map((part, i) => (i % 2 ? part : letters.reduce((result, [from, to]) => result.replace(from, to), part)))
    .join("");
}

function convert(value: unknown): unknown {
  if (typeof value === "string") return newSpelling(value);
  if (Array.isArray(value)) return value.map(convert);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, convert(item)]));
  return value;
}

function convertNames(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(convertNames);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, key === "uz" && typeof item === "string" ? newSpelling(item) : convertNames(item)]));
}

/** Our own Uzbek text, or an object of such texts. */
export function uzText<T>(value: T): T {
  return enabled ? (convert(value) as T) : value;
}

/** A text block kept per language ({ ru, uz, en } of any shape): only the Uzbek part changes. */
export function uzCopy<T extends { uz: unknown }>(value: T): T {
  return { ...value, uz: uzText(value.uz) };
}

/** Data with names in three languages ({ ru, uz, en }): only the Uzbek ones change. Not for what vendors wrote themselves. */
export function uzNames<T>(value: T): T {
  return enabled ? (convertNames(value) as T) : value;
}
