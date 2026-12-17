"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import type { Locale } from "@/shared/i18n/config";
import { localizedPath } from "@/shared/lib/paths";

export function HeroSearch({
  locale,
  placeholder,
  action,
}: {
  locale: Locale;
  placeholder: string;
  action: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  return (
    <form
      className="mx-auto flex w-full max-w-2xl items-center gap-2 rounded-full bg-white/95 p-1.5 shadow-[0_20px_50px_-24px_rgba(28,22,20,0.55)] ring-1 ring-white/70 backdrop-blur"
      onSubmit={(event) => {
        event.preventDefault();
        const next = query.trim() ? `/services?q=${encodeURIComponent(query.trim())}` : "/services";
        router.push(localizedPath(locale, next));
      }}
    >
      <label className="relative min-w-0 flex-1">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={placeholder}
          className="w-full rounded-full bg-transparent py-3 pl-11 pr-4 text-sm text-ink outline-none placeholder:text-ink-soft"
        />
      </label>
      <button type="submit" className="chip-on shrink-0 rounded-full px-5 py-3 text-sm">
        {action}
      </button>
    </form>
  );
}
