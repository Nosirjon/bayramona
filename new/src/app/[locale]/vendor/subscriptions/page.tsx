"use client";

import { use, useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/modules/auth/auth-context";
import {
  cancelSubscription,
  loadSubscriptionCabinet,
  renewSubscription,
  subscribeToPlan,
  type FeatureSlots,
} from "@/modules/workspace/subscriptions.api";
import { setVendorServiceFeatured } from "@/modules/workspace/vendor-services.api";
import type { Service, SubscriptionLimits, SubscriptionPlan, VendorSubscription } from "@/domain/types";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import type { Locale } from "@/shared/i18n/config";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { formatDate, formatPrice } from "@/shared/lib/format";
import { localizedPath } from "@/shared/lib/paths";
import { Button } from "@/shared/ui/primitives";
import { WorkspaceShell } from "@/shared/ui/workspace-shell";
import { cn } from "@/shared/lib/cn";

type TabId = "cabinet" | "top" | "history";

function limitLabel(unlimited: boolean, current: number, max: number, fallback: string) {
  if (unlimited) return `${current} / ${fallback}`;
  return `${current} / ${max || "—"}`;
}

function StatusPill({ live, label }: { live: boolean; label: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-1.5 py-0.5 text-xs font-medium ring-1",
        live ? "bg-emerald-50 text-emerald-800 ring-emerald-200" : "bg-[#f4eee6] text-ink-soft ring-[#e7ddd2]",
      )}
    >
      {label}
    </span>
  );
}

function PlanCard({
  plan,
  locale,
  dictionary,
  isCurrent,
  blocked,
  busy,
  actionLabel,
  onBuy,
}: {
  plan: SubscriptionPlan;
  locale: Locale;
  dictionary: Dictionary;
  isCurrent: boolean;
  blocked: boolean;
  busy: boolean;
  actionLabel: string;
  onBuy: () => void;
}) {
  const meta =
    plan.type === "featured"
      ? `${plan.durationDays} ${dictionary.vendor.durationDays} · ${plan.maxServices || "∞"} ${dictionary.vendor.topSlots.toLowerCase()}`
      : `${plan.durationDays} ${dictionary.vendor.durationDays} · ${
          plan.unlimitedServices ? dictionary.vendor.unlimited : plan.maxServices
        } ${dictionary.vendor.servicesLimit.toLowerCase()}`;

  return (
    <article
      className={cn(
        "flex h-full flex-col rounded-2xl bg-white p-4 ring-1 transition",
        isCurrent ? "ring-brand/35" : "ring-[#e7ddd2]",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium text-ink">{plan.name}</p>
          <p className="mt-1 text-xs leading-relaxed text-ink-soft">{meta}</p>
        </div>
        <p className="shrink-0 text-sm font-semibold tabular-nums text-ink">{formatPrice(plan.price, locale)}</p>
      </div>
      {plan.description ? <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-ink-soft">{plan.description}</p> : null}
      <div className="mt-auto pt-4">
        {isCurrent ? (
          <span className="text-xs font-medium text-brand">{dictionary.vendor.currentPlanBtn}</span>
        ) : blocked ? (
          <span className="text-xs text-ink-soft">{dictionary.vendor.currentPlan}</span>
        ) : (
          <Button className="rounded-xl px-3 py-2 text-xs" disabled={busy} onClick={onBuy}>
            {actionLabel}
          </Button>
        )}
      </div>
    </article>
  );
}

function ActiveBlock({
  title,
  empty,
  subscription,
  live,
  locale,
  dictionary,
  meta,
  busy,
  onRenew,
  onCancel,
}: {
  title: string;
  empty: string;
  subscription: VendorSubscription | null;
  live: boolean;
  locale: Locale;
  dictionary: Dictionary;
  meta?: string | null;
  busy: boolean;
  onRenew?: () => void;
  onCancel?: () => void;
}) {
  return (
    <div className="rounded-2xl bg-white px-4 py-4 ring-1 ring-[#e7ddd2]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a08155]">{title}</p>
          {subscription ? (
            <>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <p className="text-base font-semibold text-ink">{subscription.plan?.name}</p>
                <StatusPill
                  live={live}
                  label={live ? dictionary.vendor.statusActive : dictionary.status[subscription.status]}
                />
              </div>
              <p className="mt-1 text-sm text-ink-soft">
                {dictionary.vendor.until} {formatDate(subscription.expiresAt, locale)}
                {live ? ` · ${subscription.daysRemaining} ${dictionary.vendor.daysLeft}` : ""}
              </p>
              {meta ? <p className="mt-1 text-xs text-ink-soft">{meta}</p> : null}
            </>
          ) : (
            <p className="mt-2 text-sm text-ink-soft">{empty}</p>
          )}
        </div>
        {subscription && (live || subscription.status === "expired") ? (
          <div className="flex flex-wrap gap-2">
            {(live || subscription.status === "expired") && onRenew ? (
              <Button className="rounded-xl px-3 py-2 text-xs" disabled={busy} onClick={onRenew}>
                {dictionary.vendor.renewPlan}
              </Button>
            ) : null}
            {live && onCancel ? (
              <Button variant="line" className="rounded-xl px-3 py-2 text-xs" disabled={busy} onClick={onCancel}>
                {dictionary.vendor.cancelPlan}
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

export default function VendorSubscriptionsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = use(params);
  const locale = isLocale(rawLocale) ? rawLocale : "ru";
  const dictionary = getDictionary(locale);
  const { token, ready } = useAuth();
  const [tab, setTab] = useState<TabId>("cabinet");
  const [current, setCurrent] = useState<VendorSubscription | null>(null);
  const [currentFeatured, setCurrentFeatured] = useState<VendorSubscription | null>(null);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [featuredPlans, setFeaturedPlans] = useState<SubscriptionPlan[]>([]);
  const [history, setHistory] = useState<VendorSubscription[]>([]);
  const [limits, setLimits] = useState<SubscriptionLimits | null>(null);
  const [canFeature, setCanFeature] = useState(false);
  const [featureSlots, setFeatureSlots] = useState<FeatureSlots | null>(null);
  const [featureServices, setFeatureServices] = useState<Service[]>([]);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!token) return;
    const result = await loadSubscriptionCabinet(token);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setCurrent(result.current);
    setCurrentFeatured(result.currentFeatured);
    setPlans(result.plans);
    setFeaturedPlans(result.featuredPlans);
    setHistory(result.history);
    setLimits(result.limits);
    setCanFeature(result.canFeature);
    setFeatureSlots(result.featureSlots);
    setFeatureServices(result.featureServices);
  }, [token]);

  useEffect(() => {
    if (!ready || !token) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch data when auth is ready
    void refresh();
  }, [ready, token, refresh]);

  async function run(
    key: string,
    action: (auth: string) => Promise<{ ok: true } | { ok: false; message: string }>,
    success: string,
  ) {
    if (!token || busy) return;
    setBusy(key);
    setError("");
    setNotice("");
    const result = await action(token);
    setBusy("");
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setNotice(success);
    await refresh();
  }

  async function toggleFeature(service: Service) {
    if (!token || busy) return;
    const next = !service.isFeatured;
    setBusy(`feature-${service.id}`);
    setError("");
    setNotice("");
    const result = await setVendorServiceFeatured(service.slug, next, token);
    setBusy("");
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setFeatureServices((items) => items.map((item) => (item.id === result.service.id ? result.service : item)));
    setNotice(dictionary.vendor.featureOk);
    await refresh();
  }

  const accessLive = current?.status === "active";
  const accessBlocked = accessLive || current?.status === "pending";
  const featuredLive = currentFeatured?.status === "active";
  const featuredBlocked = featuredLive || currentFeatured?.status === "pending";

  const tabs = useMemo(
    () =>
      [
        { id: "cabinet" as const, label: dictionary.vendor.tabCabinet },
        { id: "top" as const, label: dictionary.vendor.tabTop },
        { id: "history" as const, label: dictionary.vendor.tabHistory },
      ] as const,
    [dictionary],
  );

  const cabinetMeta = limits
    ? `${dictionary.vendor.servicesLimit}: ${limitLabel(
        limits.services.unlimited,
        limits.services.current,
        limits.services.max,
        dictionary.vendor.unlimited,
      )}`
    : null;

  const topMeta = featureSlots
    ? `${dictionary.vendor.topSlots}: ${limitLabel(
        featureSlots.unlimited,
        featureSlots.used,
        featureSlots.max,
        dictionary.vendor.unlimited,
      )}`
    : null;

  return (
    <WorkspaceShell locale={locale} dictionary={dictionary} mode="vendor">
      <div className="mb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">{dictionary.vendor.subscription}</h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-soft">
          {dictionary.vendor.stepCabinet}. {dictionary.vendor.stepTop}.
        </p>
      </div>

      {error ? <p className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p> : null}
      {notice ? <p className="mb-4 rounded-2xl bg-brand-soft px-4 py-3 text-sm text-ink">{notice}</p> : null}

      <div className="mb-5 grid gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setTab("cabinet")}
          className={cn(
            "rounded-2xl bg-white px-4 py-3 text-left ring-1 transition",
            tab === "cabinet" ? "ring-brand/40" : "ring-[#e7ddd2] hover:bg-[#faf7f3]",
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a08155]">{dictionary.vendor.accessPlansTitle}</p>
            <StatusPill
              live={accessLive}
              label={accessLive ? dictionary.vendor.statusActive : dictionary.vendor.statusNone}
            />
          </div>
          <p className="mt-2 truncate text-sm font-medium text-ink">{current?.plan?.name ?? dictionary.vendor.noPlan}</p>
        </button>
        <button
          type="button"
          onClick={() => setTab("top")}
          className={cn(
            "rounded-2xl bg-white px-4 py-3 text-left ring-1 transition",
            tab === "top" ? "ring-brand/40" : "ring-[#e7ddd2] hover:bg-[#faf7f3]",
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a08155]">{dictionary.vendor.topPlansTitle}</p>
            <StatusPill
              live={featuredLive}
              label={featuredLive ? dictionary.vendor.statusActive : dictionary.vendor.statusNone}
            />
          </div>
          <p className="mt-2 truncate text-sm font-medium text-ink">
            {featuredLive ? currentFeatured?.plan?.name : dictionary.vendor.statusNone}
          </p>
        </button>
      </div>

      <div className="mb-5 flex gap-1 overflow-x-auto rounded-2xl bg-[#f4eee6]/70 p-1 ring-1 ring-[#e7ddd2]">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={cn(
              "flex-1 rounded-xl px-3 py-2 text-sm font-medium transition",
              tab === item.id ? "bg-white text-ink shadow-sm" : "text-ink-soft hover:text-ink",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "cabinet" ? (
        <div className="space-y-5">
          <ActiveBlock
            title={dictionary.vendor.currentPlan}
            empty={dictionary.vendor.noPlan}
            subscription={current}
            live={accessLive}
            locale={locale}
            dictionary={dictionary}
            meta={cabinetMeta}
            busy={busy !== ""}
            onRenew={
              current
                ? () => run("renew-access", (auth) => renewSubscription(current.id, auth), dictionary.vendor.renewOk)
                : undefined
            }
            onCancel={
              current && accessLive
                ? () => run("cancel-access", (auth) => cancelSubscription(current.id, auth), dictionary.vendor.cancelOk)
                : undefined
            }
          />

          <section>
            <div className="mb-3">
              <h2 className="text-lg font-semibold text-ink">{dictionary.vendor.accessPlansTitle}</h2>
              <p className="mt-1 text-sm text-ink-soft">{dictionary.vendor.accessPlansHint}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {plans.map((plan) => (
                <PlanCard
                  key={plan.slug}
                  plan={plan}
                  locale={locale}
                  dictionary={dictionary}
                  isCurrent={current?.plan?.slug === plan.slug && accessBlocked}
                  blocked={accessBlocked && current?.plan?.slug !== plan.slug}
                  busy={busy !== ""}
                  actionLabel={dictionary.vendor.choosePlan}
                  onBuy={() => run(plan.slug, (auth) => subscribeToPlan(plan.slug, auth), dictionary.vendor.subscribeOk)}
                />
              ))}
            </div>
          </section>
        </div>
      ) : null}

      {tab === "top" ? (
        <div className="space-y-5">
          <ActiveBlock
            title={dictionary.vendor.topPlansTitle}
            empty={dictionary.vendor.featureNeedPlan}
            subscription={featuredLive || currentFeatured?.status === "expired" ? currentFeatured : null}
            live={featuredLive}
            locale={locale}
            dictionary={dictionary}
            meta={topMeta}
            busy={busy !== ""}
            onRenew={
              currentFeatured
                ? () =>
                    run("renew-top", (auth) => renewSubscription(currentFeatured.id, auth), dictionary.vendor.renewOk)
                : undefined
            }
            onCancel={
              currentFeatured && featuredLive
                ? () =>
                    run("cancel-top", (auth) => cancelSubscription(currentFeatured.id, auth), dictionary.vendor.cancelOk)
                : undefined
            }
          />

          <section>
            <div className="mb-3">
              <h2 className="text-lg font-semibold text-ink">{dictionary.vendor.topPlansTitle}</h2>
              <p className="mt-1 text-sm text-ink-soft">{dictionary.vendor.topPlansHint}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {featuredPlans.map((plan) => (
                <PlanCard
                  key={plan.slug}
                  plan={plan}
                  locale={locale}
                  dictionary={dictionary}
                  isCurrent={currentFeatured?.plan?.slug === plan.slug && featuredBlocked}
                  blocked={featuredBlocked && currentFeatured?.plan?.slug !== plan.slug}
                  busy={busy !== ""}
                  actionLabel={dictionary.vendor.buyTop}
                  onBuy={() => run(plan.slug, (auth) => subscribeToPlan(plan.slug, auth), dictionary.vendor.subscribeOk)}
                />
              ))}
            </div>
          </section>

          <section className="rounded-2xl bg-white p-4 ring-1 ring-[#e7ddd2]">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-ink">{dictionary.vendor.pickFeaturedTitle}</h2>
                <p className="mt-1 text-sm text-ink-soft">{dictionary.vendor.pickFeaturedHint}</p>
              </div>
              <Button href={localizedPath(locale, "/vendor/services")} variant="line" className="rounded-xl px-3 py-2 text-xs">
                {dictionary.vendor.services}
              </Button>
            </div>

            {!canFeature ? (
              <p className="mt-4 rounded-xl bg-[#faf7f3] px-3 py-3 text-sm text-ink-soft">{dictionary.vendor.featureNeedPlan}</p>
            ) : featureServices.length === 0 ? (
              <div className="mt-4 space-y-3 rounded-xl bg-[#faf7f3] px-3 py-3">
                <p className="text-sm text-ink-soft">{dictionary.vendor.pickFeaturedEmpty}</p>
                <Button href={localizedPath(locale, "/vendor/services/new")} className="rounded-xl px-3 py-2 text-xs">
                  {dictionary.vendor.addService}
                </Button>
              </div>
            ) : (
              <div className="mt-4 divide-y divide-[#efe6da]">
                {featureServices.map((service) => (
                  <div key={service.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink">{service.title[locale]}</p>
                      <p className="text-xs text-ink-soft">{formatPrice(service.price, locale)}</p>
                    </div>
                    <button
                      type="button"
                      disabled={busy !== ""}
                      onClick={() => void toggleFeature(service)}
                      className={cn(
                        "shrink-0 rounded-xl px-3 py-1.5 text-xs font-medium ring-1 transition",
                        service.isFeatured
                          ? "bg-brand text-white ring-brand"
                          : "bg-white text-ink-soft ring-[#e7ddd2] hover:text-ink",
                      )}
                    >
                      {service.isFeatured ? dictionary.vendor.featureOn : dictionary.vendor.featureOff}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : null}

      {tab === "history" ? (
        <section className="rounded-2xl bg-white ring-1 ring-[#e7ddd2]">
          {history.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-ink-soft">{dictionary.dashboard.empty}</p>
          ) : (
            <div className="divide-y divide-[#efe6da]">
              {history.map((item) => (
                <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-ink">{item.plan?.name}</p>
                    <p className="text-xs text-ink-soft">
                      {item.plan?.type === "featured" ? dictionary.vendor.tabTop : dictionary.vendor.tabCabinet}
                      {" · "}
                      {dictionary.status[item.status]}
                    </p>
                  </div>
                  <p className="shrink-0 text-xs tabular-nums text-ink-soft">
                    {item.startsAt} — {item.expiresAt}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : null}
    </WorkspaceShell>
  );
}
