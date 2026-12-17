import type { Locale } from "@/shared/i18n/config";
import { uzCopy } from "@/shared/i18n/uzbek";
import { CALL_CENTER } from "@/shared/lib/site-contact";

export type LegalSection = { title: string; text?: string; items?: string[] };
export type LegalPage = { updated: string; lead: string; sections: LegalSection[] };

const EMAIL = "hello@bayramona.uz";
const PHONE = CALL_CENTER.display;

/** What the site and the BayramonaCRM app really collect. Change it together with the code. */
export const privacy: Record<Locale, LegalPage> = uzCopy({
  ru: {
    updated: "Обновлено 15 декабря 2026 года",
    lead: "Эта политика действует для сайта bayramona.uz и приложения BayramonaCRM. Здесь написано, какие данные мы собираем, зачем, кому передаём и как их удалить.",
    sections: [
      {
        title: "Какие данные мы собираем",
        items: [
          "Аккаунт: имя, номер телефона, почта (если вы её указали), язык.",
          "Заказы: имя и телефон клиента, дата и время праздника, число гостей, услуга, сумма, оплата, пожелания.",
          "Профиль поставщика: название, город, контакты, услуги, цены, фото и видео, закрытые даты, расходы и записи в CRM.",
          "Приглашения: имена, дата и место праздника, фото, музыка, ответы гостей.",
          "Отзывы и оценки.",
          "Входы в аккаунт: время, IP-адрес, тип устройства и браузера. Это нужно для защиты аккаунта.",
        ],
      },
      {
        title: "Доступы на телефоне",
        items: [
          "Камера, микрофон и галерея: только когда вы сами добавляете фото или видео. Мы получаем лишь выбранные файлы.",
          "Местоположение: сайт может спросить его, чтобы подсказать ваш город. Координаты на сервер не отправляются. Приложение BayramonaCRM местоположение не запрашивает.",
        ],
      },
      {
        title: "Зачем нужны данные",
        items: [
          "Чтобы впустить вас в аккаунт по коду из SMS.",
          "Чтобы передать заказ поставщику и связать его с клиентом.",
          "Чтобы вести заказы, календарь и расчёты в CRM.",
          "Чтобы показать услуги поставщика на сайте.",
          "Чтобы отвечать на ваши обращения и защищать сервис от злоупотреблений.",
        ],
      },
      {
        title: "Кто видит данные",
        text: "Мы не продаём данные и не используем их для рекламы других компаний.",
        items: [
          "Поставщик видит заказы, которые ему отправили, с именем и телефоном клиента.",
          "Название, контакты, услуги, фото и отзывы поставщика видны всем на сайте.",
          "Сотрудники Bayramona видят данные, чтобы помогать клиентам и поставщикам. Уведомления о новых заявках приходят им в закрытый канал Telegram.",
          "Google Firebase передаёт уведомления на телефон поставщика: адрес телефона, услугу и дату праздника, без имени и телефона клиента.",
          "Сервис Eskiz получает номер телефона и текст, чтобы отправить SMS.",
          "На страницах сайта могут открываться карты Яндекса и видео YouTube. Эти сервисы работают по своим правилам.",
          "Государственные органы получают данные только по законному запросу.",
        ],
      },
      {
        title: "Как мы храним и защищаем данные",
        items: [
          "Данные передаются по защищённому соединению (HTTPS).",
          "Доступ разделён: клиент, поставщик и администратор видят только своё.",
          "Код из SMS действует 10 минут. Вход на устройстве действует до 90 дней.",
          "Данные хранятся, пока существует аккаунт. Резервные копии хранятся отдельно и используются только для восстановления сервиса.",
          "На вашем устройстве сохраняются вход, выбранный город, язык и тема. Рекламных cookie мы не ставим.",
        ],
      },
      {
        title: "Ваши права",
        items: [
          "Узнать, какие данные о вас есть, и исправить их.",
          "Удалить аккаунт: в настройках CRM или в кабинете клиента, кнопка «Удалить аккаунт».",
          `Попросить нас сделать это по почте ${EMAIL} или по телефону ${PHONE}.`,
        ],
      },
      { title: "Дети", text: "Сервис предназначен для взрослых. Мы не собираем данные детей намеренно. Если ребёнок оставил свои данные, напишите нам, и мы их удалим." },
      { title: "Изменения и контакты", text: `Если политика изменится, мы обновим эту страницу и дату вверху. Вопросы: ${EMAIL}, ${PHONE}.` },
    ],
  },
  uz: {
    updated: "2026-yil 15-dekabrda yangilangan",
    lead: "Bu siyosat bayramona.uz sayti va BayramonaCRM ilovasi uchun amal qiladi. Bu yerda qanday ma’lumotlarni yig‘ishimiz, nima uchun kerakligi, kimga berishimiz va ularni qanday o‘chirish mumkinligi yozilgan.",
    sections: [
      {
        title: "Qanday ma’lumotlarni yig‘amiz",
        items: [
          "Akkaunt: ism, telefon raqami, pochta (agar ko‘rsatgan bo‘lsangiz), til.",
          "Buyurtmalar: mijozning ismi va telefoni, tadbir sanasi va vaqti, mehmonlar soni, xizmat, summa, to‘lov, istaklar.",
          "Ta’minotchi profili: nomi, shahri, kontaktlari, xizmatlari, narxlari, surat va videolari, yopilgan sanalari, CRMdagi xarajat va yozuvlari.",
          "Taklifnomalar: ismlar, tadbir sanasi va joyi, surat, musiqa, mehmonlar javoblari.",
          "Sharhlar va baholar.",
          "Akkauntga kirishlar: vaqti, IP-manzil, qurilma va brauzer turi. Bu akkauntni himoya qilish uchun kerak.",
        ],
      },
      {
        title: "Telefondagi ruxsatlar",
        items: [
          "Kamera, mikrofon va galereya: faqat o‘zingiz surat yoki video qo‘shganingizda. Biz faqat tanlangan fayllarni olamiz.",
          "Joylashuv: shahringizni aniqlash uchun sayt uni so‘rashi mumkin. Koordinatalar serverga yuborilmaydi. BayramonaCRM ilovasi joylashuvni so‘ramaydi.",
        ],
      },
      {
        title: "Ma’lumotlar nima uchun kerak",
        items: [
          "SMS kod orqali akkauntga kiritish uchun.",
          "Buyurtmani ta’minotchiga yetkazish va uni mijoz bilan bog‘lash uchun.",
          "CRMda buyurtmalar, taqvim va hisob-kitobni yuritish uchun.",
          "Ta’minotchi xizmatlarini saytda ko‘rsatish uchun.",
          "Murojaatlaringizga javob berish va xizmatni suiiste’moldan himoya qilish uchun.",
        ],
      },
      {
        title: "Ma’lumotlarni kim ko‘radi",
        text: "Biz ma’lumotlarni sotmaymiz va boshqa kompaniyalar reklamasi uchun ishlatmaymiz.",
        items: [
          "Ta’minotchi o‘ziga yuborilgan buyurtmalarni mijoz ismi va telefoni bilan ko‘radi.",
          "Ta’minotchining nomi, kontaktlari, xizmatlari, suratlari va sharhlari saytda hammaga ko‘rinadi.",
          "Bayramona xodimlari mijoz va ta’minotchilarga yordam berish uchun ma’lumotlarni ko‘radi. Yangi so‘rovlar haqidagi xabarlar ularning yopiq Telegram kanaliga keladi.",
          "Google Firebase ta’minotchi telefoniga xabarnomalarni yetkazadi: telefonning manzili, xizmat va tadbir sanasi, mijozning ismi va telefonisiz.",
          "Eskiz xizmati SMS yuborish uchun telefon raqami va matnni oladi.",
          "Sayt sahifalarida Yandex xaritalari va YouTube videolari ochilishi mumkin. Bu xizmatlar o‘z qoidalari bo‘yicha ishlaydi.",
          "Davlat organlari ma’lumotlarni faqat qonuniy so‘rov asosida oladi.",
        ],
      },
      {
        title: "Ma’lumotlarni qanday saqlaymiz va himoya qilamiz",
        items: [
          "Ma’lumotlar himoyalangan ulanish (HTTPS) orqali uzatiladi.",
          "Kirish ajratilgan: mijoz, ta’minotchi va administrator faqat o‘ziga tegishlisini ko‘radi.",
          "SMS kod 10 daqiqa amal qiladi. Qurilmadagi kirish 90 kungacha amal qiladi.",
          "Ma’lumotlar akkaunt mavjud bo‘lguncha saqlanadi. Zaxira nusxalar alohida saqlanadi va faqat xizmatni tiklash uchun ishlatiladi.",
          "Qurilmangizda kirish, tanlangan shahar, til va mavzu saqlanadi. Reklama cookie fayllarini qo‘ymaymiz.",
        ],
      },
      {
        title: "Huquqlaringiz",
        items: [
          "Siz haqingizda qanday ma’lumotlar borligini bilish va ularni tuzatish.",
          "Akkauntni o‘chirish: CRM sozlamalarida yoki mijoz kabinetida «Akkauntni o‘chirish» tugmasi.",
          `Buni bizdan ${EMAIL} pochtasi yoki ${PHONE} telefoni orqali so‘rash.`,
        ],
      },
      { title: "Bolalar", text: "Xizmat kattalar uchun mo‘ljallangan. Biz bolalar ma’lumotlarini ataylab yig‘maymiz. Agar bola o‘z ma’lumotlarini qoldirgan bo‘lsa, bizga yozing, biz ularni o‘chiramiz." },
      { title: "O‘zgarishlar va kontaktlar", text: `Siyosat o‘zgarsa, bu sahifani va yuqoridagi sanani yangilaymiz. Savollar: ${EMAIL}, ${PHONE}.` },
    ],
  },
  en: {
    updated: "Updated 15 December 2026",
    lead: "This policy covers the bayramona.uz site and the BayramonaCRM app. It explains what data we collect, why, who receives it and how to delete it.",
    sections: [
      {
        title: "What data we collect",
        items: [
          "Account: name, phone number, email (if you gave one), language.",
          "Orders: the client's name and phone, event date and time, number of guests, service, amount, payment, wishes.",
          "Vendor profile: name, city, contacts, services, prices, photos and videos, closed dates, expenses and CRM records.",
          "Invitations: names, event date and place, photos, music, guest replies.",
          "Reviews and ratings.",
          "Sign-ins: time, IP address, type of device and browser. We need this to protect accounts.",
        ],
      },
      {
        title: "Phone permissions",
        items: [
          "Camera, microphone and gallery: only when you add a photo or video yourself. We receive only the files you choose.",
          "Location: the site may ask for it to suggest your city. Coordinates are not sent to our server. The BayramonaCRM app does not ask for location.",
        ],
      },
      {
        title: "Why we need the data",
        items: [
          "To let you into your account with an SMS code.",
          "To pass an order to the vendor and connect them with the client.",
          "To keep orders, the calendar and payments in the CRM.",
          "To show the vendor's services on the site.",
          "To answer your requests and protect the service from abuse.",
        ],
      },
      {
        title: "Who sees the data",
        text: "We do not sell data or use it for other companies' advertising.",
        items: [
          "A vendor sees the orders sent to them, with the client's name and phone.",
          "A vendor's name, contacts, services, photos and reviews are visible to everyone on the site.",
          "Bayramona staff see the data in order to help clients and vendors. They are notified of new requests in a private Telegram channel.",
          "Google Firebase delivers notifications to the vendor's phone: the phone's address, the service and the event date, without the client's name or phone.",
          "The Eskiz service receives the phone number and the text in order to send an SMS.",
          "Pages of the site may open Yandex maps and YouTube videos. Those services follow their own rules.",
          "Public authorities receive data only on a lawful request.",
        ],
      },
      {
        title: "How we keep and protect the data",
        items: [
          "Data travels over a secure connection (HTTPS).",
          "Access is separated: a client, a vendor and an administrator each see only what is theirs.",
          "An SMS code works for 10 minutes. A sign-in on a device lasts up to 90 days.",
          "Data is kept while the account exists. Backups are kept separately and used only to restore the service.",
          "Your device stores your sign-in, chosen city, language and theme. We set no advertising cookies.",
        ],
      },
      {
        title: "Your rights",
        items: [
          "Find out what data we have about you and correct it.",
          "Delete your account: the “Delete account” button in the CRM settings or in the client cabinet.",
          `Ask us to do it by email at ${EMAIL} or by phone at ${PHONE}.`,
        ],
      },
      { title: "Children", text: "The service is meant for adults. We do not knowingly collect children's data. If a child has left their data, write to us and we will delete it." },
      { title: "Changes and contacts", text: `If the policy changes, we will update this page and the date at the top. Questions: ${EMAIL}, ${PHONE}.` },
    ],
  },
});

/** The page Google Play links to: how to delete an account without the app. */
export const deleteAccount: Record<Locale, LegalPage & { title: string }> = uzCopy({
  ru: {
    title: "Удаление аккаунта",
    updated: "Bayramona и BayramonaCRM",
    lead: "Аккаунт можно удалить самому, в приложении или на сайте. Это происходит сразу и навсегда.",
    sections: [
      {
        title: "Как удалить",
        items: [
          "Поставщик: войдите в CRM, откройте «Настройки» и внизу нажмите «Удалить аккаунт».",
          "Клиент: войдите на bayramona.uz, откройте кабинет и внизу нажмите «Удалить аккаунт».",
          `Не получается войти? Напишите на ${EMAIL} или позвоните ${PHONE}. Мы проверим, что номер ваш, и удалим аккаунт.`,
        ],
      },
      {
        title: "Что удаляется",
        items: [
          "Имя, телефон, почта и история входов.",
          "У поставщика: услуги, фото и видео, календарь, расходы, заказы, внесённые вручную, и заявки клиентов без аккаунта.",
          "У клиента: приглашения, ответы гостей, отзывы, имя и телефон в прошедших заказах.",
        ],
      },
      {
        title: "Что остаётся",
        items: [
          "Если заказ сделал клиент со своим аккаунтом, он останется у клиента без имени и контактов поставщика. Предстоящий заказ станет отменённым.",
          "Если клиент удалил аккаунт до праздника, его имя и телефон в этом заказе останутся у поставщика.",
          "Записи об оплате тарифов остаются для бухгалтерии без имени и контактов.",
          "Уведомления о заявках в закрытом канале сотрудников и резервные копии удаляются отдельно, по вашему запросу.",
        ],
      },
    ],
  },
  uz: {
    title: "Akkauntni o‘chirish",
    updated: "Bayramona va BayramonaCRM",
    lead: "Akkauntni ilovada yoki saytda o‘zingiz o‘chirishingiz mumkin. Bu darhol va butunlay amalga oshadi.",
    sections: [
      {
        title: "Qanday o‘chiriladi",
        items: [
          "Ta’minotchi: CRMga kiring, «Sozlamalar»ni oching va pastda «Akkauntni o‘chirish» tugmasini bosing.",
          "Mijoz: bayramona.uz saytiga kiring, kabinetni oching va pastda «Akkauntni o‘chirish» tugmasini bosing.",
          `Kira olmayapsizmi? ${EMAIL} manziliga yozing yoki ${PHONE} raqamiga qo‘ng‘iroq qiling. Raqam sizniki ekanini tekshirib, akkauntni o‘chiramiz.`,
        ],
      },
      {
        title: "Nima o‘chiriladi",
        items: [
          "Ism, telefon, pochta va kirishlar tarixi.",
          "Ta’minotchida: xizmatlar, surat va videolar, taqvim, xarajatlar, qo‘lda kiritilgan buyurtmalar va akkauntsiz mijozlar so‘rovlari.",
          "Mijozda: taklifnomalar, mehmonlar javoblari, sharhlar, o‘tgan buyurtmalardagi ism va telefon.",
        ],
      },
      {
        title: "Nima qoladi",
        items: [
          "Buyurtmani mijoz o‘z akkauntidan bergan bo‘lsa, u mijozda ta’minotchi nomi va kontaktlarisiz qoladi. Oldindagi buyurtma bekor qilinadi.",
          "Mijoz akkauntini tadbirdan oldin o‘chirsa, shu buyurtmadagi ismi va telefoni ta’minotchida qoladi.",
          "Tarif to‘lovlari haqidagi yozuvlar buxgalteriya uchun ism va kontaktlarsiz qoladi.",
          "Xodimlarning yopiq kanalidagi xabarlar va zaxira nusxalar alohida, so‘rovingiz bo‘yicha o‘chiriladi.",
        ],
      },
    ],
  },
  en: {
    title: "Account deletion",
    updated: "Bayramona and BayramonaCRM",
    lead: "You can delete your account yourself, in the app or on the site. It happens at once and for good.",
    sections: [
      {
        title: "How to delete",
        items: [
          "Vendor: sign in to the CRM, open “Settings” and press “Delete account” at the bottom.",
          "Client: sign in at bayramona.uz, open your cabinet and press “Delete account” at the bottom.",
          `Cannot sign in? Write to ${EMAIL} or call ${PHONE}. We will check that the number is yours and delete the account.`,
        ],
      },
      {
        title: "What is deleted",
        items: [
          "Name, phone, email and sign-in history.",
          "For a vendor: services, photos and videos, calendar, expenses, orders entered by hand and requests from clients without an account.",
          "For a client: invitations, guest replies, reviews, the name and phone in past orders.",
        ],
      },
      {
        title: "What stays",
        items: [
          "If a client placed an order from their own account, they keep it without the vendor's name and contacts. An upcoming order becomes cancelled.",
          "If a client deletes the account before the event, the vendor keeps their name and phone in that order.",
          "Records of payments for plans stay for accounting, without a name or contacts.",
          "Request notices in the private staff channel and backups are deleted separately, at your request.",
        ],
      },
    ],
  },
});
