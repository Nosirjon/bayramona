"use client";

import type { Locale } from "@/shared/i18n/config";
import { cn } from "@/shared/lib/cn";
import type { CrmProfile, CrmProfileField } from "@/modules/vendor-crm/types";

export type DetailValue = string | number | boolean;

/** Built-in order fields to ask for: what the profile wants, plus whatever the service's pricing needs. */
export function coreFieldsFor(profile: CrmProfile | undefined, serviceType?: string | null) {
  const core = new Set<string>(profile?.coreFields ?? ["time", "guests", "hours"]);
  if (serviceType === "hourly") core.add("hours");
  if (serviceType === "daily") core.add("days");
  if (serviceType === "per_guest") core.add("guests");
  if (serviceType === "piece") core.add("quantity");
  return core;
}

/** One of the profile's extra request fields as an input; the same control in the cabinet and on the public form. */
export function ProfileFieldInput({
  field,
  value,
  locale,
  onChange,
  inputClass,
  labelClass,
  wide,
}: {
  field: CrmProfileField;
  value: DetailValue | undefined;
  locale: Locale;
  onChange: (value: DetailValue) => void;
  inputClass: string;
  labelClass: string;
  /** Class for fields that should span the full row (textareas). */
  wide?: string;
}) {
  const text = field.label[locale] || field.label.ru;
  if (field.type === "bool") {
    return (
      <label className="flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} className="rounded border-[#e7ddd2]" />
        {text}
      </label>
    );
  }
  if (field.type === "select") {
    return (
      <label className={labelClass}>
        {text}
        <select required={field.required} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} className={inputClass}>
          <option value="">—</option>
          {(field.options ?? []).map((o) => (
            <option key={o.value} value={o.value}>
              {o.label[locale] || o.label.ru}
            </option>
          ))}
        </select>
      </label>
    );
  }
  if (field.type === "textarea") {
    return (
      <label className={cn(labelClass, wide)}>
        {text}
        <textarea required={field.required} rows={2} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} className={inputClass} />
      </label>
    );
  }
  return (
    <label className={labelClass}>
      {text}
      <input
        required={field.required}
        type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
        value={String(value ?? "")}
        onChange={(e) => onChange(field.type === "number" ? (e.target.value === "" ? "" : Number(e.target.value)) : e.target.value)}
        className={inputClass}
      />
    </label>
  );
}
