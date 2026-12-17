import type { CSSProperties } from "react";
import type { Locale } from "@/shared/i18n/config";
import { uzNames } from "@/shared/i18n/uzbek";
import type { Invitation } from "@/domain/types";
import type { InvitationEventType } from "@/modules/workspace/invitation-events";

export type InvitationTemplateId =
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
  | "nikoh";
export type InvitationLayout = "arch" | "wreath" | "vellum" | "fullbleed" | "editorial" | "frame" | "nikoh";
export type InvitationOrnament = "botanical" | "gold" | "line" | "watercolor" | "girih" | "sun" | "sparkle" | "deco" | "ikat" | "stars" | "wreath" | "snow" | "suzani" | "garland" | "frostfern" | "fireworks" | "pine" | "petals";
export type InvitationPhotoShape = "arch" | "circle" | "rounded" | "oval";
export type InvitationNameStyle = "serif" | "script" | "caps" | "italic";

/** Theme tokens the story reads through CSS variables (`--inv-*`). */
export type InvitationThemeVars = {
  bg: string;
  bgImage?: string;
  ink: string;
  soft: string;
  accent: string;
  /** Secondary metal/foil tone used for rules, frames and ornaments. */
  accent2: string;
  surface: string;
  line: string;
  onAccent: string;
  fontDisplay: string;
  fontScript: string;
  fontBody: string;
};

export type InvitationTemplate = {
  id: InvitationTemplateId;
  name: Record<Locale, string>;
  lead: Record<Locale, string>;
  layout: InvitationLayout;
  dark: boolean;
  ornament: InvitationOrnament;
  photoShape: InvitationPhotoShape;
  nameStyle: InvitationNameStyle;
  /** Occasions the design was made for; "all" marks a universal style shown for every event. */
  events: "all" | InvitationEventType[];
  /** Google Fonts stylesheet with only the families this template needs. */
  fontsHref: string;
  coverImage: string;
  moodImage: string;
  /** Gradient classes for the small colour bar under a thumbnail. */
  swatch: string;
  /** Background class for the page / phone screen behind the story. */
  pageClass: string;
  theme: InvitationThemeVars;
};

const unsplash = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1400&q=80`;

/** Curated wedding photography guests can pick for any template. */
export const invitationCoverOptions = [
  unsplash("1591604466107-ec97de577aff"), // couple with bouquet in the garden
  unsplash("1520342868574-5fa3804e551c"), // black-and-white kiss between curtains
  unsplash("1537633552985-df8429e8048b"), // veil on the shore
  unsplash("1550005809-91ad75fb315f"), // bouquet between the two
  unsplash("1606216794074-735e91aa2c92"), // palms at night
  unsplash("1546032996-6dfacbacbf3f"), // veil in a wheat field
  unsplash("1595407753234-0882f1e77954"), // the exit under petals
  unsplash("1583939003579-730e3918a45a"), // confetti
  unsplash("1519741497674-611481863552"), // bouquet and suit
  unsplash("1532712938310-34cb3982ef74"), // walking the hills
  unsplash("1544078751-58fee2d8a03b"), // cliffs by the sea
  unsplash("1549417229-7686ac5595fd"), // bride on the balcony
  unsplash("1529634806980-85c3dd6d34ac"), // hands and rings
  unsplash("1465495976277-4387d4b0b4c6"), // rings close
  unsplash("1606800052052-a08af7148866"), // gold rings
  unsplash("1525258946800-98cfd641d0de"), // bouquet in hands
  unsplash("1529636798458-92182e662485"), // roses on the dress
  unsplash("1508808703020-ef18109db02f"), // wall of pink flowers
  unsplash("1469371670807-013ccf25f16a"), // ceremony arch
  unsplash("1523438885200-e635ba2c371e"), // gazebo
  unsplash("1519225421980-715cb0215aed"), // table and candles
  unsplash("1525772764200-be829a350797"), // peach table
  unsplash("1519167758481-83f550bb49b3"), // banquet hall
  unsplash("1513725673171-537abba17912"), // sparklers
] as const;

const fonts = (families: string[]) => `https://fonts.googleapis.com/css2?${families.map((f) => `family=${f}`).join("&")}&display=swap`;

const cormorant = "Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500";
const stack = {
  cormorant: '"Cormorant Garamond", Georgia, "Times New Roman", serif',
  playfair: 'var(--font-playfair), "Playfair Display", Georgia, serif',
  prata: 'Prata, "Playfair Display", Georgia, serif',
  forum: 'Forum, "Cormorant Garamond", Georgia, serif',
  oranienbaum: 'Oranienbaum, "Playfair Display", Georgia, serif',
  alice: 'Alice, "Cormorant Garamond", Georgia, serif',
  marck: '"Marck Script", "Cormorant Garamond", cursive',
  jost: 'Jost, var(--font-manrope), "Helvetica Neue", Arial, sans-serif',
  manrope: 'var(--font-manrope), "Helvetica Neue", Arial, sans-serif',
};

const girihPattern = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><g fill="none" stroke="#d6b36a" stroke-opacity="0.16" stroke-width="1"><path d="M48 4l12 32 32 12-32 12-12 32-12-32L4 48l32-12z"/><path d="M48 20l8 20 20 8-20 8-8 20-8-20-20-8 20-8z"/><circle cx="48" cy="48" r="6"/><path d="M0 0l16 16M96 0L80 16M0 96l16-16M96 96L80 80"/></g></svg>`,
);

const marbleVeins = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><g fill="none" stroke="#b9b4ad" stroke-opacity="0.18" stroke-width="1.2"><path d="M-20 120c90 40 160-30 250 10s150 120 260 70 120-60 140-40"/><path d="M-10 420c120-60 220 30 330-10s160-110 300-60"/><path d="M80 600c40-90 150-110 230-60s160 20 210-40"/></g></svg>`,
);


const ikatPattern = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><g fill="none" stroke-width="2" stroke-linejoin="round"><path d="M0 40l20-14 20 14 20-14 20 14 20-14 20 14 20-14 20 14" stroke="#2d3a7a" stroke-opacity="0.07"/><path d="M0 80l20-14 20 14 20-14 20 14 20-14 20 14 20-14 20 14" stroke="#b5452f" stroke-opacity="0.07"/><path d="M0 120l20-14 20 14 20-14 20 14 20-14 20 14 20-14 20 14" stroke="#d9a63a" stroke-opacity="0.1"/><path d="M80 146l6 6-6 6-6-6z" fill="#2d3a7a" fill-opacity="0.08"/></g></svg>`,
);

const starField = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260" viewBox="0 0 260 260"><g fill="#f4ecd9"><circle cx="20" cy="30" r="1.2" fill-opacity="0.7"/><circle cx="90" cy="12" r="0.8" fill-opacity="0.5"/><circle cx="150" cy="48" r="1.4" fill-opacity="0.8"/><circle cx="230" cy="24" r="0.9" fill-opacity="0.5"/><circle cx="60" cy="96" r="0.8" fill-opacity="0.4"/><circle cx="200" cy="110" r="1.1" fill-opacity="0.6"/><circle cx="120" cy="140" r="0.7" fill-opacity="0.4"/><circle cx="36" cy="170" r="1.3" fill-opacity="0.7"/><circle cx="250" cy="180" r="0.8" fill-opacity="0.5"/><circle cx="170" cy="210" r="1" fill-opacity="0.6"/><circle cx="90" cy="236" r="1.2" fill-opacity="0.7"/><circle cx="220" cy="250" r="0.7" fill-opacity="0.4"/></g></svg>`,
);

const snowField = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240"><g fill="#f4f7fb"><circle cx="24" cy="40" r="1.6" fill-opacity="0.5"/><circle cx="88" cy="18" r="1" fill-opacity="0.35"/><circle cx="140" cy="60" r="2" fill-opacity="0.45"/><circle cx="212" cy="30" r="1.2" fill-opacity="0.4"/><circle cx="60" cy="110" r="1" fill-opacity="0.3"/><circle cx="190" cy="120" r="1.5" fill-opacity="0.4"/><circle cx="110" cy="150" r="0.9" fill-opacity="0.3"/><circle cx="30" cy="190" r="1.8" fill-opacity="0.45"/><circle cx="230" cy="200" r="1" fill-opacity="0.35"/><circle cx="160" cy="214" r="1.3" fill-opacity="0.4"/><circle cx="80" cy="232" r="1.6" fill-opacity="0.45"/></g><g fill="none" stroke="#f4f7fb" stroke-opacity="0.16" stroke-width="1" stroke-linecap="round"><path d="M176 170v16M168 174l16 8M168 182l16-8"/><path d="M48 70v12M42 73l12 6M42 79l12-6"/></g></svg>`,
);

const suzaniVine = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="220" viewBox="0 0 220 220"><g fill="none" stroke-width="1.2" stroke-linecap="round"><path d="M-10 170c40-30 70-80 120-80s70 60 120 20" stroke="#4f7f52" stroke-opacity="0.12"/><path d="M-10 60c50 10 70 70 120 60s60-70 120-40" stroke="#b9372f" stroke-opacity="0.09"/></g><g fill="#b9372f" fill-opacity="0.08"><circle cx="110" cy="90" r="7"/><circle cx="40" cy="150" r="5"/><circle cx="180" cy="40" r="4"/></g><g fill="#4f7f52" fill-opacity="0.1"><path d="M60 120c10-10 24-10 30 0-10 8-22 8-30 0z"/><path d="M150 110c10-10 24-10 30 0-10 8-22 8-30 0z"/></g></svg>`,
);

const bokehLights = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320"><g fill="#f5c26b"><circle cx="40" cy="60" r="14" fill-opacity="0.08"/><circle cx="140" cy="30" r="9" fill-opacity="0.07"/><circle cx="250" cy="80" r="18" fill-opacity="0.07"/><circle cx="90" cy="160" r="7" fill-opacity="0.06"/><circle cx="300" cy="190" r="11" fill-opacity="0.07"/><circle cx="180" cy="230" r="16" fill-opacity="0.06"/><circle cx="30" cy="270" r="10" fill-opacity="0.07"/><circle cx="240" cy="300" r="8" fill-opacity="0.06"/></g></svg>`,
);

const paperSnow = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><g fill="#3b6ea5"><circle cx="30" cy="40" r="1.4" fill-opacity="0.12"/><circle cx="110" cy="20" r="1" fill-opacity="0.1"/><circle cx="170" cy="70" r="1.6" fill-opacity="0.12"/><circle cx="70" cy="120" r="1.1" fill-opacity="0.1"/><circle cx="150" cy="150" r="1.3" fill-opacity="0.12"/><circle cx="40" cy="180" r="1" fill-opacity="0.1"/></g></svg>`,
);

const nightSparks = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="280" height="280" viewBox="0 0 280 280"><g fill="#f2c66d"><circle cx="30" cy="40" r="1.2" fill-opacity="0.6"/><circle cx="120" cy="20" r="0.8" fill-opacity="0.45"/><circle cx="210" cy="60" r="1.4" fill-opacity="0.6"/><circle cx="70" cy="130" r="0.9" fill-opacity="0.4"/><circle cx="250" cy="150" r="1" fill-opacity="0.5"/><circle cx="160" cy="200" r="1.3" fill-opacity="0.55"/><circle cx="40" cy="240" r="1" fill-opacity="0.45"/></g><g fill="#e07a9a"><circle cx="190" cy="110" r="0.9" fill-opacity="0.5"/><circle cx="100" cy="250" r="1.1" fill-opacity="0.5"/></g></svg>`,
);

const decoRays = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="140" viewBox="0 0 140 140"><g fill="none" stroke="#b08a3c" stroke-opacity="0.12" stroke-width="1"><path d="M70 140V0M0 140L140 0M140 140L0 0M0 70h140"/><circle cx="70" cy="70" r="40"/><circle cx="70" cy="70" r="12"/></g></svg>`,
);

export const invitationTemplates: InvitationTemplate[] = uzNames<InvitationTemplate[]>([
  {
    id: "botanica",
    name: { ru: "Ботаника", uz: "Botanika", en: "Botanica" },
    lead: {
      ru: "Слоновая кость, шалфей и ботаническая графика. Фото в арке.",
      uz: "Fil suyagi, shalfey va botanik grafika. Ark shaklidagi foto.",
      en: "Ivory, sage and botanical line art. An arched photo.",
    },
    layout: "arch",
    dark: false,
    ornament: "botanical",
    photoShape: "arch",
    nameStyle: "italic",
    events: "all",
    fontsHref: fonts([cormorant]),
    coverImage: invitationCoverOptions[0],
    moodImage: invitationCoverOptions[18],
    swatch: "from-[#faf7f0] via-[#dfe6d3] to-[#7f9574]",
    pageClass: "bg-[#f8f5ee]",
    theme: {
      bg: "#f8f5ee",
      bgImage: "radial-gradient(ellipse at 15% 0%, rgba(127,149,116,0.16), transparent 50%), radial-gradient(ellipse at 100% 100%, rgba(203,178,120,0.16), transparent 50%)",
      ink: "#2b3127",
      soft: "#6d7466",
      accent: "#6f8763",
      accent2: "#b9a06c",
      surface: "rgba(255,255,255,0.72)",
      line: "rgba(111,135,99,0.28)",
      onAccent: "#ffffff",
      fontDisplay: stack.cormorant,
      fontScript: stack.cormorant,
      fontBody: stack.cormorant,
    },
  },
  {
    id: "noir",
    name: { ru: "Нуар", uz: "Nuar", en: "Noir" },
    lead: {
      ru: "Чёрный бархат и золотая фольга. Фото во весь экран.",
      uz: "Qora baxmal va oltin zarhal. To‘liq ekran foto.",
      en: "Black velvet and gold foil. A full-screen photo.",
    },
    layout: "fullbleed",
    dark: true,
    ornament: "gold",
    photoShape: "rounded",
    nameStyle: "serif",
    events: ["wedding", "anniversary", "corporate", "newyear", "birthday"],
    fontsHref: fonts([cormorant, "Forum"]),
    coverImage: invitationCoverOptions[1],
    moodImage: invitationCoverOptions[23],
    swatch: "from-[#0f0d0c] via-[#3b2f22] to-[#d9b86a]",
    pageClass: "bg-[#0f0d0c]",
    theme: {
      bg: "#0f0d0c",
      bgImage: "radial-gradient(ellipse at 50% 0%, rgba(217,184,106,0.14), transparent 55%)",
      ink: "#f3e9d8",
      soft: "rgba(243,233,216,0.62)",
      accent: "#d9b86a",
      accent2: "#a98a4c",
      surface: "rgba(255,255,255,0.05)",
      line: "rgba(217,184,106,0.32)",
      onAccent: "#1a1510",
      fontDisplay: stack.playfair,
      fontScript: stack.playfair,
      fontBody: stack.cormorant,
    },
  },
  {
    id: "marble",
    name: { ru: "Мрамор", uz: "Marmar", en: "Marble" },
    lead: {
      ru: "Белый минимализм: крупные заглавные имена и тонкие линии.",
      uz: "Oq minimalizm: yirik bosh harfli ismlar va ingichka chiziqlar.",
      en: "White minimalism: large capital names and hairlines.",
    },
    layout: "editorial",
    dark: false,
    ornament: "line",
    photoShape: "rounded",
    nameStyle: "caps",
    events: "all",
    fontsHref: fonts(["Prata", "Jost:wght@300;400;500"]),
    coverImage: invitationCoverOptions[2],
    moodImage: invitationCoverOptions[13],
    swatch: "from-[#ffffff] via-[#e9e6e1] to-[#8f8a82]",
    pageClass: "bg-[#fbfaf8]",
    theme: {
      bg: "#fbfaf8",
      bgImage: `url("data:image/svg+xml,${marbleVeins}")`,
      ink: "#1d1b19",
      soft: "#7a746c",
      accent: "#1d1b19",
      accent2: "#b4ada3",
      surface: "rgba(255,255,255,0.85)",
      line: "rgba(29,27,25,0.16)",
      onAccent: "#ffffff",
      fontDisplay: stack.prata,
      fontScript: stack.prata,
      fontBody: stack.jost,
    },
  },
  {
    id: "blush",
    name: { ru: "Румянец", uz: "Pushti", en: "Blush" },
    lead: {
      ru: "Акварельные розово-персиковые пятна и рукописные имена.",
      uz: "Akvarel pushti-shaftoli dog‘lar va qo‘lyozma ismlar.",
      en: "Watercolour rose and peach washes with handwritten names.",
    },
    layout: "arch",
    dark: false,
    ornament: "watercolor",
    photoShape: "circle",
    nameStyle: "script",
    events: ["wedding", "engagement", "birthday", "kids"],
    fontsHref: fonts([cormorant, "Marck+Script"]),
    coverImage: invitationCoverOptions[3],
    moodImage: invitationCoverOptions[17],
    swatch: "from-[#fff8f6] via-[#f5cfc9] to-[#d98a93]",
    pageClass: "bg-[#fdf5f3]",
    theme: {
      bg: "#fdf5f3",
      bgImage:
        "radial-gradient(circle at 12% 18%, rgba(232,150,160,0.32), transparent 32%), radial-gradient(circle at 88% 10%, rgba(247,196,160,0.35), transparent 30%), radial-gradient(circle at 80% 85%, rgba(232,150,160,0.22), transparent 34%), radial-gradient(circle at 10% 90%, rgba(247,196,160,0.22), transparent 30%)",
      ink: "#4a2f33",
      soft: "#8c6f73",
      accent: "#c3717e",
      accent2: "#e0a96f",
      surface: "rgba(255,255,255,0.7)",
      line: "rgba(195,113,126,0.3)",
      onAccent: "#ffffff",
      fontDisplay: stack.cormorant,
      fontScript: stack.marck,
      fontBody: stack.cormorant,
    },
  },
  {
    id: "emerald",
    name: { ru: "Изумруд", uz: "Zumrad", en: "Emerald" },
    lead: {
      ru: "Изумруд и золото с восточным узором гирих.",
      uz: "Zumrad va oltin, sharqona girih naqshi bilan.",
      en: "Emerald and gold with an Eastern girih pattern.",
    },
    layout: "fullbleed",
    dark: true,
    ornament: "girih",
    photoShape: "arch",
    nameStyle: "serif",
    events: ["wedding", "engagement", "anniversary", "corporate", "graduation"],
    fontsHref: fonts([cormorant, "Forum"]),
    coverImage: invitationCoverOptions[4],
    moodImage: invitationCoverOptions[20],
    swatch: "from-[#0e3a31] via-[#176a58] to-[#d6b36a]",
    pageClass: "bg-[#0e3a31]",
    theme: {
      bg: "#0e3a31",
      bgImage: `url("data:image/svg+xml,${girihPattern}"), radial-gradient(ellipse at 50% 0%, rgba(214,179,106,0.18), transparent 55%)`,
      ink: "#f4ecd9",
      soft: "rgba(244,236,217,0.66)",
      accent: "#d6b36a",
      accent2: "#9f8450",
      surface: "rgba(255,255,255,0.06)",
      line: "rgba(214,179,106,0.34)",
      onAccent: "#102b25",
      fontDisplay: stack.forum,
      fontScript: stack.forum,
      fontBody: stack.cormorant,
    },
  },
  {
    id: "terracotta",
    name: { ru: "Терракота", uz: "Terrakota", en: "Terracotta" },
    lead: {
      ru: "Тёплая глина, песок и солнечные дуги — бохо-настроение.",
      uz: "Iliq loy, qum va quyosh yoylari — boho kayfiyat.",
      en: "Warm clay, sand and sun arcs — a boho mood.",
    },
    layout: "arch",
    dark: false,
    ornament: "sun",
    photoShape: "arch",
    nameStyle: "caps",
    events: "all",
    fontsHref: fonts(["Oranienbaum", "Jost:wght@300;400;500"]),
    coverImage: invitationCoverOptions[5],
    moodImage: invitationCoverOptions[9],
    swatch: "from-[#f8ece0] via-[#e0b393] to-[#a9553a]",
    pageClass: "bg-[#f6e9dc]",
    theme: {
      bg: "#f6e9dc",
      bgImage: "radial-gradient(ellipse at 50% -10%, rgba(169,85,58,0.22), transparent 50%), radial-gradient(ellipse at 100% 100%, rgba(224,179,147,0.35), transparent 50%)",
      ink: "#3d2419",
      soft: "#8a6a5a",
      accent: "#a9553a",
      accent2: "#d2a06f",
      surface: "rgba(255,250,244,0.72)",
      line: "rgba(169,85,58,0.28)",
      onAccent: "#fff6ee",
      fontDisplay: stack.oranienbaum,
      fontScript: stack.oranienbaum,
      fontBody: stack.jost,
    },
  },
  {
    id: "navy",
    name: { ru: "Нави", uz: "Navi", en: "Navy" },
    lead: {
      ru: "Тёмно-синий и слоновая кость: карточка в двойной рамке.",
      uz: "To‘q ko‘k va fil suyagi: ikki qavat ramkali karta.",
      en: "Deep navy and ivory: a card in a double frame.",
    },
    layout: "frame",
    dark: true,
    ornament: "line",
    photoShape: "oval",
    nameStyle: "serif",
    events: ["wedding", "anniversary", "graduation", "corporate"],
    fontsHref: fonts([cormorant]),
    coverImage: invitationCoverOptions[6],
    moodImage: invitationCoverOptions[22],
    swatch: "from-[#152238] via-[#2b4a73] to-[#cfd8e6]",
    pageClass: "bg-[#152238]",
    theme: {
      bg: "#152238",
      bgImage: "radial-gradient(ellipse at 50% 0%, rgba(84,120,170,0.35), transparent 55%)",
      ink: "#eef1f6",
      soft: "rgba(238,241,246,0.64)",
      accent: "#c9b27c",
      accent2: "#8fa6c6",
      surface: "rgba(255,255,255,0.06)",
      line: "rgba(201,178,124,0.32)",
      onAccent: "#152238",
      fontDisplay: stack.playfair,
      fontScript: stack.playfair,
      fontBody: stack.cormorant,
    },
  },
  {
    id: "lavender",
    name: { ru: "Лаванда", uz: "Lavanda", en: "Lavender" },
    lead: {
      ru: "Лиловая дымка, мягкие формы и воздушный шрифт.",
      uz: "Binafsha tuman, yumshoq shakllar va havodor shrift.",
      en: "Lilac haze, soft shapes and an airy typeface.",
    },
    layout: "arch",
    dark: false,
    ornament: "sparkle",
    photoShape: "rounded",
    nameStyle: "serif",
    events: ["wedding", "engagement", "birthday", "kids"],
    fontsHref: fonts(["Alice", cormorant]),
    coverImage: invitationCoverOptions[7],
    moodImage: invitationCoverOptions[19],
    swatch: "from-[#f8f5fd] via-[#d9cdf0] to-[#7a63b8]",
    pageClass: "bg-[#f6f3fb]",
    theme: {
      bg: "#f6f3fb",
      bgImage: "radial-gradient(circle at 85% 15%, rgba(160,140,220,0.3), transparent 35%), radial-gradient(circle at 10% 80%, rgba(200,170,230,0.28), transparent 38%)",
      ink: "#2f2743",
      soft: "#726a88",
      accent: "#7a63b8",
      accent2: "#c9a8e6",
      surface: "rgba(255,255,255,0.72)",
      line: "rgba(122,99,184,0.28)",
      onAccent: "#ffffff",
      fontDisplay: stack.alice,
      fontScript: stack.alice,
      fontBody: stack.cormorant,
    },
  },
  {
    id: "pearl",
    name: { ru: "Жемчуг", uz: "Marvarid", en: "Pearl" },
    lead: {
      ru: "Перламутр, лавровый венок и имена золотой фольгой. Самый торжественный.",
      uz: "Sadaf, lavr gulchambari va oltin zarhal ismlar. Eng tantanali.",
      en: "Mother-of-pearl, a laurel wreath and gold-foil names. The most ceremonial.",
    },
    layout: "wreath",
    dark: false,
    ornament: "wreath",
    photoShape: "circle",
    nameStyle: "italic",
    events: ["wedding", "engagement", "anniversary"],
    fontsHref: fonts([cormorant]),
    coverImage: invitationCoverOptions[12],
    moodImage: invitationCoverOptions[18],
    swatch: "from-[#fdfbf8] via-[#eadfd6] to-[#c9a35f]",
    pageClass: "bg-[#fbf8f4]",
    theme: {
      bg: "#fbf8f4",
      bgImage:
        "radial-gradient(ellipse at 10% 10%, rgba(244,206,214,0.35), transparent 45%), radial-gradient(ellipse at 90% 20%, rgba(214,226,240,0.45), transparent 42%), radial-gradient(ellipse at 50% 100%, rgba(236,222,196,0.5), transparent 50%)",
      ink: "#3a332f",
      soft: "#857a72",
      accent: "#b48a5a",
      accent2: "#e3c99f",
      surface: "rgba(255,255,255,0.78)",
      line: "rgba(180,138,90,0.3)",
      onAccent: "#ffffff",
      fontDisplay: stack.playfair,
      fontScript: stack.cormorant,
      fontBody: stack.cormorant,
    },
  },
  {
    id: "vellum",
    name: { ru: "Веллум", uz: "Vellum", en: "Vellum" },
    lead: {
      ru: "Тихая роскошь: фото-камешек, матовая калька и крупная типографика.",
      uz: "Sokin hashamat: tosh shaklidagi foto, xira kalka va yirik tipografika.",
      en: "Quiet luxury: a pebble photo, frosted vellum and big typography.",
    },
    layout: "vellum",
    dark: false,
    ornament: "line",
    photoShape: "rounded",
    nameStyle: "serif",
    events: "all",
    fontsHref: fonts(["Jost:wght@300;400;500"]),
    coverImage: invitationCoverOptions[9],
    moodImage: invitationCoverOptions[3],
    swatch: "from-[#f4f0e8] via-[#d9d2c3] to-[#7d8b74]",
    pageClass: "bg-[#f3efe7]",
    theme: {
      bg: "#f3efe7",
      bgImage: "radial-gradient(ellipse at 80% 0%, rgba(125,139,116,0.14), transparent 50%), radial-gradient(ellipse at 0% 100%, rgba(214,195,163,0.3), transparent 50%)",
      ink: "#26231f",
      soft: "#7a746a",
      accent: "#6f7f66",
      accent2: "#cdbb9b",
      surface: "rgba(255,255,255,0.55)",
      line: "rgba(38,35,31,0.14)",
      onAccent: "#ffffff",
      fontDisplay: stack.playfair,
      fontScript: stack.playfair,
      fontBody: stack.jost,
    },
  },
  {
    id: "deco",
    name: { ru: "Арт-деко", uz: "Art-deko", en: "Art Deco" },
    lead: {
      ru: "Шампань, чёрная графика и золотые лучи — Гэтсби.",
      uz: "Shampan, qora grafika va oltin nurlar — Getsbi.",
      en: "Champagne, black lines and golden rays — Gatsby.",
    },
    layout: "frame",
    dark: false,
    ornament: "deco",
    photoShape: "oval",
    nameStyle: "caps",
    events: ["wedding", "anniversary", "corporate", "newyear"],
    fontsHref: fonts(["Prata", "Jost:wght@300;400;500"]),
    coverImage: invitationCoverOptions[23],
    moodImage: invitationCoverOptions[1],
    swatch: "from-[#f6efe0] via-[#d8b46a] to-[#1b1a18]",
    pageClass: "bg-[#f4ecda]",
    theme: {
      bg: "#f4ecda",
      bgImage: `url("data:image/svg+xml,${decoRays}"), radial-gradient(ellipse at 50% 0%, rgba(216,180,106,0.28), transparent 55%)`,
      ink: "#1b1a18",
      soft: "#6e6657",
      accent: "#1b1a18",
      accent2: "#c39a46",
      surface: "rgba(255,252,245,0.8)",
      line: "rgba(195,154,70,0.45)",
      onAccent: "#f4ecda",
      fontDisplay: stack.prata,
      fontScript: stack.prata,
      fontBody: stack.jost,
    },
  },
  {
    id: "ikat",
    name: { ru: "Адрас", uz: "Adras", en: "Ikat" },
    lead: {
      ru: "Узбекский икат: индиго, кирпич и горчица на хлопке.",
      uz: "O‘zbek ikati: indigo, g‘isht va xantal rang paxtada.",
      en: "Uzbek ikat: indigo, brick and mustard on cotton.",
    },
    layout: "editorial",
    dark: false,
    ornament: "ikat",
    photoShape: "rounded",
    nameStyle: "serif",
    events: ["wedding", "engagement", "navruz", "anniversary", "other"],
    fontsHref: fonts(["Oranienbaum", "Alice"]),
    coverImage: invitationCoverOptions[16],
    moodImage: invitationCoverOptions[21],
    swatch: "from-[#faf5ea] via-[#d9a63a] to-[#2d3a7a]",
    pageClass: "bg-[#faf5ea]",
    theme: {
      bg: "#faf5ea",
      bgImage: `url("data:image/svg+xml,${ikatPattern}")`,
      ink: "#22264a",
      soft: "#6b6a7a",
      accent: "#2d3a7a",
      accent2: "#b5452f",
      surface: "rgba(255,252,246,0.86)",
      line: "rgba(45,58,122,0.26)",
      onAccent: "#fbf6ea",
      fontDisplay: stack.oranienbaum,
      fontScript: stack.oranienbaum,
      fontBody: stack.alice,
    },
  },
  {
    id: "stars",
    name: { ru: "Звёздная ночь", uz: "Yulduzli tun", en: "Starry Night" },
    lead: {
      ru: "Полночная синева, созвездия и луна. Фото во весь экран.",
      uz: "Yarim tun ko‘ki, yulduz turkumlari va oy. To‘liq ekran foto.",
      en: "Midnight blue, constellations and a moon. A full-screen photo.",
    },
    layout: "fullbleed",
    dark: true,
    ornament: "stars",
    photoShape: "rounded",
    nameStyle: "italic",
    events: ["wedding", "birthday", "newyear", "graduation"],
    fontsHref: fonts([cormorant]),
    coverImage: invitationCoverOptions[4],
    moodImage: invitationCoverOptions[23],
    swatch: "from-[#0b1026] via-[#2a2f6b] to-[#e9d8a6]",
    pageClass: "bg-[#0b1026]",
    theme: {
      bg: "#0b1026",
      bgImage: `url("data:image/svg+xml,${starField}"), radial-gradient(ellipse at 50% 0%, rgba(96,88,170,0.35), transparent 55%)`,
      ink: "#f1ecdf",
      soft: "rgba(241,236,223,0.64)",
      accent: "#e9d8a6",
      accent2: "#8f8bd0",
      surface: "rgba(255,255,255,0.06)",
      line: "rgba(233,216,166,0.3)",
      onAccent: "#0b1026",
      fontDisplay: stack.cormorant,
      fontScript: stack.cormorant,
      fontBody: stack.cormorant,
    },
  },
  {
    id: "velvet",
    name: { ru: "Бордо", uz: "Bordo", en: "Bordeaux" },
    lead: {
      ru: "Винный бархат и розовое золото, рукописные имена.",
      uz: "Sharob rang baxmal va pushti oltin, qo‘lyozma ismlar.",
      en: "Wine velvet and rose gold with handwritten names.",
    },
    layout: "arch",
    dark: true,
    ornament: "gold",
    photoShape: "circle",
    nameStyle: "script",
    events: ["wedding", "anniversary", "birthday", "corporate"],
    fontsHref: fonts([cormorant, "Marck+Script"]),
    coverImage: invitationCoverOptions[15],
    moodImage: invitationCoverOptions[20],
    swatch: "from-[#3a0d16] via-[#6e1a2c] to-[#e2b1a0]",
    pageClass: "bg-[#3a0d16]",
    theme: {
      bg: "#3a0d16",
      bgImage: "radial-gradient(ellipse at 50% 0%, rgba(226,177,160,0.22), transparent 55%), radial-gradient(ellipse at 100% 100%, rgba(110,26,44,0.6), transparent 60%)",
      ink: "#f8ebe6",
      soft: "rgba(248,235,230,0.64)",
      accent: "#e2b1a0",
      accent2: "#b88778",
      surface: "rgba(255,255,255,0.06)",
      line: "rgba(226,177,160,0.32)",
      onAccent: "#3a0d16",
      fontDisplay: stack.cormorant,
      fontScript: stack.marck,
      fontBody: stack.cormorant,
    },
  },
  {
    id: "sky",
    name: { ru: "Небо", uz: "Osmon", en: "Sky" },
    lead: {
      ru: "Пыльно-голубой, облака и воздушный курсив. Овальное фото.",
      uz: "Changli ko‘k, bulutlar va havodor kursiv. Oval foto.",
      en: "Dusty blue, clouds and an airy italic. An oval photo.",
    },
    layout: "arch",
    dark: false,
    ornament: "watercolor",
    photoShape: "oval",
    nameStyle: "italic",
    events: ["wedding", "kids", "birthday", "graduation"],
    fontsHref: fonts(["Alice", cormorant]),
    coverImage: invitationCoverOptions[10],
    moodImage: invitationCoverOptions[2],
    swatch: "from-[#f3f7fb] via-[#c3d5e8] to-[#4f6f96]",
    pageClass: "bg-[#eef3f8]",
    theme: {
      bg: "#eef3f8",
      bgImage: "radial-gradient(circle at 15% 15%, rgba(255,255,255,0.9), transparent 30%), radial-gradient(circle at 85% 30%, rgba(195,213,232,0.8), transparent 36%), radial-gradient(circle at 30% 90%, rgba(255,255,255,0.85), transparent 32%)",
      ink: "#243546",
      soft: "#66788c",
      accent: "#4f6f96",
      accent2: "#a8bdd6",
      surface: "rgba(255,255,255,0.72)",
      line: "rgba(79,111,150,0.28)",
      onAccent: "#ffffff",
      fontDisplay: stack.cormorant,
      fontScript: stack.cormorant,
      fontBody: stack.alice,
    },
  },
  {
    id: "sunset",
    name: { ru: "Закат", uz: "Shom", en: "Sunset" },
    lead: {
      ru: "Коралл, персик и золото — тёплый градиент для праздника.",
      uz: "Marjon, shaftoli va oltin — bayram uchun iliq gradient.",
      en: "Coral, peach and gold — a warm gradient for a celebration.",
    },
    layout: "editorial",
    dark: false,
    ornament: "sun",
    photoShape: "rounded",
    nameStyle: "italic",
    events: ["wedding", "engagement", "birthday", "other"],
    fontsHref: fonts(["Prata", "Jost:wght@300;400;500"]),
    coverImage: invitationCoverOptions[21],
    moodImage: invitationCoverOptions[6],
    swatch: "from-[#fff1e6] via-[#f7a37b] to-[#c2452e]",
    pageClass: "bg-[#fff1e6]",
    theme: {
      bg: "#fff1e6",
      bgImage: "linear-gradient(180deg, rgba(255,241,230,0) 0%, rgba(247,163,123,0.28) 100%), radial-gradient(ellipse at 50% 0%, rgba(255,205,140,0.6), transparent 55%)",
      ink: "#4a2418",
      soft: "#8f6757",
      accent: "#c2452e",
      accent2: "#e8a24a",
      surface: "rgba(255,250,245,0.78)",
      line: "rgba(194,69,46,0.26)",
      onAccent: "#fff6ee",
      fontDisplay: stack.prata,
      fontScript: stack.prata,
      fontBody: stack.jost,
    },
  },
  {
    id: "graphite",
    name: { ru: "Графит", uz: "Grafit", en: "Graphite" },
    lead: {
      ru: "Угольный фон, белый гротеск и крупные заглавные — современно.",
      uz: "Ko‘mir fon, oq grotesk va yirik bosh harflar — zamonaviy.",
      en: "Charcoal, white sans-serif and big capitals — modern.",
    },
    layout: "fullbleed",
    dark: true,
    ornament: "line",
    photoShape: "rounded",
    nameStyle: "caps",
    events: ["corporate", "graduation", "newyear", "birthday"],
    fontsHref: fonts(["Jost:wght@300;400;500;600"]),
    coverImage: invitationCoverOptions[11],
    moodImage: invitationCoverOptions[7],
    swatch: "from-[#1c1c1c] via-[#4a4a4a] to-[#f2f2f2]",
    pageClass: "bg-[#1c1c1c]",
    theme: {
      bg: "#1c1c1c",
      bgImage: "radial-gradient(ellipse at 50% 100%, rgba(255,255,255,0.08), transparent 55%)",
      ink: "#f2f2f2",
      soft: "rgba(242,242,242,0.6)",
      accent: "#f2f2f2",
      accent2: "#8c8c8c",
      surface: "rgba(255,255,255,0.06)",
      line: "rgba(242,242,242,0.22)",
      onAccent: "#1c1c1c",
      fontDisplay: stack.jost,
      fontScript: stack.jost,
      fontBody: stack.jost,
    },
  },
  {
    id: "frost",
    name: { ru: "Зимняя сказка", uz: "Qish ertagi", en: "Winter Tale" },
    lead: {
      ru: "Полночная хвоя, снег и шампанское золото. Для Нового года и зимних вечеров.",
      uz: "Yarim tun archasi, qor va shampan oltini. Yangi yil va qish kechalari uchun.",
      en: "Midnight pine, snow and champagne gold. For New Year and winter evenings.",
    },
    layout: "arch",
    dark: true,
    ornament: "snow",
    photoShape: "rounded",
    nameStyle: "serif",
    events: ["newyear", "corporate", "birthday"],
    fontsHref: fonts([cormorant, "Jost:wght@300;400;500"]),
    coverImage: unsplash("1482517967863-00e15c9b44be"),
    moodImage: unsplash("1543589077-47d81606c1bf"),
    swatch: "from-[#0f2233] via-[#9fc4d8] to-[#d9c48a]",
    pageClass: "bg-[#0f2233]",
    theme: {
      bg: "#0f2233",
      bgImage: `url("data:image/svg+xml,${snowField}"), radial-gradient(ellipse at 50% 0%, rgba(159,196,216,0.28), transparent 55%), radial-gradient(ellipse at 50% 100%, rgba(217,196,138,0.18), transparent 50%)`,
      ink: "#f3f1ea",
      soft: "rgba(243,241,234,0.66)",
      accent: "#d9c48a",
      accent2: "#9fc4d8",
      surface: "rgba(255,255,255,0.07)",
      line: "rgba(217,196,138,0.32)",
      onAccent: "#0f2233",
      fontDisplay: stack.cormorant,
      fontScript: stack.cormorant,
      fontBody: stack.jost,
    },
  },
  {
    id: "garland",
    name: { ru: "Гирлянда", uz: "Girlyanda", en: "Garland" },
    lead: {
      ru: "Тёмная хвоя и тёплые огоньки гирлянды, рукописные имена. Уютный Новый год.",
      uz: "Qoramtir archa va girlyandaning iliq chiroqlari, qo‘lyozma ismlar. Shinam Yangi yil.",
      en: "Deep pine and warm fairy lights with handwritten names. A cosy New Year.",
    },
    layout: "arch",
    dark: true,
    ornament: "garland",
    photoShape: "rounded",
    nameStyle: "script",
    events: ["newyear", "birthday", "corporate"],
    fontsHref: fonts(["Marck+Script", cormorant]),
    coverImage: unsplash("1543589077-47d81606c1bf"),
    moodImage: unsplash("1545048702-79362596cdc9"),
    swatch: "from-[#10251c] via-[#f5c26b] to-[#c0392b]",
    pageClass: "bg-[#10251c]",
    theme: {
      bg: "#10251c",
      bgImage: `url("data:image/svg+xml,${bokehLights}"), radial-gradient(ellipse at 50% 0%, rgba(245,194,107,0.22), transparent 55%)`,
      ink: "#f6efe1",
      soft: "rgba(246,239,225,0.66)",
      accent: "#f5c26b",
      accent2: "#d9654f",
      surface: "rgba(255,255,255,0.07)",
      line: "rgba(245,194,107,0.3)",
      onAccent: "#10251c",
      fontDisplay: stack.cormorant,
      fontScript: stack.marck,
      fontBody: stack.cormorant,
    },
  },
  {
    id: "snowglobe",
    name: { ru: "Снежный шар", uz: "Qor shari", en: "Snow Globe" },
    lead: {
      ru: "Светлый, морозный: белая бумага, иней по углам, зимняя синь. Круглое фото.",
      uz: "Yorug‘ va ayozli: oq qog‘oz, burchaklarda qirov, qishki ko‘k. Dumaloq foto.",
      en: "Light and crisp: white paper, frost in the corners, winter blue. A round photo.",
    },
    layout: "arch",
    dark: false,
    ornament: "frostfern",
    photoShape: "circle",
    nameStyle: "serif",
    events: ["newyear", "kids", "birthday", "corporate"],
    fontsHref: fonts(["Jost:wght@300;400;500"]),
    coverImage: unsplash("1418985991508-e47386d96a71"),
    moodImage: unsplash("1512389142860-9c449e58a543"),
    swatch: "from-[#f4f7fb] via-[#b8c7d6] to-[#3b6ea5]",
    pageClass: "bg-[#f4f7fb]",
    theme: {
      bg: "#f4f7fb",
      bgImage: `url("data:image/svg+xml,${paperSnow}"), radial-gradient(ellipse at 50% 0%, rgba(59,110,165,0.12), transparent 55%), radial-gradient(ellipse at 100% 100%, rgba(184,199,214,0.35), transparent 50%)`,
      ink: "#1d2b3a",
      soft: "#5e6c7b",
      accent: "#3b6ea5",
      accent2: "#8aa6c1",
      surface: "rgba(255,255,255,0.8)",
      line: "rgba(59,110,165,0.24)",
      onAccent: "#ffffff",
      fontDisplay: stack.playfair,
      fontScript: stack.playfair,
      fontBody: stack.jost,
    },
  },
  {
    id: "fireworks",
    name: { ru: "Фейерверк", uz: "Mushakbozlik", en: "Fireworks" },
    lead: {
      ru: "Полночный фиолет, золотые залпы и розовые искры. Фото во весь экран, имена капителью.",
      uz: "Yarim tun binafshasi, oltin otishmalar va pushti uchqunlar. To‘liq ekran foto, bosh harfli ismlar.",
      en: "Midnight violet, gold bursts and rose sparks. A full-screen photo with names in capitals.",
    },
    layout: "fullbleed",
    dark: true,
    ornament: "fireworks",
    photoShape: "rounded",
    nameStyle: "caps",
    events: ["newyear", "birthday", "graduation", "corporate"],
    fontsHref: fonts(["Prata", "Jost:wght@300;400;500"]),
    coverImage: unsplash("1419242902214-272b3f66ee7a"),
    moodImage: unsplash("1545558014-8692077e9b5c"),
    swatch: "from-[#15101f] via-[#e07a9a] to-[#f2c66d]",
    pageClass: "bg-[#15101f]",
    theme: {
      bg: "#15101f",
      bgImage: `url("data:image/svg+xml,${nightSparks}"), radial-gradient(ellipse at 50% 100%, rgba(224,122,154,0.2), transparent 55%)`,
      ink: "#f7efe6",
      soft: "rgba(247,239,230,0.66)",
      accent: "#f2c66d",
      accent2: "#e07a9a",
      surface: "rgba(255,255,255,0.07)",
      line: "rgba(242,198,109,0.3)",
      onAccent: "#15101f",
      fontDisplay: stack.prata,
      fontScript: stack.prata,
      fontBody: stack.jost,
    },
  },
  {
    id: "pine",
    name: { ru: "Хвоя", uz: "Archa", en: "Pine" },
    lead: {
      ru: "Сливочная бумага, еловые ветки и красные ягоды. Спокойный скандинавский Новый год.",
      uz: "Qaymoq rang qog‘oz, archa shoxlari va qizil mevalar. Sokin skandinav Yangi yili.",
      en: "Cream paper, fir branches and red berries. A calm Scandinavian New Year.",
    },
    layout: "editorial",
    dark: false,
    ornament: "pine",
    photoShape: "rounded",
    nameStyle: "italic",
    events: ["newyear", "corporate", "birthday", "other"],
    fontsHref: fonts([cormorant]),
    coverImage: unsplash("1512389142860-9c449e58a543"),
    moodImage: unsplash("1511268011861-691ed210aae8"),
    swatch: "from-[#f7f2e8] via-[#1f4d3a] to-[#b8372f]",
    pageClass: "bg-[#f7f2e8]",
    theme: {
      bg: "#f7f2e8",
      bgImage: "radial-gradient(ellipse at 0% 0%, rgba(31,77,58,0.12), transparent 45%), radial-gradient(ellipse at 100% 100%, rgba(184,55,47,0.1), transparent 45%)",
      ink: "#22302a",
      soft: "#66736c",
      accent: "#1f4d3a",
      accent2: "#b8372f",
      surface: "rgba(255,255,255,0.78)",
      line: "rgba(31,77,58,0.26)",
      onAccent: "#ffffff",
      fontDisplay: stack.cormorant,
      fontScript: stack.cormorant,
      fontBody: stack.cormorant,
    },
  },
  {
    id: "bloom",
    name: { ru: "Цветение", uz: "Gullash", en: "Bloom" },
    lead: {
      ru: "Пудровая роза и розовое золото: лепестки медленно падают, имена переливаются. Фото в арке.",
      uz: "Upa rang atirgul va pushti oltin: gul barglari sekin tushadi, ismlar tovlanadi. Ark shaklidagi foto.",
      en: "Powder rose and rose gold: petals drift down, the names shimmer. An arched photo.",
    },
    layout: "arch",
    dark: false,
    ornament: "petals",
    photoShape: "arch",
    nameStyle: "script",
    events: ["wedding", "engagement", "anniversary", "birthday"],
    fontsHref: fonts(["Great+Vibes", cormorant]),
    coverImage: unsplash("1519741497674-611481863552"),
    moodImage: unsplash("1522673607200-164d1b6ce486"),
    swatch: "from-[#fdf3f1] via-[#e8b4b8] to-[#b76e79]",
    pageClass: "bg-[#fdf3f1]",
    theme: {
      bg: "#fdf3f1",
      bgImage: "radial-gradient(ellipse at 50% 0%, rgba(232,180,184,0.4), transparent 55%), radial-gradient(ellipse at 0% 100%, rgba(183,110,121,0.14), transparent 50%)",
      ink: "#3d2a2e",
      soft: "#8a6b70",
      accent: "#b76e79",
      accent2: "#e8b4b8",
      surface: "rgba(255,255,255,0.78)",
      line: "rgba(183,110,121,0.28)",
      onAccent: "#ffffff",
      fontDisplay: stack.cormorant,
      fontScript: "'Great Vibes', cursive",
      fontBody: stack.cormorant,
    },
  },
  {
    id: "navruz",
    name: { ru: "Навруз", uz: "Navro‘z", en: "Navruz" },
    lead: {
      ru: "Весна, сюзане и гранатовый с зелёным. Для Навруза и семейных праздников.",
      uz: "Bahor, so‘zana va anor rangi bilan yashil. Navro‘z va oilaviy bayramlar uchun.",
      en: "Spring, suzani embroidery, pomegranate red with green. For Navruz and family celebrations.",
    },
    layout: "arch",
    dark: false,
    ornament: "suzani",
    photoShape: "oval",
    nameStyle: "serif",
    events: ["navruz", "kids", "other", "engagement"],
    fontsHref: fonts(["Oranienbaum", "Alice"]),
    coverImage: unsplash("1462275646964-a0e3386b89fa"),
    moodImage: unsplash("1490750967868-88aa4486c946"),
    swatch: "from-[#fbf5ea] via-[#e8a9a0] to-[#4f7f52]",
    pageClass: "bg-[#fbf5ea]",
    theme: {
      bg: "#fbf5ea",
      bgImage: `url("data:image/svg+xml,${suzaniVine}"), radial-gradient(ellipse at 0% 0%, rgba(185,55,47,0.1), transparent 45%), radial-gradient(ellipse at 100% 100%, rgba(79,127,82,0.14), transparent 50%)`,
      ink: "#3a2a24",
      soft: "#7d6a60",
      accent: "#b9372f",
      accent2: "#4f7f52",
      surface: "rgba(255,255,255,0.76)",
      line: "rgba(185,55,47,0.26)",
      onAccent: "#ffffff",
      fontDisplay: stack.oranienbaum,
      fontScript: stack.oranienbaum,
      fontBody: stack.alice,
    },
  },
  {
    id: "nikoh",
    name: { ru: "Никах", uz: "Nikoh", en: "Nikoh" },
    lead: {
      ru: "Пергамент и золотой ковёр — бисмилла, аят и имена.",
      uz: "Qog‘oz va oltin gilam — bismillah, oyat va ismlar.",
      en: "Parchment and a gold carpet — bismillah, a verse, and the names.",
    },
    layout: "nikoh",
    dark: false,
    ornament: "line",
    photoShape: "rounded",
    nameStyle: "script",
    events: ["wedding"],
    fontsHref: "",
    coverImage: invitationCoverOptions[8],
    moodImage: invitationCoverOptions[14],
    swatch: "from-[#f5ead0] via-[#e7d3a4] to-[#7a1f2b]",
    pageClass: "bg-[#f5ead0]",
    theme: {
      bg: "#f5ead0",
      ink: "#2a1a0e",
      soft: "#7a6a52",
      accent: "#8a6a32",
      accent2: "#c6a15a",
      surface: "#fbf6ea",
      line: "#e4d3ae",
      onAccent: "#fbf6ea",
      fontDisplay: stack.cormorant,
      fontScript: stack.cormorant,
      fontBody: stack.cormorant,
    },
  },
]);

/** Older template ids still stored in the database map onto the closest new design. */
const legacyTemplateIds: Record<string, InvitationTemplateId> = {
  silk: "botanica",
  garden: "botanica",
  night: "noir",
  ember: "terracotta",
  linen: "marble",
  folio: "marble",
  ticket: "navy",
  seal: "emerald",
};

export function normalizeInvitationTemplateId(value: string | null | undefined): InvitationTemplateId | null {
  if (!value) return null;
  if (invitationTemplates.some((item) => item.id === value)) return value as InvitationTemplateId;
  return legacyTemplateIds[value] ?? null;
}

export function getInvitationTemplate(id: Invitation["template"] | string | undefined) {
  const normalized = normalizeInvitationTemplateId(id);
  return invitationTemplates.find((item) => item.id === normalized) ?? invitationTemplates[0];
}

/** True when a style was made for the occasion or is universal. */
export function templateFitsEvent(template: InvitationTemplate, eventType: InvitationEventType) {
  return template.events === "all" || template.events.includes(eventType);
}

/**
 * Styles to offer for an occasion: the ones designed for it first, then the universal ones.
 * `catalog` is the admin-adjusted list (see `applyInvitationTemplateSettings`); the built-in one by default.
 */
export function templatesForEvent(eventType: InvitationEventType, catalog: InvitationTemplate[] = invitationTemplates) {
  const tailored = catalog
    .filter((item) => item.events !== "all" && item.events.includes(eventType))
    // Styles made first and foremost for this occasion (their first listed event) lead the list.
    .sort((a, b) => Number(b.events[0] === eventType) - Number(a.events[0] === eventType));
  const universal = catalog.filter((item) => item.events === "all");
  return { tailored, universal };
}

/** What the admin can change about a style; everything else (the design) stays in code. */
export type InvitationTemplateSettings = {
  id: string;
  name: Record<Locale, string>;
  lead: Record<Locale, string>;
  events: "all" | InvitationEventType[];
  sort_order: number;
};

/**
 * The catalogue as the admin arranged it: hidden styles dropped, names/descriptions/occasions
 * overridden, admin order applied. Styles the API does not know keep their built-in values at the end.
 */
export function applyInvitationTemplateSettings(settings: InvitationTemplateSettings[] | null | undefined): InvitationTemplate[] {
  if (!settings || settings.length === 0) return invitationTemplates;
  const byId = new Map(settings.map((item) => [item.id, item]));
  const known = invitationTemplates
    .filter((item) => byId.has(item.id))
    .map((item) => {
      const s = byId.get(item.id)!;
      return { ...item, name: { ...item.name, ...s.name }, lead: { ...item.lead, ...s.lead }, events: s.events };
    })
    .sort((a, b) => byId.get(a.id)!.sort_order - byId.get(b.id)!.sort_order);
  return known;
}

export function isDarkInvitationTemplate(id: Invitation["template"] | string | undefined) {
  return getInvitationTemplate(id).dark;
}

/** Shape and proportions of the cover photo as the template shows it — the crop editor mirrors these. */
export function invitationPhotoFrame(template: InvitationTemplate): { aspect: number; shapeClass: string } {
  if (template.layout === "fullbleed") return { aspect: 9 / 16, shapeClass: "rounded-none" };
  if (template.layout === "wreath") return { aspect: 1, shapeClass: "rounded-full" };
  if (template.layout === "vellum") return { aspect: 4 / 5, shapeClass: "inv-pebble" };
  if (template.layout === "editorial" || template.layout === "nikoh") return { aspect: 4 / 5, shapeClass: "rounded-none" };
  switch (template.photoShape) {
    case "arch":
      return { aspect: 3 / 4, shapeClass: "rounded-t-full rounded-b-[1.4rem]" };
    case "circle":
      return { aspect: 1, shapeClass: "rounded-full" };
    case "oval":
      return { aspect: 3 / 4, shapeClass: "rounded-full" };
    default:
      return { aspect: 4 / 5, shapeClass: "rounded-[2rem]" };
  }
}

/** CSS custom properties for a template, applied on the story root. */
export function invitationThemeStyle(template: InvitationTemplate): CSSProperties {
  const t = template.theme;
  return {
    "--inv-bg": t.bg,
    "--inv-bg-image": t.bgImage ?? "none",
    "--inv-ink": t.ink,
    "--inv-soft": t.soft,
    "--inv-accent": t.accent,
    "--inv-accent-2": t.accent2,
    "--inv-surface": t.surface,
    "--inv-line": t.line,
    "--inv-on-accent": t.onAccent,
    "--inv-font-display": t.fontDisplay,
    "--inv-font-script": t.fontScript,
    "--inv-font-body": t.fontBody,
  } as CSSProperties;
}
