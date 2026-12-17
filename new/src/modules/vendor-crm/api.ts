import { apiFetch } from "@/shared/api/client";
import { uzNames } from "@/shared/i18n/uzbek";
import type { CrmCalendarDay, CrmCalendarOrder, CrmClient, CrmFinance, CrmOverview, CrmProfile } from "@/modules/vendor-crm/types";
import { mapOrder } from "@/modules/workspace/orders.api";
import type { Order } from "@/domain/types";

type ApiDay = {
  date: string;
  status: "free" | "partial" | "busy" | "blocked";
  note?: string | null;
  orders?: Array<{
    id: number;
    number: string;
    status: string;
    stage?: string | null;
    details?: Record<string, string | number | boolean>;
    crm_profile?: string;
    source?: string;
    payment_status?: string;
    amount_paid?: number;
    client_name: string;
    client_phone: string;
    event_time?: string | null;
    event_end_time?: string | null;
    hours?: number | null;
    days?: number | null;
    quantity?: number | null;
    guest_count?: number;
    notes?: string | null;
    total_amount: number;
    service_type?: string | null;
    service_slug?: string | null;
    service_title?: { ru?: string; uz?: string; en?: string };
  }>;
};

type ApiOverview = {
  month: string;
  previous_month: string;
  bookings: { current: number; previous: number; change_pct: number | null };
  revenue: { current: number; previous: number; change_pct: number | null };
  collected?: { current: number; change_pct: number | null };
  profit?: { current: number; change_pct: number | null };
  expenses?: { current: number; change_pct: number | null };
  pending_orders: number;
  upcoming: Array<{
    id: number;
    number: string;
    status: string;
    client_name: string;
    event_date: string;
    event_time?: string | null;
    total_amount: number;
    amount_paid?: number;
    service_title?: { ru?: string; uz?: string; en?: string };
  }>;
};

function mapCrmOrder(order: NonNullable<ApiDay["orders"]>[number]): CrmCalendarOrder {
  return {
    id: order.id,
    number: order.number,
    status: order.status,
    stage: order.stage ?? null,
    details: order.details ?? {},
    crmProfile: order.crm_profile,
    source: order.source,
    paymentStatus: order.payment_status,
    amountPaid: order.amount_paid,
    clientName: order.client_name,
    clientPhone: order.client_phone,
    eventTime: order.event_time,
    eventEndTime: order.event_end_time,
    hours: order.hours,
    days: order.days,
    quantity: order.quantity,
    guestCount: order.guest_count,
    notes: order.notes,
    totalAmount: order.total_amount,
    serviceType: order.service_type,
    serviceSlug: order.service_slug,
    serviceTitle: {
      ru: order.service_title?.ru ?? "",
      uz: order.service_title?.uz ?? "",
      en: order.service_title?.en ?? "",
    },
  };
}

function mapDay(item: ApiDay): CrmCalendarDay {
  return {
    date: item.date,
    status: item.status,
    note: item.note,
    orders: (item.orders ?? []).map(mapCrmOrder),
  };
}

export async function loadCrmOverview(token: string, month?: string) {
  const query = month ? `?month=${encodeURIComponent(month)}` : "";
  const result = await apiFetch<{ overview: ApiOverview }>(`/vendor/crm/overview${query}`, { token });
  if (!result.ok) return { ok: false as const, error: result.error };
  const item = result.data.overview;
  const overview: CrmOverview = {
    month: item.month,
    previousMonth: item.previous_month,
    bookings: {
      current: item.bookings.current,
      previous: item.bookings.previous,
      changePct: item.bookings.change_pct,
    },
    revenue: {
      current: item.revenue.current,
      previous: item.revenue.previous,
      changePct: item.revenue.change_pct,
    },
    collected: item.collected
      ? { current: item.collected.current, changePct: item.collected.change_pct }
      : undefined,
    profit: item.profit ? { current: item.profit.current, changePct: item.profit.change_pct } : undefined,
    expenses: item.expenses ? { current: item.expenses.current, changePct: item.expenses.change_pct } : undefined,
    pendingOrders: item.pending_orders,
    upcoming: item.upcoming.map((order) => ({
      id: order.id,
      number: order.number,
      status: order.status,
      clientName: order.client_name,
      eventDate: order.event_date,
      eventTime: order.event_time,
      totalAmount: order.total_amount,
      amountPaid: order.amount_paid,
      serviceTitle: {
        ru: order.service_title?.ru ?? "",
        uz: order.service_title?.uz ?? "",
        en: order.service_title?.en ?? "",
      },
    })),
  };
  return { ok: true as const, overview };
}

export async function loadCrmCalendar(token: string, month: string) {
  const result = await apiFetch<{ from: string; to: string; days: ApiDay[] }>(
    `/vendor/crm/calendar?month=${encodeURIComponent(month)}`,
    { token },
  );
  if (!result.ok) return { ok: false as const, error: result.error };
  return {
    ok: true as const,
    from: result.data.from,
    to: result.data.to,
    days: result.data.days.map(mapDay),
  };
}

export async function blockCrmDate(token: string, date: string, note?: string) {
  return apiFetch<{ blocked: { date: string; note?: string | null } }>("/vendor/crm/calendar/block", {
    method: "POST",
    token,
    body: JSON.stringify({ date, note: note || null }),
  });
}

export async function unblockCrmDate(token: string, date: string) {
  return apiFetch<{ deleted: boolean; date: string }>("/vendor/crm/calendar/unblock", {
    method: "POST",
    token,
    body: JSON.stringify({ date }),
  });
}

export async function loadCrmClients(token: string) {
  const result = await apiFetch<{
    clients: Array<{
      phone_digits: string;
      name: string;
      phone: string;
      email?: string | null;
      orders_count: number;
      active_orders: number;
      last_event_date?: string | null;
      total_billed: number;
      total_paid: number;
      total_due: number;
    }>;
  }>("/vendor/crm/clients", { token });
  if (!result.ok) return { ok: false as const, error: result.error };
  const clients: CrmClient[] = result.data.clients.map((item) => ({
    phoneDigits: item.phone_digits,
    name: item.name,
    phone: item.phone,
    email: item.email,
    ordersCount: item.orders_count,
    activeOrders: item.active_orders,
    lastEventDate: item.last_event_date,
    totalBilled: item.total_billed,
    totalPaid: item.total_paid,
    totalDue: item.total_due,
  }));
  return { ok: true as const, clients };
}

export async function loadCrmFinance(token: string, month?: string) {
  const query = month ? `?month=${encodeURIComponent(month)}` : "";
  const result = await apiFetch<{
    finance: {
      month: string;
      previous_month?: string;
      billed: number;
      collected: number;
      outstanding: number;
      expenses: number;
      staff_expenses: number;
      profit: number;
      orders_count: number;
      collected_change_pct: number | null;
      profit_change_pct: number | null;
      expenses_change_pct: number | null;
      by_payment: Record<string, number>;
      by_service: Array<{
        service_slug: string;
        service_title: { ru?: string; uz?: string; en?: string };
        orders_count: number;
        billed: number;
        collected: number;
        outstanding: number;
      }>;
      open_invoices: Array<{
        id: number;
        number: string;
        client_name: string;
        client_phone: string;
        event_date?: string | null;
        status: string;
        payment_status: string;
        total_amount: number;
        amount_paid: number;
        amount_due: number;
        service_title: { ru?: string; uz?: string; en?: string };
      }>;
      advances: Array<{
        id: number;
        number: string;
        client_name: string;
        client_phone: string;
        event_date?: string | null;
        event_time?: string | null;
        amount_paid: number;
        total_amount: number;
        amount_due: number;
        service_title: { ru?: string; uz?: string; en?: string };
      }>;
      expense_items: Array<{
        id: number;
        date: string;
        category: string;
        title: string;
        amount: number;
        note?: string | null;
      }>;
    };
  }>(`/vendor/crm/finance${query}`, { token });
  if (!result.ok) return { ok: false as const, error: result.error };
  const item = result.data.finance;
  const finance: CrmFinance = {
    month: item.month,
    previousMonth: item.previous_month,
    billed: item.billed,
    collected: item.collected,
    outstanding: item.outstanding,
    expenses: item.expenses,
    staffExpenses: item.staff_expenses,
    profit: item.profit,
    ordersCount: item.orders_count,
    collectedChangePct: item.collected_change_pct,
    profitChangePct: item.profit_change_pct,
    expensesChangePct: item.expenses_change_pct,
    byPayment: item.by_payment,
    byService: item.by_service.map((row) => ({
      serviceSlug: row.service_slug,
      serviceTitle: {
        ru: row.service_title.ru ?? "",
        uz: row.service_title.uz ?? "",
        en: row.service_title.en ?? "",
      },
      ordersCount: row.orders_count,
      billed: row.billed,
      collected: row.collected,
      outstanding: row.outstanding,
    })),
    openInvoices: item.open_invoices.map((row) => ({
      id: row.id,
      number: row.number,
      clientName: row.client_name,
      clientPhone: row.client_phone,
      eventDate: row.event_date,
      status: row.status,
      paymentStatus: row.payment_status,
      totalAmount: row.total_amount,
      amountPaid: row.amount_paid,
      amountDue: row.amount_due,
      serviceTitle: {
        ru: row.service_title.ru ?? "",
        uz: row.service_title.uz ?? "",
        en: row.service_title.en ?? "",
      },
    })),
    advances: (item.advances ?? []).map((row) => ({
      id: row.id,
      number: row.number,
      clientName: row.client_name,
      clientPhone: row.client_phone,
      eventDate: row.event_date,
      eventTime: row.event_time,
      amountPaid: row.amount_paid,
      totalAmount: row.total_amount,
      amountDue: row.amount_due,
      serviceTitle: {
        ru: row.service_title.ru ?? "",
        uz: row.service_title.uz ?? "",
        en: row.service_title.en ?? "",
      },
    })),
    expenseItems: (item.expense_items ?? []).map((row) => ({
      id: row.id,
      date: row.date,
      category: row.category,
      title: row.title,
      amount: row.amount,
      note: row.note,
    })),
  };
  return { ok: true as const, finance };
}

export async function createCrmExpense(
  token: string,
  payload: { date: string; category: string; title: string; amount: number; note?: string },
) {
  return apiFetch<{ expense: { id: number } }>("/vendor/crm/expenses", {
    method: "POST",
    token,
    body: JSON.stringify(payload),
  });
}

export async function deleteCrmExpense(token: string, id: number) {
  return apiFetch<{ deleted: boolean }>(`/vendor/crm/expenses/${id}`, {
    method: "DELETE",
    token,
  });
}

export async function createCrmOrder(
  token: string,
  payload: {
    service_slug: string;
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
    total_amount?: number;
    amount_paid?: number;
    status?: string;
    stage?: string;
    details?: Record<string, string | number | boolean>;
    payment_status?: string;
    notify_sms?: boolean;
    end_time?: string;
    /** The vendor has seen the clashing orders and saves anyway. */
    force?: boolean;
  },
) {
  const result = await apiFetch<{ order: Parameters<typeof mapOrder>[0] }>("/vendor/crm/orders", {
    method: "POST",
    token,
    body: JSON.stringify(payload),
  });
  if (!result.ok) return { ok: false as const, message: result.error.message, fields: result.error.fields };
  return { ok: true as const, order: mapOrder(result.data.order) as Order };
}

type ApiProfile = {
  id: string;
  name: CrmProfile["name"];
  noun: CrmProfile["noun"];
  calendar_mode: CrmProfile["calendarMode"];
  capacity_per_day?: number | null;
  core_fields: CrmProfile["coreFields"];
  stages: CrmProfile["stages"];
  fields: CrmProfile["fields"];
};

function mapProfile(item: ApiProfile): CrmProfile {
  return uzNames({
    id: item.id,
    name: item.name,
    noun: item.noun,
    calendarMode: item.calendar_mode,
    capacityPerDay: item.capacity_per_day,
    coreFields: item.core_fields,
    stages: item.stages,
    fields: item.fields,
  });
}

export type LeadForm = {
  vendor: { slug: string; name: string; city?: string | null; phone?: string; coverImage?: string };
  services: Array<{ slug: string; title: { ru: string; uz: string; en: string }; serviceType: string; price: number; priceNegotiable: boolean; crmProfile: string }>;
  profiles: CrmProfile[];
};

/** The vendor's public request form (no token): vendor, services and their CRM profiles. */
export async function loadLeadForm(vendorSlug: string, locale?: string) {
  const result = await apiFetch<{
    vendor: { slug: string; name: string; city?: string | null; phone?: string; cover_image?: string };
    services: Array<{ slug: string; title: { ru: string; uz: string; en: string }; service_type: string; price: number; price_negotiable: boolean; crm_profile: string }>;
    profiles: ApiProfile[];
  }>(`/leads/${encodeURIComponent(vendorSlug)}`, { locale });
  if (!result.ok) return { ok: false as const, status: result.status, message: result.error.message };
  const form: LeadForm = {
    vendor: { slug: result.data.vendor.slug, name: result.data.vendor.name, city: result.data.vendor.city, phone: result.data.vendor.phone, coverImage: result.data.vendor.cover_image },
    services: result.data.services.map((s) => ({ slug: s.slug, title: s.title, serviceType: s.service_type, price: s.price, priceNegotiable: s.price_negotiable, crmProfile: s.crm_profile })),
    profiles: result.data.profiles.map(mapProfile),
  };
  return { ok: true as const, form };
}

export async function submitLead(
  vendorSlug: string,
  payload: {
    service_slug: string;
    name: string;
    phone: string;
    date: string;
    time?: string;
    guests?: number;
    hours?: number;
    days?: number;
    quantity?: number;
    notes?: string;
    details?: Record<string, string | number | boolean>;
  },
  locale?: string,
) {
  const result = await apiFetch<{ number: string; event_date: string }>(`/leads/${encodeURIComponent(vendorSlug)}`, {
    method: "POST",
    locale,
    body: JSON.stringify(payload),
  });
  if (!result.ok) return { ok: false as const, message: result.error.message, fields: result.error.fields };
  return { ok: true as const, number: result.data.number };
}

export async function loadCrmProfiles(token: string) {
  const result = await apiFetch<{ profiles: ApiProfile[]; vendor?: { slug: string; name: string } }>("/vendor/crm/profiles", { token });
  if (!result.ok) return { ok: false as const, error: result.error };
  const vendor = result.data.vendor ?? null;
  const profiles = result.data.profiles.map(mapProfile);
  return { ok: true as const, profiles, vendor };
}

/** Moves an order to a funnel stage (the API derives the core status from it) and/or saves profile fields. */
export async function updateCrmOrderStage(
  token: string,
  orderId: number,
  payload: { stage?: string; details?: Record<string, string | number | boolean> },
) {
  const result = await apiFetch<{ order: Parameters<typeof mapOrder>[0] }>(`/orders/${orderId}`, {
    method: "PATCH",
    token,
    body: JSON.stringify(payload),
  });
  if (!result.ok) return { ok: false as const, message: result.error.message };
  return { ok: true as const, order: mapOrder(result.data.order) as Order };
}

export type CrmComment = { id: number; kind: "note" | "change"; body: string; author?: string | null; createdAt?: string | null };

/** One order with its timeline, for the order drawer. */
export async function loadCrmOrder(token: string, orderId: number) {
  const result = await apiFetch<{ order: Parameters<typeof mapOrder>[0]; comments: Array<{ id: number; kind: "note" | "change"; body: string; author?: string | null; created_at?: string | null }> }>(
    `/orders/${orderId}`,
    { token },
  );
  if (!result.ok) return { ok: false as const, message: result.error.message };
  return {
    ok: true as const,
    order: mapOrder(result.data.order) as Order,
    comments: result.data.comments.map((c) => ({ id: c.id, kind: c.kind, body: c.body, author: c.author, createdAt: c.created_at })) as CrmComment[],
  };
}
