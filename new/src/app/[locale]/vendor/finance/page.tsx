"use client";

import { use, useEffect, useState } from "react";
import { useAuth } from "@/modules/auth/auth-context";
import { createCrmExpense, deleteCrmExpense, loadCrmFinance } from "@/modules/vendor-crm/api";
import type { CrmFinance } from "@/modules/vendor-crm/types";
import { updateOrderPayment } from "@/modules/workspace/orders.api";
import type { PaymentStatus } from "@/domain/types";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { formatPrice, localDate } from "@/shared/lib/format";
import { WorkspaceShell } from "@/shared/ui/workspace-shell";
import { crmGhostBtn, crmPrimaryBtn } from "@/modules/vendor-crm/crm-ui";

function shiftMonth(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number);
  const date = new Date(y, m - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(month: string, locale: string) {
  const [y, m] = month.split("-").map(Number);
  return localDate(new Date(y, m - 1, 1), locale, { month: "long", year: "numeric" });
}

function Pct({ value, dictionary }: { value: number | null; dictionary: ReturnType<typeof getDictionary> }) {
  if (value === null) return <span className="text-ink-soft">{dictionary.vendor.crmNoCompare}</span>;
  const positive = value >= 0;
  return (
    <span className={positive ? "text-emerald-700" : "text-rose-700"}>
      {positive ? "+" : ""}
      {value}% {dictionary.vendor.crmVsPrevMonth}
    </span>
  );
}

export default function VendorFinancePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = use(params);
  const locale = isLocale(rawLocale) ? rawLocale : "ru";
  const dictionary = getDictionary(locale);
  const { token, ready } = useAuth();
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  });
  const [finance, setFinance] = useState<CrmFinance | null>(null);
  const [busy, setBusy] = useState(false);
  const [expenseForm, setExpenseForm] = useState({
    date: `${month}-01`,
    category: "staff",
    title: "",
    amount: "",
  });

  async function reload(nextMonth = month) {
    if (!token) return;
    const result = await loadCrmFinance(token, nextMonth);
    if (result.ok) setFinance(result.finance);
  }

  useEffect(() => {
    if (!ready || !token) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- fetch data when month changes
    void reload(month);
    setExpenseForm((current) => ({ ...current, date: `${month}-01` }));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload is re-created each render; re-run only on these inputs
  }, [ready, token, month]);

  async function onPayment(orderId: number, payment: PaymentStatus, amountPaid?: number) {
    if (!token || busy) return;
    setBusy(true);
    const result = await updateOrderPayment(String(orderId), payment, token, amountPaid);
    setBusy(false);
    if (result.ok) await reload();
    else alert(result.message);
  }

  async function onAddExpense(event: React.FormEvent) {
    event.preventDefault();
    if (!token || busy || !expenseForm.title || !expenseForm.amount) return;
    setBusy(true);
    const result = await createCrmExpense(token, {
      date: expenseForm.date,
      category: expenseForm.category,
      title: expenseForm.title,
      amount: Number(expenseForm.amount),
    });
    setBusy(false);
    if (!result.ok) {
      alert(result.error.message);
      return;
    }
    setExpenseForm((current) => ({ ...current, title: "", amount: "" }));
    await reload();
  }

  async function onDeleteExpense(id: number) {
    if (!token || busy) return;
    setBusy(true);
    await deleteCrmExpense(token, id);
    setBusy(false);
    await reload();
  }

  const kpis = finance
    ? [
        {
          label: dictionary.vendor.crmCollected,
          value: formatPrice(finance.collected, locale),
          meta: <Pct value={finance.collectedChangePct} dictionary={dictionary} />,
        },
        {
          label: dictionary.vendor.crmExpenses,
          value: formatPrice(finance.expenses, locale),
          meta: <Pct value={finance.expensesChangePct} dictionary={dictionary} />,
        },
        {
          label: dictionary.vendor.crmProfit,
          value: formatPrice(finance.profit, locale),
          meta: <Pct value={finance.profitChangePct} dictionary={dictionary} />,
        },
        {
          label: dictionary.vendor.crmOutstanding,
          value: formatPrice(finance.outstanding, locale),
          meta: (
            <span className="text-ink-soft">
              {dictionary.vendor.crmStaffShare}: {formatPrice(finance.staffExpenses, locale)}
            </span>
          ),
        },
      ]
    : [];

  return (
    <WorkspaceShell locale={locale} dictionary={dictionary} mode="vendor">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-ink">{dictionary.vendor.crmFinance}</h1>
          <p className="mt-1 text-sm text-ink-soft">{dictionary.vendor.crmFinanceHint}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" className={crmGhostBtn} onClick={() => setMonth(shiftMonth(month, -1))}>
            ←
          </button>
          <p className="min-w-[10rem] text-center text-sm font-medium capitalize">{monthLabel(month, locale)}</p>
          <button type="button" className={crmGhostBtn} onClick={() => setMonth(shiftMonth(month, 1))}>
            →
          </button>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <article key={kpi.label} className="rounded-2xl bg-white px-3.5 py-3 ring-1 ring-[#e7ddd2]">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#a08155]">{kpi.label}</p>
            <p className="mt-1.5 text-xl font-semibold tabular-nums tracking-tight text-ink">{kpi.value}</p>
            <p className="mt-1 text-xs">{kpi.meta}</p>
          </article>
        ))}
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-2">
        <section className="rounded-2xl bg-white p-4 ring-1 ring-[#e7ddd2]">
          <h2 className="text-sm font-semibold text-ink">{dictionary.vendor.crmDayAdvances}</h2>
          <div className="mt-3 space-y-2">
            {(finance?.advances ?? []).length === 0 ? (
              <p className="py-6 text-center text-sm text-ink-soft">{dictionary.vendor.crmNoAdvances}</p>
            ) : null}
            {(finance?.advances ?? []).map((row) => (
              <div key={row.id} className="flex items-center justify-between gap-3 rounded-xl bg-[#faf7f3] px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">
                    {row.eventDate}
                    {row.eventTime ? ` · ${row.eventTime}` : ""} · {row.clientName}
                  </p>
                  <p className="text-xs text-ink-soft">{row.serviceTitle[locale]}</p>
                </div>
                <p className="shrink-0 text-sm font-semibold tabular-nums text-emerald-700">{formatPrice(row.amountPaid, locale)}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl bg-white p-4 ring-1 ring-[#e7ddd2]">
          <h2 className="text-sm font-semibold text-ink">{dictionary.vendor.crmExpensesTitle}</h2>
          <form onSubmit={onAddExpense} className="mt-3 grid gap-2 sm:grid-cols-2">
            <input
              type="date"
              required
              value={expenseForm.date}
              onChange={(e) => setExpenseForm({ ...expenseForm, date: e.target.value })}
              className="rounded-xl border border-[#e7ddd2] px-3 py-2 text-sm"
            />
            <select
              value={expenseForm.category}
              onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
              className="rounded-xl border border-[#e7ddd2] px-3 py-2 text-sm"
            >
              <option value="staff">{dictionary.vendor.crmExpenseStaff}</option>
              <option value="rent">{dictionary.vendor.crmExpenseRent}</option>
              <option value="other">{dictionary.vendor.crmExpenseOther}</option>
            </select>
            <input
              required
              placeholder={dictionary.vendor.crmExpenseTitle}
              value={expenseForm.title}
              onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })}
              className="rounded-xl border border-[#e7ddd2] px-3 py-2 text-sm sm:col-span-2"
            />
            <input
              required
              type="number"
              min={1}
              placeholder={dictionary.vendor.crmExpenseAmount}
              value={expenseForm.amount}
              onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })}
              className="rounded-xl border border-[#e7ddd2] px-3 py-2 text-sm"
            />
            <button type="submit" disabled={busy} className={crmPrimaryBtn}>
              {dictionary.vendor.crmAddExpense}
            </button>
          </form>
          <div className="mt-3 space-y-2">
            {(finance?.expenseItems ?? []).map((row) => (
              <div key={row.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#eee5da] px-3 py-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">
                    {row.title}
                    <span className="text-ink-soft"> · {row.category}</span>
                  </p>
                  <p className="text-xs text-ink-soft">{row.date}</p>
                </div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold tabular-nums">{formatPrice(row.amount, locale)}</p>
                  <button type="button" className={crmGhostBtn} disabled={busy} onClick={() => onDeleteExpense(row.id)}>
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="mt-5 rounded-2xl bg-white p-4 ring-1 ring-[#e7ddd2]">
        <h2 className="text-sm font-semibold text-ink">{dictionary.vendor.crmOpenInvoices}</h2>
        <div className="mt-3 space-y-2">
          {(finance?.openInvoices ?? []).length === 0 ? (
            <p className="py-6 text-center text-sm text-ink-soft">{dictionary.vendor.crmFinanceEmpty}</p>
          ) : null}
          {(finance?.openInvoices ?? []).map((row) => (
            <div key={row.id} className="rounded-xl border border-[#eee5da] px-3 py-2.5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-ink">
                    {row.clientName} · {row.number}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-soft">
                    {row.eventDate} · {row.serviceTitle[locale]}
                  </p>
                </div>
                <p className="text-sm font-semibold tabular-nums text-rose-700">{formatPrice(row.amountDue, locale)}</p>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {(["partial", "paid"] as PaymentStatus[]).map((payment) => (
                  <button
                    key={payment}
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      onPayment(row.id, payment, payment === "paid" ? row.totalAmount : Math.round(row.totalAmount / 2))
                    }
                    className={row.paymentStatus === payment ? crmPrimaryBtn : crmGhostBtn}
                  >
                    {dictionary.status[payment]}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </WorkspaceShell>
  );
}
