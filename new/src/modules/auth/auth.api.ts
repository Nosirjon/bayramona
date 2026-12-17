import { apiFetch } from "@/shared/api/client";
import type { Role, User } from "@/domain/types";

export type ApiUser = {
  id: number | string;
  name: string;
  email?: string;
  phone?: string;
  role: Role;
  provider?: string;
  vendor_id?: string | null;
  is_active?: boolean;
};

export function mapApiUser(item: ApiUser): User {
  return {
    id: String(item.id),
    name: item.name,
    email: item.email ?? "",
    phone: item.phone ?? "",
    role: item.role,
    provider: (item.provider as User["provider"]) || "email",
    vendorId: item.vendor_id || undefined,
    isActive: item.is_active !== false,
  };
}

type TokenPayload = {
  user: ApiUser;
  token: string;
  token_type?: string;
  expires_at?: string;
};

export async function loginRequest(identifier: string, password: string, locale: string) {
  return apiFetch<TokenPayload>("/auth/login", {
    method: "POST",
    locale,
    body: JSON.stringify({ identifier, password, platform: "web", locale }),
  });
}

export async function sendSmsRequest(phone: string, locale: string) {
  return apiFetch<{ phone: string; ttl: number }>("/auth/sms/send", {
    method: "POST",
    locale,
    body: JSON.stringify({ phone }),
  });
}

export async function verifySmsRequest(phone: string, code: string, locale: string) {
  return apiFetch<{
    need_profile: boolean;
    user: ApiUser | null;
    token: string | null;
    phone: string;
  }>("/auth/sms/verify", {
    method: "POST",
    locale,
    body: JSON.stringify({ phone, code, platform: "web", locale }),
  });
}

export async function registerSmsRequest(
  input: { phone: string; code: string; name: string; email: string; role: Role },
  locale: string,
) {
  return apiFetch<TokenPayload>("/auth/sms/register", {
    method: "POST",
    locale,
    body: JSON.stringify({
      phone: input.phone,
      code: input.code,
      name: input.name,
      email: input.email.trim() || null,
      role: input.role,
      platform: "web",
      locale,
    }),
  });
}

export async function meRequest(token: string) {
  return apiFetch<{ user: ApiUser }>("/auth/me", { token });
}

export async function deleteAccountRequest(token: string, locale: string) {
  return apiFetch<{ deleted: boolean }>("/auth/me", { method: "DELETE", token, locale, body: JSON.stringify({ confirm: true }) });
}

export async function logoutRequest(token: string) {
  return apiFetch<null>("/auth/logout", { method: "POST", token });
}
