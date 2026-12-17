import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { getCategory } from "@/modules/catalog/catalog.repository";
import { findCategory, loadCategories, loadCities, loadServicesPage } from "@/modules/catalog/catalog.api";
import { fallbackCities } from "@/modules/catalog/city";
import { CatalogBrowser } from "@/modules/catalog/catalog-browser";
import { buildMetadata } from "@/shared/lib/seo";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string; q?: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const { category, q } = await searchParams;
  const dictionary = getDictionary(locale);
  const categories = await loadCategories();
  const selected = category ? findCategory(categories, category) ?? getCategory(category) : undefined;
  const title = selected ? `${selected.name[locale]} — ${dictionary.catalog.title}` : dictionary.catalog.title;
  const description = selected
    ? selected.description[locale]
    : q
      ? `${dictionary.catalog.search}: ${q}`
      : dictionary.catalog.lead;
  const path = selected && !q ? `/services?category=${selected.slug}` : "/services";
  return buildMetadata({ locale, path, title, description });
}

export default async function ServicesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { category, q } = await searchParams;
  const [categories, loadedCities, firstPage] = await Promise.all([
    loadCategories(),
    loadCities(),
    loadServicesPage({
      category,
      q,
      page: 1,
      perPage: 24,
      sort: "popular",
    }),
  ]);
  const cities = loadedCities.length ? loadedCities : fallbackCities;
  return (
    <CatalogBrowser
      locale={locale}
      dictionary={getDictionary(locale)}
      categories={categories}
      cities={cities}
      initialCategory={category}
      initialQuery={q}
      initialServices={firstPage.services}
      initialMeta={firstPage.meta}
    />
  );
}
