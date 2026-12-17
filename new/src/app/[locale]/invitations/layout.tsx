import type { Metadata } from "next";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { buildMetadata } from "@/shared/lib/seo";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dictionary = getDictionary(locale);
  return buildMetadata({
    locale,
    path: "/invitations",
    title: dictionary.invitations.title,
    description: dictionary.invitations.heroLead,
  });
}

export default function InvitationsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
