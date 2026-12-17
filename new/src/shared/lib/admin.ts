import type { Role } from "@/domain/types";
import { isLocale } from "@/shared/i18n/config";
import { localizedPath } from "@/shared/lib/paths";

export function adminOrigin() {
  return (process.env.NEXT_PUBLIC_ADMIN_URL ?? "http://127.0.0.1:8000").replace(/\/$/, "");
}

export function adminHome(locale: string) {
  const loc = isLocale(locale) ? locale : "ru";
  return `${adminOrigin()}/${loc}`;
}

export function cabinetHref(locale: string, role?: Role | null) {
  if (role === "admin") return adminHome(locale);
  if (role === "vendor") return localizedPath(locale, "/vendor/orders");
  return localizedPath(locale, "/dashboard");
}

export function goToCabinet(locale: string, role: Role, navigate: (path: string) => void) {
  if (role === "admin") {
    window.location.assign(adminHome(locale));
    return;
  }
  navigate(cabinetHref(locale, role));
}
