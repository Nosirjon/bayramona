import { defaultLocale, isLocale, type Locale } from "@/shared/i18n/config";

export function localizedPath(locale: string, path = "/") {
  const prefix = isLocale(locale) ? locale : defaultLocale;
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (normalized === "/") return `/${prefix}`;
  return `/${prefix}${normalized}`;
}

export function switchLocale(pathname: string, nextLocale: Locale) {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return `/${nextLocale}`;
  if (isLocale(segments[0])) {
    segments[0] = nextLocale;
    return `/${segments.join("/")}`;
  }
  return `/${nextLocale}${pathname}`;
}
