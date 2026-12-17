import type { Metadata } from "next";
import "./globals.css";
import { SITE_NAME, SITE_URL } from "@/shared/lib/seo";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} — площадка для идеального события`,
    template: `%s - ${SITE_NAME}`,
  },
  description: "Каталог услуг, конструктор свадьбы, бюджет, гости и приглашения в Узбекистане.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48" },
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
    shortcut: "/favicon.ico",
  },
  applicationName: SITE_NAME,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return children;
}
