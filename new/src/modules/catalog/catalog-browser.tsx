"use client";

import { startTransition, useEffect, useRef, useState } from "react";
import { ChevronDown, LayoutGrid, List, MapPin, Search, SlidersHorizontal, X } from "lucide-react";
import type { Locale } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import type { CatalogCity, Category, Service } from "@/domain/types";
import { cityLabel, cityValue, fallbackCities, readStoredCity, saveStoredCity } from "@/modules/catalog/city";
import { loadServicesPage, type ServicesListMeta } from "@/modules/catalog/catalog.api";
import { cn } from "@/shared/lib/cn";
import { Container } from "@/shared/ui/primitives";
import { ServiceCard } from "@/shared/ui/service-card";

type SortKey = "popular" | "price" | "name";
type ViewMode = "grid" | "list";

const PAGE_SIZE = 24;

export function CatalogBrowser({
  locale,
  dictionary,
  categories,
  cities = fallbackCities,
  initialCategory,
  initialQuery,
  initialServices = [],
  initialMeta,
}: {
  locale: Locale;
  dictionary: Dictionary;
  categories: Category[];
  cities?: CatalogCity[];
  initialCategory?: string;
  initialQuery?: string;
  initialServices?: Service[];
  initialMeta?: ServicesListMeta;
}) {
  const [query, setQuery] = useState(initialQuery ?? "");
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery ?? "");
  const [category, setCategory] = useState(initialCategory ?? "");
  const [city, setCity] = useState("");
  const [sort, setSort] = useState<SortKey>("popular");
  const [view, setView] = useState<ViewMode>("grid");
  const [filtersOpen, setFiltersOpen] = useState(Boolean(initialCategory));
  const [items, setItems] = useState<Service[]>(initialServices);
  const [meta, setMeta] = useState<ServicesListMeta>(
    initialMeta ?? {
      page: 1,
      perPage: PAGE_SIZE,
      total: initialServices.length,
      lastPage: 1,
      hasMore: false,
      facetTotal: initialServices.length,
      vendorsTotal: 0,
      categoryCounts: {},
    },
  );
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query.trim()), query ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    // Restore only an explicit previous choice — do not auto-filter by geolocation,
    // otherwise most of the catalog disappears behind "Ташкент".
    const stored = readStoredCity(cities);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restore persisted city (client-only storage)
    if (stored) setCity(stored);
  }, [cities]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (query) params.set("q", query);
    const next = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${next ? `?${next}` : ""}`);
  }, [category, query]);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    let cancelled = false;

    async function loadFirstPage() {
      setLoading(true);
      setLoadingMore(false);
      const page = await loadServicesPage({
        q: debouncedQuery || undefined,
        category: category || undefined,
        city: city || undefined,
        sort,
        page: 1,
        perPage: PAGE_SIZE,
      });
      if (cancelled || requestId !== requestIdRef.current) return;
      startTransition(() => {
        setItems(page.services);
        setMeta(page.meta);
        setLoading(false);
      });
    }

    void loadFirstPage();
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, category, city, sort]);

  useEffect(() => {
    if (!meta.hasMore || loading || loadingMore) return;
    const node = sentinelRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        const nextPage = meta.page + 1;
        const requestId = ++requestIdRef.current;
        setLoadingMore(true);
        void loadServicesPage({
          q: debouncedQuery || undefined,
          category: category || undefined,
          city: city || undefined,
          sort,
          page: nextPage,
          perPage: PAGE_SIZE,
        }).then((page) => {
          if (requestId !== requestIdRef.current) return;
          startTransition(() => {
            setItems((current) => {
              const seen = new Set(current.map((item) => item.id));
              return [...current, ...page.services.filter((item) => !seen.has(item.id))];
            });
            setMeta(page.meta);
            setLoadingMore(false);
          });
        });
      },
      { rootMargin: "480px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [meta.hasMore, meta.page, loading, loadingMore, debouncedQuery, category, city, sort]);

  const counts = meta.categoryCounts;
  const totalForFilters = meta.facetTotal;
  const activeFilters = Boolean(query || category || city);
  const selectedCategory = categories.find((item) => item.slug === category);

  function reset() {
    setQuery("");
    setCategory("");
    setCity("");
    saveStoredCity("");
    setSort("popular");
  }

  function pickCategory(slug: string) {
    setCategory(slug);
    if (slug) setFiltersOpen(false);
  }

  const sorts: { id: SortKey; label: string }[] = [
    { id: "popular", label: dictionary.catalog.sortPopular },
    { id: "price", label: dictionary.catalog.sortPrice },
    { id: "name", label: dictionary.catalog.sortName },
  ];

  const visibleCategories = categories.filter(
    (item) => (counts[item.id] ?? 0) > 0 || category === item.slug,
  );

  return (
    <Container fluid className="py-6 lg:py-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <h1 className="font-display text-2xl text-ink sm:text-3xl">{dictionary.catalog.title}</h1>
        <div className="flex w-full flex-col gap-2 sm:flex-row lg:max-w-xl">
          <label className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={dictionary.catalog.search}
              className="w-full rounded-full border border-line bg-white/80 py-3 pl-11 pr-12 text-base outline-none focus:border-brand"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-soft hover:text-ink"
                aria-label={dictionary.catalog.reset}
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </label>
          <label className="relative w-full sm:w-48">
            <MapPin className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
            <select
              value={city}
              onChange={(event) => {
                const value = event.target.value;
                setCity(value);
                saveStoredCity(value);
              }}
              className="w-full appearance-none rounded-full border border-line bg-white/80 py-3 pl-11 pr-8 text-base outline-none focus:border-brand"
            >
              <option value="">{dictionary.catalog.allCities}</option>
              {cities.map((item) => (
                <option key={item.slug} value={cityValue(item)}>
                  {cityLabel(item, locale)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Mobile: compact category control */}
      <div className="mt-4 lg:hidden">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFiltersOpen((open) => !open)}
            className={cn(
              "inline-flex min-w-0 flex-1 items-center gap-2 rounded-full px-4 py-2.5 text-sm ring-1 transition",
              filtersOpen || category ? "chip-on" : "bg-white/80 text-ink ring-line",
            )}
            aria-expanded={filtersOpen}
          >
            <SlidersHorizontal className="h-4 w-4 shrink-0" />
            <span className="min-w-0 truncate">
              {selectedCategory ? selectedCategory.name[locale] : dictionary.catalog.showFilters}
            </span>
            {category ? (
              <span className="ml-auto tabular-nums text-xs opacity-80">{counts[selectedCategory?.id ?? ""] ?? ""}</span>
            ) : (
              <ChevronDown className={cn("ml-auto h-4 w-4 shrink-0 transition", filtersOpen && "rotate-180")} />
            )}
          </button>
          {category ? (
            <button
              type="button"
              onClick={() => {
                setCategory("");
                setFiltersOpen(false);
              }}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/80 text-ink-soft ring-1 ring-line"
              aria-label={dictionary.catalog.reset}
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        {filtersOpen ? (
          <div className="mt-3 rounded-3xl bg-gradient-to-b from-white to-[#fbf6ef] p-4 ring-1 ring-white/80 shadow-sm">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.16em] text-ink-soft">{dictionary.home.categories}</p>
              <button type="button" onClick={() => setFiltersOpen(false)} className="text-xs text-ink-soft hover:text-ink">
                {dictionary.catalog.hideFilters}
              </button>
            </div>
            <nav className="max-h-[50vh] overflow-y-auto overscroll-contain">
              <FilterRow active={!category} count={totalForFilters} onClick={() => pickCategory("")}>
                {dictionary.catalog.allCategories}
              </FilterRow>
              {visibleCategories.map((item) => (
                <FilterRow
                  key={item.id}
                  active={category === item.slug}
                  count={counts[item.id] ?? 0}
                  onClick={() => pickCategory(item.slug)}
                >
                  {item.name[locale]}
                </FilterRow>
              ))}
            </nav>
          </div>
        ) : null}

        {/* Quick chips when collapsed */}
        {!filtersOpen ? (
          <div className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <Chip active={!category} onClick={() => pickCategory("")}>
              {dictionary.catalog.allCategories}
            </Chip>
            {visibleCategories.slice(0, 8).map((item) => (
              <Chip key={item.id} active={category === item.slug} onClick={() => pickCategory(item.slug)}>
                {item.name[locale]}
              </Chip>
            ))}
            {visibleCategories.length > 8 ? (
              <Chip active={false} onClick={() => setFiltersOpen(true)}>
                +{visibleCategories.length - 8}
              </Chip>
            ) : null}
          </div>
        ) : null}
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[260px_minmax(0,1fr)]">
        <aside className="hidden h-fit lg:sticky lg:top-24 lg:block lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto lg:overscroll-contain lg:[scrollbar-width:thin]">
          <div className="rounded-3xl bg-gradient-to-b from-white to-[#fbf6ef] p-5 ring-1 ring-white/80 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-[0.2em] text-gold">{dictionary.catalog.filters}</p>
              {activeFilters ? (
                <button type="button" onClick={reset} className="text-xs text-ink-soft hover:text-ink">
                  {dictionary.catalog.reset}
                </button>
              ) : null}
            </div>

            <p className="mt-6 text-xs uppercase tracking-[0.16em] text-ink-soft">{dictionary.home.categories}</p>
            <nav className="mt-2">
              <FilterRow active={!category} count={totalForFilters} onClick={() => setCategory("")}>
                {dictionary.catalog.allCategories}
              </FilterRow>
              {visibleCategories.map((item) => (
                <FilterRow
                  key={item.id}
                  active={category === item.slug}
                  count={counts[item.id] ?? 0}
                  onClick={() => setCategory(item.slug)}
                >
                  {item.name[locale]}
                </FilterRow>
              ))}
            </nav>
          </div>
        </aside>

        <section>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-ink-soft">
              {meta.total} {dictionary.catalog.results}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {sorts.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSort(item.id)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs transition",
                    sort === item.id ? "chip-on" : "bg-white/80 text-ink-soft ring-1 ring-line",
                  )}
                >
                  {item.label}
                </button>
              ))}
              <div className="flex rounded-full bg-white/80 p-1 ring-1 ring-line">
                <button
                  type="button"
                  aria-label={dictionary.catalog.grid}
                  onClick={() => setView("grid")}
                  className={cn("rounded-full p-2", view === "grid" ? "chip-on" : "text-ink-soft")}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label={dictionary.catalog.list}
                  onClick={() => setView("list")}
                  className={cn("rounded-full p-2", view === "list" ? "chip-on" : "text-ink-soft")}
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {items.length === 0 && !loading ? (
            <div className="mt-16 text-center">
              <p className="text-ink-soft">{dictionary.catalog.empty}</p>
              <button type="button" onClick={reset} className="mt-4 text-sm text-ink underline">
                {dictionary.catalog.reset}
              </button>
            </div>
          ) : view === "list" ? (
            <div className={cn("mt-6 space-y-3", loading && "opacity-60")}>
              {items.map((service: Service) => (
                <ServiceCard key={service.id} service={service} locale={locale} dictionary={dictionary} variant="list" categories={categories} />
              ))}
            </div>
          ) : (
            <div className={cn("mt-6 grid gap-6 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4", loading && "opacity-60")}>
              {items.map((service: Service) => (
                <ServiceCard key={service.id} service={service} locale={locale} dictionary={dictionary} categories={categories} />
              ))}
            </div>
          )}

          {meta.hasMore ? <div ref={sentinelRef} className="h-10" aria-hidden /> : null}
          {loadingMore ? <p className="mt-4 text-center text-xs text-ink-soft">…</p> : null}
        </section>
      </div>
    </Container>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "shrink-0 rounded-full px-3 py-1.5 text-xs whitespace-nowrap transition",
        active ? "chip-on" : "bg-white/80 text-ink-soft ring-1 ring-line",
      )}
    >
      {children}
    </button>
  );
}

function FilterRow({
  active,
  count,
  onClick,
  children,
}: {
  active: boolean;
  count?: number;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm leading-snug transition",
        active ? "chip-on" : "text-ink hover:bg-brand-soft/70",
      )}
    >
      <span>{children}</span>
      {count != null ? <span className={cn("tabular-nums text-xs", active ? "text-white/70" : "text-ink-soft")}>{count}</span> : null}
    </button>
  );
}
