"use client";

import { use } from "react";
import { EventConstructor } from "@/modules/catalog/event-constructor";

export default function ConstructorPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = use(params);
  return <EventConstructor locale={locale} />;
}
