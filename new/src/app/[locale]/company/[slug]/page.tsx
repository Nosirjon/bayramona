import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { isLocale } from "@/shared/i18n/config";
import { getDictionary } from "@/shared/i18n/dictionaries";
import { uzNames } from "@/shared/i18n/uzbek";
import { buildMetadata } from "@/shared/lib/seo";
import { CallCenterCta } from "@/shared/ui/call-center-cta";
import { Container } from "@/shared/ui/primitives";
import { ContactForm } from "@/modules/company/contact-form";
import { deleteAccount, privacy } from "@/modules/company/legal";

const pages = ["about", "contacts", "help", "privacy", "delete-account"] as const;

const copy = uzNames({
  about: {
    ru: "Bayramona — площадка, на которой семья собирает свадьбу как целое: площадка, команда, бюджет и гости живут в одном контуре. Новая версия отделяет каталог, планирование и кабинеты, чтобы продукт мог расти без свалки экранов.",
    uz: "Bayramona — oila to‘yni butun holda yig‘adigan maydoncha: joy, jamoa, byudjet va mehmonlar bitta konturda. Yangi versiya katalog, rejalashtirish va kabinetlarni ajratadi.",
    en: "Bayramona is a place where a family composes a celebration as a whole: venue, team, budget and guests in one contour. The new version separates catalog, planning and studios so the product can grow cleanly.",
  },
  help: {
    ru: "Выберите тип события в конструкторе, соберите услуги и отправьте заявку. Каталог можно фильтровать по городу и категории.",
    uz: "Konstruktorda tadbir turini tanlang, xizmatlarni yig‘ing va so‘rov yuboring. Katalogni shahar va kategoriya bo‘yicha filtrlash mumkin.",
    en: "Pick an event type in the builder, assemble services and send a request. Filter the catalog by city and category.",
  },
});

function companyTitle(locale: string, slug: string) {
  const dictionary = getDictionary(isLocale(locale) ? locale : "ru");
  if (slug === "about") return dictionary.company.about;
  if (slug === "contacts") return dictionary.company.contacts;
  if (slug === "help") return dictionary.company.help;
  if (slug === "delete-account") return deleteAccount[isLocale(locale) ? locale : "ru"].title;
  return dictionary.company.privacy;
}

export function generateStaticParams() {
  return pages.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale) || !pages.includes(slug as (typeof pages)[number])) return {};
  const title = companyTitle(locale, slug);
  const description =
    slug === "about" ? copy.about[locale] : slug === "help" ? copy.help[locale] : slug === "privacy" ? privacy[locale].lead : slug === "delete-account" ? deleteAccount[locale].lead : getDictionary(locale).footer.rights;
  return buildMetadata({ locale, path: `/company/${slug}`, title, description });
}

export default async function CompanyPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  if (!pages.includes(slug as (typeof pages)[number])) notFound();
  const dictionary = getDictionary(locale);
  const title = companyTitle(locale, slug);
  const body = slug === "about" ? copy.about[locale] : slug === "help" ? copy.help[locale] : null;
  const legal = slug === "privacy" ? privacy[locale] : slug === "delete-account" ? deleteAccount[locale] : null;

  if (legal) {
    return (
      <Container className="max-w-3xl py-12 sm:py-16">
        <h1 className="break-words font-display text-[2rem] leading-tight sm:text-5xl">{title}</h1>
        <p className="mt-3 text-sm text-ink-soft">{legal.updated}</p>
        <p className="mt-6 text-lg leading-8 text-ink-soft">{legal.lead}</p>
        {legal.sections.map((section) => (
          <section key={section.title} className="mt-8">
            <h2 className="text-xl font-bold text-ink">{section.title}</h2>
            {section.text ? <p className="mt-2 leading-7 text-ink-soft">{section.text}</p> : null}
            {section.items ? (
              <ul className="mt-2 list-disc space-y-1.5 pl-5 leading-7 text-ink-soft">
                {section.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}
      </Container>
    );
  }

  return (
    <Container className="max-w-2xl py-16">
      <h1 className="font-display text-5xl">{title}</h1>
      {body ? (
        <p className="mt-6 text-lg leading-8 text-ink-soft">{body}</p>
      ) : (
        <>
          <CallCenterCta label={dictionary.footer.callCenter} variant="page" className="mt-8" />
          <ContactForm locale={locale} dictionary={dictionary} />
        </>
      )}
    </Container>
  );
}
