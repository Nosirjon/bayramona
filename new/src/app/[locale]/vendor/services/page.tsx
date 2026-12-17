"use client";

import { use, useEffect, useState } from "react";
import { useAuth } from "@/modules/auth/auth-context";
import { listVendorServices, setVendorServiceFeatured } from "@/modules/workspace/vendor-services.api";
import type { Service } from "@/domain/types";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { formatPrice } from "@/shared/lib/format";
import { localizedPath } from "@/shared/lib/paths";
import { Button } from "@/shared/ui/primitives";
import { WorkspaceShell } from "@/shared/ui/workspace-shell";
import { CatalogImage } from "@/shared/ui/catalog-image";
import { crmTexts } from "@/modules/vendor-crm/texts";
import { crmGhostBtn } from "@/modules/vendor-crm/crm-ui";
import { cn } from "@/shared/lib/cn";

export default function VendorServicesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = use(params);
  const locale = isLocale(rawLocale) ? rawLocale : "ru";
  const dictionary = getDictionary(locale);
  const t = crmTexts(locale);
  const { token, ready } = useAuth();
  const [services, setServices] = useState<Service[]>([]);
  const [canCreate, setCanCreate] = useState(true);
  const [canFeature, setCanFeature] = useState(false);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!ready || !token) return;
    listVendorServices(token).then((result) => {
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setServices(result.services);
      setCanCreate(result.canCreate);
      setCanFeature(result.canFeature);
    });
  }, [ready, token]);

  function statusTone(item: Service) {
    if (item.moderationStatus === "approved" && item.isActive) return "bg-emerald-50 text-emerald-800 ring-emerald-200";
    if (item.moderationStatus === "rejected") return "bg-rose-50 text-rose-800 ring-rose-200";
    return "bg-amber-50 text-amber-900 ring-amber-200";
  }

  function statusLabel(item: Service) {
    if (item.moderationStatus === "approved" && item.isActive) return dictionary.vendor.onSite;
    if (item.moderationStatus === "rejected") return dictionary.vendor.declined;
    return dictionary.vendor.pendingModeration;
  }

  async function toggleFeature(service: Service) {
    if (!token || !canFeature || busy) return;
    const next = !service.isFeatured;
    setBusy(service.id);
    setError("");
    setNotice("");
    const result = await setVendorServiceFeatured(service.slug, next, token);
    setBusy("");
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setServices((items) => items.map((item) => (item.id === result.service.id ? result.service : item)));
    setNotice(dictionary.vendor.featureOk);
  }

  return (
    <WorkspaceShell locale={locale} dictionary={dictionary} mode="vendor">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">{dictionary.vendor.services}</h1>
          <p className="mt-1 text-sm text-ink-soft">{t.servicesHint}</p>
        </div>
        {canCreate ? (
          <Button href={localizedPath(locale, "/vendor/services/new")} className="rounded-xl px-4 py-2 text-sm">
            {dictionary.vendor.addService}
          </Button>
        ) : null}
      </div>
      {error ? <p className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p> : null}
      {notice ? <p className="mb-4 rounded-2xl bg-brand-soft px-4 py-3 text-sm text-ink">{notice}</p> : null}
      {!canCreate ? <p className="mb-4 text-sm text-ink-soft">{dictionary.vendor.limitReached}</p> : null}
      {!canFeature ? <p className="mb-4 text-sm text-ink-soft">{dictionary.vendor.featureNeedPlan}</p> : null}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {services.length === 0 ? (
          <p className="col-span-full rounded-2xl bg-white px-4 py-10 text-center text-sm text-ink-soft ring-1 ring-[#e7ddd2]">
            {dictionary.dashboard.empty}
          </p>
        ) : null}
        {services.map((item) => (
          <article key={item.id} className="flex flex-col overflow-hidden rounded-2xl bg-white ring-1 ring-[#e7ddd2]">
            <a href={localizedPath(locale, `/vendor/services/${item.slug}`)} className="relative block aspect-[16/10] bg-[#f3ebe3]" aria-label={`${t.edit}: ${item.title[locale]}`}>
              {item.images[0] ? (
                <CatalogImage src={item.images[0]} alt="" fill sizes="(min-width: 1280px) 360px, (min-width: 640px) 50vw, 100vw" className="object-cover" objectPosition={item.coverFocus ?? undefined} />
              ) : (
                <span className="grid h-full place-items-center text-[13px] font-semibold text-ink-soft">{t.noPhoto}</span>
              )}
            </a>
            <div className="flex flex-1 flex-col gap-2 p-4">
              <h2 className="text-[17px] font-bold leading-snug text-ink">{item.title[locale] || item.title.ru}</h2>
              <p className="font-bold tabular-nums text-[#8c6a38]">{formatPrice(item.price, locale)}</p>
              <p className="line-clamp-3 text-[13px] leading-normal text-ink-soft">{item.description[locale] || item.description.ru || t.noDescription}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 px-4 pb-4">
              <a href={localizedPath(locale, `/vendor/services/${item.slug}`)} className={cn(crmGhostBtn, "mr-auto")}>
                {t.edit}
              </a>
              {canFeature ? (
                <button
                  type="button"
                  disabled={busy !== ""}
                  onClick={() => void toggleFeature(item)}
                  className={cn(
                    "rounded-md px-1.5 py-0.5 text-xs font-medium ring-1",
                    item.isFeatured ? "bg-brand text-white ring-brand" : "bg-[#faf7f3] text-ink-soft ring-[#e7ddd2]",
                  )}
                >
                  {item.isFeatured ? dictionary.vendor.featureOn : dictionary.vendor.featureOff}
                </button>
              ) : null}
              <span className={cn("rounded-md px-1.5 py-0.5 text-xs font-medium ring-1", statusTone(item))}>
                {statusLabel(item)}
              </span>
            </div>
          </article>
        ))}
      </div>
    </WorkspaceShell>
  );
}
