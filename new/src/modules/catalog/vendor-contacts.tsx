"use client";

import { useState } from "react";
import { Eye, Phone } from "lucide-react";
import type { Vendor } from "@/domain/types";
import { maskPhone, socialHref } from "@/shared/lib/format";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/primitives";

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="12" cy="12" r="3.6" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" />
    </svg>
  );
}

function TelegramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden>
      <path
        d="M20.4 4.6 3.8 11.1c-1.1.4-1 1.3-.2 1.6l4.3 1.3 1.6 5.1c.2.6.1.8.8.8.4 0 .6-.2.8-.4l2.3-2.2 4.4 3.3c.8.5 1.4.2 1.6-.7l2.8-13.5c.3-1.2-.4-1.8-1.8-1.4Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="m8.1 13.7 9.8-6.2-6.2 8.3" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

export function VendorContacts({
  vendor,
  showPhoneLabel,
  instagramLabel,
  telegramLabel,
}: {
  vendor: Vendor;
  showPhoneLabel: string;
  instagramLabel: string;
  telegramLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const socials = [
    vendor.instagram
      ? { href: socialHref("instagram", vendor.instagram), label: instagramLabel, icon: InstagramIcon }
      : null,
    vendor.telegram
      ? { href: socialHref("telegram", vendor.telegram), label: telegramLabel, icon: TelegramIcon }
      : null,
  ].filter(Boolean) as { href: string; label: string; icon: typeof InstagramIcon }[];

  return (
    <div className="flex flex-col gap-3">
      {open ? (
        <Button href={`tel:${vendor.phone}`} variant="line" className="w-full whitespace-nowrap">
          <Phone className="h-4 w-4 shrink-0" />
          <span className="tabular-nums tracking-wide">{vendor.phone}</span>
        </Button>
      ) : (
        <Button
          type="button"
          variant="line"
          className="w-full gap-1 whitespace-nowrap px-2.5 py-2.5 text-[11px] leading-none sm:px-3 sm:text-xs"
          onClick={() => setOpen(true)}
        >
          <Eye className="h-3.5 w-3.5 shrink-0" />
          <span className="tabular-nums">{maskPhone(vendor.phone)}</span>
          <span className="text-ink-soft">{showPhoneLabel}</span>
        </Button>
      )}
      {socials.length > 0 ? (
        <div className="flex gap-2">
          {socials.map((item) => (
            <a
              key={item.label}
              href={item.href}
              target="_blank"
              rel="noreferrer"
              className={cn(
                "inline-flex flex-1 items-center justify-center gap-2 rounded-full border border-line bg-white/80 px-4 py-3 text-sm text-ink transition",
                "hover:border-brand/35 hover:bg-brand-soft",
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </a>
          ))}
        </div>
      ) : null}
    </div>
  );
}
