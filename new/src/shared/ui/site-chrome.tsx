"use client";

import { usePathname } from "next/navigation";
import type { Locale } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import { Footer } from "@/shared/ui/footer";
import { Header } from "@/shared/ui/header";
import { MobileNav } from "@/shared/ui/mobile-nav";

function isAppPath(pathname: string) {
  // Vendor CRM only — keep marketing chrome on auth and client dashboard.
  return /\/vendor(\/|$)/.test(pathname);
}

/** Public guest invitation: `/{locale}/invitations/{slug}` — no header, footer or nav. */
function isGuestInvitation(pathname: string) {
  return /^\/[a-z]{2}\/invitations\/(?!new\/?$)[^/]+\/?$/.test(pathname);
}

export function SiteChrome({
  locale,
  dictionary,
  children,
}: {
  locale: Locale;
  dictionary: Dictionary;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const appMode = isAppPath(pathname);

  if (isGuestInvitation(pathname)) {
    return <>{children}</>;
  }

  if (appMode) {
    return <div className="min-h-screen bg-[#f3eee7]">{children}</div>;
  }

  return (
    <div className="flex min-h-screen flex-col pb-16 md:pb-0">
      <Header locale={locale} dictionary={dictionary} />
      <main className="flex-1">{children}</main>
      <Footer locale={locale} dictionary={dictionary} />
      <MobileNav locale={locale} dictionary={dictionary} />
    </div>
  );
}
