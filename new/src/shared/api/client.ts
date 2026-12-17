import { uzText } from "@/shared/i18n/uzbek";

export const API_BASE = (process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000/api/v1").replace(/\/$/, "");

export type ApiError = {
  code: string;
  message: string;
  fields?: Record<string, string[]>;
};

export type ApiResult<T> =
  | { ok: true; data: T; status: number }
  | { ok: false; error: ApiError; status: number };

/* Messages for replies that carry no JSON error of ours: the server is down, nginx
 * rejected the body (413), or the page locale is unknown. Keyed by UI locale. */
const FALLBACK = {
  ru: { network: "Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.", tooLarge: "Файл слишком большой для загрузки.", server: "Ошибка на сервере. Попробуйте ещё раз через минуту.", http: "Запрос не удался. Попробуйте ещё раз." },
  uz: { network: "Server bilan aloqa yo‘q. Internetni tekshirib, yana urinib ko‘ring.", tooLarge: "Fayl yuklash uchun juda katta.", server: "Serverda xatolik. Bir daqiqadan so‘ng yana urinib ko‘ring.", http: "So‘rov bajarilmadi. Yana urinib ko‘ring." },
  en: { network: "Can't reach the server. Check your connection and try again.", tooLarge: "The file is too large to upload.", server: "Server error. Please try again in a minute.", http: "Request failed. Please try again." },
} as const;

/** The language of the request: the caller's, else the one of the open page. */
function localeOf(locale?: string) {
  const code = locale || (typeof window !== "undefined" ? window.location.pathname.split("/")[1] : "");
  return code in FALLBACK ? (code as keyof typeof FALLBACK) : undefined;
}

function fallbackMessage(kind: keyof (typeof FALLBACK)["ru"], locale?: string) {
  const key = localeOf(locale);
  const text = FALLBACK[key ?? "ru"][kind];
  return key === "uz" ? uzText(text) : text;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { token?: string | null; locale?: string } = {},
): Promise<ApiResult<T>> {
  const { token, locale: asked, headers, ...rest } = options;
  const locale = localeOf(asked);
  const isFormData = typeof FormData !== "undefined" && rest.body instanceof FormData;

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path.startsWith("/") ? path : `/${path}`}`, {
      ...rest,
      headers: {
        Accept: "application/json",
        ...(rest.body && !isFormData ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(locale ? { "X-Locale": locale } : {}),
        "X-Client": "web",
        ...headers,
      },
    });
  } catch {
    return { ok: false, error: { code: "network", message: fallbackMessage("network", locale) }, status: 0 };
  }

  const json = (await response.json().catch(() => null)) as
    | { ok?: boolean; data?: T; error?: ApiError }
    | null;

  if (json?.ok) {
    return { ok: true, data: json.data as T, status: response.status };
  }

  return {
    ok: false,
    error:
      (json?.error && locale === "uz" ? uzText(json.error) : json?.error) ??
      (response.status === 413
        ? { code: "too_large", message: fallbackMessage("tooLarge", locale) }
        : response.status >= 500
          ? { code: "server", message: fallbackMessage("server", locale) }
          : { code: "http", message: fallbackMessage("http", locale) }),
    status: response.status,
  };
}
