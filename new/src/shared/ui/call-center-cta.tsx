import { Phone } from "lucide-react";
import { CALL_CENTER } from "@/shared/lib/site-contact";
import { cn } from "@/shared/lib/cn";

export function CallCenterCta({
  label,
  variant = "menu",
  className,
}: {
  label: string;
  variant?: "menu" | "footer" | "page";
  className?: string;
}) {
  const styles = {
    menu: "bg-paper ring-line hover:bg-white",
    footer: "bg-white/5 ring-white/10 hover:bg-white/10",
    page: "bg-paper ring-line hover:bg-white",
  } as const;

  const iconStyles = {
    menu: "bg-white text-brand ring-1 ring-line",
    footer: "bg-champagne/20 text-champagne",
    page: "bg-ink text-white",
  } as const;

  const titleStyles = {
    menu: "text-ink-soft",
    footer: "text-white/50",
    page: "text-ink-soft",
  } as const;

  const phoneStyles = {
    menu: "text-ink",
    footer: "text-white",
    page: "text-ink",
  } as const;

  return (
    <a
      href={`tel:${CALL_CENTER.tel}`}
      className={cn(
        "flex min-h-14 items-center gap-3 rounded-2xl px-4 py-3 ring-1 transition active:scale-[0.99]",
        styles[variant],
        className,
      )}
    >
      <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full", iconStyles[variant])}>
        <Phone className="h-4 w-4" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className={cn("block text-xs tracking-wide", titleStyles[variant])}>{label}</span>
        <span className={cn("block text-sm font-medium tabular-nums tracking-tight", phoneStyles[variant])}>
          {CALL_CENTER.display}
        </span>
      </span>
    </a>
  );
}
