import type { Role, User } from "@/domain/types";
import {
  loginRequest,
  logoutRequest,
  mapApiUser,
  meRequest,
  registerSmsRequest,
  sendSmsRequest,
  verifySmsRequest,
} from "@/modules/auth/auth.api";
import { isValidPhone } from "@/modules/auth/phone";

const KEY = "bayramona.session";

type StoredSession = {
  user: User;
  token: string | null;
};

function saveSession(user: User, token: string | null = null) {
  const stored: StoredSession = { user, token };
  localStorage.setItem(KEY, JSON.stringify(stored));
  return user;
}

function readStored(): StoredSession | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as StoredSession & User;
    if (parsed?.user?.name && parsed.user.role) {
      return { user: parsed.user, token: parsed.token ?? null };
    }
    if ("name" in parsed && "role" in parsed && parsed.name) {
      return { user: parsed as User, token: null };
    }
  } catch {
    return null;
  }
  return null;
}

export function getSession(): User | null {
  return readStored()?.user ?? null;
}

export function getToken(): string | null {
  return readStored()?.token ?? null;
}

export async function login(identifier: string, password: string, locale = "ru") {
  const result = await loginRequest(identifier, password, locale);
  if (!result.ok) return null;
  return saveSession(mapApiUser(result.data.user), result.data.token);
}

export async function sendSmsCode(phone: string, locale = "ru") {
  if (!isValidPhone(phone)) return { ok: false as const, message: "phone" as const };
  const result = await sendSmsRequest(phone, locale);
  if (!result.ok) return { ok: false as const, message: "phone" as const };
  return { ok: true as const, phone: result.data.phone };
}

export async function verifySms(phone: string, code: string, locale = "ru") {
  const result = await verifySmsRequest(phone, code, locale);
  if (!result.ok) return { ok: false as const };
  if (result.data.need_profile) {
    return { ok: true as const, needProfile: true as const, user: null, phone: result.data.phone };
  }
  if (!result.data.user || !result.data.token) return { ok: false as const };
  return {
    ok: true as const,
    needProfile: false as const,
    user: saveSession(mapApiUser(result.data.user), result.data.token),
    phone: result.data.phone,
  };
}

export async function register(
  input: { name: string; email: string; phone: string; role: Role; code?: string },
  locale = "ru",
) {
  if (!input.name.trim()) return { error: "name" as const, user: null };
  if (!isValidPhone(input.phone)) return { error: "invalid" as const, user: null };
  if (!input.code) return { error: "code" as const, user: null };

  const result = await registerSmsRequest(
    {
      phone: input.phone,
      code: input.code,
      name: input.name.trim(),
      email: input.email,
      role: input.role,
    },
    locale,
  );
  if (!result.ok) {
    if (result.error.code === "phone_taken") return { error: "phone" as const, user: null };
    if (result.error.code === "email_taken") return { error: "email" as const, user: null };
    if (result.error.code === "invalid_code") return { error: "code" as const, user: null };
    return { error: "invalid" as const, user: null };
  }
  return { error: null, user: saveSession(mapApiUser(result.data.user), result.data.token) };
}

export async function restoreSession() {
  const stored = readStored();
  if (!stored) return { user: null, token: null };
  if (!stored.token) {
    localStorage.removeItem(KEY);
    return { user: null, token: null };
  }
  try {
    const result = await meRequest(stored.token);
    if (result.ok) {
      const user = mapApiUser(result.data.user);
      saveSession(user, stored.token);
      return { user, token: stored.token };
    }
    if (result.status === 401) {
      localStorage.removeItem(KEY);
      return { user: null, token: null };
    }
  } catch {
    return stored;
  }
  return stored;
}

export function logout() {
  const token = getToken();
  localStorage.removeItem(KEY);
  if (token) {
    void logoutRequest(token);
  }
}

export function listUsers(): User[] {
  return [];
}
