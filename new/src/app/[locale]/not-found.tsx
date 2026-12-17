import type { Metadata } from "next";
import { headers } from "next/headers";
import { defaultLocale, isLocale, type Locale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { NotFoundScreen } from "@/shared/ui/not-found-screen";

export const metadata: Metadata = {
  title: "404",
};

export default async function LocaleNotFound() {
  const headerLocale = (await headers()).get("x-locale") ?? "";
  const locale: Locale = isLocale(headerLocale) ? headerLocale : defaultLocale;
  const dictionary = getDictionary(locale);

  return <NotFoundScreen locale={locale} dictionary={dictionary} />;
}
