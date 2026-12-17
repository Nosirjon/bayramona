import type { BookingMethod, ServiceType } from "@/domain/types";
import { mapService } from "@/modules/catalog/catalog.api";
import { apiFetch } from "@/shared/api/client";

export type VendorServicePayload = {
  title: string;
  description: string;
  additional_info?: string;
  category: string;
  city: string;
  price: number;
  price_negotiable: boolean;
  service_type: ServiceType;
  booking_method: BookingMethod;
  min_quantity?: number;
  max_quantity?: number | null;
  requires_date: boolean;
  advance_booking_days?: number;
  available_days: number[];
  available_from?: string | null;
  available_to?: string | null;
  phone?: string;
  instagram?: string;
  telegram?: string;
  whatsapp?: string;
  latitude?: number | null;
  longitude?: number | null;
  images?: string[];
  keep_images?: string[];
  keep_videos?: string[];
};

type ApiService = Parameters<typeof mapService>[0];

function appendPayload(body: FormData, payload: VendorServicePayload) {
  Object.entries(payload).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    if (Array.isArray(value)) {
      value.forEach((item) => body.append(`${key}[]`, String(item)));
      return;
    }
    if (typeof value === "boolean") {
      body.append(key, value ? "1" : "0");
      return;
    }
    body.append(key, String(value));
  });
}

export async function listVendorServices(token: string) {
  const result = await apiFetch<{
    services: ApiService[];
    can_create: boolean;
    can_feature?: boolean;
    feature_expires_at?: string | null;
    limits: { current: number; max: number; unlimited: boolean };
  }>("/vendor/services", { token });
  if (!result.ok) {
    return {
      ok: false as const,
      message: result.error.message,
      services: [],
      canCreate: false,
      canFeature: false,
      limits: null,
    };
  }
  return {
    ok: true as const,
    services: result.data.services.map(mapService),
    canCreate: result.data.can_create,
    canFeature: Boolean(result.data.can_feature),
    featureExpiresAt: result.data.feature_expires_at ?? null,
    limits: result.data.limits,
  };
}

export async function setVendorServiceFeatured(slug: string, featured: boolean, token: string) {
  const result = await apiFetch<{ service: ApiService }>(`/vendor/services/${slug}/feature`, {
    method: "PATCH",
    token,
    body: JSON.stringify({ featured }),
  });
  if (!result.ok) return { ok: false as const, message: result.error.message };
  return { ok: true as const, service: mapService(result.data.service) };
}

export async function loadVendorService(slug: string, token: string) {
  const result = await apiFetch<{ service: ApiService }>(`/vendor/services/${slug}`, { token });
  if (!result.ok) return { ok: false as const, message: result.error.message };
  return { ok: true as const, service: mapService(result.data.service) };
}

export async function createVendorService(
  payload: VendorServicePayload,
  token: string,
  files?: { images?: File[]; videos?: File[] },
) {
  const hasFiles = Boolean(files?.images?.length || files?.videos?.length);
  if (!hasFiles) {
    const result = await apiFetch<{ service: ApiService }>("/vendor/services", {
      method: "POST",
      token,
      body: JSON.stringify(payload),
    });
    if (!result.ok) return { ok: false as const, message: result.error.message, code: result.error.code };
    return { ok: true as const, service: mapService(result.data.service) };
  }

  const body = new FormData();
  appendPayload(body, payload);
  files?.images?.forEach((file) => body.append("images[]", file));
  files?.videos?.forEach((file) => body.append("videos[]", file));
  const result = await apiFetch<{ service: ApiService }>("/vendor/services", { method: "POST", token, body });
  if (!result.ok) return { ok: false as const, message: result.error.message, code: result.error.code };
  return { ok: true as const, service: mapService(result.data.service) };
}

export async function updateVendorService(
  slug: string,
  payload: VendorServicePayload,
  token: string,
  files?: { images?: File[]; videos?: File[] },
) {
  const hasFiles = Boolean(files?.images?.length || files?.videos?.length);
  if (!hasFiles) {
    const result = await apiFetch<{ service: ApiService }>(`/vendor/services/${slug}`, {
      method: "PUT",
      token,
      body: JSON.stringify(payload),
    });
    if (!result.ok) return { ok: false as const, message: result.error.message, code: result.error.code };
    return { ok: true as const, service: mapService(result.data.service) };
  }

  const body = new FormData();
  appendPayload(body, payload);
  files?.images?.forEach((file) => body.append("images[]", file));
  files?.videos?.forEach((file) => body.append("videos[]", file));
  const result = await apiFetch<{ service: ApiService }>(`/vendor/services/${slug}`, { method: "POST", token, body });
  if (!result.ok) return { ok: false as const, message: result.error.message, code: result.error.code };
  return { ok: true as const, service: mapService(result.data.service) };
}

export async function deleteVendorService(slug: string, token: string) {
  const result = await apiFetch<{ deleted: boolean }>(`/vendor/services/${slug}`, {
    method: "DELETE",
    token,
  });
  if (!result.ok) return { ok: false as const, message: result.error.message };
  return { ok: true as const };
}
