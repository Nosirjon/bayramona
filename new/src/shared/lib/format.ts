import { uzText } from "@/shared/i18n/uzbek";

const UZS = new Intl.NumberFormat("ru-RU");

export function formatPrice(amount: number, locale = "ru") {
  const formatted = UZS.format(amount);
  if (locale === "en") return `${formatted} UZS`;
  if (locale === "uz") return `${formatted} ${uzText("so‘m")}`;
  return `${formatted} сум`;
}

export type ServicePriceLabels = {
  from: string;
  negotiable: string;
  priceOnRequest: string;
};

export type ServicePriceParts = {
  showFrom: boolean;
  amount: string;
  note?: string;
  compact: string;
};

export function formatServicePrice(
  service: { price: number; priceNegotiable: boolean },
  locale: string,
  labels: ServicePriceLabels,
): ServicePriceParts {
  if (!(service.price > 0)) {
    return {
      showFrom: false,
      amount: labels.priceOnRequest,
      compact: labels.priceOnRequest,
    };
  }

  const amount = formatPrice(service.price, locale);
  if (service.priceNegotiable) {
    return {
      showFrom: true,
      amount,
      note: labels.negotiable,
      compact: `${labels.from} ${amount}`,
    };
  }

  return {
    showFrom: true,
    amount,
    compact: `${labels.from} ${amount}`,
  };
}

export function pluralWord(count: number, locale: string, one: string, few: string, many: string) {
  if (locale !== "ru") {
    return count === 1 ? one : many;
  }
  const n = Math.abs(count) % 100;
  const last = n % 10;
  if (n > 10 && n < 20) return many;
  if (last === 1) return one;
  if (last >= 2 && last <= 4) return few;
  return many;
}

export function formatCount(count: number, locale: string, one: string, few: string, many: string) {
  return `${count} ${pluralWord(count, locale, one, few, many)}`;
}

const uzMonths = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
const uzMonthsShort = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avg", "sen", "okt", "noy", "dek"];
const uzWeekDays = ["yakshanba", "dushanba", "seshanba", "chorshanba", "payshanba", "juma", "shanba"];

type DateParts = { weekday?: "long"; day?: "numeric"; month?: "long" | "short"; year?: "numeric" };

/** A date in the page's language. Browsers carry no Uzbek month names ("2026 M12 16"), so Uzbek is put together here. */
export function localDate(date: Date, locale: string, parts: DateParts) {
  if (locale !== "uz") return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "ru-RU", parts).format(date);
  const month = parts.month ? (parts.month === "long" ? uzMonths : uzMonthsShort)[date.getMonth()] : "";
  const dayMonth = [parts.day ? date.getDate() : "", month].filter(Boolean).join("-");
  const main = [parts.year ? `${date.getFullYear()}-yil` : "", dayMonth].filter(Boolean).join(" ");
  return uzText([main, parts.weekday ? uzWeekDays[date.getDay()] : ""].filter(Boolean).join(", "));
}

export function formatDate(iso: string, locale: string) {
  return localDate(new Date(iso), locale, { day: "numeric", month: "long", year: "numeric" });
}

export function maskPhone(phone: string, visibleDigits = 5) {
  const chars = [...phone];
  let keep = visibleDigits;
  for (let i = 0; i < chars.length; i++) {
    if (!/\d/.test(chars[i])) continue;
    if (keep > 0) {
      keep -= 1;
      continue;
    }
    chars[i] = "•";
  }
  return chars.join("");
}

export function socialHref(kind: "instagram" | "telegram", value: string) {
  if (value.startsWith("http")) return value;
  const handle = value.replace(/^@/, "");
  return kind === "instagram" ? `https://instagram.com/${handle}` : `https://t.me/${handle}`;
}

export function initials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}
