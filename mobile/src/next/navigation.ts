import { useMemo } from "react";
import { navigate, refresh, usePath, useSearch } from "../router";

const router = {
  push: (to: string) => navigate(to),
  replace: (to: string) => navigate(to, true),
  back: () => window.history.back(),
  forward: () => window.history.forward(),
  refresh,
  prefetch: () => undefined,
};

export const useRouter = () => router;
export const usePathname = usePath;
export function useSearchParams() {
  const search = useSearch();
  return useMemo(() => new URLSearchParams(search), [search]);
}
export function notFound(): never {
  throw new Error("not found");
}
export function redirect(to: string): never {
  navigate(to, true);
  throw new Error("redirect");
}
