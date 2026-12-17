import { getDictionary as siteDictionary, type Dictionary } from "../../../new/src/shared/i18n/dictionaries";
import type { Locale } from "@/shared/i18n/config";

export type { Dictionary };

const cache = new Map<Locale, Dictionary>();

/** Plans are not sold in the app, so it does not invite anyone to buy one. */
export function getDictionary(locale: Locale): Dictionary {
  let found = cache.get(locale);
  if (!found) {
    const source = siteDictionary(locale);
    found = { ...source, vendor: { ...source.vendor, featureNeedPlan: "" } } as Dictionary;
    cache.set(locale, found);
  }
  return found;
}
