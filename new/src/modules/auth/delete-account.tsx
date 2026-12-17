"use client";

import { useState } from "react";
import { deleteAccountRequest } from "@/modules/auth/auth.api";
import { useAuth } from "@/modules/auth/auth-context";
import { CrmDialog } from "@/modules/vendor-crm/dialog";
import type { Locale } from "@/shared/i18n/config";
import { uzText } from "@/shared/i18n/uzbek";

const texts = {
  ru: {
    title: "Удалить аккаунт",
    hint: "Аккаунт и данные удаляются сразу и навсегда.",
    question: "Удалить аккаунт навсегда?",
    vendor: [
      "Ваши услуги, фото и видео исчезнут с сайта.",
      "Заказы, расходы и календарь в CRM будут удалены.",
      "Предстоящие заказы клиентов с сайта станут отменёнными. Предупредите клиентов заранее.",
    ],
    client: [
      "Ваши приглашения, ответы гостей и отзывы будут удалены.",
      "Ваши заказы исчезнут из кабинета.",
      "Если праздник ещё впереди, заказ останется у поставщика с вашим именем и телефоном. Чтобы отменить его, напишите поставщику.",
    ],
    agree: "Понимаю, что вернуть аккаунт нельзя",
    yes: "Удалить навсегда",
    cancel: "Отмена",
  },
  uz: uzText({
    title: "Akkauntni o‘chirish",
    hint: "Akkaunt va ma’lumotlar darhol va butunlay o‘chiriladi.",
    question: "Akkaunt butunlay o‘chirilsinmi?",
    vendor: [
      "Xizmatlaringiz, surat va videolaringiz saytdan yo‘qoladi.",
      "CRMdagi buyurtmalar, xarajatlar va taqvim o‘chiriladi.",
      "Mijozlar sayt orqali bergan kelgusi buyurtmalar bekor qilinadi. Mijozlarni oldindan ogohlantiring.",
    ],
    client: [
      "Taklifnomalaringiz, mehmonlarning javoblari va sharhlaringiz o‘chiriladi.",
      "Buyurtmalaringiz kabinetdan yo‘qoladi.",
      "Tadbir hali oldinda bo‘lsa, buyurtma ismingiz va telefoningiz bilan ta’minotchida qoladi. Uni bekor qilish uchun ta’minotchiga yozing.",
    ],
    agree: "Akkauntni qaytarib bo‘lmasligini tushunaman",
    yes: "Butunlay o‘chirish",
    cancel: "Bekor qilish",
  }),
  en: {
    title: "Delete account",
    hint: "The account and its data are deleted at once and for good.",
    question: "Delete the account for good?",
    vendor: [
      "Your services, photos and videos will disappear from the site.",
      "Orders, expenses and the calendar in the CRM will be deleted.",
      "Upcoming orders that clients placed on the site will be cancelled. Please warn the clients first.",
    ],
    client: [
      "Your invitations, guest replies and reviews will be deleted.",
      "Your orders will disappear from your cabinet.",
      "If the event is still ahead, the vendor keeps the order with your name and phone. To cancel it, contact the vendor.",
    ],
    agree: "I understand that the account cannot be restored",
    yes: "Delete for good",
    cancel: "Cancel",
  },
};

/** Deleting one's own account; both app stores require it to be inside the app. */
export function DeleteAccount({ locale }: { locale: Locale }) {
  const t = texts[locale];
  const { user, token, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!user || !token || user.role === "admin") return null;

  async function remove() {
    if (!token) return;
    setBusy(true);
    setError("");
    const result = await deleteAccountRequest(token, locale);
    setBusy(false);
    if (!result.ok) return setError(result.error.message);
    // Without a user every cabinet page goes to the sign-in page by itself.
    logout();
  }

  return (
    <section className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl bg-white p-4 ring-1 ring-[#e7ddd2]">
      <div className="min-w-0 flex-1 basis-56">
        <b className="block text-[15px] text-ink">{t.title}</b>
        <span className="text-[13px] text-ink-soft">{t.hint}</span>
      </div>
      <button
        type="button"
        data-delete-account
        onClick={() => {
          setAgreed(false);
          setError("");
          setOpen(true);
        }}
        className="inline-flex min-h-10 items-center justify-center rounded-xl bg-white px-4 py-2 text-sm font-semibold text-rose-700 ring-1 ring-rose-200 hover:bg-rose-50"
      >
        {t.title}
      </button>
      {open ? (
        <CrmDialog title={t.question} closeLabel={t.cancel} onClose={() => !busy && setOpen(false)}>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-ink">
            {(user.role === "vendor" ? t.vendor : t.client).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <label className="mt-4 flex cursor-pointer items-start gap-2.5 text-sm font-semibold text-ink">
            <input type="checkbox" checked={agreed} onChange={(event) => setAgreed(event.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-[#b3261e]" />
            {t.agree}
          </label>
          {error ? (
            <p role="alert" className="mt-3 text-sm font-semibold text-[#b3261e]">
              {error}
            </p>
          ) : null}
          <div className="mt-5 flex flex-wrap justify-end gap-2">
            <button type="button" disabled={busy} onClick={() => setOpen(false)} className="inline-flex min-h-10 items-center rounded-xl bg-white px-4 py-2 text-sm font-semibold text-ink ring-1 ring-[#e7ddd2] disabled:opacity-40">
              {t.cancel}
            </button>
            <button type="button" disabled={!agreed || busy} onClick={() => void remove()} className="inline-flex min-h-10 items-center rounded-xl bg-[#b3261e] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">
              {t.yes}
            </button>
          </div>
        </CrmDialog>
      ) : null}
    </section>
  );
}
