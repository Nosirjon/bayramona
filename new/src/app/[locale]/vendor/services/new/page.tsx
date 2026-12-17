"use client";

import { use } from "react";
import { useAuth } from "@/modules/auth/auth-context";
import { VendorServiceForm } from "@/modules/workspace/vendor-service-form";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { WorkspaceShell } from "@/shared/ui/workspace-shell";

export default function NewVendorServicePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = use(params);
  const locale = isLocale(rawLocale) ? rawLocale : "ru";
  const dictionary = getDictionary(locale);
  const { token, ready } = useAuth();

  return (
    <WorkspaceShell locale={locale} dictionary={dictionary} mode="vendor">
      <h1 className="font-display text-4xl">{dictionary.vendor.createService}</h1>
      {ready && token ? <VendorServiceForm locale={locale} dictionary={dictionary} token={token} /> : null}
    </WorkspaceShell>
  );
}
