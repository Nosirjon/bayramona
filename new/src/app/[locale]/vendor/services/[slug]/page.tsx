"use client";

import { use, useEffect, useState } from "react";
import { useAuth } from "@/modules/auth/auth-context";
import { loadVendorService } from "@/modules/workspace/vendor-services.api";
import { VendorServiceForm } from "@/modules/workspace/vendor-service-form";
import type { Service } from "@/domain/types";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { WorkspaceShell } from "@/shared/ui/workspace-shell";

export default function EditVendorServicePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: rawLocale, slug } = use(params);
  const locale = isLocale(rawLocale) ? rawLocale : "ru";
  const dictionary = getDictionary(locale);
  const { token, ready } = useAuth();
  const [service, setService] = useState<Service | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready || !token) return;
    loadVendorService(slug, token).then((result) => {
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setService(result.service);
    });
  }, [ready, token, slug]);

  return (
    <WorkspaceShell locale={locale} dictionary={dictionary} mode="vendor">
      <h1 className="font-display text-4xl">{dictionary.vendor.editService}</h1>
      {error ? <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p> : null}
      {ready && token && service ? (
        <VendorServiceForm locale={locale} dictionary={dictionary} token={token} service={service} />
      ) : null}
    </WorkspaceShell>
  );
}
