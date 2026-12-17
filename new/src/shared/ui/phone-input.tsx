"use client";

import { useRef } from "react";
import { formatLocalPhone, maskPhoneInput } from "@/modules/auth/phone";
import { cn } from "@/shared/lib/cn";

export function PhoneInput({
  value,
  onChange,
  className,
  required,
  readOnly,
  autoFocus,
}: {
  value: string;
  onChange?: (value: string) => void;
  className?: string;
  required?: boolean;
  readOnly?: boolean;
  autoFocus?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const local = formatLocalPhone(value);

  return (
    <div
      className={cn(
        "flex items-center gap-2 placeholder:text-ink-soft/70 focus-within:border-brand/40 focus-within:ring-2 focus-within:ring-brand/15",
        className,
      )}
      onClick={() => {
        if (!readOnly) inputRef.current?.focus();
      }}
    >
      <span className="shrink-0 select-none tabular-nums">+998</span>
      <input
        ref={inputRef}
        type="tel"
        inputMode="numeric"
        autoComplete="tel"
        autoFocus={autoFocus}
        required={required}
        readOnly={readOnly}
        value={local}
        maxLength={12}
        placeholder="90 000 00 00"
        pattern={readOnly ? undefined : "\\d{2} \\d{3} \\d{2} \\d{2}"}
        title="90 000 00 00"
        className="min-w-0 flex-1 bg-transparent outline-none ring-0 focus:outline-none focus:ring-0 focus-visible:outline-none"
        onChange={(event) => {
          if (readOnly || !onChange) return;
          onChange(maskPhoneInput(event.target.value));
        }}
        onKeyDown={(event) => {
          if (readOnly) return;
          if (event.metaKey || event.ctrlKey || event.altKey) return;
          if (["Backspace", "Delete", "Tab", "ArrowLeft", "ArrowRight", "Home", "End", "Enter"].includes(event.key)) {
            return;
          }
          if (!/^\d$/.test(event.key)) event.preventDefault();
        }}
      />
    </div>
  );
}