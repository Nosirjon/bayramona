"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Home, LayoutGrid, Mail, User } from "lucide-react";
import type { Locale } from "@/shared/i18n/config";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import { localizedPath } from "@/shared/lib/paths";
import { cn } from "@/shared/lib/cn";

export function MobileNav({ locale, dictionary }: { locale: Locale; dictionary: Dictionary }) {
  const pathname = usePathname();
  const items = [
    { href: localizedPath(locale), label: dictionary.nav.home, icon: Home, exact: true },
    { href: localizedPath(locale, "/services"), label: dictionary.nav.services, icon: LayoutGrid },
    { href: localizedPath(locale, "/constructor"), label: dictionary.nav.constructor, icon: CalendarDays },
    { href: localizedPath(locale, "/invitations"), label: dictionary.nav.invitations, icon: Mail },
    { href: localizedPath(locale, "/dashboard"), label: dictionary.nav.dashboard, icon: User },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 rounded-t-[1.25rem] border-t border-[#ead9bd] bg-[#fffdfb]/95 pb-safe shadow-[0_-10px_30px_rgba(28,22,20,0.10)] backdrop-blur-xl md:hidden">
      {/* Each tab takes the width its word needs, so long names never run into each other. */}
      <div className="mx-auto flex h-14 max-w-lg px-1.5">
        {items.map((item) => {
          const active = item.exact
            ? pathname === item.href || pathname === `${item.href}/`
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex flex-auto flex-col items-center justify-end gap-1 whitespace-nowrap px-0.5 text-[0.625rem] leading-none transition-colors min-[360px]:text-[0.6875rem]",
                active ? "font-semibold text-[#8c6a38]" : "font-medium text-ink-soft",
              )}
            >
              <span
                className={cn(
                  "grid h-7 w-12 place-items-center rounded-full transition-colors",
                  active && "chip-on shadow-[0_4px_12px_rgba(140,106,56,0.32)]",
                )}
              >
                <item.icon className="h-[1.15rem] w-[1.15rem]" strokeWidth={active ? 2.1 : 1.7} aria-hidden />
              </span>
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
