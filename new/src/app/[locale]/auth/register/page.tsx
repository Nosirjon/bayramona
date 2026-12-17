"use client";

import { use } from "react";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { Container } from "@/shared/ui/primitives";
import { RegisterForm } from "@/modules/auth/auth-forms";

export default function RegisterPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  const dictionary = getDictionary(isLocale(locale) ? locale : "ru");
  return (
    <Container className="max-w-md py-16">
      <h1 className="font-display text-5xl">{dictionary.auth.registerTitle}</h1>
      <p className="mt-3 text-sm text-ink-soft">{dictionary.auth.registerLead}</p>
      <RegisterForm locale={isLocale(locale) ? locale : "ru"} />
    </Container>
  );
}
