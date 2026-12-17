"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Link2 } from "lucide-react";
import type { Locale } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import { localizedPath } from "@/shared/lib/paths";
import { crmGhostBtn } from "@/modules/vendor-crm/crm-ui";

/** The vendor's public request link with copy/open: the way clients from Instagram and Telegram reach the board. */
export function CrmLeadLink({ locale, dictionary, vendorSlug, compact }: { locale: Locale; dictionary: Dictionary; vendorSlug: string | null | undefined; compact?: boolean }) {
  const [copied, setCopied] = useState(false);
  if (!vendorSlug) return null;
  const path = localizedPath(locale, `/b/${vendorSlug}`);
  const url = typeof window !== "undefined" ? `${window.location.origin}${path}` : path;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt(dictionary.vendor.crmCopy, url);
    }
  }

  return (
    <section className={compact ? "flex flex-wrap items-center gap-2 rounded-2xl bg-white px-3 py-2 ring-1 ring-[#e7ddd2]" : "rounded-2xl bg-white p-4 ring-1 ring-[#e7ddd2]"}>
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <Link2 className="h-4 w-4 shrink-0 text-[#8c6a38]" aria-hidden />
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a08155]">{dictionary.vendor.crmLeadLink}</p>
          <p className="truncate font-mono text-xs text-ink">{url.replace(/^https?:\/\//, "")}</p>
          {!compact ? <p className="mt-1 text-xs text-ink-soft">{dictionary.vendor.crmLeadLinkHint}</p> : null}
        </div>
      </div>
      <div className={compact ? "flex gap-1.5" : "mt-3 flex gap-1.5"}>
        <button type="button" onClick={copy} className={crmGhostBtn}>
          {copied ? <Check className="mr-1 h-3.5 w-3.5 text-emerald-600" aria-hidden /> : <Copy className="mr-1 h-3.5 w-3.5" aria-hidden />}
          {copied ? dictionary.vendor.crmCopied : dictionary.vendor.crmCopy}
        </button>
        <a href={path} target="_blank" rel="noreferrer" className={crmGhostBtn}>
          <ExternalLink className="mr-1 h-3.5 w-3.5" aria-hidden />
          {dictionary.vendor.crmOpenLink}
        </a>
      </div>
    </section>
  );
}
