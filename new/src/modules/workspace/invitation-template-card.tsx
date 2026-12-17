"use client";

import Image from "next/image";
import { Divider, LaurelWreath } from "@/modules/workspace/invitation-ornaments";
import { invitationThemeStyle, type InvitationTemplate } from "@/modules/workspace/invitation-templates";
import type { Locale } from "@/shared/i18n/config";
import { cn } from "@/shared/lib/cn";

const sampleNames: Record<Locale, [string, string]> = {
  ru: ["Зарина", "Тимур"],
  uz: ["Zarina", "Timur"],
  en: ["Zarina", "Timur"],
};

const shapeClass = {
  arch: "rounded-t-full rounded-b-[0.6rem] aspect-[3/4]",
  circle: "rounded-full aspect-square",
  rounded: "rounded-[0.8rem] aspect-[4/5]",
  oval: "rounded-full aspect-[3/4]",
} as const;

/**
 * A style tile that is a miniature of the style itself: its background, its photo shape,
 * the names in its typeface and its ornament. One glance tells the styles apart.
 */
export function InvitationTemplateCard({ template, locale, className }: { template: InvitationTemplate; locale: Locale; className?: string }) {
  const [first, second] = sampleNames[locale];
  const fullBleed = template.layout === "fullbleed";
  const nikoh = template.layout === "nikoh";
  const nameClass = cn(
    "block leading-none",
    template.nameStyle === "script" && "inv-script text-[1.35em]",
    template.nameStyle === "italic" && "inv-display italic",
    template.nameStyle === "caps" && "inv-display uppercase tracking-[0.12em] text-[0.78em]",
    template.nameStyle === "serif" && "inv-display",
  );

  return (
    <span
      className={cn("relative block aspect-[4/5] overflow-hidden text-(--inv-ink)", template.pageClass, className)}
      style={{ ...invitationThemeStyle(template), backgroundColor: template.theme.bg, backgroundImage: template.theme.bgImage }}
    >
      {template.fontsHref ? <link rel="stylesheet" href={template.fontsHref} /> : null}

      {fullBleed ? (
        <>
          <Image src={template.coverImage} alt="" fill sizes="(min-width: 1280px) 220px, 45vw" className="object-cover" />
          <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-black/10" />
          <span className="absolute inset-2 border border-(--inv-accent)/60" />
        </>
      ) : nikoh ? (
        <span className="absolute inset-x-4 top-4 bottom-12 rounded-[0.6rem] border border-[#e6c98a] bg-[#fbf6ea]">
          <span className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#e6c98a] bg-[#6e1c2a]" />
        </span>
      ) : (
        <span className={cn("absolute inset-x-0 flex justify-center", template.layout === "wreath" ? "top-[5%]" : template.layout === "vellum" ? "top-[6%]" : "top-[9%]")}>
          {template.layout === "vellum" ? (
            <span className="inv-pebble relative aspect-[4/5] w-[58%] overflow-hidden shadow-[0_14px_24px_-16px_rgba(0,0,0,0.5)]">
              <Image src={template.coverImage} alt="" fill sizes="120px" className="object-cover" />
            </span>
          ) : template.layout === "wreath" ? (
            <span className="relative w-[62%]">
              <LaurelWreath className="absolute inset-0 h-full w-full text-(--inv-accent)" />
              <span className="absolute inset-[17%] overflow-hidden rounded-full ring-2 ring-white/80">
                <Image src={template.coverImage} alt="" fill sizes="120px" className="object-cover" />
              </span>
              <span className="block pb-[100%]" />
            </span>
          ) : (
            <span className={cn("relative w-[46%] overflow-hidden shadow-[0_14px_24px_-16px_rgba(0,0,0,0.5)]", shapeClass[template.photoShape])}>
              <Image src={template.coverImage} alt="" fill sizes="120px" className="object-cover" />
            </span>
          )}
        </span>
      )}

      <span
        className={cn(
          "absolute inset-x-2 flex flex-col items-center text-center",
          fullBleed ? "bottom-5 text-white" : template.layout === "vellum" ? "bottom-[7%] mx-3 rounded-xl border border-white/70 bg-white/55 py-2.5 backdrop-blur-md" : "bottom-[9%]",
        )}
      >
        <span className={cn("text-[clamp(13px,2.6cqw,18px)]", nikoh && "text-[#2a1a0e]")} style={{ fontSize: "clamp(13px, 1.1rem, 18px)" }}>
          <span className={nameClass}>{first}</span>
          <span className={cn("block text-[0.55em] leading-tight", fullBleed ? "text-(--inv-accent)" : "text-(--inv-accent)", template.nameStyle === "script" ? "inv-script" : "inv-display italic")}>&amp;</span>
          <span className={nameClass}>{second}</span>
        </span>
        {!nikoh ? <Divider ornament={template.ornament} className="mt-2 w-20 scale-75 opacity-90" /> : null}
      </span>
    </span>
  );
}
