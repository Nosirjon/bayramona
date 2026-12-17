"use client";

import { useState } from "react";
import type { Locale } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import { Button } from "@/shared/ui/primitives";

export function ContactForm({ locale, dictionary }: { locale: Locale; dictionary: Dictionary }) {
  const [sent, setSent] = useState(false);
  if (sent) return <p className="mt-8 text-lg">{dictionary.company.sent}</p>;
  return (
    <form
      className="mt-8 space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(true);
      }}
    >
      <input required placeholder={dictionary.service.name} className="w-full rounded-2xl border border-line px-4 py-3" />
      <input required type="email" placeholder={dictionary.service.email} className="w-full rounded-2xl border border-line px-4 py-3" />
      <textarea required placeholder={locale === "en" ? "Message" : locale === "uz" ? "Xabar" : "Сообщение"} className="min-h-32 w-full rounded-2xl border border-line px-4 py-3" />
      <Button type="submit">{dictionary.company.send}</Button>
    </form>
  );
}
