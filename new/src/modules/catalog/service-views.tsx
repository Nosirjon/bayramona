"use client";

import { useEffect, useState } from "react";
import { recordServiceView } from "@/modules/catalog/catalog.api";
import { formatCount } from "@/shared/lib/format";

export function ServiceViews({
  slug,
  locale,
  initial,
  one,
  few,
  many,
}: {
  slug: string;
  locale: string;
  initial: number;
  one: string;
  few: string;
  many: string;
}) {
  const [count, setCount] = useState(initial);

  useEffect(() => {
    let cancelled = false;
    recordServiceView(slug).then((next) => {
      if (!cancelled && typeof next === "number") {
        setCount(next);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  return <span>{formatCount(count, locale, one, few, many)}</span>;
}
