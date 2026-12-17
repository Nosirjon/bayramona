import { redirect } from "next/navigation";
import { isLocale } from "@/shared/i18n/config";

export default async function CatalogRedirect({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) redirect("/ru/services");
  const { category, q } = await searchParams;
  const query = new URLSearchParams();
  if (category) query.set("category", category);
  if (q) query.set("q", q);
  const suffix = query.toString();
  redirect(`/${locale}/services${suffix ? `?${suffix}` : ""}`);
}
