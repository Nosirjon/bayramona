import Link from "next/link";
import type { Locale } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import { localizedPath } from "@/shared/lib/paths";
import { BrandLogo } from "@/shared/ui/brand-logo";
import { Button, Container } from "@/shared/ui/primitives";

export function NotFoundScreen({ locale, dictionary }: { locale: Locale; dictionary: Dictionary }) {
  return (
    <section className="relative flex flex-1 items-center overflow-hidden py-16 sm:py-24">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgb(209_176_122/0.28),transparent_55%),radial-gradient(ellipse_at_90%_80%,rgb(241_228_210/0.65),transparent_50%)]"
      />
      <Container className="relative text-center">
        <Link href={localizedPath(locale)} className="inline-flex justify-center">
          <BrandLogo place="page" priority />
        </Link>
        <p className="mt-10 bg-brand-grad bg-clip-text pb-[0.06em] font-display text-[7.5rem] font-medium leading-none tracking-[-0.04em] text-transparent sm:text-[10rem]">
          404
        </p>
        <div className="rule-grad mx-auto mt-2 h-0.5 w-16 rounded-full" />
        <h1 className="mt-8 font-display text-3xl italic leading-tight text-ink sm:text-5xl">{dictionary.notFound.title}</h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-ink-soft sm:text-base">{dictionary.notFound.lead}</p>
        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button href={localizedPath(locale)}>{dictionary.notFound.home}</Button>
          <Button href={localizedPath(locale, "/services")} variant="line">
            {dictionary.notFound.catalog}
          </Button>
        </div>
        <p className="mt-10 text-xs text-ink-soft">
          <Link href={localizedPath(locale, "/constructor")} className="underline-offset-4 hover:text-ink hover:underline">
            {dictionary.nav.constructor}
          </Link>
          <span className="mx-2 text-line">·</span>
          <Link href={localizedPath(locale, "/invitations")} className="underline-offset-4 hover:text-ink hover:underline">
            {dictionary.nav.invitations}
          </Link>
        </p>
      </Container>
    </section>
  );
}
