import type { MetadataRoute } from "next";
import { locales } from "@/shared/i18n/config";
import { SITE_URL } from "@/shared/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const privatePaths = locales.flatMap((locale) => [
    `/${locale}/dashboard`,
    `/${locale}/admin`,
    `/${locale}/vendor`,
    `/${locale}/auth`,
    `/${locale}/catalog`,
  ]);

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        ...privatePaths,
        "/*/booking",
        "/wp-admin",
        "/wp-content",
        "/wp-includes",
        "/xmlrpc.php",
        "/cgi-bin",
        "/*?p=*",
        "/*&p=*",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
