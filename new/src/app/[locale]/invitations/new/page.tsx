"use client";

import { use, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/modules/auth/auth-context";
import { InvitationStudio } from "@/modules/workspace/invitation-studio";
import { isLocale, type Locale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { localizedPath } from "@/shared/lib/paths";
import { Container } from "@/shared/ui/primitives";

export default function CreateInvitationPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = use(params);
  const locale: Locale = isLocale(rawLocale) ? rawLocale : "ru";
  const dictionary = getDictionary(locale);
  const { user, token, ready } = useAuth();
  const router = useRouter();
  const canCreate = Boolean(user && token && user.isActive !== false);

  useEffect(() => {
    if (!ready) return;
    if (!user) {
      router.replace(localizedPath(locale, "/auth/login"));
      return;
    }
    if (user.isActive === false) {
      router.replace(localizedPath(locale, "/invitations"));
    }
  }, [ready, user, locale, router]);

  if (!ready || !canCreate) {
    return (
      <Container className="py-20">
        <p className="text-center text-sm text-ink-soft">{dictionary.invitations.needAuth}</p>
      </Container>
    );
  }

  return <InvitationStudio locale={locale} mode="create" />;
}
