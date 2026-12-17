import type { Metadata } from "next";
import { defaultLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { manrope, playfair } from "@/shared/lib/fonts";
import { NotFoundScreen } from "@/shared/ui/not-found-screen";

export const metadata: Metadata = {
  title: "404",
};

export default function RootNotFound() {
  const dictionary = getDictionary(defaultLocale);

  return (
    <html lang={defaultLocale} className={`${manrope.variable} ${playfair.variable} h-full antialiased`}>
      <body className="min-h-full font-sans text-ink">
        <div className="flex min-h-screen flex-col">
          <main className="flex flex-1 flex-col">
            <NotFoundScreen locale={defaultLocale} dictionary={dictionary} />
          </main>
        </div>
      </body>
    </html>
  );
}
