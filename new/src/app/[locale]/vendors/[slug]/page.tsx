import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Star } from "lucide-react";
import { loadVendor } from "@/modules/catalog/catalog.api";
import { getVendor, listVendors, vendorReviews, vendorServices } from "@/modules/catalog/catalog.repository";
import { VendorContacts } from "@/modules/catalog/vendor-contacts";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { formatCount } from "@/shared/lib/format";
import { absoluteUrl, buildMetadata } from "@/shared/lib/seo";
import { CatalogImage } from "@/shared/ui/catalog-image";
import { Container } from "@/shared/ui/primitives";
import { JsonLd } from "@/shared/ui/json-ld";
import { ServiceCard } from "@/shared/ui/service-card";

export function generateStaticParams() {
  return listVendors().map((vendor) => ({ slug: vendor.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const loaded = await loadVendor(slug);
  const vendor = loaded?.vendor ?? getVendor(slug);
  if (!vendor) return {};
  return buildMetadata({
    locale,
    path: `/vendors/${vendor.slug}`,
    title: vendor.name,
    description: vendor.description[locale],
    image: vendor.coverImage,
    keywords: [vendor.name, vendor.city].join(", "),
  });
}

export default async function VendorPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const loaded = await loadVendor(slug);
  const vendor = loaded?.vendor ?? getVendor(slug);
  if (!vendor) notFound();
  const dictionary = getDictionary(locale);
  const items = loaded?.services?.length ? loaded.services : vendorServices(vendor.id);
  const feedback = vendorReviews(vendor.id);

  return (
    <Container className="py-12">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "LocalBusiness",
          name: vendor.name,
          description: vendor.description[locale],
          image: vendor.coverImage,
          url: absoluteUrl(locale, `/vendors/${vendor.slug}`),
          address: { "@type": "PostalAddress", addressLocality: vendor.city, addressCountry: "UZ" },
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: vendor.rating,
            reviewCount: vendor.reviewsCount,
          },
        }}
      />
      <div className="relative h-72 overflow-hidden rounded-[2.2rem]">
        <CatalogImage
          src={vendor.coverImage}
          alt={vendor.name}
          sizes="(min-width: 1024px) 1100px, 100vw"
          className="object-cover"
          objectPosition={vendor.coverFocus ?? { x: 50, y: 50 }}
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1c1614]/85 via-[#8c6a38]/25 to-transparent" />
        <div className="absolute bottom-8 left-8 text-white">
          <p className="text-xs uppercase tracking-[0.25em] text-white/70">{vendor.city}</p>
          <h1 className="mt-2 font-display text-5xl">{vendor.name}</h1>
          <p className="mt-3 max-w-xl text-white/80">{vendor.description[locale]}</p>
        </div>
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-6 text-sm text-ink-soft">
        <span className="inline-flex items-center gap-1 text-ink">
          <Star className="h-4 w-4 fill-gold text-gold" /> {vendor.rating}
        </span>
        <span>
          {formatCount(vendor.reviewsCount, locale, dictionary.common.reviewsOne, dictionary.common.reviewsFew, dictionary.common.reviews)}
        </span>
      </div>
      <div className="mt-5 max-w-md">
        <VendorContacts
          vendor={vendor}
          showPhoneLabel={dictionary.service.showPhone}
          instagramLabel={dictionary.service.instagram}
          telegramLabel={dictionary.service.telegram}
        />
      </div>
      <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {items.map((service) => (
          <ServiceCard key={service.id} service={service} locale={locale} dictionary={dictionary} />
        ))}
      </div>
      {feedback.length > 0 ? (
        <div className="mt-16 grid gap-4 md:grid-cols-2">
          {feedback.map((review) => (
            <article key={review.id} className="rounded-3xl bg-white p-6 ring-1 ring-line">
              <p className="font-medium">{review.author}</p>
              <p className="mt-3 text-ink-soft">{review.text[locale]}</p>
            </article>
          ))}
        </div>
      ) : null}
    </Container>
  );
}
