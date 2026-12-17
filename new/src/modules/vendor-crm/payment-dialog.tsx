"use client";

import { useState } from "react";
import type { Order } from "@/domain/types";
import type { Locale } from "@/shared/i18n/config";
import { formatPrice } from "@/shared/lib/format";
import { updateOrder } from "@/modules/workspace/orders.api";
import { CrmDialog } from "@/modules/vendor-crm/dialog";
import { parseAmount } from "@/modules/vendor-crm/conflicts";
import { crmTexts } from "@/modules/vendor-crm/texts";
import { crmGhostBtn, crmGoldBtn, crmInput, crmLabel } from "@/modules/vendor-crm/crm-ui";

/** Records money received from the client; the remaining debt is offered by default. */
export function CrmPaymentDialog({ order, token, locale, onClose, onSaved }: { order: Order; token: string; locale: Locale; onClose: () => void; onSaved: (order: Order) => void }) {
  const t = crmTexts(locale);
  const paid = order.amountPaid ?? 0;
  const left = Math.max(0, order.totalAmount - paid);
  const [value, setValue] = useState(String(left));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    const amount = parseAmount(value);
    if (!amount) {
      setError(t.badAmount);
      return;
    }
    setBusy(true);
    setError("");
    const result = await updateOrder(order.id, { amount_paid: Math.min(order.totalAmount, paid + amount) }, token);
    setBusy(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    onSaved(result.order);
    onClose();
  }

  return (
    <CrmDialog title={t.payment} closeLabel={t.cancel} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <p className="text-sm text-ink-soft">
          <b className="text-ink">{order.clientName}</b> · {order.serviceTitle?.[locale]}
        </p>
        <p className="flex justify-between gap-3 text-sm">
          <span className="text-ink-soft">{t.left}</span>
          <b className="tabular-nums">{formatPrice(left, locale)}</b>
        </p>
        <label className={crmLabel}>
          {t.howMuch}
          <input name="amount" inputMode="decimal" required autoFocus value={value} onChange={(e) => setValue(e.target.value)} className={crmInput} />
        </label>
        <p className="text-xs text-ink-soft">{t.paymentSms}</p>
        {error ? <p className="text-sm text-rose-700">{error}</p> : null}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className={crmGhostBtn}>
            {t.cancel}
          </button>
          <button type="submit" disabled={busy} className={crmGoldBtn}>
            {t.savePayment}
          </button>
        </div>
      </form>
    </CrmDialog>
  );
}
