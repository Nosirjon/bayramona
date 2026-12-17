import type { MetadataRoute } from "next";
import { locales } from "@/shared/i18n/config";
import { API_BASE } from "@/shared/api/client";
import { SITE_URL } from "@/shared/lib/seo";

export const revalidate = 3600;

const company = ["about", "contacts", "help", "privacy", "delete-account"] as const;
const staticPaths = ["", "/services", "/constructor", "/invitations"] as const;

type SitemapService = {
  slug?: string | null;
  is_active?: boolean;
  vendor?: { slug?: string | null; is_active?: boolean } | null;
};

async function fetchJson<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(`${API_BASE}${path}`, {
      headers: { Accept: "application/json", "X-Client": "web" },
      next: { revalidate: 3600 },
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

async function loadCatalogSlugs() {
  const serviceSlugs = new Set<string>();
  const vendorSlugs = new Set<string>();
  let page = 1;
  let lastPage = 1;

  while (page <= lastPage && page <= 50) {
    const json = await fetchJson<{
      data?: {
        services?: SitemapService[];
        meta?: { last_page?: number; page?: number };
      };
    }>(`/services?per_page=100&page=${page}&sort=name`);

    const items = json?.data?.services;
    if (!Array.isArray(items) || items.length === 0) break;

    for (const item of items) {
      const slug = item.slug?.trim();
      if (slug && item.is_active !== false) serviceSlugs.add(slug);
      const vendorSlug = item.vendor?.slug?.trim();
      if (vendorSlug && item.vendor?.is_active !== false) vendorSlugs.add(vendorSlug);
    }

    lastPage = Math.max(1, Number(json?.data?.meta?.last_page) || 1);
    page += 1;
  }

  return { serviceSlugs: [...serviceSlugs], vendorSlugs: [...vendorSlugs] };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];
  const { serviceSlugs, vendorSlugs } = await loadCatalogSlugs();

  for (const locale of locales) {
    const prefix = `${SITE_URL}/${locale}`;

    for (const path of staticPaths) {
      entries.push({
        url: `${prefix}${path}`,
        lastModified: now,
        changeFrequency: path === "" || path === "/services" ? "daily" : "weekly",
        priority: path === "" ? 1 : path === "/services" ? 0.9 : 0.7,
      });
    }

    for (const slug of company) {
      entries.push({
        url: `${prefix}/company/${slug}`,
        lastModified: now,
        changeFrequency: "monthly",
        priority: 0.4,
      });
    }

    for (const slug of serviceSlugs) {
      entries.push({
        url: `${prefix}/services/${slug}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }

    for (const slug of vendorSlugs) {
      entries.push({
        url: `${prefix}/vendors/${slug}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  }

  return entries;
}
