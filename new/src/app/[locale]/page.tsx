import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { loadCategories, loadEventTypes, loadServicesPage } from "@/modules/catalog/catalog.api";
import { catalogStats } from "@/modules/catalog/catalog.repository";
import { eventTypeIcon } from "@/modules/catalog/event-type-icons";
import { HeroSearch } from "@/modules/catalog/hero-search";
import { FESTIVE } from "@/shared/lib/festive";
import { FestiveHero } from "@/shared/ui/festive-hero";
import { isLocale, locales } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { localizedPath } from "@/shared/lib/paths";
import { absoluteUrl, buildMetadata, SITE_NAME, SITE_URL } from "@/shared/lib/seo";
import { Button, Container, SectionHeading } from "@/shared/ui/primitives";
import { ServiceCard } from "@/shared/ui/service-card";
import { StatCounter } from "@/shared/ui/stat-counter";
import { JsonLd } from "@/shared/ui/json-ld";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const dictionary = getDictionary(locale);
  return buildMetadata({
    locale,
    path: "/",
    title: `${SITE_NAME} — ${dictionary.tagline}`,
    description: dictionary.hero.subtitle,
    absolute: true,
  });
}

const categoryCovers: Record<string, string> = {
  c28: "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?auto=format&fit=crop&w=1200&q=80",
  c8: "https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=80",
  c10: "https://images.unsplash.com/photo-1508700929628-666bc8bd84ea?auto=format&fit=crop&w=1200&q=80",
  c2: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1200&q=80",
  c7: "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1200&q=80",
  c1: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80",
  c4: "https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?auto=format&fit=crop&w=1200&q=80",
  c24: "https://images.unsplash.com/photo-1478146896981-b80fe463b330?auto=format&fit=crop&w=1200&q=80",
};

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dictionary = getDictionary(locale);
  const allCategories = await loadCategories();
  const eventTypes = await loadEventTypes();
  const popularPage = await loadServicesPage({ page: 1, perPage: 6, sort: "popular" });
  const categories = allCategories.slice(0, 8);
  const popular = popularPage.services;
  const stats = {
    ...catalogStats(),
    categories: allCategories.length,
    services: popularPage.meta.total,
    vendors: popularPage.meta.vendorsTotal || catalogStats().vendors,
  };
  const stories = [
    {
      id: "story-1",
      text: dictionary.home.story1Text,
      author: dictionary.home.story1Author,
      meta: dictionary.home.story1Meta,
    },
    {
      id: "story-2",
      text: dictionary.home.story2Text,
      author: dictionary.home.story2Author,
      meta: dictionary.home.story2Meta,
    },
  ];
  const how = [
    { title: dictionary.home.how1, text: dictionary.home.how1Text },
    { title: dictionary.home.how2, text: dictionary.home.how2Text },
    { title: dictionary.home.how3, text: dictionary.home.how3Text },
  ];
  const features = [
    { title: dictionary.features.vendorsTitle, text: dictionary.features.vendorsText },
    { title: dictionary.features.planTitle, text: dictionary.features.planText },
    { title: dictionary.features.budgetTitle, text: dictionary.features.budgetText },
    { title: dictionary.features.inviteTitle, text: dictionary.features.inviteText },
  ];

  return (
    <>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Organization",
            name: SITE_NAME,
            url: SITE_URL,
            logo: `${SITE_URL}/logo.svg`,
            email: dictionary.footer.email,
            areaServed: "UZ",
          },
          {
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: SITE_NAME,
            url: SITE_URL,
            inLanguage: locales,
            potentialAction: {
              "@type": "SearchAction",
              target: `${absoluteUrl(locale, "/services")}?q={search_term_string}`,
              "query-input": "required name=search_term_string",
            },
          },
        ]}
      />
      <section className="relative -mt-[4.25rem] overflow-hidden">
        {FESTIVE ? (
          <FestiveHero />
        ) : (
          <>
            <Image
              src="https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=2000&q=80"
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#1c1614]/70 via-[#8c6a38]/25 to-[#1c1614]/88" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(212,176,122,0.28),transparent_55%)]" />
          </>
        )}
        <Container className="relative flex min-h-[92vh] flex-col items-center justify-center py-28 text-center text-white">
          <p className="text-xs uppercase tracking-[0.32em] text-champagne">{dictionary.hero.eyebrow}</p>
          <h1 className="mt-6 max-w-4xl font-display text-5xl font-medium italic leading-[1.12] tracking-[-0.02em] sm:text-7xl">
            {dictionary.hero.title}
            <span className="mt-2 block bg-gradient-to-r from-champagne via-white to-champagne bg-clip-text pb-[0.08em] pr-[0.04em] italic leading-[1.2] text-transparent">
              {dictionary.hero.accent}
            </span>
          </h1>
          <p className="mt-6 max-w-xl text-base text-white/75 sm:text-lg">{dictionary.hero.subtitle}</p>
          <div className="mt-10 w-full">
            <HeroSearch locale={locale} placeholder={dictionary.catalog.search} action={dictionary.hero.search} />
          </div>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Button href={localizedPath(locale, "/constructor")} variant="light">
              {dictionary.hero.start}
            </Button>
            <Button href={localizedPath(locale, "/services")} variant="ghost">
              {dictionary.hero.catalog}
            </Button>
          </div>
          <div className="mt-16 grid w-full max-w-lg grid-cols-3 gap-6 border-t border-white/12 pt-8">
            {[
              [stats.services, dictionary.stats.services],
              [stats.vendors, dictionary.stats.vendors],
              [stats.categories, dictionary.stats.categories],
            ].map(([value, label]) => (
              <div key={String(label)}>
                <p className="font-display text-4xl">
                  <StatCounter value={Number(value)} />
                </p>
                <p className="mt-1 text-xs uppercase tracking-widest text-white/70">{label}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <section className="py-20">
        <Container>
          <SectionHeading title={dictionary.home.categories} lead={dictionary.home.categoriesLead} />
          <div className="mt-12 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
            {categories.map((category) => (
              <Link
                key={category.id}
                href={localizedPath(locale, `/services?category=${category.slug}`)}
                className="group relative min-h-44 overflow-hidden rounded-[1.6rem] md:min-h-52"
              >
                <Image
                  src={categoryCovers[category.id] ?? categoryCovers.c1}
                  alt={category.name[locale]}
                  fill
                  sizes="(min-width: 768px) 25vw, 50vw"
                  className="object-cover transition duration-700 group-hover:scale-105"
                />
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(28,22,20,0.94)_0%,rgba(28,22,20,0.78)_32%,rgba(28,22,20,0.28)_62%,transparent_88%)]"
                />
                <div
                  aria-hidden
                  className="pointer-events-none absolute inset-0 shadow-[inset_0_-110px_48px_-24px_rgba(28,22,20,0.8)]"
                />
                <div className="absolute inset-x-0 bottom-0 p-4 text-white md:p-5">
                  <h3 className="font-display text-xl leading-tight drop-shadow-[0_2px_10px_rgba(0,0,0,0.55)] md:text-2xl">
                    {category.name[locale]}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-sm text-white/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]">
                    {category.description[locale]}
                  </p>
                </div>
              </Link>
            ))}
          </div>
          <div className="mt-8 text-center">
            <Link
              href={localizedPath(locale, "/services")}
              className="inline-flex items-center gap-1 text-sm text-ink-soft hover:text-ink"
            >
              {dictionary.home.allCategories}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </Container>
      </section>

      <section className="py-12">
        <Container>
          <div className="flex items-end justify-between gap-6">
            <SectionHeading align="left" title={dictionary.home.how} lead={dictionary.home.howLead} />
            <Link
              href={localizedPath(locale, "/constructor")}
              className="hidden shrink-0 items-center gap-1 text-sm text-ink-soft hover:text-ink sm:inline-flex"
            >
              {dictionary.hero.start}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <ol className="mt-8 overflow-hidden rounded-[1.6rem] bg-white/80 ring-1 ring-line/80 md:grid md:grid-cols-3">
            {how.map((step, index) => (
              <li
                key={step.title}
                className="border-b border-line/70 px-6 py-6 last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0"
              >
                <p className="text-xs uppercase tracking-[0.22em] text-gold">0{index + 1}</p>
                <h3 className="mt-2 font-display text-2xl">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-ink-soft">{step.text}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      <section className="py-12">
        <Container>
          <div className="flex items-end justify-between gap-6">
            <SectionHeading align="left" title={dictionary.home.popular} lead={dictionary.home.popularLead} />
            <Link
              href={localizedPath(locale, "/services")}
              className="hidden shrink-0 items-center gap-1 text-sm text-ink-soft hover:text-ink sm:inline-flex"
            >
              {dictionary.home.viewAll}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {popular.map((service) => (
              <ServiceCard key={service.id} service={service} locale={locale} dictionary={dictionary} categories={allCategories} />
            ))}
          </div>
        </Container>
      </section>

      <section className="py-12">
        <Container>
          <SectionHeading align="left" title={dictionary.home.events} lead={dictionary.home.eventsLead} />
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {eventTypes.map((type) => {
              const Icon = eventTypeIcon(type.icon);
              return (
                <Link
                  key={type.id}
                  href={localizedPath(locale, "/constructor")}
                  className="group flex items-center gap-3 rounded-full bg-[#1c1614] px-4 py-3 text-white transition hover:bg-[#2c2418]"
                >
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-grad">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span>
                    <span className="block font-display text-xl leading-none">{type.name[locale]}</span>
                    <span className="mt-1 block text-xs text-white/55">{type.description[locale]}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </Container>
      </section>

      <section className="py-12">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
            <SectionHeading align="left" title={dictionary.home.why} lead={dictionary.home.whyLead} />
            <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
              {features.map((feature) => (
                <article key={feature.title} className="border-l border-gold/50 pl-4">
                  <h3 className="font-display text-xl">{feature.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-ink-soft">{feature.text}</p>
                </article>
              ))}
            </div>
          </div>
        </Container>
      </section>

      <section className="py-12">
        <Container>
          <SectionHeading align="left" title={dictionary.home.stories} lead={dictionary.home.storiesLead} />
          <div className="mt-8 grid gap-8 md:grid-cols-2">
            {stories.map((story) => (
              <blockquote key={story.id} className="max-w-lg">
                <p className="font-display text-2xl leading-snug italic text-ink">{story.text}</p>
                <footer className="mt-3 text-sm text-ink-soft">
                  <span className="text-ink">{story.author}</span>
                  {` · ${story.meta}`}
                </footer>
              </blockquote>
            ))}
          </div>
        </Container>
      </section>

      <section className="pb-6 pt-4 md:pb-8">
        <Container>
          <div className="relative overflow-hidden rounded-[1.6rem] bg-gradient-to-br from-white via-[#fbf6ef] to-brand-soft px-6 py-8 ring-1 ring-line/80 sm:px-10 md:py-10">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-brand/15 blur-3xl"
            />
            <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-3xl text-ink sm:text-4xl">{dictionary.home.ctaTitle}</h2>
                <p className="mt-2 max-w-md text-sm text-ink-soft">{dictionary.home.ctaLead}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button href={localizedPath(locale, "/constructor")}>{dictionary.hero.start}</Button>
                <Button href={localizedPath(locale, "/services")} variant="line">
                  {dictionary.hero.catalog}
                </Button>
              </div>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
