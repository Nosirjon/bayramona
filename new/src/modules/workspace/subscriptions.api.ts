import type { Service, SubscriptionLimits, SubscriptionPlan, VendorSubscription } from "@/domain/types";
import { mapService } from "@/modules/catalog/catalog.api";
import { apiFetch } from "@/shared/api/client";

type ApiPlan = {
  id: number;
  name: string;
  slug: string;
  type?: SubscriptionPlan["type"];
  description?: string | null;
  price: number;
  duration_days: number;
  max_services: number;
  max_orders_per_month: number;
  featured_placement: boolean;
  priority_support: boolean;
  analytics_access: boolean;
  unlimited_services: boolean;
  unlimited_orders: boolean;
};

type ApiSubscription = {
  id: number;
  status: VendorSubscription["status"];
  starts_at: string;
  expires_at: string;
  days_remaining: number;
  amount_paid: number;
  plan?: ApiPlan | null;
};

export type FeatureSlots = {
  used: number;
  max: number;
  unlimited: boolean;
};

function mapPlan(item: ApiPlan): SubscriptionPlan {
  return {
    id: item.id,
    name: item.name,
    slug: item.slug,
    type: item.type === "featured" ? "featured" : "access",
    description: item.description ?? "",
    price: item.price,
    durationDays: item.duration_days,
    maxServices: item.max_services,
    maxOrdersPerMonth: item.max_orders_per_month,
    featuredPlacement: item.featured_placement,
    prioritySupport: item.priority_support,
    analyticsAccess: item.analytics_access,
    unlimitedServices: item.unlimited_services,
    unlimitedOrders: item.unlimited_orders,
  };
}

function mapSubscription(item: ApiSubscription): VendorSubscription {
  return {
    id: item.id,
    status: item.status,
    startsAt: item.starts_at,
    expiresAt: item.expires_at,
    daysRemaining: item.days_remaining,
    amountPaid: item.amount_paid,
    plan: item.plan ? mapPlan(item.plan) : null,
  };
}

export async function loadSubscriptionCabinet(token: string) {
  const result = await apiFetch<{
    current: ApiSubscription | null;
    current_featured?: ApiSubscription | null;
    history: ApiSubscription[];
    plans: ApiPlan[];
    featured_plans?: ApiPlan[];
    limits: SubscriptionLimits;
    can_feature?: boolean;
    feature_expires_at?: string | null;
    feature_slots?: FeatureSlots;
    feature_services?: Parameters<typeof mapService>[0][];
  }>("/subscriptions", { token });
  if (!result.ok) {
    return {
      ok: false as const,
      message: result.error.message,
      current: null,
      currentFeatured: null,
      history: [],
      plans: [],
      featuredPlans: [],
      limits: null,
      canFeature: false,
      featureSlots: null,
      featureServices: [] as Service[],
    };
  }
  return {
    ok: true as const,
    current: result.data.current ? mapSubscription(result.data.current) : null,
    currentFeatured: result.data.current_featured ? mapSubscription(result.data.current_featured) : null,
    history: result.data.history.map(mapSubscription),
    plans: result.data.plans.map(mapPlan),
    featuredPlans: (result.data.featured_plans ?? []).map(mapPlan),
    limits: result.data.limits,
    canFeature: Boolean(result.data.can_feature),
    featureExpiresAt: result.data.feature_expires_at ?? null,
    featureSlots: result.data.feature_slots ?? null,
    featureServices: (result.data.feature_services ?? []).map(mapService),
  };
}

export async function subscribeToPlan(slug: string, token: string) {
  const result = await apiFetch<{ subscription: ApiSubscription }>(`/subscription-plans/${slug}/subscribe`, {
    method: "POST",
    token,
  });
  if (!result.ok) return { ok: false as const, message: result.error.message };
  return { ok: true as const, subscription: mapSubscription(result.data.subscription) };
}

export async function cancelSubscription(id: number, token: string) {
  const result = await apiFetch<{ subscription: ApiSubscription }>(`/subscriptions/${id}/cancel`, {
    method: "PATCH",
    token,
  });
  if (!result.ok) return { ok: false as const, message: result.error.message };
  return { ok: true as const, subscription: mapSubscription(result.data.subscription) };
}

export async function renewSubscription(id: number, token: string) {
  const result = await apiFetch<{ subscription: ApiSubscription }>(`/subscriptions/${id}/renew`, {
    method: "PATCH",
    token,
  });
  if (!result.ok) return { ok: false as const, message: result.error.message };
  return { ok: true as const, subscription: mapSubscription(result.data.subscription) };
}
