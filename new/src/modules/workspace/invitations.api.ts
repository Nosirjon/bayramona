import type { Invitation, InvitationScheduleItem } from "@/domain/types";
import type { InvitationTemplateSettings } from "@/modules/workspace/invitation-templates";
import { apiFetch } from "@/shared/api/client";
import { uzNames } from "@/shared/i18n/uzbek";

type ApiInvitation = {
  id: number | string;
  slug: string;
  title: string;
  event_type: string;
  bride_name: string;
  groom_name: string;
  date?: string | null;
  location_name?: string | null;
  address?: string | null;
  city?: string | null;
  map_url?: string | null;
  template: Invitation["template"];
  message?: string | null;
  dress_code?: string | null;
  schedule?: InvitationScheduleItem[] | null;
  cover_image?: string | null;
  music_url?: string | null;
  rsvp_enabled?: boolean;
  countdown_enabled?: boolean;
  is_published?: boolean;
  view_count?: number;
  rsvp_stats?: { yes: number; no: number; maybe: number; guests: number };
};

export type InvitationInput = {
  title?: string;
  eventType?: string;
  brideName: string;
  groomName: string;
  date?: string;
  locationName?: string;
  address?: string;
  city?: string;
  mapUrl?: string;
  template?: Invitation["template"];
  message?: string;
  dressCode?: string;
  schedule?: InvitationScheduleItem[];
  coverImage?: string;
  musicUrl?: string;
  rsvpEnabled?: boolean;
  countdownEnabled?: boolean;
  isPublished?: boolean;
};

export function mapInvitation(item: ApiInvitation): Invitation {
  return {
    id: String(item.id),
    slug: item.slug,
    title: item.title,
    eventType: item.event_type,
    brideName: item.bride_name,
    groomName: item.groom_name,
    date: item.date || "",
    locationName: item.location_name || "",
    address: item.address || "",
    city: item.city || "",
    mapUrl: item.map_url,
    template: item.template || "botanica",
    message: item.message || "",
    dressCode: item.dress_code,
    schedule: item.schedule ?? [],
    coverImage: item.cover_image,
    musicUrl: item.music_url,
    rsvpEnabled: item.rsvp_enabled !== false,
    countdownEnabled: item.countdown_enabled !== false,
    isPublished: item.is_published !== false,
    viewCount: item.view_count ?? 0,
    rsvpStats: item.rsvp_stats,
  };
}

function toBody(input: InvitationInput) {
  return {
    title: input.title,
    event_type: input.eventType ?? "wedding",
    bride_name: input.brideName,
    groom_name: input.groomName,
    date: input.date || null,
    location_name: input.locationName || null,
    address: input.address || null,
    city: input.city || null,
    map_url: input.mapUrl || null,
    template: input.template ?? "botanica",
    message: input.message || null,
    dress_code: input.dressCode || null,
    schedule: input.schedule ?? [],
    cover_image: input.coverImage || null,
    music_url: input.musicUrl || null,
    rsvp_enabled: input.rsvpEnabled ?? true,
    countdown_enabled: input.countdownEnabled ?? true,
    is_published: input.isPublished ?? true,
  };
}

export async function listMyInvitations(token: string) {
  const result = await apiFetch<{ invitations: ApiInvitation[] }>("/invitations", { token });
  if (!result.ok) return [];
  return result.data.invitations.map(mapInvitation);
}

export async function createInvitation(input: InvitationInput, token: string) {
  const result = await apiFetch<{ invitation: ApiInvitation }>("/invitations", {
    method: "POST",
    token,
    body: JSON.stringify(toBody(input)),
  });
  if (!result.ok) return { ok: false as const, message: result.error.message };
  return { ok: true as const, invitation: mapInvitation(result.data.invitation) };
}

export async function loadInvitation(slug: string, token?: string | null) {
  try {
    const result = await apiFetch<{ invitation: ApiInvitation; is_owner?: boolean }>(`/invitations/${slug}`, {
      token: token || undefined,
    });
    if (!result.ok) return null;
    return {
      invitation: mapInvitation(result.data.invitation),
      isOwner: Boolean(result.data.is_owner),
    };
  } catch {
    return null;
  }
}

export async function updateInvitation(slug: string, input: Partial<InvitationInput>, token: string) {
  const result = await apiFetch<{ invitation: ApiInvitation }>(`/invitations/${slug}`, {
    method: "PUT",
    token,
    body: JSON.stringify(toBody({
      brideName: input.brideName || "",
      groomName: input.groomName || "",
      ...input,
    })),
  });
  if (!result.ok) return { ok: false as const, message: result.error.message };
  return { ok: true as const, invitation: mapInvitation(result.data.invitation) };
}

/** Uploads a cropped cover photo; returns its public URL on our storage. */
export async function uploadInvitationImage(file: Blob, token: string, fileName = "cover.jpg") {
  const body = new FormData();
  body.append("image", file, fileName);
  const result = await apiFetch<{ url: string }>("/invitations/upload", { method: "POST", token, body });
  if (!result.ok) return { ok: false as const, message: result.error.message };
  return { ok: true as const, url: result.data.url };
}

/** Uploads the couple's own music track; returns its public URL on our storage. */
export async function uploadInvitationAudio(file: File, token: string) {
  const body = new FormData();
  body.append("audio", file, file.name);
  const result = await apiFetch<{ url: string }>("/invitations/upload-audio", { method: "POST", token, body });
  if (!result.ok) return { ok: false as const, message: result.error.message };
  return { ok: true as const, url: result.data.url };
}

export type InvitationRsvp = {
  id: number;
  name: string;
  phone?: string | null;
  guestsCount: number;
  status: "yes" | "no" | "maybe";
  note?: string | null;
  createdAt?: string | null;
};

export async function listInvitationRsvps(slug: string, token: string): Promise<InvitationRsvp[]> {
  const result = await apiFetch<{ rsvps: Array<{ id: number; name: string; phone?: string | null; guests_count: number; status: "yes" | "no" | "maybe"; note?: string | null; created_at?: string | null }> }>(
    `/invitations/${slug}/rsvps`,
    { token },
  );
  if (!result.ok) return [];
  return result.data.rsvps.map((item) => ({
    id: item.id,
    name: item.name,
    phone: item.phone,
    guestsCount: item.guests_count,
    status: item.status,
    note: item.note,
    createdAt: item.created_at,
  }));
}

export async function deleteInvitation(slug: string, token: string) {
  const result = await apiFetch<{ deleted: boolean }>(`/invitations/${slug}`, { method: "DELETE", token });
  return result.ok;
}

export async function submitInvitationRsvp(
  slug: string,
  payload: { name: string; phone?: string; guestsCount?: number; status: "yes" | "no" | "maybe"; note?: string },
) {
  const result = await apiFetch<{ rsvp: { id: number } }>(`/invitations/${slug}/rsvp`, {
    method: "POST",
    body: JSON.stringify({
      name: payload.name,
      phone: payload.phone || null,
      guests_count: payload.guestsCount ?? 1,
      status: payload.status,
      note: payload.note || null,
    }),
  });
  if (!result.ok) return { ok: false as const, message: result.error.message };
  return { ok: true as const };
}

let templateSettingsPromise: Promise<InvitationTemplateSettings[] | null> | null = null;

/** Admin settings for the style catalogue (order, visibility, occasions, names); fetched once per page load. */
export function loadInvitationTemplateSettings() {
  if (!templateSettingsPromise) {
    templateSettingsPromise = apiFetch<{ templates: InvitationTemplateSettings[] }>("/invitation-templates").then((result) =>
      result.ok ? uzNames(result.data.templates) : null,
    );
  }
  return templateSettingsPromise;
}
