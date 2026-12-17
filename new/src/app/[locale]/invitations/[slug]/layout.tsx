import type { Metadata } from "next";
import { demoInvitations } from "@/data/seed";
import { getInvitationTemplate } from "@/modules/workspace/invitation-templates";
import { API_BASE } from "@/shared/api/client";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { getInvitationEvent } from "@/modules/workspace/invitation-events";
import { invitationOpenerGuard } from "@/modules/workspace/invitation-opener-guard";
import { formatDate } from "@/shared/lib/format";
import { absoluteUrl, SITE_NAME, metaDescription } from "@/shared/lib/seo";

type PublicInvitation = {
  title?: string | null;
  event_type?: string | null;
  bride_name: string;
  groom_name: string;
  date?: string | null;
  location_name?: string | null;
  city?: string | null;
  template?: string | null;
  message?: string | null;
  cover_image?: string | null;
};

async function fetchPublicInvitation(slug: string): Promise<PublicInvitation | null> {
  try {
    const response = await fetch(`${API_BASE}/invitations/${encodeURIComponent(slug)}?peek=1`, {
      headers: { Accept: "application/json", "X-Client": "web" },
      next: { revalidate: 300 },
    });
    const json = (await response.json().catch(() => null)) as { ok?: boolean; data?: { invitation: PublicInvitation } } | null;
    if (json?.ok && json.data?.invitation) return json.data.invitation;
  } catch {
    /* fall through to demo */
  }
  const demo = demoInvitations.find((item) => item.slug === slug);
  if (!demo) return null;
  return {
    title: demo.title,
    event_type: demo.eventType,
    bride_name: demo.brideName,
    groom_name: demo.groomName,
    date: demo.date,
    location_name: demo.locationName,
    city: demo.city,
    template: demo.template,
    message: demo.message,
    cover_image: demo.coverImage,
  };
}

/** Link previews in Telegram, WhatsApp and iMessage: names, date and the cover photo. */
export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const locale = isLocale(rawLocale) ? rawLocale : "ru";
  const copy = getDictionary(locale).invitations;
  const invitation = await fetchPublicInvitation(slug);
  if (!invitation) return { title: { absolute: SITE_NAME }, robots: { index: false, follow: false } };

  const names = [invitation.bride_name, invitation.groom_name].filter(Boolean).join(" & ");
  const title = `${getInvitationEvent(invitation.event_type).kicker[locale]}: ${names}`;
  const when = invitation.date ? formatDate(invitation.date, locale) : "";
  const where = [invitation.location_name, invitation.city].filter(Boolean).join(", ");
  const description = metaDescription([when, where, invitation.message].filter(Boolean).join(" · ") || copy.heroLead);
  const image = invitation.cover_image || getInvitationTemplate(invitation.template ?? undefined).coverImage;
  const url = absoluteUrl(locale, `/invitations/${slug}`);

  return {
    title: { absolute: title },
    description,
    robots: { index: false, follow: false },
    openGraph: { title, description, url, type: "website", siteName: SITE_NAME, images: [{ url: image, width: 1200, height: 1500, alt: names }] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function InvitationSlugLayout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <>
      {/* Server-rendered so it runs before React: hides the envelope for a guest who already opened it in this tab. */}
      <script dangerouslySetInnerHTML={{ __html: invitationOpenerGuard(slug) }} />
      {children}
    </>
  );
}
