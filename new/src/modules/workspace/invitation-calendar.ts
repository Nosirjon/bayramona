import type { Invitation } from "@/domain/types";
import { invitationHeadline } from "@/modules/workspace/invitation-events";
import { invitationMapQuery } from "@/modules/workspace/invitation-widgets";
import { localDate } from "@/shared/lib/format";

type CalendarInvitation = Pick<Invitation, "brideName" | "groomName" | "date" | "locationName" | "address" | "city" | "message"> & {
  title?: string | null;
};

/** Human parts of the event date: a long date, a weekday and a 24h time. */
export function invitationDateParts(iso: string | null | undefined, locale: string) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const pad = (value: number) => String(value).padStart(2, "0");
  return {
    date,
    day: pad(date.getDate()),
    // Genitive month where the language has one ("15 мая" → "мая"), taken from the day+month format.
    month: localDate(date, locale, { day: "numeric", month: "long" }).replace(/^[^\p{L}]+/u, "").trim(),
    year: String(date.getFullYear()),
    long: localDate(date, locale, { day: "numeric", month: "long", year: "numeric" }),
    weekday: localDate(date, locale, { weekday: "long" }),
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
    hasTime: date.getHours() !== 0 || date.getMinutes() !== 0,
  };
}

function eventTitle(invitation: CalendarInvitation) {
  return invitationHeadline(invitation);
}

function utcStamp(date: Date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Google Calendar "add event" link. The event lasts five hours by default. */
export function googleCalendarUrl(invitation: CalendarInvitation) {
  const parts = invitationDateParts(invitation.date, "en");
  if (!parts) return "";
  const end = new Date(parts.date.getTime() + 5 * 3_600_000);
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: eventTitle(invitation),
    dates: `${utcStamp(parts.date)}/${utcStamp(end)}`,
    details: invitation.message || "",
    location: invitationMapQuery(invitation),
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** A downloadable .ics file as a data URL (Apple Calendar, Outlook, etc.). */
export function icsDataUrl(invitation: CalendarInvitation) {
  const parts = invitationDateParts(invitation.date, "en");
  if (!parts) return "";
  const end = new Date(parts.date.getTime() + 5 * 3_600_000);
  const escape = (value: string) => value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/[,;]/g, (m) => `\\${m}`);
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Bayramona//Invitation//EN",
    "BEGIN:VEVENT",
    // Deterministic so server and client render the same href (no hydration mismatch).
    `UID:${utcStamp(parts.date)}-${encodeURIComponent(eventTitle(invitation)).replace(/%/g, "").slice(0, 24)}@bayramona.uz`,
    `DTSTAMP:${utcStamp(parts.date)}`,
    `DTSTART:${utcStamp(parts.date)}`,
    `DTEND:${utcStamp(end)}`,
    `SUMMARY:${escape(eventTitle(invitation))}`,
    `LOCATION:${escape(invitationMapQuery(invitation))}`,
    `DESCRIPTION:${escape(invitation.message || "")}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines.join("\r\n"))}`;
}
