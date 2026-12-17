import type { CrmDayStatus } from "@/modules/vendor-crm/types";

export const crmStatusTone: Record<string, string> = {
  pending: "bg-amber-50 text-amber-900 ring-amber-200",
  confirmed: "bg-sky-50 text-sky-900 ring-sky-200",
  in_progress: "bg-violet-50 text-violet-900 ring-violet-200",
  completed: "bg-emerald-50 text-emerald-900 ring-emerald-200",
  cancelled: "bg-stone-100 text-stone-500 ring-stone-200",
};

export const crmStatusBar: Record<string, string> = {
  pending: "bg-amber-500",
  confirmed: "bg-sky-500",
  in_progress: "bg-violet-500",
  completed: "bg-emerald-500",
  cancelled: "bg-stone-300",
};

export const crmDayTone: Record<CrmDayStatus, string> = {
  free: "bg-white hover:bg-[#f7f1ea] ring-[#e8ddd2]",
  partial: "bg-[#fff6eb] hover:bg-[#ffefd9] ring-[#efd3b0]",
  busy: "bg-[#ffe8d8] hover:bg-[#ffdcc6] ring-[#efc7a8]",
  blocked: "bg-[#ebe4dc] text-stone-500 ring-[#d8cdc2]",
};

export const crmDayDot: Record<CrmDayStatus, string> = {
  free: "bg-[#cfe0d2]",
  partial: "bg-[#e8a86a]",
  busy: "bg-[#d97757]",
  blocked: "bg-[#a89888]",
};

export const crmInput = "mt-1.5 block min-h-[42px] w-full min-w-0 rounded-xl border border-[#e7ddd2] bg-white px-3 py-2 text-base font-normal text-ink sm:text-sm";
export const crmLabel = "block min-w-0 text-[13px] font-semibold text-ink";
export const crmGoldBtn =
  "inline-flex min-h-10 items-center justify-center whitespace-nowrap rounded-xl bg-brand-grad px-4 py-2 text-sm font-semibold text-white transition hover:brightness-95 disabled:opacity-40";
export const crmPrimaryBtn =
  "inline-flex items-center justify-center rounded-xl bg-[#1c1614] px-3 py-2 text-xs font-medium text-white transition hover:bg-black disabled:opacity-40";
export const crmGhostBtn =
  "inline-flex items-center justify-center rounded-xl bg-white px-3 py-2 text-xs font-medium text-ink ring-1 ring-[#e7ddd2] transition hover:bg-[#faf7f3] disabled:opacity-40";
export const crmDangerBtn =
  "inline-flex items-center justify-center rounded-xl bg-white px-3 py-2 text-xs font-medium text-rose-700 ring-1 ring-rose-200 transition hover:bg-rose-50 disabled:opacity-40";
