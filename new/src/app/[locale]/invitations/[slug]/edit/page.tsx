"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/modules/auth/auth-context";
import { InvitationStudio } from "@/modules/workspace/invitation-studio";
import { loadInvitation } from "@/modules/workspace/invitations.api";
import { isLocale, type Locale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { localizedPath } from "@/shared/lib/paths";
import { Container } from "@/shared/ui/primitives";
import type { Invitation } from "@/domain/types";

export default function EditInvitationPage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale: rawLocale, slug } = use(params);
  const locale: Locale = isLocale(rawLocale) ? rawLocale : "ru";
  const dictionary = getDictionary(locale);
  const { user, token, ready } = useAuth();
  const router = useRouter();
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    if (!ready) return;
    if (!user || !token) {
      router.replace(localizedPath(locale, "/auth/login"));
      return;
    }
    let cancelled = false;
    loadInvitation(slug, token).then((result) => {
      if (cancelled) return;
      if (!result?.isOwner) {
        setBlocked(true);
        return;
      }
      setInvitation(result.invitation);
    });
    return () => {
      cancelled = true;
    };
  }, [ready, user, token, slug, locale, router]);

  if (!ready || (!invitation && !blocked)) {
    return (
      <Container className="py-20">
        <p className="text-center text-sm text-ink-soft">{dictionary.invitations.loading}</p>
      </Container>
    );
  }

  if (blocked || !invitation) {
    return (
      <Container className="py-20">
        <p className="text-center text-sm text-ink-soft">{dictionary.invitations.notFoundLead}</p>
      </Container>
    );
  }

  return <InvitationStudio locale={locale} mode="edit" slug={slug} initial={invitation} />;
}
