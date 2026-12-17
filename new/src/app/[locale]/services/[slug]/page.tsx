import type { Metadata } from "next";
import { CatalogImage } from "@/shared/ui/catalog-image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, Star } from "lucide-react";
import { getService, getVendor, getCategory, similarServices, listServices } from "@/modules/catalog/catalog.repository";
import { findCategory, loadCategories, loadService } from "@/modules/catalog/catalog.api";
import { ServiceGallery } from "@/modules/catalog/service-gallery";
import { ServiceAbout } from "@/modules/catalog/service-panel";
import { ServiceReviews } from "@/modules/catalog/service-reviews";
import { ServiceViews } from "@/modules/catalog/service-views";
import { VendorContacts } from "@/modules/catalog/vendor-contacts";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { formatCount, formatServicePrice } from "@/shared/lib/format";
import { localizedPath } from "@/shared/lib/paths";
import { cn } from "@/shared/lib/cn";
import { defaultKeywords, absoluteUrl, buildMetadata, SITE_NAME, SITE_URL } from "@/shared/lib/seo";
import { Button, Container } from "@/shared/ui/primitives";
import { JsonLd } from "@/shared/ui/json-ld";
import { ServiceCard } from "@/shared/ui/service-card";
import type { ServiceType } from "@/domain/types";

const typeKey: Record<ServiceType, "typeDaily" | "typeHourly" | "typePiece" | "typePerGuest" | "typeCustom"> = {
  daily: "typeDaily",
  hourly: "typeHourly",
  piece: "typePiece",
  per_guest: "typePerGuest",
  custom: "typeCustom",
};

export function generateStaticParams() {
  return listServices().map((service) => ({ slug: service.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const loaded = await loadService(slug);
  const service = loaded?.service ?? getService(slug);
  if (!service) return {};
  const categories = await loadCategories();
  const category = findCategory(categories, service.categoryId) ?? getCategory(service.categoryId);
  const title = service.seoTitle?.[locale] || service.title[locale];
  const description = service.seoDescription?.[locale] || service.description[locale];
  const keywords = service.seoKeywords?.[locale]
    || [title, category?.name[locale], service.city, defaultKeywords[locale]].filter(Boolean).join(", ");
  return buildMetadata({
    locale,
    path: `/services/${service.slug}`,
    title,
    description,
    image: service.images[0],
    keywords,
    type: "article",
  });
}

export default async function ServicePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const loaded = await loadService(slug);
  const service = loaded?.service ?? getService(slug);
  if (!service) notFound();
  const dictionary = getDictionary(locale);
  const vendor = loaded?.vendor ?? getVendor(service.vendorId);
  const categories = await loadCategories();
  const category = findCategory(categories, service.categoryId) ?? getCategory(service.categoryId);
  const similar = loaded?.similar?.length ? loaded.similar : similarServices(service);
  const reviews = loaded?.reviews ?? [];
  const reviewCount = service.reviewsCount ?? reviews.length;
  const breakdown = loaded?.breakdown;
  const price = formatServicePrice(service, locale, dictionary.catalog);
  const canBook = service.bookingMethod !== "phone";

  return (
    <Container className="py-8 lg:py-10">
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: dictionary.nav.services,
                item: absoluteUrl(locale, "/services"),
              },
              ...(category
                ? [
                    {
                      "@type": "ListItem",
                      position: 2,
                      name: category.name[locale],
                      item: absoluteUrl(locale, `/services?category=${category.slug}`),
                    },
                  ]
                : []),
              {
                "@type": "ListItem",
                position: category ? 3 : 2,
                name: service.title[locale],
                item: absoluteUrl(locale, `/services/${service.slug}`),
              },
            ],
          },
          {
            "@context": "https://schema.org",
            "@type": "Service",
            name: service.title[locale],
            description: service.description[locale],
            image: service.images,
            url: absoluteUrl(locale, `/services/${service.slug}`),
            areaServed: { "@type": "City", "name": service.city },
            provider: vendor
              ? {
                  "@type": "LocalBusiness",
                  name: vendor.name,
                  url: absoluteUrl(locale, `/vendors/${vendor.slug}`),
                  image: vendor.coverImage,
                  address: { "@type": "PostalAddress", addressLocality: vendor.city, addressCountry: "UZ" },
                }
              : { "@type": "Organization", name: SITE_NAME, url: SITE_URL },
            offers: {
              "@type": "Offer",
              priceCurrency: "UZS",
              price: service.price,
              availability: "https://schema.org/InStock",
            },
            ...(reviewCount > 0
              ? {
                  aggregateRating: {
                    "@type": "AggregateRating",
                    ratingValue: service.rating,
                    reviewCount,
                  },
                }
              : {}),
          },
        ]}
      />
      <nav className="flex flex-wrap items-center gap-2 text-sm text-ink-soft" aria-label="Breadcrumb">
        <Link href={localizedPath(locale, "/services")} className="hover:text-ink">
          {dictionary.nav.services}
        </Link>
        {category ? (
          <>
            <span>/</span>
            <Link href={localizedPath(locale, `/services?category=${category.slug}`)} className="hover:text-ink">
              {category.name[locale]}
            </Link>
          </>
        ) : null}
        <span>/</span>
        <span className="text-ink">{service.title[locale]}</span>
      </nav>

      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_380px] lg:items-start lg:gap-8">
        <ServiceGallery
          images={service.images}
          videos={service.videos}
          coverFocus={service.coverFocus}
          alt={service.title[locale]}
          closeLabel={dictionary.service.galleryClose}
          prevLabel={dictionary.service.galleryPrev}
          nextLabel={dictionary.service.galleryNext}
          videoLabel={dictionary.service.galleryVideo}
        />

        <aside className="h-fit rounded-[1.6rem] bg-white/85 p-6 shadow-[0_8px_28px_rgba(0,0,0,0.08)] ring-1 ring-white/80 lg:row-span-3 lg:sticky lg:top-24">
          <p className="text-xs uppercase tracking-[0.2em] text-gold">{category?.name[locale]}</p>
          <h1 className="mt-2 font-display text-4xl leading-tight">{service.title[locale]}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-soft">
            <a href="#reviews" className="inline-flex items-center gap-1 text-ink hover:text-gold">
              <Star className="h-4 w-4 fill-gold text-gold" />
              {service.rating}
              <span className="font-normal text-ink-soft">
                · {formatCount(reviewCount, locale, dictionary.common.reviewsOne, dictionary.common.reviewsFew, dictionary.common.reviews)}
              </span>
            </a>
            <span className="inline-flex items-center gap-1">
              <MapPin className="h-4 w-4" />
              {service.city}
            </span>
            <ServiceViews
              slug={service.slug}
              locale={locale}
              initial={service.viewCount}
              one={dictionary.catalog.viewsOne}
              few={dictionary.catalog.viewsFew}
              many={dictionary.catalog.views}
            />
          </div>
          <div className="mt-4 flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-brand-soft px-3 py-1 text-ink">{dictionary.service[typeKey[service.serviceType]]}</span>
            <span className="rounded-full bg-[#fbf6ef] px-3 py-1 text-ink-soft">{service.city}</span>
          </div>
          <div className="mt-6 border-t border-line/80 pt-5">
            {price.showFrom ? (
              <p className="text-xs uppercase tracking-widest text-ink-soft">{dictionary.catalog.from}</p>
            ) : null}
            <p className={cn("font-display text-3xl", price.showFrom ? "mt-1" : undefined)}>{price.amount}</p>
            {price.note ? <p className="mt-1 text-sm text-ink-soft">{price.note}</p> : null}
          </div>
          <div className="mt-6 flex flex-col gap-3">
            {canBook ? (
              <Button href={localizedPath(locale, `/services/${service.slug}/booking`)}>{dictionary.service.book}</Button>
            ) : null}
            {vendor ? (
              <VendorContacts
                vendor={vendor}
                showPhoneLabel={dictionary.service.showPhone}
                instagramLabel={dictionary.service.instagram}
                telegramLabel={dictionary.service.telegram}
              />
            ) : null}
          </div>
          {vendor ? (
            <Link
              href={localizedPath(locale, `/vendors/${vendor.slug}`)}
              className="mt-6 flex items-center gap-3 rounded-2xl bg-[#fbf6ef] p-3 ring-1 ring-line/70"
            >
              <div className="relative h-12 w-12 overflow-hidden rounded-full">
                <CatalogImage src={vendor.coverImage} alt="" sizes="48px" className="object-cover" objectPosition={vendor.coverFocus} />
              </div>
              <span className="min-w-0">
                <span className="block text-xs uppercase tracking-widest text-ink-soft">{dictionary.service.vendor}</span>
                <span className="block truncate font-medium text-ink">{vendor.name}</span>
              </span>
            </Link>
          ) : null}
        </aside>

        <ServiceAbout
          title={dictionary.service.about}
          description={service.description[locale]}
          detailsTitle={dictionary.service.details}
          details={service.additionalInfo?.[locale] || undefined}
          moreLabel={dictionary.service.more}
          lessLabel={dictionary.service.less}
        />
        <ServiceReviews
          locale={locale}
          slug={service.slug}
          initialReviews={reviews}
          initialCount={reviewCount}
          initialRating={service.rating}
          initialBreakdown={breakdown}
        />
      </div>

      {similar.length > 0 ? (
        <section className="mt-14">
          <h2 className="font-display text-3xl">{dictionary.service.similar}</h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((item) => (
              <ServiceCard key={item.id} service={item} locale={locale} dictionary={dictionary} categories={categories} />
            ))}
          </div>
        </section>
      ) : null}
    </Container>
  );
}
