"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/shared/lib/cn";

export function ServicePanel({
  id,
  title,
  extra,
  children,
}: {
  id?: string;
  title: string;
  extra?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24 rounded-[1.6rem] bg-white/85 p-5 ring-1 ring-white/80">
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-display text-2xl leading-tight">{title}</h2>
        {extra}
      </div>
      {children}
    </section>
  );
}

export function FoldToggle({
  open,
  moreLabel,
  lessLabel,
  onClick,
}: {
  open: boolean;
  moreLabel: string;
  lessLabel: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex shrink-0 items-center gap-1 text-sm text-ink-soft transition hover:text-ink"
      aria-expanded={open}
    >
      {open ? lessLabel : moreLabel}
      <ChevronDown className={cn("h-4 w-4 transition", open && "rotate-180")} />
    </button>
  );
}

export function ServiceAbout({
  title,
  description,
  detailsTitle,
  details,
  moreLabel,
  lessLabel,
}: {
  title: string;
  description: string;
  detailsTitle: string;
  details?: string;
  moreLabel: string;
  lessLabel: string;
}) {
  const long = description.length > 180 || Boolean(details);
  const [open, setOpen] = useState(false);

  return (
    <ServicePanel
      title={title}
      extra={long ? <FoldToggle open={open} moreLabel={moreLabel} lessLabel={lessLabel} onClick={() => setOpen((value) => !value)} /> : null}
    >
      <p className={cn("mt-3 text-sm leading-6 text-ink-soft", !open && long && "line-clamp-2")}>{description}</p>
      {open && details ? (
        <div className="mt-4 border-t border-line/70 pt-4">
          <h3 className="text-sm font-medium text-ink">{detailsTitle}</h3>
          <p className="mt-2 whitespace-pre-line text-sm leading-6 text-ink-soft">{details}</p>
        </div>
      ) : null}
    </ServicePanel>
  );
}
