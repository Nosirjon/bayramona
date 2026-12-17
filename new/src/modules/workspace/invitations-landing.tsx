"use client";

import { useState, type ReactNode } from "react";
import { Check, ChevronDown, Copy } from "lucide-react";
import type { Invitation } from "@/domain/types";
import { InvitationStory } from "@/modules/workspace/invitation-story";
import { invitationTemplates, type InvitationTemplate } from "@/modules/workspace/invitation-templates";
import { useInvitationCatalog } from "@/modules/workspace/use-invitation-catalog";
import { InvitationTemplateCard } from "@/modules/workspace/invitation-template-card";
import type { Locale } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/primitives";

/** Phone-shaped frame around a live invitation preview. */
export function PhoneFrame({
  children,
  className,
  screenClass,
  scroll = false,
}: {
  children: ReactNode;
  className?: string;
  screenClass?: string;
  /** Scrollable screen of a fixed height — for a full guest-page preview. */
  scroll?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative mx-auto w-full max-w-[19rem] rounded-[2.6rem] bg-ink p-2.5 shadow-[0_40px_80px_-40px_rgba(60,40,10,0.55)]",
        className,
      )}
    >
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-3.5 z-10 h-1.5 w-16 -translate-x-1/2 rounded-full bg-white/15" />
      {scroll ? (
        <div className={cn("relative h-[40rem] overflow-y-auto overscroll-contain rounded-[2.1rem] bg-white [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", screenClass)}>
          {children}
        </div>
      ) : (
        <div className={cn("flex min-h-[31rem] items-center overflow-hidden rounded-[2.1rem] bg-white", screenClass)}>
          <div className="w-full">{children}</div>
        </div>
      )}
    </div>
  );
}

function TemplateThumb({ template, locale }: { template: InvitationTemplate; locale: Locale }) {
  return (
    <span className="block overflow-hidden rounded-xl">
      <InvitationTemplateCard template={template} locale={locale} />
      <span className="block px-2 pb-1 pt-1.5 text-left font-display text-sm leading-none text-ink">{template.name[locale]}</span>
    </span>
  );
}

/** Template picker + live phone preview. */
export function TemplateShowcase({
  example,
  locale,
  dictionary,
  createHrefFor,
}: {
  example: Invitation;
  locale: Locale;
  dictionary: Dictionary;
  createHrefFor: (templateId: string) => string;
}) {
  const catalog = useInvitationCatalog();
  const [activeId, setActiveId] = useState<string>(invitationTemplates[0].id);
  const active = catalog.find((item) => item.id === activeId) ?? catalog[0];
  const copy = dictionary.invitations;

  return (
    <div className="mt-10 grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-14">
      <div className="order-2 lg:order-1">
        <div role="tablist" aria-label={copy.templates} className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {catalog.map((template) => {
            const selected = template.id === activeId;
            return (
              <button
                key={template.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveId(template.id)}
                className={cn(
                  "rounded-2xl bg-white p-1.5 text-left ring-1 transition",
                  selected ? "ring-2 ring-brand shadow-[0_16px_36px_-24px_rgba(140,106,56,0.6)]" : "ring-line/80 hover:ring-brand/40",
                )}
              >
                <TemplateThumb template={template} locale={locale} />
                <span className={cn("mt-1.5 block h-1 rounded-full bg-gradient-to-r", template.swatch)} />
              </button>
            );
          })}
        </div>

        <div className="mt-6 rounded-2xl bg-white/80 p-5 ring-1 ring-line/80">
          <h3 className="font-display text-2xl text-ink">{active.name[locale]}</h3>
          <p className="mt-1.5 text-sm leading-6 text-ink-soft">{active.lead[locale]}</p>
          <div className="mt-4">
            <Button href={createHrefFor(active.id)} className="px-5 py-2.5">
              {copy.chooseTheme}
            </Button>
          </div>
        </div>
      </div>

      <div className="order-1 lg:order-2">
        <PhoneFrame scroll screenClass={active.pageClass}>
          <InvitationStory
            invitation={{ ...example, template: active.id, coverImage: undefined }}
            locale={locale}
            dictionary={dictionary}
            preview
          />
        </PhoneFrame>
      </div>
    </div>
  );
}

/** Copies the public guest link of an invitation. */
export function CopyLinkButton({ slug, locale, label, doneLabel }: { slug: string; locale: Locale; label: string; doneLabel: string }) {
  const [done, setDone] = useState(false);

  async function copy() {
    const url = `${window.location.origin}/${locale}/invitations/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setDone(true);
      window.setTimeout(() => setDone(false), 2000);
    } catch {
      window.prompt(label, url);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex items-center gap-1.5 text-sm text-ink-soft transition hover:text-ink"
    >
      {done ? <Check className="h-4 w-4 text-brand" /> : <Copy className="h-4 w-4" />}
      {done ? doneLabel : label}
    </button>
  );
}

export function FaqList({ items }: { items: Array<{ q: string; a: string }> }) {
  return (
    <div className="divide-y divide-line/80 overflow-hidden rounded-[1.4rem] bg-white/80 ring-1 ring-line/80">
      {items.map((item) => (
        <details key={item.q} className="group px-5 py-4 sm:px-6">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-xl text-ink [&::-webkit-details-marker]:hidden">
            {item.q}
            <ChevronDown className="h-5 w-5 shrink-0 text-brand transition group-open:rotate-180" />
          </summary>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-ink-soft">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
