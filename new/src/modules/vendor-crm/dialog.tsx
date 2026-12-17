"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";

/** Cabinet dialog: centred on a computer, a bottom sheet on a phone. */
export function CrmDialog({
  title,
  closeLabel,
  onClose,
  children,
}: {
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && close.current();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center overflow-y-auto bg-black/45 sm:items-start sm:px-4 sm:py-10"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:max-h-none sm:max-w-[520px] sm:rounded-3xl"
      >
        <header className="mb-3 flex items-start justify-between gap-3">
          <h2 className="min-w-0 text-xl font-bold leading-snug text-ink">{title}</h2>
          <button type="button" onClick={onClose} aria-label={closeLabel} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f3ebe3] text-ink">
            <X className="h-4 w-4" aria-hidden />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}
