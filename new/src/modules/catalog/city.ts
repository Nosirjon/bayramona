import type { CatalogCity } from "@/domain/types";
import { cities as seedCityNames } from "@/data/seed";
import { uzText } from "@/shared/i18n/uzbek";

export const defaultCity = "Ташкент";
export const CITY_STORAGE_KEY = "bayramona.city";

const fallbackCoords: Record<string, [number, number]> = {
  Ташкент: [41.3111, 69.2797],
  Самарканд: [39.6542, 66.9597],
  Бухара: [39.7747, 64.4286],
  Наманган: [40.9983, 71.6726],
};

const foreign: Record<string, [uz: string, en: string]> = {
  Ташкент: ["Toshkent", "Tashkent"],
  Самарканд: ["Samarqand", "Samarkand"],
  Бухара: ["Buxoro", "Bukhara"],
  Наманган: ["Namangan", "Namangan"],
};

export const fallbackCities: CatalogCity[] = seedCityNames.map((name) => {
  const [latitude, longitude] = fallbackCoords[name] ?? [41.3111, 69.2797];
  return {
    slug: name,
    name: { ru: name, uz: uzText(foreign[name]?.[0] ?? name), en: foreign[name]?.[1] ?? name },
    latitude,
    longitude,
  };
});

export function cityValue(city: CatalogCity) {
  return city.name.ru;
}

export function cityLabel(city: CatalogCity, locale: "ru" | "uz" | "en") {
  return city.name[locale] || city.name.ru;
}

export function isKnownCity(value: string, list: CatalogCity[]) {
  return list.some((city) => cityValue(city) === value);
}

function coords(city: CatalogCity): [number, number] | null {
  if (Number.isFinite(city.latitude) && Number.isFinite(city.longitude)) {
    return [Number(city.latitude), Number(city.longitude)];
  }
  return fallbackCoords[cityValue(city)] ?? null;
}

function distance(a: [number, number], b: [number, number]) {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(b[0] - a[0]);
  const dLng = toRad(b[1] - a[1]);
  const lat1 = toRad(a[0]);
  const lat2 = toRad(b[0]);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function nearestCity(lat: number, lng: number, list: CatalogCity[]) {
  let best = defaultCity;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const city of list) {
    const point = coords(city);
    if (!point) continue;
    const d = distance([lat, lng], point);
    if (d < bestDistance) {
      best = cityValue(city);
      bestDistance = d;
    }
  }
  return best;
}

export function readStoredCity(list: CatalogCity[] = fallbackCities) {
  if (typeof window === "undefined") return null;
  const value = localStorage.getItem(CITY_STORAGE_KEY);
  return value && isKnownCity(value, list) ? value : null;
}

export function saveStoredCity(city: string) {
  if (!city) {
    localStorage.removeItem(CITY_STORAGE_KEY);
    return;
  }
  localStorage.setItem(CITY_STORAGE_KEY, city);
}

export function detectCityFromGeo(list: CatalogCity[] = fallbackCities): Promise<string> {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    return Promise.resolve(defaultCity);
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (position) => resolve(nearestCity(position.coords.latitude, position.coords.longitude, list)),
      () => resolve(defaultCity),
      { enableHighAccuracy: false, timeout: 4000, maximumAge: 86_400_000 },
    );
  });
}
