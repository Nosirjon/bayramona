"use client";

import Link from "next/link";
import type { Locale } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import { formatPrice } from "@/shared/lib/format";
import { localizedPath } from "@/shared/lib/paths";
import { cn } from "@/shared/lib/cn";
import type { CrmCalendarOrder, CrmProfile } from "@/modules/vendor-crm/types";
import { crmStatusBar } from "@/modules/vendor-crm/crm-ui";
import { stageName, stageOf } from "@/modules/vendor-crm/profiles";

/**
 * The funnel at a glance: open stages with how many orders sit in each and what they are worth.
 * Closed stages (done, lost) are left out; the strip is about work still in hand.
 */
export function CrmFunnelStrip({
  locale,
  dictionary,
  profile,
  orders,
}: {
  locale: Locale;
  dictionary: Dictionary;
  profile: CrmProfile;
  orders: CrmCalendarOrder[];
}) {
  const open = profile.stages.filter((s) => s.status !== "completed" && s.status !== "cancelled");
  const rows = open.map((stage) => {
    const items = orders.filter((o) => stageOf(profile, o)?.code === stage.code);
    return { stage, count: items.length, sum: items.reduce((n, o) => n + o.totalAmount, 0) };
  });
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <section className="rounded-2xl bg-white p-4 ring-1 ring-[#e7ddd2]">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-ink">
          {dictionary.vendor.crmFunnel} · {profile.noun[locale]}
        </h2>
        <Link href={localizedPath(locale, "/vendor/orders")} className="text-xs font-medium text-[#8c6a38] hover:underline">
          {dictionary.vendor.crmOpenOrders}
        </Link>
      </div>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${rows.length}, minmax(0, 1fr))` }}>
        {rows.map(({ stage, count, sum }) => (
          <Link key={stage.code} href={localizedPath(locale, "/vendor/orders")} className="group min-w-0">
            <div className="flex h-10 items-end overflow-hidden rounded-lg bg-[#f7f1ea]">
              <div className={cn("w-full rounded-t-md transition-all", crmStatusBar[stage.status] ?? "bg-stone-300", count === 0 && "opacity-30")} style={{ height: `${Math.max(12, Math.round((count / max) * 100))}%` }} />
            </div>
            <p className="mt-1.5 truncate text-xs font-medium text-ink group-hover:text-[#8c6a38]">{stageName(stage, locale)}</p>
            <p className="text-xs tabular-nums text-ink-soft">
              {count}
              {sum > 0 ? ` · ${formatPrice(sum, locale)}` : ""}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
