import type { CatalogCity, Category, EventType, Service, ServiceReview, Vendor } from "@/domain/types";
import { getService, getVendor, listCategories, listEventTypes, listServices, vendorServices } from "@/modules/catalog/catalog.repository";
import { API_BASE, apiFetch } from "@/shared/api/client";
import { uzNames } from "@/shared/i18n/uzbek";

type ApiCategory = {
  id: string;
  slug: string;
  name: Category["name"];
  description: Category["description"];
  icon: string;
  sort_order: number;
};

type ApiVendor = {
  id: string;
  slug: string;
  name: string;
  description: Vendor["description"];
  phone: string;
  email: string;
  instagram?: string;
  telegram?: string;
  city: string;
  cover_image: string;
  cover_focus?: { x?: number; y?: number } | null;
  rating: number;
  reviews_count: number;
  is_active: boolean;
};

type ApiService = {
  id: string;
  slug: string;
  vendor_id: string;
  category_id: string;
  crm_profile?: string;
  title: Service["title"];
  description: Service["description"];
  additional_info?: Service["title"];
  price: number;
  price_negotiable: boolean;
  min_quantity?: number;
  max_quantity?: number | null;
  service_type: Service["serviceType"];
  booking_method: Service["bookingMethod"];
  requires_date?: boolean;
  advance_booking_days?: number;
  available_days?: number[];
  available_from?: string | null;
  available_to?: string | null;
  city: string;
  phone?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  social_links?: { instagram?: string | null; telegram?: string | null; whatsapp?: string | null };
  images: string[];
  cover_focus?: { x?: number; y?: number } | null;
  videos?: string[];
  rating: number;
  reviews_count?: number;
  view_count: number;
  is_featured?: boolean;
  is_active: boolean;
  moderation_status?: Service["moderationStatus"];
  category_slug?: string;
  image_keys?: string[];
  video_keys?: string[];
  vendor?: ApiVendor | null;
  seo?: {
    title?: Service["title"];
    description?: Service["title"];
    keywords?: Service["title"];
  };
};

type ApiReview = {
  id: number;
  author: string;
  rating: number;
  comment: string;
  created_at: string;
  status?: ServiceReview["status"];
};

function mapCategory(item: ApiCategory): Category {
  return {
    id: item.id,
    slug: item.slug,
    name: item.name,
    description: item.description,
    icon: item.icon,
    sortOrder: item.sort_order,
  };
}

export function mapVendor(item: ApiVendor): Vendor {
  return {
    id: item.id,
    slug: item.slug,
    name: item.name,
    description: item.description,
    phone: item.phone,
    email: item.email,
    instagram: item.instagram,
    telegram: item.telegram,
    city: item.city,
    rating: item.rating,
    reviewsCount: item.reviews_count,
    coverImage: item.cover_image || "/logo.svg",
    coverFocus: {
      x: Number(item.cover_focus?.x ?? 50),
      y: Number(item.cover_focus?.y ?? 50),
    },
    categoryIds: [],
    isActive: item.is_active,
  };
}

export function mapService(item: ApiService): Service {
  return {
    id: item.id,
    slug: item.slug,
    vendorId: item.vendor_id,
    categoryId: item.category_id,
    crmProfile: item.crm_profile,
    title: item.title,
    description: item.description,
    additionalInfo: item.additional_info,
    price: item.price,
    priceNegotiable: item.price_negotiable,
    minQuantity: item.min_quantity,
    maxQuantity: item.max_quantity ?? undefined,
    serviceType: item.service_type,
    bookingMethod: item.booking_method,
    requiresDate: item.requires_date,
    advanceBookingDays: item.advance_booking_days,
    availableDays: item.available_days ?? [],
    availableFrom: item.available_from,
    availableTo: item.available_to,
    city: item.city,
    phone: item.phone ?? undefined,
    latitude: item.latitude,
    longitude: item.longitude,
    instagram: item.social_links?.instagram ?? undefined,
    telegram: item.social_links?.telegram ?? undefined,
    whatsapp: item.social_links?.whatsapp ?? undefined,
    images: item.images ?? [],
    coverFocus: {
      x: Number(item.cover_focus?.x ?? 50),
      y: Number(item.cover_focus?.y ?? 50),
    },
    videos: item.videos?.length ? item.videos : undefined,
    videoKeys: item.video_keys,
    rating: item.rating,
    viewCount: item.view_count,
    reviewsCount: item.reviews_count ?? 0,
    isFeatured: Boolean(item.is_featured),
    isActive: item.is_active,
    vendorName: item.vendor?.name,
    moderationStatus: item.moderation_status,
    categorySlug: item.category_slug,
    imageKeys: item.image_keys,
    seoTitle: item.seo?.title,
    seoDescription: item.seo?.description,
    seoKeywords: item.seo?.keywords,
  };
}

export function mapReview(item: ApiReview): ServiceReview {
  return {
    id: item.id,
    author: item.author,
    rating: item.rating,
    comment: item.comment,
    createdAt: item.created_at,
    status: item.status,
  };
}

export async function loadCategories(): Promise<Category[]> {
  try {
    const response = await fetch(`${API_BASE}/categories`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) return uzNames(listCategories());
    const json = (await response.json()) as { data?: { categories?: ApiCategory[] } };
    const items = json.data?.categories;
    if (!Array.isArray(items)) return uzNames(listCategories());
    return uzNames(items.map(mapCategory));
  } catch {
    return uzNames(listCategories());
  }
}

type ApiEventType = {
  id: string;
  slug: string;
  name: Service["title"];
  description: Service["title"];
  icon?: string;
  sort_order?: number;
};

function mapEventType(item: ApiEventType): EventType {
  return {
    id: item.id,
    slug: item.slug,
    name: item.name,
    description: item.description,
    icon: item.icon || "Sparkles",
  };
}

type ApiCity = {
  slug: string;
  name: Service["title"];
  latitude?: number | null;
  longitude?: number | null;
};

function mapCity(item: ApiCity): CatalogCity {
  return {
    slug: item.slug,
    name: item.name,
    latitude: item.latitude,
    longitude: item.longitude,
  };
}

export async function loadCities(): Promise<CatalogCity[]> {
  try {
    const response = await fetch(`${API_BASE}/cities`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) return [];
    const json = (await response.json()) as { data?: { cities?: ApiCity[] } };
    const items = json.data?.cities;
    if (!Array.isArray(items) || items.length === 0) return [];
    return uzNames(items.map(mapCity));
  } catch {
    return [];
  }
}

export async function loadEventTypes(): Promise<EventType[]> {
  try {
    const response = await fetch(`${API_BASE}/event-types`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) return listEventTypes();
    const json = (await response.json()) as { data?: { event_types?: ApiEventType[] } };
    const items = json.data?.event_types;
    if (!Array.isArray(items) || items.length === 0) return listEventTypes();
    return uzNames(items.map(mapEventType));
  } catch {
    return listEventTypes();
  }
}

export type ServicesListQuery = {
  q?: string;
  category?: string;
  city?: string;
  sort?: "popular" | "price" | "name";
  page?: number;
  perPage?: number;
};

export type ServicesListMeta = {
  page: number;
  perPage: number;
  total: number;
  lastPage: number;
  hasMore: boolean;
  facetTotal: number;
  vendorsTotal: number;
  categoryCounts: Record<string, number>;
};

export type ServicesListPage = {
  services: Service[];
  meta: ServicesListMeta;
};

const emptyMeta = (perPage = 24): ServicesListMeta => ({
  page: 1,
  perPage,
  total: 0,
  lastPage: 1,
  hasMore: false,
  facetTotal: 0,
  vendorsTotal: 0,
  categoryCounts: {},
});

function buildServicesQuery(params: ServicesListQuery = {}) {
  const search = new URLSearchParams();
  if (params.q?.trim()) search.set("q", params.q.trim());
  if (params.category) search.set("category", params.category);
  if (params.city) search.set("city", params.city);
  if (params.sort && params.sort !== "popular") search.set("sort", params.sort);
  if (params.page && params.page > 1) search.set("page", String(params.page));
  if (params.perPage) search.set("per_page", String(params.perPage));
  const qs = search.toString();
  return qs ? `/services?${qs}` : "/services";
}

function mapServicesMeta(raw: {
  page?: number;
  per_page?: number;
  total?: number;
  last_page?: number;
  has_more?: boolean;
  facet_total?: number;
  vendors_total?: number;
  category_counts?: Record<string, number> | null;
} | null | undefined, fallbackPerPage: number): ServicesListMeta {
  const countsRaw = raw?.category_counts ?? {};
  const categoryCounts: Record<string, number> = {};
  for (const [key, value] of Object.entries(countsRaw)) {
    categoryCounts[key] = Number(value) || 0;
  }
  return {
    page: Number(raw?.page) || 1,
    perPage: Number(raw?.per_page) || fallbackPerPage,
    total: Number(raw?.total) || 0,
    lastPage: Number(raw?.last_page) || 1,
    hasMore: Boolean(raw?.has_more),
    facetTotal: Number(raw?.facet_total) || 0,
    vendorsTotal: Number(raw?.vendors_total) || 0,
    categoryCounts,
  };
}

export async function loadServicesPage(params: ServicesListQuery = {}): Promise<ServicesListPage> {
  const perPage = params.perPage ?? 24;
  try {
    const response = await fetch(`${API_BASE}${buildServicesQuery(params)}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) {
      const facetSource = listServices({
        query: params.q,
        city: params.city,
        sort: params.sort,
      });
      const fallback = listServices({
        query: params.q,
        category: params.category,
        city: params.city,
        sort: params.sort,
      });
      const page = params.page ?? 1;
      const start = (page - 1) * perPage;
      const slice = fallback.slice(start, start + perPage);
      const categoryCounts: Record<string, number> = {};
      for (const item of facetSource) {
        categoryCounts[item.categoryId] = (categoryCounts[item.categoryId] ?? 0) + 1;
      }
      return {
        services: slice,
        meta: {
          page,
          perPage,
          total: fallback.length,
          lastPage: Math.max(1, Math.ceil(fallback.length / perPage) || 1),
          hasMore: start + perPage < fallback.length,
          facetTotal: facetSource.length,
          vendorsTotal: new Set(facetSource.map((item) => item.vendorId)).size,
          categoryCounts,
        },
      };
    }
    const json = (await response.json()) as {
      data?: {
        services?: ApiService[];
        meta?: {
          page?: number;
          per_page?: number;
          total?: number;
          last_page?: number;
          has_more?: boolean;
          facet_total?: number;
          vendors_total?: number;
          category_counts?: Record<string, number> | null;
        };
      };
    };
    const items = json.data?.services;
    if (!Array.isArray(items)) {
      return { services: [], meta: emptyMeta(perPage) };
    }
    return {
      services: items.map(mapService),
      meta: mapServicesMeta(json.data?.meta, perPage),
    };
  } catch {
    return { services: [], meta: emptyMeta(perPage) };
  }
}

/** First page helper for homepage / constructor (capped). */
export async function loadServices(params: ServicesListQuery = {}): Promise<Service[]> {
  const page = await loadServicesPage({ ...params, page: params.page ?? 1, perPage: params.perPage ?? 100 });
  return page.services;
}

export async function loadService(
  slug: string,
): Promise<{
  service: Service;
  vendor: Vendor | null;
  similar: Service[];
  reviews: ServiceReview[];
  breakdown: RatingBreakdown;
} | null> {
  try {
    const response = await fetch(`${API_BASE}/services/${slug}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) {
      const fallback = getService(slug);
      return fallback ? { service: fallback, vendor: null, similar: [], reviews: [], breakdown: emptyBreakdown() } : null;
    }
    const json = (await response.json()) as {
      data?: {
        service?: ApiService;
        similar?: ApiService[];
        reviews?: ApiReview[];
        breakdown?: Record<string, number>;
      };
    };
    const item = json.data?.service;
    if (!item) return null;
    return {
      service: mapService(item),
      vendor: item.vendor
        ? mapVendor({
            ...item.vendor,
            phone: item.phone || item.vendor.phone,
            instagram: item.social_links?.instagram || item.vendor.instagram,
            telegram: item.social_links?.telegram || item.vendor.telegram,
          })
        : null,
      similar: (json.data?.similar ?? []).map(mapService),
      reviews: (json.data?.reviews ?? []).map(mapReview),
      breakdown: mapBreakdown(json.data?.breakdown),
    };
  } catch {
    const fallback = getService(slug);
    return fallback ? { service: fallback, vendor: null, similar: [], reviews: [], breakdown: emptyBreakdown() } : null;
  }
}

export async function loadVendor(
  slug: string,
): Promise<{ vendor: Vendor; services: Service[] } | null> {
  try {
    const response = await fetch(`${API_BASE}/vendors/${slug}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!response.ok) {
      const fallback = getVendor(slug);
      return fallback ? { vendor: fallback, services: vendorServices(fallback.id) } : null;
    }
    const json = (await response.json()) as {
      data?: {
        vendor?: ApiVendor;
        services?: ApiService[];
      };
    };
    const item = json.data?.vendor;
    if (!item) return null;
    const vendor = mapVendor(item);
    return {
      vendor,
      services: (json.data?.services ?? []).map(mapService),
    };
  } catch {
    const fallback = getVendor(slug);
    return fallback ? { vendor: fallback, services: vendorServices(fallback.id) } : null;
  }
}

export type RatingBreakdown = Record<1 | 2 | 3 | 4 | 5, number>;

function emptyBreakdown(): RatingBreakdown {
  return { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
}

export function mapBreakdown(raw?: Record<string, number> | Record<number, number> | null): RatingBreakdown {
  const result = emptyBreakdown();
  if (!raw) return result;
  const source = raw as Record<string, number>;
  for (const star of [1, 2, 3, 4, 5] as const) {
    result[star] = Number(source[String(star)] ?? 0);
  }
  return result;
}

type ReviewPayload = {
  rating: number;
  reviews_count: number;
  reviews: ApiReview[];
  my_review: ApiReview | null;
  breakdown?: Record<string, number>;
};

export async function loadReviews(slug: string, token?: string | null) {
  const result = await apiFetch<ReviewPayload>(`/services/${slug}/reviews`, { token });
  if (!result.ok) return null;
  return {
    rating: result.data.rating,
    reviewsCount: result.data.reviews_count,
    reviews: result.data.reviews.map(mapReview),
    myReview: result.data.my_review ? mapReview(result.data.my_review) : null,
    breakdown: mapBreakdown(result.data.breakdown),
  };
}

export async function submitReview(
  slug: string,
  payload: { rating: number; comment: string },
  token: string,
  locale = "ru",
) {
  const result = await apiFetch<ReviewPayload>(`/services/${slug}/reviews`, {
    method: "POST",
    token,
    locale,
    body: JSON.stringify(payload),
  });
  if (!result.ok) {
    return { ok: false as const, code: result.error.code, message: result.error.message };
  }
  return {
    ok: true as const,
    rating: result.data.rating,
    reviewsCount: result.data.reviews_count,
    reviews: result.data.reviews.map(mapReview),
    myReview: result.data.my_review ? mapReview(result.data.my_review) : null,
    breakdown: mapBreakdown(result.data.breakdown),
  };
}

export async function recordServiceView(slug: string) {
  const result = await apiFetch<{ view_count: number }>(`/services/${slug}/view`, { method: "POST" });
  if (!result.ok) return null;
  return result.data.view_count;
}

export function findCategory(categories: Category[], slugOrId: string) {
  return categories.find((item) => item.slug === slugOrId || item.id === slugOrId);
}
