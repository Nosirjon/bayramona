import { categories, eventTypes, reviews, services, vendors } from "@/data/seed";
import type { CatalogFilters, Category, EventType, Service, Vendor } from "@/domain/types";

export function filterCatalog(source: Service[], filters: CatalogFilters = {}, catalog: Category[] = listCategories()): Service[] {
  let result = source.filter((item) => item.isActive);

  if (filters.query) {
    const q = filters.query.toLowerCase().trim();
    result = result.filter((item) => {
      const haystack = [
        ...Object.values(item.title),
        ...Object.values(item.description),
        item.city,
        item.vendorName ?? getVendor(item.vendorId)?.name ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }

  if (filters.category) {
    const match = catalog.find((item) => item.slug === filters.category || item.id === filters.category) ?? getCategory(filters.category);
    result = result.filter((item) => item.categoryId === match?.id || item.categoryId === filters.category);
  }

  if (filters.city) {
    result = result.filter((item) => item.city === filters.city);
  }

  if (filters.sort === "price") {
    result.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.price - b.price);
  } else if (filters.sort === "name") {
    result.sort(
      (a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.title.ru.localeCompare(b.title.ru, "ru"),
    );
  } else {
    result.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || b.viewCount - a.viewCount);
  }

  return result;
}

export function listServices(filters: CatalogFilters = {}): Service[] {
  return filterCatalog(services, filters);
}

export function listCategories(): Category[] {
  return [...categories].sort((a, b) => a.sortOrder - b.sortOrder);
}

export function getCategory(slugOrId: string) {
  return categories.find((item) => item.slug === slugOrId || item.id === slugOrId);
}

export function listEventTypes(): EventType[] {
  return eventTypes;
}

export function listVendors(): Vendor[] {
  return vendors.filter((item) => item.isActive);
}

export function getVendor(idOrSlug: string) {
  return vendors.find((item) => item.id === idOrSlug || item.slug === idOrSlug);
}

export function getService(slugOrId: string) {
  return services.find((item) => item.slug === slugOrId || item.id === slugOrId);
}

export function servicesByCategory(limit = 4) {
  return listCategories()
    .map((category) => {
      const items = listServices({ category: category.slug }).slice(0, limit);
      return { category, services: items, total: listServices({ category: category.slug }).length };
    })
    .filter((group) => group.services.length > 0)
    .slice(0, 6);
}

export function similarServices(service: Service, limit = 3) {
  return services
    .filter((item) => item.isActive && item.categoryId === service.categoryId && item.id !== service.id)
    .slice(0, limit);
}

export function vendorServices(vendorId: string) {
  return services.filter((item) => item.vendorId === vendorId && item.isActive);
}

export function vendorReviews(vendorId: string) {
  return reviews.filter((item) => item.vendorId === vendorId);
}

export function listPopularServices(limit = 8) {
  return listServices().slice(0, limit);
}

export function listReviews(limit = 4) {
  return reviews.slice(0, limit);
}

export function catalogStats() {
  return {
    services: services.filter((item) => item.isActive).length,
    vendors: vendors.filter((item) => item.isActive).length,
    categories: categories.length,
  };
}
