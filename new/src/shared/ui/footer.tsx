import Link from "next/link";
import type { Locale } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import { localizedPath } from "@/shared/lib/paths";
import { BrandLogo } from "@/shared/ui/brand-logo";
import { CallCenterCta } from "@/shared/ui/call-center-cta";
import { Container } from "@/shared/ui/primitives";

export function Footer({ locale, dictionary }: { locale: Locale; dictionary: Dictionary }) {
  const links = [
    { href: "/services", label: dictionary.nav.services },
    { href: "/constructor", label: dictionary.nav.constructor },
    { href: "/invitations", label: dictionary.nav.invitations },
    { href: "/company/contacts", label: dictionary.company.contacts },
    { href: "/company/privacy", label: dictionary.company.privacy },
  ];

  return (
    <footer className="mt-6 border-t border-white/10 bg-[#1c1614] text-white">
      <Container className="flex flex-col gap-6 py-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <Link href={localizedPath(locale)} className="shrink-0">
            <BrandLogo place="footer" tone="light" />
          </Link>
          <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/65">
            {links.map((link) => (
              <Link key={link.href} href={localizedPath(locale, link.href)} className="hover:text-champagne">
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="flex flex-col gap-4 border-t border-white/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <CallCenterCta label={dictionary.footer.callCenter} variant="footer" className="w-full sm:max-w-sm" />
          <a
            href={`mailto:${dictionary.footer.email}`}
            className="text-sm text-white/65 transition hover:text-champagne sm:text-right"
          >
            {dictionary.footer.email}
          </a>
        </div>
        <p className="text-xs text-white/40">{dictionary.footer.copy}</p>
      </Container>
    </footer>
  );
}
