import type { Metadata } from "next";
import { defaultLocale, isLocale, locales, type Locale } from "@/shared/i18n/config";
import { localizedPath } from "@/shared/lib/paths";

export const SITE_NAME = "Bayramona.uz";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://bayramona.uz").replace(/\/$/, "");
export const TWITTER_SITE = "@bayramona_uz";
export const DEFAULT_OG_IMAGE =
  "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80";

export const ogLocales: Record<Locale, string> = {
  ru: "ru_RU",
  uz: "uz_UZ",
  en: "en_US",
};

export const defaultKeywords: Record<Locale, string> = {
  ru: "свадьба, услуги, банкет, фотограф, ведущий, DJ, Узбекистан, Ташкент, кейтеринг",
  uz: "to‘y, xizmatlar, banket, fotosuratchi, boshlovchi, DJ, O‘zbekiston, Toshkent, keytering",
  en: "wedding, services, banquet, photographer, host, DJ, Uzbekistan, Tashkent, catering",
};

export function asLocale(value: string): Locale {
  return isLocale(value) ? value : defaultLocale;
}

export function absoluteUrl(locale: string, path = "/") {
  return `${SITE_URL}${localizedPath(locale, path)}`;
}

export function languageAlternates(path = "/") {
  const languages: Record<string, string> = {
    "x-default": absoluteUrl(defaultLocale, path),
  };
  for (const locale of locales) languages[locale] = absoluteUrl(locale, path);
  return languages;
}

export function metaDescription(text: string, max = 160) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

export const noIndex: Metadata = {
  title: { absolute: SITE_NAME },
  robots: { index: false, follow: false },
};

export function buildMetadata({
  locale,
  path,
  title,
  description,
  image,
  keywords,
  type = "website",
  index = true,
  absolute = false,
}: {
  locale: string;
  path: string;
  title: string;
  description: string;
  image?: string;
  keywords?: string;
  type?: "website" | "article";
  index?: boolean;
  absolute?: boolean;
}): Metadata {
  const loc = asLocale(locale);
  const url = absoluteUrl(loc, path);
  const fullTitle = absolute ? title : `${title} - ${SITE_NAME}`;
  const ogImage = image ?? DEFAULT_OG_IMAGE;
  const summary = metaDescription(description);

  return {
    title: absolute ? { absolute: title } : title,
    description: summary,
    keywords: keywords ?? defaultKeywords[loc],
    robots: index ? { index: true, follow: true } : { index: false, follow: false },
    alternates: {
      canonical: url,
      languages: languageAlternates(path),
    },
    openGraph: {
      title: fullTitle,
      description: summary,
      url,
      type,
      siteName: SITE_NAME,
      locale: ogLocales[loc],
      alternateLocale: locales.filter((item) => item !== loc).map((item) => ogLocales[item]),
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description: summary,
      images: [ogImage],
      site: TWITTER_SITE,
      creator: TWITTER_SITE,
    },
  };
}
