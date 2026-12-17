export type CrmDayStatus = "free" | "partial" | "busy" | "blocked";

export type CrmFieldType = "text" | "textarea" | "number" | "select" | "date" | "bool";

export type CrmProfileField = {
  key: string;
  type: CrmFieldType;
  label: { ru: string; uz: string; en: string };
  required?: boolean;
  options?: Array<{ value: string; label: { ru: string; uz: string; en: string } }>;
};

export type CrmStage = {
  code: string;
  /** Core order status the stage maps onto; finance and the calendar run on it. */
  status: string;
  name: { ru: string; uz: string; en: string };
};

/** How the cabinet behaves for a line of business; comes from the admin, see api/config/crm.php. */
export type CrmProfile = {
  id: string;
  name: { ru: string; uz: string; en: string };
  noun: { ru: string; uz: string; en: string };
  calendarMode: "single" | "multi" | "capacity";
  capacityPerDay?: number | null;
  coreFields: Array<"time" | "guests" | "hours" | "days" | "quantity">;
  stages: CrmStage[];
  fields: CrmProfileField[];
};

export type CrmCalendarOrder = {
  id: number;
  number: string;
  status: string;
  stage?: string | null;
  details?: Record<string, string | number | boolean>;
  crmProfile?: string;
  source?: string;
  paymentStatus?: string;
  amountPaid?: number;
  clientName: string;
  clientPhone: string;
  eventTime?: string | null;
  eventEndTime?: string | null;
  hours?: number | null;
  days?: number | null;
  quantity?: number | null;
  guestCount?: number;
  notes?: string | null;
  totalAmount: number;
  serviceType?: string | null;
  serviceSlug?: string | null;
  serviceTitle: { ru: string; uz: string; en: string };
};

export type CrmCalendarDay = {
  date: string;
  status: CrmDayStatus;
  note?: string | null;
  orders: CrmCalendarOrder[];
};

export type CrmMetric = { current: number; previous?: number; changePct: number | null };

export type CrmOverview = {
  month: string;
  previousMonth: string;
  bookings: CrmMetric;
  revenue: CrmMetric;
  collected?: CrmMetric;
  profit?: CrmMetric;
  expenses?: CrmMetric;
  pendingOrders: number;
  upcoming: Array<{
    id: number;
    number: string;
    status: string;
    clientName: string;
    eventDate: string;
    eventTime?: string | null;
    totalAmount: number;
    amountPaid?: number;
    serviceTitle: { ru: string; uz: string; en: string };
  }>;
};

export type CrmClient = {
  phoneDigits: string;
  name: string;
  phone: string;
  email?: string | null;
  ordersCount: number;
  activeOrders: number;
  lastEventDate?: string | null;
  totalBilled: number;
  totalPaid: number;
  totalDue: number;
};

export type CrmExpense = {
  id: number;
  date: string;
  category: string;
  title: string;
  amount: number;
  note?: string | null;
};

export type CrmFinance = {
  month: string;
  previousMonth?: string;
  billed: number;
  collected: number;
  outstanding: number;
  expenses: number;
  staffExpenses: number;
  profit: number;
  ordersCount: number;
  collectedChangePct: number | null;
  profitChangePct: number | null;
  expensesChangePct: number | null;
  byPayment: Record<string, number>;
  byService: Array<{
    serviceSlug: string;
    serviceTitle: { ru: string; uz: string; en: string };
    ordersCount: number;
    billed: number;
    collected: number;
    outstanding: number;
  }>;
  openInvoices: Array<{
    id: number;
    number: string;
    clientName: string;
    clientPhone: string;
    eventDate?: string | null;
    status: string;
    paymentStatus: string;
    totalAmount: number;
    amountPaid: number;
    amountDue: number;
    serviceTitle: { ru: string; uz: string; en: string };
  }>;
  advances: Array<{
    id: number;
    number: string;
    clientName: string;
    clientPhone: string;
    eventDate?: string | null;
    eventTime?: string | null;
    amountPaid: number;
    totalAmount: number;
    amountDue: number;
    serviceTitle: { ru: string; uz: string; en: string };
  }>;
  expenseItems: CrmExpense[];
};
