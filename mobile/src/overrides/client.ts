import { apiFetch as siteFetch } from "../../../new/src/shared/api/client";
import { platform } from "../native";

export { API_BASE } from "../../../new/src/shared/api/client";
export type { ApiError, ApiResult } from "../../../new/src/shared/api/client";

/** What went wrong with the connection in the last request, if anything: the sign-in functions only say "no". */
export let connectionError = "";

/** The site signs in as "web"; the app tells the server which phone it runs on. */
export const apiFetch: typeof siteFetch = async (path, options = {}) => {
  let { body } = options;
  if (platform !== "web" && typeof body === "string" && path.startsWith("/auth/")) {
    body = body.replace('"platform":"web"', `"platform":"${platform}"`);
  }
  // A weak mobile connection must end in an error, not in a button that waits forever.
  const signal = options.signal ?? AbortSignal.timeout(body instanceof FormData ? 300_000 : 30_000);
  const result = await siteFetch<never>(path, { ...options, body, signal, headers: { "X-Client": platform, ...options.headers } });
  connectionError = !result.ok && (result.status === 0 || result.status >= 500) ? result.error.message : "";
  return result;
};
