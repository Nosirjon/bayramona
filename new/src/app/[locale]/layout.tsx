import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AuthProvider } from "@/modules/auth/auth-context";
import { isLocale, locales } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { SITE_NAME, TWITTER_SITE, defaultKeywords, ogLocales } from "@/shared/lib/seo";
import { SiteChrome } from "@/shared/ui/site-chrome";
import { manrope, playfair } from "@/shared/lib/fonts";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dictionary = getDictionary(locale);
  return {
    title: {
      default: `${SITE_NAME} — ${dictionary.tagline}`,
      template: `%s - ${SITE_NAME}`,
    },
    description: dictionary.hero.subtitle,
    keywords: defaultKeywords[locale],
    openGraph: {
      siteName: SITE_NAME,
      locale: ogLocales[locale],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      site: TWITTER_SITE,
      creator: TWITTER_SITE,
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dictionary = getDictionary(locale);

  // suppressHydrationWarning: the invitation route's inline guard may add data-inv-opened before React runs.
  return (
    <html lang={locale} className={`${manrope.variable} ${playfair.variable} h-full antialiased`} suppressHydrationWarning>
      <body className="min-h-full font-sans text-base text-ink antialiased">
        <AuthProvider>
          <SiteChrome locale={locale} dictionary={dictionary}>
            {children}
          </SiteChrome>
        </AuthProvider>
      </body>
    </html>
  );
}
