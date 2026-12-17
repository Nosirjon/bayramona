import { useEffect, useState } from "react";
import { App as NativeApp } from "@capacitor/app";
import { Clipboard } from "@capacitor/clipboard";
import { Share } from "@capacitor/share";
import { Check, Copy, ExternalLink, Link2, Share2 } from "lucide-react";
import { crmGhostBtn } from "@/modules/vendor-crm/crm-ui";
import type { Locale } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import { localizedPath } from "@/shared/lib/paths";
import { isNative, openOutside, SITE } from "../native";
import { PushRow } from "../push";
import { appTexts } from "../texts";

type Props = { locale: Locale; dictionary: Dictionary; vendorSlug: string | null | undefined; compact?: boolean };

/** The vendor's request link: copied, opened or sent to a client through the phone's share sheet. */
export function CrmLeadLink({ locale, dictionary, vendorSlug }: Props) {
  const t = appTexts[locale];
  const [copied, setCopied] = useState(false);
  const [version, setVersion] = useState("");
  const url = SITE + localizedPath(locale, `/b/${vendorSlug}`);

  useEffect(() => {
    if (isNative) void NativeApp.getInfo().then((info) => setVersion(`${info.version} (${info.build})`));
  }, []);

  async function copy() {
    await Clipboard.write({ string: url });
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <>
      <PushRow locale={locale} />
      {vendorSlug ? (
        <section className="rounded-2xl bg-white p-4 ring-1 ring-[#e7ddd2]">
          <div className="flex min-w-0 items-center gap-2">
            <Link2 className="h-4 w-4 shrink-0 text-[#8c6a38]" aria-hidden />
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a08155]">{dictionary.vendor.crmLeadLink}</p>
              <p className="truncate font-mono text-xs text-ink">{url.replace("https://", "")}</p>
              <p className="mt-1 text-xs text-ink-soft">{dictionary.vendor.crmLeadLinkHint}</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            <button type="button" onClick={() => void Share.share({ url }).catch(() => undefined)} className={crmGhostBtn}>
              <Share2 className="mr-1 h-3.5 w-3.5" aria-hidden />
              {t.share}
            </button>
            <button type="button" onClick={() => void copy()} className={crmGhostBtn}>
              {copied ? <Check className="mr-1 h-3.5 w-3.5 text-emerald-600" aria-hidden /> : <Copy className="mr-1 h-3.5 w-3.5" aria-hidden />}
              {copied ? dictionary.vendor.crmCopied : dictionary.vendor.crmCopy}
            </button>
            <button type="button" onClick={() => void openOutside(url)} className={crmGhostBtn}>
              <ExternalLink className="mr-1 h-3.5 w-3.5" aria-hidden />
              {dictionary.vendor.crmOpenLink}
            </button>
          </div>
        </section>
      ) : null}
      <p className="text-center text-xs text-ink-soft">
        <a href={localizedPath(locale, "/company/privacy")} className="underline underline-offset-2">
          {dictionary.company.privacy}
        </a>
        {version ? ` · BayramonaCRM ${version}` : null}
      </p>
    </>
  );
}
