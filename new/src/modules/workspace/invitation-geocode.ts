import type { MapCoords } from "@/modules/workspace/invitation-widgets";

/** One address-search hit from our `/api/geocode` proxy, already split into the studio's fields. */
export type GeoHit = {
  label: string;
  coords: MapCoords;
  /** Venue or building name when the place has one, otherwise the street line. */
  name: string;
  city: string;
  address: string;
};

export async function geocodeVenue(query: string, locale: string): Promise<GeoHit[]> {
  const params = new URLSearchParams({ q: query, lang: locale });
  const response = await fetch(`/api/geocode?${params.toString()}`, { headers: { Accept: "application/json" } });
  if (!response.ok) return [];
  const data = (await response.json()) as { results: Array<{ label: string; lat: number; lng: number; name: string; city: string; address: string }> };
  return data.results.map((row) => ({
    label: row.label,
    coords: { lat: row.lat, lng: row.lng },
    name: row.name,
    city: row.city,
    address: row.address,
  }));
}
