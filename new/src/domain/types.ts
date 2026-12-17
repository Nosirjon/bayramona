import type { Locale } from "@/shared/i18n/config";

export type Translated = Record<Locale, string>;

export type Role = "client" | "vendor" | "admin";

export type ServiceType = "piece" | "daily" | "hourly" | "custom" | "per_guest";
export type BookingMethod = "phone" | "form" | "both";
export type OrderStatus = "pending" | "confirmed" | "in_progress" | "completed" | "cancelled";
export type PaymentStatus = "unpaid" | "partial" | "paid";
export type OrderSource = "direct" | "constructor" | "help";
export type RsvpStatus = "pending" | "yes" | "no" | "maybe";
export type EventStatus = "planning" | "confirmed" | "completed";

export type Category = {
  id: string;
  slug: string;
  name: Translated;
  description: Translated;
  icon: string;
  sortOrder: number;
};

export type EventType = {
  id: string;
  slug: string;
  name: Translated;
  description: Translated;
  icon?: string;
};

export type CatalogCity = {
  slug: string;
  name: Translated;
  latitude?: number | null;
  longitude?: number | null;
};

export type Vendor = {
  id: string;
  slug: string;
  name: string;
  description: Translated;
  phone: string;
  email: string;
  instagram?: string;
  telegram?: string;
  city: string;
  rating: number;
  reviewsCount: number;
  coverImage: string;
  coverFocus?: { x: number; y: number };
  categoryIds: string[];
  isActive: boolean;
};

export type Service = {
  id: string;
  slug: string;
  vendorId: string;
  categoryId: string;
  /** CRM profile code of the category (how the vendor cabinet treats orders of this service). */
  crmProfile?: string;
  title: Translated;
  description: Translated;
  additionalInfo?: Translated;
  price: number;
  priceNegotiable: boolean;
  minQuantity?: number;
  maxQuantity?: number;
  serviceType: ServiceType;
  bookingMethod: BookingMethod;
  requiresDate?: boolean;
  advanceBookingDays?: number;
  availableDays?: number[];
  availableFrom?: string | null;
  availableTo?: string | null;
  city: string;
  phone?: string;
  latitude?: number | null;
  longitude?: number | null;
  instagram?: string;
  telegram?: string;
  whatsapp?: string;
  images: string[];
  coverFocus?: { x: number; y: number };
  videos?: string[];
  videoKeys?: string[];
  rating: number;
  viewCount: number;
  reviewsCount?: number;
  isFeatured?: boolean;
  isActive: boolean;
  vendorName?: string;
  moderationStatus?: "pending" | "approved" | "rejected";
  categorySlug?: string;
  imageKeys?: string[];
  seoTitle?: Translated;
  seoDescription?: Translated;
  seoKeywords?: Translated;
};

export type ServiceReview = {
  id: number | string;
  author: string;
  rating: number;
  comment: string;
  createdAt: string;
  status?: "pending" | "approved" | "rejected";
};

export type Review = {
  id: string;
  vendorId: string;
  author: string;
  rating: number;
  text: Translated;
  date: string;
};

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  vendorId?: string;
  provider?: "email" | "phone" | "google" | "telegram" | "apple";
  isActive?: boolean;
};

export type CatalogFilters = {
  query?: string;
  category?: string;
  city?: string;
  sort?: "popular" | "price" | "name";
};

export type Order = {
  id: string;
  number: string;
  serviceId: string;
  vendorId: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  eventDate: string;
  eventTime?: string | null;
  /** "HH:MM"; earlier than the start means after midnight. */
  eventEndTime?: string | null;
  guestCount: number;
  hours?: number | null;
  days?: number | null;
  quantity?: number | null;
  notes: string;
  totalAmount: number;
  amountPaid?: number;
  amountDue?: number;
  allowedNextStatuses?: OrderStatus[];
  canManage?: boolean;
  status: OrderStatus;
  /** Funnel stage from the service's CRM profile; null for orders created before profiles existed. */
  stage?: string | null;
  /** Values of the profile's extra request fields. */
  details?: Record<string, string | number | boolean>;
  crmProfile?: string;
  paymentStatus: PaymentStatus;
  source: OrderSource;
  packageCode?: string | null;
  createdAt: string;
  serviceTitle?: Translated;
  serviceSlug?: string;
  serviceType?: string;
  vendorName?: string;
};

export type SubscriptionStatus = "pending" | "active" | "cancelled" | "expired";

export type SubscriptionPlanType = "access" | "featured";

export type SubscriptionPlan = {
  id: number;
  name: string;
  slug: string;
  type: SubscriptionPlanType;
  description: string;
  price: number;
  durationDays: number;
  maxServices: number;
  maxOrdersPerMonth: number;
  featuredPlacement: boolean;
  prioritySupport: boolean;
  analyticsAccess: boolean;
  unlimitedServices: boolean;
  unlimitedOrders: boolean;
};

export type VendorSubscription = {
  id: number;
  status: SubscriptionStatus;
  startsAt: string;
  expiresAt: string;
  daysRemaining: number;
  amountPaid: number;
  plan: SubscriptionPlan | null;
};

export type SubscriptionLimits = {
  services: { current: number; max: number; unlimited: boolean };
  orders: { current: number; max: number; unlimited: boolean };
};

export type PlannerEvent = {
  id: string;
  title: string;
  eventType: string;
  date: string;
  time: string;
  location: string;
  guestCount: number;
  budget: number;
  status: EventStatus;
};

export type Guest = {
  id: string;
  eventId: string;
  name: string;
  phone: string;
  group: string;
  rsvp: RsvpStatus;
};

export type BudgetItem = {
  id: string;
  title: string;
  category: string;
  planned: number;
  actual: number;
  status: "planned" | "paid" | "overdue";
};

export type ChecklistItem = {
  id: string;
  title: string;
  category: string;
  dueDate: string;
  done: boolean;
  priority: "low" | "medium" | "high";
};

export type ConstructorDraft = {
  step: number;
  eventTypeId: string;
  eventTitle: string;
  eventDate: string;
  location: string;
  guestCount: number;
  budget: number;
  serviceIds: string[];
  helpMe: boolean;
  notes: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
};

export type InvitationScheduleItem = {
  time?: string;
  title: string;
  description?: string;
};

export type InvitationRsvpStats = {
  yes: number;
  no: number;
  maybe: number;
  guests: number;
};

export type Invitation = {
  id: string;
  slug: string;
  title: string;
  eventType: string;
  brideName: string;
  groomName: string;
  date: string;
  locationName: string;
  address: string;
  city: string;
  mapUrl?: string | null;
  template:
    | "botanica"
    | "noir"
    | "marble"
    | "blush"
    | "emerald"
    | "terracotta"
    | "navy"
    | "lavender"
    | "pearl"
    | "vellum"
    | "deco"
    | "ikat"
    | "stars"
    | "velvet"
    | "sky"
    | "sunset"
    | "graphite"
    | "frost"
    | "garland"
    | "snowglobe"
    | "fireworks"
    | "pine"
    | "bloom"
    | "navruz"
    | "nikoh"
    // Legacy ids kept in older rows; the frontend maps them onto the new designs.
    | "silk"
    | "garden"
    | "night"
    | "linen"
    | "ember"
    | "ticket"
    | "folio"
    | "seal";
  message: string;
  dressCode?: string | null;
  schedule?: InvitationScheduleItem[];
  coverImage?: string | null;
  musicUrl?: string | null;
  rsvpEnabled?: boolean;
  countdownEnabled?: boolean;
  isPublished?: boolean;
  viewCount?: number;
  rsvpStats?: InvitationRsvpStats;
};
