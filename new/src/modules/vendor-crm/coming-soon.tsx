"use client";

import type { Locale } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import { WorkspaceShell } from "@/shared/ui/workspace-shell";

export function VendorCrmComingSoon({
  locale,
  dictionary,
  title,
  body,
}: {
  locale: Locale;
  dictionary: Dictionary;
  title: string;
  body: string;
}) {
  return (
    <WorkspaceShell locale={locale} dictionary={dictionary} mode="vendor">
      <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
      <p className="mt-2 max-w-xl text-sm text-ink-soft">{body}</p>
      <p className="mt-5 rounded-2xl bg-white px-4 py-4 text-sm leading-6 text-ink-soft ring-1 ring-[#e7ddd2]">
        {dictionary.vendor.crmModuleNote}
      </p>
    </WorkspaceShell>
  );
}
