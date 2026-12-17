import { CatalogImage } from "@/shared/ui/catalog-image";
import Link from "next/link";
import { MapPin, Star } from "lucide-react";
import type { Locale } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import type { Category, Service } from "@/domain/types";
import { getCategory, getVendor } from "@/modules/catalog/catalog.repository";
import { formatServicePrice } from "@/shared/lib/format";
import { localizedPath } from "@/shared/lib/paths";
import { cn } from "@/shared/lib/cn";

export function ServiceCard({
  service,
  locale,
  dictionary,
  variant = "grid",
  selected,
  onToggle,
  actionLabel,
  categories,
}: {
  service: Service;
  locale: Locale;
  dictionary: Dictionary;
  variant?: "grid" | "list" | "compact";
  selected?: boolean;
  onToggle?: () => void;
  actionLabel?: string;
  categories?: Category[];
}) {
  const vendor = getVendor(service.vendorId);
  const vendorName = vendor?.name ?? service.vendorName;
  const category =
    categories?.find((item) => item.id === service.categoryId || item.slug === service.categoryId) ??
    getCategory(service.categoryId);
  const href = localizedPath(locale, `/services/${service.slug}`);
  const price = formatServicePrice(service, locale, dictionary.catalog);
  const picking = Boolean(onToggle);
  const coverFocus = service.coverFocus ?? { x: 50, y: 50 };

  if (variant === "compact") {
    return (
      <article
        className={cn(
          "overflow-hidden rounded-2xl bg-gradient-to-b from-white to-[#fbf6ef] ring-1 transition hover:shadow-glow",
          selected ? "ring-brand/45" : "ring-line",
        )}
      >
        <Link href={href} className="relative block aspect-[16/10] overflow-hidden">
          <CatalogImage
            src={service.images[0]}
            alt={service.title[locale]}
            sizes="(min-width: 1280px) 20vw, (min-width: 768px) 30vw, 50vw"
            className="object-cover transition duration-500 hover:scale-105"
            objectPosition={coverFocus}
          />
          <span className="absolute left-2.5 top-2.5 rounded-full bg-white/92 px-2 py-0.5 text-xs text-ink">
            {category?.name[locale]}
          </span>
          {service.isFeatured ? (
            <span className="absolute right-2.5 top-2.5 rounded-full bg-brand px-2 py-0.5 text-xs font-medium text-white">
              {dictionary.catalog.featured}
            </span>
          ) : null}
        </Link>
        <div className="space-y-1.5 p-3">
          <Link href={href} className="block font-display text-lg leading-tight text-ink hover:text-brand">
            {service.title[locale]}
          </Link>
          <p className="truncate text-xs text-ink-soft">
            {vendorName} · {service.city}
          </p>
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="min-w-0 truncate text-xs font-medium">{price.compact}</span>
            {onToggle ? (
              <button
                type="button"
                onClick={onToggle}
                className={cn("shrink-0 rounded-full px-2.5 py-1 text-xs", selected ? "chip-on" : "bg-white ring-1 ring-line")}
              >
                {actionLabel}
              </button>
            ) : null}
          </div>
          <Link href={href} className="block text-xs text-ink-soft hover:text-ink">
            {dictionary.catalog.details} →
          </Link>
        </div>
      </article>
    );
  }

  if (variant === "list") {
    const listClass = cn(
      "group grid grid-cols-[112px_1fr] items-stretch gap-4 overflow-hidden rounded-2xl bg-gradient-to-r from-white to-[#fbf6ef] ring-1 transition hover:shadow-glow hover:ring-brand/20 sm:grid-cols-[180px_1fr]",
      selected ? "ring-brand/40" : "ring-line",
    );
    const listBody = (
      <>
        <div className="relative min-h-[112px]">
          <CatalogImage src={service.images[0]} alt={service.title[locale]} sizes="180px" className="object-cover" objectPosition={coverFocus} />
          {service.isFeatured ? (
            <span className="absolute left-2 top-2 rounded-full bg-brand px-2 py-0.5 text-xs font-medium text-white">
              {dictionary.catalog.featured}
            </span>
          ) : null}
        </div>
        <div className="flex min-w-0 flex-col justify-center py-3 pr-4">
          <div className="flex items-center gap-2 text-xs text-ink-soft">
            <span>{category?.name[locale]}</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              {service.city}
            </span>
          </div>
          <h3 className="mt-1 truncate font-display text-xl text-ink">{service.title[locale]}</h3>
          <p className="mt-1 truncate text-xs text-ink-soft">{vendorName}</p>
          <div className="mt-2 flex items-center justify-between gap-3">
            <span className="text-xs font-medium">{price.compact}</span>
            {picking ? (
              <span className={cn("rounded-full px-3 py-1 text-xs", selected ? "chip-on" : "bg-white ring-1 ring-line")}>
                {actionLabel}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs text-ink-soft">
                <Star className="h-3.5 w-3.5 fill-gold text-gold" />
                {service.rating}
              </span>
            )}
          </div>
        </div>
      </>
    );

    if (picking) {
      return (
        <button type="button" onClick={onToggle} className={cn(listClass, "w-full text-left")}>
          {listBody}
        </button>
      );
    }

    return (
      <Link href={href} className={listClass}>
        {listBody}
      </Link>
    );
  }

  const gridClass = cn(
    "group flex h-full flex-col overflow-hidden rounded-3xl bg-gradient-to-b from-white to-[#fbf6ef] shadow-[0_16px_40px_-28px_rgba(140,106,56,0.28)] ring-1 transition hover:-translate-y-1 hover:shadow-glow hover:ring-brand/20",
    selected ? "ring-brand/40" : "ring-line",
  );
  const gridBody = (
    <>
      <div className="relative aspect-[4/3] shrink-0 overflow-hidden">
        <CatalogImage
          src={service.images[0]}
          alt={service.title[locale]}
          sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw"
          className="object-cover transition duration-700 group-hover:scale-105"
          objectPosition={coverFocus}
        />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#1a1418]/55 to-transparent" />
        <div className="absolute left-4 top-4 rounded-full bg-white/92 px-3 py-1 text-xs text-ink">
          {category?.name[locale]}
        </div>
        {service.isFeatured ? (
          <span className="absolute right-4 top-4 rounded-full bg-brand px-3 py-1 text-xs font-medium text-white">
            {dictionary.catalog.featured}
          </span>
        ) : null}
        <div className="absolute bottom-4 left-4 inline-flex items-center gap-1 rounded-full bg-white/92 px-2.5 py-1 text-xs text-ink">
          <MapPin className="h-3 w-3" />
          {service.city}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between text-xs text-ink-soft">
          <span className="truncate">{vendorName}</span>
          <span className="inline-flex shrink-0 items-center gap-1 text-ink">
            <Star className="h-3.5 w-3.5 fill-gold text-gold" />
            {service.rating}
          </span>
        </div>
        <h3 className="mt-2 line-clamp-2 min-h-[2.4em] font-display text-xl leading-tight text-ink">{service.title[locale]}</h3>
        <p className="mt-2 line-clamp-1 text-xs text-ink-soft">{service.description[locale]}</p>
        <div className="mt-auto flex items-end justify-between gap-3 pt-3">
          <div className="min-w-0">
            {price.showFrom ? (
              <p className="text-xs uppercase tracking-widest text-ink-soft">{dictionary.catalog.from}</p>
            ) : null}
            <p className="truncate text-xs font-medium text-ink">{price.amount}</p>
            {price.note ? <p className="truncate text-xs text-ink-soft">{price.note}</p> : null}
          </div>
          <span className={cn("shrink-0 text-xs", picking ? (selected ? "text-brand" : "text-ink-soft") : "text-ink-soft group-hover:text-brand")}>
            {picking ? actionLabel : dictionary.catalog.details}
          </span>
        </div>
      </div>
    </>
  );

  if (picking) {
    return (
      <button type="button" onClick={onToggle} className={cn(gridClass, "w-full text-left")}>
        {gridBody}
      </button>
    );
  }

  return (
    <Link href={href} className={gridClass}>
      {gridBody}
    </Link>
  );
}
