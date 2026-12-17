import type { Locale } from "@/shared/i18n/config";
import { uzText } from "@/shared/i18n/uzbek";

export type InvitationEventType = "wedding" | "engagement" | "anniversary" | "birthday" | "kids" | "graduation" | "corporate" | "newyear" | "navruz" | "other";

type Text = Record<Locale, string>;

export type InvitationEvent = {
  id: InvitationEventType;
  emoji: string;
  name: Text;
  /** Two names (a couple) or one name (a person, a child, a company event). */
  pair: boolean;
  /** Line above the names on the cover and in link previews. */
  kicker: Text;
  /** Field labels in the studio: [first name, second name]. */
  nameLabels: [Text, Text?];
  /** Default cover photo for the type (wedding uses the template's own). */
  cover?: string;
  /** Sign-off before the names at the end ("С любовью" by default). */
  signed?: Text;
  /** Optional subtitle under the name, e.g. "30 лет". */
  subtitleLabel: Text;
  subtitlePlaceholder: Text;
  demo: {
    message: Text;
    dressCode: Text;
    schedule: Array<{ time: string; title: Text }>;
  };
};

const t = (ru: string, uz: string, en: string): Text => ({ ru, uz: uzText(uz), en });
const unsplash = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1400&q=80`;

export const invitationEvents: InvitationEvent[] = [
  {
    id: "wedding",
    emoji: "💍",
    name: t("Свадьба", "To‘y", "Wedding"),
    pair: true,
    kicker: t("Приглашаем вас", "Sizni taklif qilamiz", "You are invited"),
    nameLabels: [t("Имя невесты", "Kelin ismi", "Bride’s name"), t("Имя жениха", "Kuyov ismi", "Groom’s name")],
    subtitleLabel: t("Название", "Nomi", "Title"),
    subtitlePlaceholder: t("Зарина и Тимур", "Zarina va Timur", "Zarina & Timur"),
    demo: {
      message: t(
        "Будем счастливы разделить с вами этот день: тихо, светло и в кругу самых близких.",
        "Bu kunni siz bilan — sokin, yorug‘ va eng yaqinlar davrasida — baham ko‘rishdan baxtiyormiz.",
        "We would be happy to share this day with you — quietly, brightly and among those closest to us.",
      ),
      dressCode: t("Вечерний наряд", "Kechki libos", "Evening attire"),
      schedule: [
        { time: "16:00", title: t("Сбор гостей", "Mehmonlarni kutib olish", "Guests arrive") },
        { time: "17:00", title: t("Церемония", "Marosim", "Ceremony") },
        { time: "18:30", title: t("Банкет", "Ziyofat", "Reception") },
      ],
    },
  },
  {
    id: "engagement",
    cover: unsplash("1529634806980-85c3dd6d34ac"),
    emoji: "🌸",
    name: t("Помолвка · Фатиха", "Fotiha to‘yi", "Engagement"),
    pair: true,
    kicker: t("Приглашаем на фатиха-туй", "Fotiha to‘yiga taklif qilamiz", "Join us for the engagement"),
    nameLabels: [t("Имя невесты", "Kelin ismi", "Bride’s name"), t("Имя жениха", "Kuyov ismi", "Groom’s name")],
    subtitleLabel: t("Название", "Nomi", "Title"),
    subtitlePlaceholder: t("Фатиха-туй", "Fotiha to‘yi", "Engagement"),
    demo: {
      message: t(
        "Приглашаем разделить с нами радость помолвки и благословение наших семей.",
        "Unashuv quvonchi va oilalarimiz duosini biz bilan baham ko‘rishga taklif qilamiz.",
        "Join us to share the joy of our engagement and the blessing of our families.",
      ),
      dressCode: t("Нарядно", "Bayramona", "Festive"),
      schedule: [
        { time: "18:00", title: t("Сбор гостей", "Mehmonlarni kutib olish", "Guests arrive") },
        { time: "19:00", title: t("Фатиха", "Fotiha", "Blessing") },
        { time: "20:00", title: t("Ужин", "Kechki ovqat", "Dinner") },
      ],
    },
  },
  {
    id: "anniversary",
    cover: unsplash("1519225421980-715cb0215aed"),
    emoji: "🥂",
    name: t("Годовщина", "Nikoh yilligi", "Anniversary"),
    pair: true,
    kicker: t("Приглашаем на годовщину", "Yilligimizga taklif qilamiz", "Join us for our anniversary"),
    nameLabels: [t("Имя", "Ism", "Name"), t("Имя", "Ism", "Name")],
    subtitleLabel: t("Подзаголовок", "Qo‘shimcha sarlavha", "Subtitle"),
    subtitlePlaceholder: t("25 лет вместе", "Birga 25 yil", "25 years together"),
    demo: {
      message: t(
        "Четверть века вместе — и мы хотим отметить это с теми, кто был рядом все эти годы.",
        "Chorak asr birga — buni shu yillar davomida yonimizda bo‘lganlar bilan nishonlamoqchimiz.",
        "A quarter of a century together — we want to celebrate it with those who stood by us all these years.",
      ),
      dressCode: t("Коктейль", "Kokteyl", "Cocktail"),
      schedule: [
        { time: "18:00", title: t("Сбор гостей", "Mehmonlarni kutib olish", "Guests arrive") },
        { time: "19:00", title: t("Ужин и тосты", "Ziyofat va tabriklar", "Dinner and toasts") },
      ],
    },
  },
  {
    id: "birthday",
    cover: unsplash("1535254973040-607b474cb50d"),
    emoji: "🎂",
    name: t("День рождения", "Tug‘ilgan kun", "Birthday"),
    pair: false,
    kicker: t("Приглашаем на день рождения", "Tug‘ilgan kunga taklif qilamiz", "You are invited to a birthday"),
    nameLabels: [t("Имя именинника", "Tug‘ilgan kun egasi", "Name of the celebrant")],
    subtitleLabel: t("Подзаголовок", "Qo‘shimcha sarlavha", "Subtitle"),
    subtitlePlaceholder: t("30 лет", "30 yosh", "30 years"),
    demo: {
      message: t(
        "Буду рад(а) видеть вас на моём празднике — с хорошей музыкой, вкусной едой и близкими людьми.",
        "Sizni bayramimda — yaxshi musiqa, mazali taomlar va yaqin insonlar davrasida — ko‘rishdan xursand bo‘laman.",
        "I would love to see you at my celebration — good music, good food and dear people.",
      ),
      dressCode: t("Свободный", "Erkin", "Casual"),
      schedule: [
        { time: "19:00", title: t("Сбор гостей", "Mehmonlarni kutib olish", "Guests arrive") },
        { time: "20:00", title: t("Ужин", "Kechki ovqat", "Dinner") },
        { time: "21:30", title: t("Торт", "Tort", "Cake") },
      ],
    },
  },
  {
    id: "kids",
    cover: unsplash("1530103862676-de8c9debad1d"),
    emoji: "🎈",
    name: t("Детский праздник", "Bolalar bayrami", "Kids’ party"),
    pair: false,
    kicker: t("Приглашаем на праздник", "Bayramga taklif qilamiz", "You are invited to the party"),
    nameLabels: [t("Имя ребёнка", "Bola ismi", "Child’s name")],
    subtitleLabel: t("Подзаголовок", "Qo‘shimcha sarlavha", "Subtitle"),
    subtitlePlaceholder: t("Первый день рождения · Бешик-туй", "Beshik to‘yi · Bir yosh", "First birthday"),
    demo: {
      message: t(
        "Нашему малышу исполняется год! Приглашаем отпраздновать это вместе с нами.",
        "Kichkintoyimiz bir yoshga to‘ldi! Buni biz bilan birga nishonlashga taklif qilamiz.",
        "Our little one is turning one! Come and celebrate with us.",
      ),
      dressCode: t("", "", ""),
      schedule: [
        { time: "12:00", title: t("Сбор гостей", "Mehmonlarni kutib olish", "Guests arrive") },
        { time: "13:00", title: t("Обед", "Tushlik", "Lunch") },
        { time: "14:30", title: t("Торт", "Tort", "Cake") },
      ],
    },
  },
  {
    id: "graduation",
    cover: unsplash("1492684223066-81342ee5ff30"),
    emoji: "🎓",
    name: t("Выпускной", "Bitiruv kechasi", "Graduation"),
    pair: false,
    kicker: t("Приглашаем на выпускной", "Bitiruv kechasiga taklif qilamiz", "You are invited to the graduation"),
    nameLabels: [t("Имя выпускника или класс", "Bitiruvchi ismi yoki sinf", "Graduate or class")],
    subtitleLabel: t("Подзаголовок", "Qo‘shimcha sarlavha", "Subtitle"),
    subtitlePlaceholder: t("Выпуск 2027", "2027 bitiruvchilari", "Class of 2027"),
    demo: {
      message: t(
        "Школьные годы позади — приглашаем отметить это вместе с нами.",
        "Maktab yillari ortda qoldi — buni biz bilan nishonlashga taklif qilamiz.",
        "School years are behind us — come celebrate with us.",
      ),
      dressCode: t("Торжественно", "Tantanali", "Formal"),
      schedule: [
        { time: "17:00", title: t("Торжественная часть", "Tantanali qism", "Ceremony") },
        { time: "19:00", title: t("Банкет", "Ziyofat", "Dinner") },
      ],
    },
  },
  {
    id: "corporate",
    cover: unsplash("1513725673171-537abba17912"),
    signed: t("С уважением,", "Hurmat bilan,", "Kind regards,"),
    emoji: "🏢",
    name: t("Корпоратив", "Korporativ", "Corporate event"),
    pair: false,
    kicker: t("Приглашаем на мероприятие", "Tadbirga taklif qilamiz", "You are invited"),
    nameLabels: [t("Название мероприятия", "Tadbir nomi", "Event name")],
    subtitleLabel: t("Подзаголовок", "Qo‘shimcha sarlavha", "Subtitle"),
    subtitlePlaceholder: t("Компания · Новый год", "Kompaniya · Yangi yil", "Company · New Year"),
    demo: {
      message: t(
        "Приглашаем команду и партнёров на наш праздничный вечер.",
        "Jamoa va hamkorlarni bayram kechamizga taklif qilamiz.",
        "We invite our team and partners to our celebration evening.",
      ),
      dressCode: t("Smart casual", "Smart casual", "Smart casual"),
      schedule: [
        { time: "19:00", title: t("Welcome", "Welcome", "Welcome") },
        { time: "20:00", title: t("Программа", "Dastur", "Programme") },
      ],
    },
  },
  {
    id: "newyear",
    cover: unsplash("1482517967863-00e15c9b44be"),
    signed: t("С наилучшими пожеланиями,", "Eng yaxshi tilaklar bilan,", "Warm wishes,"),
    emoji: "🎄",
    name: t("Новый год", "Yangi yil", "New Year"),
    pair: false,
    kicker: t("Приглашаем на Новый год", "Yangi yil bayramiga taklif qilamiz", "Join us for New Year"),
    nameLabels: [t("Название вечера или компании", "Kecha yoki kompaniya nomi", "Party or company name")],
    subtitleLabel: t("Подзаголовок", "Qo‘shimcha sarlavha", "Subtitle"),
    subtitlePlaceholder: t("Новогодний вечер · 2027", "Yangi yil kechasi · 2027", "New Year’s Eve · 2027"),
    demo: {
      message: t(
        "Проводим год вместе: тёплый вечер, ёлка, музыка и бой курантов в кругу друзей.",
        "Yilni birga kuzatamiz: iliq kecha, archa, musiqa va do‘stlar davrasida soat zarbi.",
        "Let’s see the year out together: a warm evening, the tree, music and the midnight countdown among friends.",
      ),
      dressCode: t("Нарядно, блеск приветствуется", "Bayramona, yaltiroq liboslar kutiladi", "Festive, sparkle welcome"),
      schedule: [
        { time: "19:00", title: t("Сбор гостей", "Mehmonlarni kutib olish", "Guests arrive") },
        { time: "20:00", title: t("Ужин и программа", "Ziyofat va dastur", "Dinner and programme") },
        { time: "23:45", title: t("Встречаем Новый год", "Yangi yilni kutib olamiz", "Midnight countdown") },
      ],
    },
  },
  {
    id: "navruz",
    cover: unsplash("1462275646964-a0e3386b89fa"),
    signed: t("С праздником весны,", "Bahor bayrami bilan,", "Happy spring,"),
    emoji: "🌷",
    name: t("Навруз", "Navro‘z", "Navruz"),
    pair: false,
    kicker: t("Приглашаем на Навруз", "Navro‘z bayramiga taklif qilamiz", "Join us for Navruz"),
    nameLabels: [t("Название праздника или семья", "Bayram nomi yoki oila", "Celebration or family name")],
    subtitleLabel: t("Подзаголовок", "Qo‘shimcha sarlavha", "Subtitle"),
    subtitlePlaceholder: t("Сумалак и весенний дастархан", "Sumalak va bahor dasturxoni", "Sumalak and a spring table"),
    demo: {
      message: t(
        "Встретим Навруз вместе: сумалак, плов, весенний дастархан и тёплые пожелания.",
        "Navro‘zni birga kutib olamiz: sumalak, osh, bahor dasturxoni va iliq tilaklar.",
        "Let’s welcome Navruz together: sumalak, plov, a spring table and warm wishes.",
      ),
      dressCode: t("Национальный или нарядный", "Milliy yoki bayramona", "Traditional or festive"),
      schedule: [
        { time: "11:00", title: t("Сбор гостей", "Mehmonlarni kutib olish", "Guests arrive") },
        { time: "12:00", title: t("Сумалак и дастархан", "Sumalak va dasturxon", "Sumalak and the table") },
        { time: "14:00", title: t("Концерт и игры", "Konsert va o‘yinlar", "Concert and games") },
      ],
    },
  },
  {
    id: "other",
    cover: unsplash("1519225421980-715cb0215aed"),
    signed: t("Ждём вас,", "Sizni kutamiz,", "See you there,"),
    emoji: "✨",
    name: t("Другое событие", "Boshqa tadbir", "Other event"),
    pair: false,
    kicker: t("Приглашаем вас", "Sizni taklif qilamiz", "You are invited"),
    nameLabels: [t("Название события", "Tadbir nomi", "Event name")],
    subtitleLabel: t("Подзаголовок", "Qo‘shimcha sarlavha", "Subtitle"),
    subtitlePlaceholder: t("", "", ""),
    demo: {
      message: t("Будем рады видеть вас среди гостей.", "Sizni mehmonlar orasida ko‘rishdan xursand bo‘lamiz.", "We would be glad to see you among our guests."),
      dressCode: t("", "", ""),
      schedule: [{ time: "18:00", title: t("Сбор гостей", "Mehmonlarni kutib olish", "Guests arrive") }],
    },
  },
];

/** Error shown when the first name/title is missing. */
export const invitationNameRequired: Text = t(
  "Укажите имя или название: без него страницу не собрать.",
  "Ism yoki nomni yozing: usiz sahifa yig‘ilmaydi.",
  "Add the name or title: the page needs it.",
);

/** Step title for single-person events ("Пара и дата" does not fit a birthday). */
export const invitationWhoStep: Text = t("Кто и когда", "Kim va qachon", "Who and when");

export function getInvitationEvent(id: string | null | undefined): InvitationEvent {
  return invitationEvents.find((item) => item.id === id) ?? invitationEvents[0];
}

/** "Зарина & Тимур" for a couple, just the name for a single-person event. */
export function invitationHeadline(invitation: { brideName?: string | null; groomName?: string | null; title?: string | null }, preferTitle = true) {
  if (preferTitle && invitation.title?.trim()) return invitation.title.trim();
  return [invitation.brideName, invitation.groomName].map((value) => value?.trim()).filter(Boolean).join(" & ");
}
