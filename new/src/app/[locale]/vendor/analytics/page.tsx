"use client";

import { use, useEffect, useState } from "react";
import { useAuth } from "@/modules/auth/auth-context";
import { analyticsPeriods, CrmAnalyticsView, loadCrmAnalytics, type Analytics, type AnalyticsPeriod } from "@/modules/vendor-crm/analytics";
import { crmTexts } from "@/modules/vendor-crm/texts";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { cn } from "@/shared/lib/cn";
import { WorkspaceShell } from "@/shared/ui/workspace-shell";

export default function VendorAnalyticsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = use(params);
  const locale = isLocale(rawLocale) ? rawLocale : "ru";
  const dictionary = getDictionary(locale);
  const t = crmTexts(locale);
  const { token, ready } = useAuth();
  const [period, setPeriod] = useState<AnalyticsPeriod>("month");
  const [data, setData] = useState<Analytics | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ready || !token) return;
    let cancelled = false;
    loadCrmAnalytics(token, period).then((result) => {
      if (cancelled) return;
      setError(result.ok ? "" : result.message);
      if (result.ok) setData(result.analytics);
    });
    return () => {
      cancelled = true;
    };
  }, [ready, token, period]);

  return (
    <WorkspaceShell locale={locale} dictionary={dictionary} mode="vendor">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-72">
          <h1 className="text-2xl font-bold tracking-tight text-ink">{t.analytics}</h1>
          <p className="mt-1 text-sm text-ink-soft">{t.analyticsHint}</p>
        </div>
        <div className="flex max-w-full flex-wrap gap-1 rounded-xl bg-[#f3ebe3] p-1">
          {analyticsPeriods.map((item) => (
            <button
              key={item}
              type="button"
              data-period={item}
              aria-pressed={period === item}
              onClick={() => setPeriod(item)}
              className={cn("rounded-lg px-3 py-1.5 text-[13px] font-semibold", period === item ? "bg-white text-ink shadow-sm" : "text-ink-soft")}
            >
              {t.periods[item]}
            </button>
          ))}
        </div>
      </div>
      {error ? <p className="mb-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p> : null}
      {data ? <CrmAnalyticsView data={data} locale={locale} dictionary={dictionary} /> : error ? null : <p className="py-10 text-center text-sm text-ink-soft">{t.loading}</p>}
    </WorkspaceShell>
  );
}
