import type { Order, OrderSource, OrderStatus, PaymentStatus, Translated } from "@/domain/types";
import { apiFetch } from "@/shared/api/client";

type ApiOrder = {
  id: number;
  number: string;
  status: OrderStatus;
  stage?: string | null;
  details?: Record<string, string | number | boolean>;
  crm_profile?: string;
  payment_status: PaymentStatus;
  source?: OrderSource;
  package_code?: string | null;
  client_name: string;
  client_phone: string;
  client_email?: string | null;
  event_date: string;
  event_time?: string | null;
  event_end_time?: string | null;
  guest_count: number;
  hours?: number | null;
  days?: number | null;
  quantity?: number | null;
  notes?: string | null;
  total_amount: number;
  amount_paid?: number;
  amount_due?: number;
  allowed_next_statuses?: OrderStatus[];
  can_manage?: boolean;
  created_at: string;
  service?: { id: string; slug: string; title: Translated; service_type?: string } | null;
  vendor?: { id: string; name: string } | null;
};

export function mapOrder(item: ApiOrder): Order {
  return {
    id: String(item.id),
    number: item.number,
    serviceId: item.service?.id ?? "",
    vendorId: item.vendor?.id ?? "",
    clientName: item.client_name,
    clientPhone: item.client_phone,
    clientEmail: item.client_email ?? "",
    eventDate: item.event_date,
    eventTime: item.event_time,
    eventEndTime: item.event_end_time,
    guestCount: item.guest_count,
    hours: item.hours,
    days: item.days,
    quantity: item.quantity,
    notes: item.notes ?? "",
    totalAmount: item.total_amount,
    amountPaid: item.amount_paid,
    amountDue: item.amount_due,
    allowedNextStatuses: item.allowed_next_statuses,
    canManage: item.can_manage,
    status: item.status,
    stage: item.stage ?? null,
    details: item.details ?? {},
    crmProfile: item.crm_profile,
    paymentStatus: item.payment_status,
    source: item.source ?? "direct",
    packageCode: item.package_code ?? null,
    createdAt: item.created_at,
    serviceTitle: item.service?.title,
    serviceSlug: item.service?.slug,
    serviceType: item.service?.service_type,
    vendorName: item.vendor?.name,
  };
}

export async function createOrder(
  slug: string,
  payload: {
    name: string;
    phone: string;
    email?: string;
    date: string;
    time?: string;
    guests?: number;
    hours?: number;
    days?: number;
    quantity?: number;
    notes?: string;
    source?: OrderSource;
    package_code?: string;
  },
  token?: string | null,
  locale = "ru",
) {
  const result = await apiFetch<{ order: ApiOrder }>(`/services/${slug}/orders`, {
    method: "POST",
    token,
    locale,
    body: JSON.stringify(payload),
  });
  if (!result.ok) {
    return { ok: false as const, code: result.error.code, message: result.error.message, fields: result.error.fields };
  }
  return { ok: true as const, order: mapOrder(result.data.order) };
}

export async function listOrders(token: string, limit?: number) {
  const result = await apiFetch<{ orders: ApiOrder[] }>(limit ? `/orders?limit=${limit}` : "/orders", { token });
  if (!result.ok) return [];
  return result.data.orders.map(mapOrder);
}

export type OrderUpdatePayload = {
  status?: OrderStatus;
  payment_status?: PaymentStatus;
  amount_paid?: number;
  total_amount?: number;
  event_date?: string;
  event_time?: string | null;
  event_end_time?: string | null;
  /** The vendor has seen the clashing orders and saves anyway. */
  force?: boolean;
  guest_count?: number;
  hours?: number;
  days?: number;
  quantity?: number;
  notes?: string | null;
  vendor_note?: string;
};

export async function updateOrder(id: string, payload: OrderUpdatePayload, token: string) {
  const result = await apiFetch<{ order: ApiOrder }>(`/orders/${id}`, {
    method: "PATCH",
    token,
    body: JSON.stringify(payload),
  });
  if (!result.ok) {
    return { ok: false as const, message: result.error.message, fields: result.error.fields };
  }
  return { ok: true as const, order: mapOrder(result.data.order) };
}

export async function updateOrderStatus(id: string, status: OrderStatus, token: string) {
  return updateOrder(id, { status }, token);
}

export async function updateOrderPayment(id: string, paymentStatus: PaymentStatus, token: string, amountPaid?: number) {
  return updateOrder(
    id,
    {
      payment_status: paymentStatus,
      ...(typeof amountPaid === "number" ? { amount_paid: amountPaid } : {}),
    },
    token,
  );
}
