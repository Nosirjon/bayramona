"use client";

import { useEffect, useState } from "react";

export function StatCounter({ value }: { value: number }) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    let frame = 0;
    let start: number | null = null;
    const duration = 1250;
    const timeout = window.setTimeout(() => {
      const tick = (now: number) => {
        if (start == null) start = now;
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - (1 - progress) ** 3;
        setCurrent(Math.round(eased * value));
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    }, 300);

    return () => {
      window.clearTimeout(timeout);
      cancelAnimationFrame(frame);
    };
  }, [value]);

  return <>{current}</>;
}
