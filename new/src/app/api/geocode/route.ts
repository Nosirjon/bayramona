import { NextResponse } from "next/server";

/**
 * Address search for the invitation studio, proxied to OpenStreetMap's Nominatim.
 * Nominatim requires an identifying User-Agent, which browsers cannot set, hence the proxy.
 */
type NominatimRow = {
  display_name: string;
  lat: string;
  lon: string;
  name?: string;
  address?: Record<string, string | undefined>;
};

async function search(q: string, lang: string, country: string | null): Promise<NominatimRow[]> {
  const params = new URLSearchParams({ format: "jsonv2", q, limit: "6", addressdetails: "1", "accept-language": lang });
  if (country) params.set("countrycodes", country);
  const upstream = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
    headers: { Accept: "application/json", "User-Agent": "bayramona.uz invitation studio (https://bayramona.uz)" },
    next: { revalidate: 86400 },
  });
  if (!upstream.ok) throw new Error(`nominatim ${upstream.status}`);
  return (await upstream.json()) as NominatimRow[];
}

/** Splits a Nominatim hit into the studio's venue / city / address fields. */
function shape(row: NominatimRow) {
  const a = row.address ?? {};
  const street = [a.road ?? a.pedestrian ?? a.footway, a.house_number].filter(Boolean).join(", ");
  const area = a.suburb ?? a.neighbourhood ?? a.city_district ?? a.quarter ?? "";
  const city = a.city ?? a.town ?? a.village ?? a.municipality ?? "";
  const name = row.name?.trim() || "";
  return {
    label: row.display_name,
    lat: Number(row.lat),
    lng: Number(row.lon),
    // Only a real venue name is returned; for a bare street or house the studio keeps what the user typed.
    name: name && name !== street && name !== (a.road ?? "") && name !== city ? name : "",
    city,
    address: [street, area].filter(Boolean).join(", "),
  };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim().slice(0, 200);
  const lang = url.searchParams.get("lang") === "uz" ? "uz,ru" : url.searchParams.get("lang") === "en" ? "en,ru" : "ru";
  if (q.length < 2) return NextResponse.json({ results: [] });

  try {
    // Our guests are almost always in Uzbekistan: try there first, fall back to the world.
    let rows = await search(q, lang, "uz");
    if (rows.length === 0) rows = await search(q, lang, null);
    return NextResponse.json({ results: rows.map(shape) });
  } catch {
    return NextResponse.json({ results: [] }, { status: 502 });
  }
}
