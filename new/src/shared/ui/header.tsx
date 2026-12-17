"use client";

import { BrandLogo } from "@/shared/ui/brand-logo";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Locale } from "@/shared/i18n/config";
import { localeLabels, locales } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import { useAuth } from "@/modules/auth/auth-context";
import { initials } from "@/shared/lib/format";
import { cabinetHref } from "@/shared/lib/admin";
import { localizedPath, switchLocale } from "@/shared/lib/paths";
import { cn } from "@/shared/lib/cn";
import { CallCenterCta } from "@/shared/ui/call-center-cta";
import { Button, Container } from "@/shared/ui/primitives";

export function Header({ locale, dictionary }: { locale: Locale; dictionary: Dictionary }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  const home = localizedPath(locale);
  const isHome = pathname === home || pathname === `${home}/`;
  const solid = !isHome || scrolled || open;

  const links = [
    { href: localizedPath(locale, "/services"), label: dictionary.nav.services },
    { href: localizedPath(locale, "/constructor"), label: dictionary.nav.constructor },
    { href: localizedPath(locale, "/invitations"), label: dictionary.nav.invitations },
  ];

  const cabinetUrl = cabinetHref(locale, user?.role);
  const cabinetLabel =
    user?.role === "admin" ? dictionary.nav.admin : user?.role === "vendor" ? dictionary.nav.vendor : dictionary.nav.dashboard;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
    setAccountOpen(false);
  }

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  useEffect(() => {
    function onPointer(event: MouseEvent) {
      if (!accountRef.current?.contains(event.target as Node)) setAccountOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setAccountOpen(false);
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header
      className={cn(
        "sticky top-0 z-50 transition-[background-color,box-shadow] duration-300",
        solid
          ? "bg-white/90 shadow-[0_8px_28px_rgba(0,0,0,0.08)] backdrop-blur-xl"
          : "bg-transparent shadow-none",
      )}
    >
      <Container className="flex h-[4.25rem] items-center gap-3 md:gap-4">
        <Link href={home} className="shrink-0">
          {/* Both are loaded, so the logo does not blink when the header changes colour. */}
          <BrandLogo place="header" tone="dark" priority className={solid ? undefined : "hidden"} />
          <BrandLogo place="header" tone="light" priority className={solid ? "hidden" : undefined} />
        </Link>

        <nav className="hidden flex-1 items-center justify-center gap-1 md:flex">
          {links.map((link) => {
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "relative px-3 py-2 text-sm tracking-wide transition",
                  active
                    ? solid
                      ? "text-ink"
                      : "text-white"
                    : solid
                      ? "text-ink-soft hover:text-ink"
                      : "text-white/70 hover:text-white",
                )}
              >
                {link.label}
                {active ? (
                  <span className={cn("absolute inset-x-3 -bottom-0.5 h-px", solid ? "bg-gold" : "bg-champagne")} />
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center justify-end gap-2 sm:gap-3">
          <div
            className={cn(
              "hidden rounded-full p-0.5 text-xs tracking-wide sm:flex",
              solid ? "bg-white/70 ring-1 ring-line" : "bg-white/10 ring-1 ring-white/15",
            )}
          >
            {locales.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => router.push(switchLocale(pathname, item))}
                className={cn(
                  "rounded-full px-2.5 py-1 uppercase transition",
                  item === locale
                    ? solid
                      ? "bg-ink text-white"
                      : "bg-white text-ink"
                    : solid
                      ? "text-ink-soft hover:text-ink"
                      : "text-white/70 hover:text-white",
                )}
              >
                {localeLabels[item]}
              </button>
            ))}
          </div>

          {user ? (
            <div className="relative hidden md:block" ref={accountRef}>
              <button
                type="button"
                onClick={() => setAccountOpen((value) => !value)}
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-full text-xs font-medium",
                  solid ? "bg-ink text-white" : "bg-white text-ink",
                )}
                aria-expanded={accountOpen}
                aria-label={cabinetLabel}
              >
                {initials(user.name)}
              </button>
              {accountOpen ? (
                <div className="absolute right-0 mt-2 w-48 overflow-hidden rounded-2xl bg-white py-1 text-sm shadow-lg ring-1 ring-line">
                  <Link href={cabinetUrl} className="block px-4 py-2.5 hover:bg-paper" onClick={() => setAccountOpen(false)}>
                    {cabinetLabel}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      logout();
                      setAccountOpen(false);
                    }}
                    className="block w-full px-4 py-2.5 text-left text-ink-soft hover:bg-paper"
                  >
                    {dictionary.nav.logout}
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <Button
              href={localizedPath(locale, "/auth/login")}
              variant={solid ? "line" : "light"}
              className="hidden px-4 py-2 md:inline-flex"
            >
              {dictionary.nav.login}
            </Button>
          )}

          <button
            type="button"
            className={cn(
              "order-last -mr-1 grid h-10 w-10 shrink-0 place-items-center rounded-full md:hidden",
              solid ? "text-ink" : "text-white",
            )}
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-label="Menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </Container>

      {open ? (
        <div className="border-t border-line/60 bg-white md:hidden">
          <Container className="flex min-h-[calc(100dvh-4.25rem)] flex-col py-8">
            <nav className="flex flex-col gap-1">
              {links.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "rounded-2xl px-1 py-3 font-display text-4xl",
                    isActive(link.href) ? "text-ink" : "text-ink-soft",
                  )}
                >
                  {link.label}
                </Link>
              ))}
            </nav>
            <div className="mt-auto flex flex-col gap-4 pb-8">
              <CallCenterCta label={dictionary.footer.callCenter} variant="menu" />
              <div className="grid grid-cols-3 gap-2 rounded-2xl bg-paper p-1">
                {locales.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => router.push(switchLocale(pathname, item))}
                    className={cn(
                      "min-h-10 rounded-xl px-3 text-xs font-medium uppercase tracking-wide transition",
                      item === locale ? "bg-ink text-white shadow-sm" : "bg-white text-ink-soft",
                    )}
                  >
                    {localeLabels[item]}
                  </button>
                ))}
              </div>
              {user ? (
                <div className="flex flex-col gap-2 text-sm">
                  <Link
                    href={cabinetUrl}
                    className="min-h-11 rounded-xl bg-white px-4 py-3 font-medium text-ink ring-1 ring-line transition hover:bg-paper"
                    onClick={() => setOpen(false)}
                  >
                    {cabinetLabel}
                  </Link>
                  <button
                    type="button"
                    className="min-h-11 rounded-xl bg-white px-4 py-3 text-left text-ink-soft ring-1 ring-line transition hover:bg-paper"
                    onClick={() => {
                      logout();
                      setOpen(false);
                    }}
                  >
                    {dictionary.nav.logout}
                  </button>
                </div>
              ) : (
                <Button href={localizedPath(locale, "/auth/login")} className="min-h-11 w-full" onClick={() => setOpen(false)}>
                  {dictionary.nav.login}
                </Button>
              )}
            </div>
          </Container>
        </div>
      ) : null}
    </header>
  );
}
