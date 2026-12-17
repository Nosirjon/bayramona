import Link from "next/link";
import { cn } from "@/shared/lib/cn";

type ButtonProps = {
  href?: string;
  children: React.ReactNode;
  variant?: "primary" | "ghost" | "dark" | "line" | "light";
  className?: string;
  type?: "button" | "submit";
  onClick?: () => void;
  disabled?: boolean;
};

export function Button({ href, children, variant = "primary", className, type = "button", onClick, disabled }: ButtonProps) {
  const styles = cn(
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 py-3 text-sm tracking-wide transition",
    variant === "primary" && "bg-brand-grad text-white shadow-glow hover:brightness-105",
    variant === "light" && "bg-white text-ink hover:bg-champagne",
    variant === "ghost" && "bg-white/10 text-white ring-1 ring-white/25 hover:bg-white/20",
    variant === "dark" && "bg-brand-grad text-white shadow-glow hover:brightness-105",
    variant === "line" && "border border-line bg-white/80 text-ink hover:border-brand/35 hover:bg-brand-soft",
    disabled && "pointer-events-none opacity-45",
    className,
  );

  if (href) {
    return (
      <Link href={href} className={styles} onClick={onClick}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} onClick={onClick} className={styles} disabled={disabled}>
      {children}
    </button>
  );
}

export function Container({
  children,
  className,
  fluid = false,
}: {
  children: React.ReactNode;
  className?: string;
  fluid?: boolean;
}) {
  return (
    <div
      className={cn(
        "mx-auto w-full px-4 sm:px-6",
        // Cap both shells so ultrawide screens stay centered; fluid is slightly wider for catalog/header.
        fluid ? "max-w-7xl lg:px-8 xl:px-10 2xl:px-12" : "max-w-6xl lg:px-8",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  lead,
  align = "center",
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  align?: "center" | "left";
}) {
  const centered = align === "center";
  return (
    <div className={cn(centered ? "mx-auto max-w-2xl text-center" : "max-w-2xl text-left")}>
      {eyebrow ? <p className="text-xs uppercase tracking-[0.28em] text-gold">{eyebrow}</p> : null}
      <h2 className={cn("font-display text-ink", centered ? "mt-3 text-4xl sm:text-5xl" : "text-3xl sm:text-4xl")}>{title}</h2>
      <div className={cn("rule-grad mt-4 h-0.5 rounded-full", centered ? "mx-auto w-16" : "mt-3 w-12")} />
      {lead ? <p className={cn("text-ink-soft", centered ? "mt-5" : "mt-3 text-sm")}>{lead}</p> : null}
    </div>
  );
}
