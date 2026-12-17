import { demoInvitations } from "@/data/seed";
import { InvitationGuestView } from "@/modules/workspace/invitation-guest-view";
import { loadInvitation } from "@/modules/workspace/invitations.api";
import { isLocale } from "@/shared/i18n/config";

/** Fetches the published invitation on the server so the guest never sees a loading screen. */
export default async function InvitationGuestPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: rawLocale, slug } = await params;
  const locale = isLocale(rawLocale) ? rawLocale : "ru";
  const found = await loadInvitation(slug);
  const initial = found?.invitation ?? demoInvitations.find((item) => item.slug === slug) ?? null;

  return <InvitationGuestView locale={locale} slug={slug} initial={initial} />;
}
