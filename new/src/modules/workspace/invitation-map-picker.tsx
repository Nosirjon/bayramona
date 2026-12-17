"use client";

import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { geocodeVenue, type GeoHit } from "@/modules/workspace/invitation-geocode";
import type { MapCoords } from "@/modules/workspace/invitation-widgets";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import { cn } from "@/shared/lib/cn";

const LEAFLET_VERSION = "1.9.4";
const LEAFLET_CSS = `https://cdnjs.cloudflare.com/ajax/libs/leaflet/${LEAFLET_VERSION}/leaflet.min.css`;
const LEAFLET_JS = `https://cdnjs.cloudflare.com/ajax/libs/leaflet/${LEAFLET_VERSION}/leaflet.min.js`;
const TASHKENT: MapCoords = { lat: 41.311081, lng: 69.279737 };

/* Minimal typing for the parts of Leaflet we use; the library is loaded from a CDN on demand. */
type LeafletMarker = { setLatLng: (p: [number, number]) => void; getLatLng: () => { lat: number; lng: number }; on: (e: string, fn: () => void) => void };
type LeafletMap = { setView: (p: [number, number], z: number) => void; on: (e: string, fn: (ev: { latlng: { lat: number; lng: number } }) => void) => void; remove: () => void };
type Leaflet = {
  map: (el: HTMLElement, opts?: Record<string, unknown>) => LeafletMap;
  tileLayer: (url: string, opts: Record<string, unknown>) => { addTo: (m: LeafletMap) => void };
  marker: (p: [number, number], opts: Record<string, unknown>) => LeafletMarker & { addTo: (m: LeafletMap) => LeafletMarker };
  divIcon: (opts: Record<string, unknown>) => unknown;
};

let leafletPromise: Promise<Leaflet> | null = null;
function loadLeaflet() {
  if (leafletPromise) return leafletPromise;
  leafletPromise = new Promise<Leaflet>((resolve, reject) => {
    const w = window as unknown as { L?: Leaflet };
    if (w.L) return resolve(w.L);
    if (!document.querySelector(`link[href="${LEAFLET_CSS}"]`)) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = LEAFLET_CSS;
      document.head.appendChild(link);
    }
    const script = document.createElement("script");
    script.src = LEAFLET_JS;
    script.async = true;
    script.onload = () => (w.L ? resolve(w.L) : reject(new Error("leaflet")));
    script.onerror = () => reject(new Error("leaflet"));
    document.head.appendChild(script);
  });
  return leafletPromise;
}

type SearchHit = GeoHit;
const geocode = geocodeVenue;

const pinSvg =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 44" width="32" height="44"><path d="M16 1C8 1 2 7 2 15c0 10 14 27 14 27s14-17 14-27C30 7 24 1 16 1z" fill="#b08a4a" stroke="#fff" stroke-width="2"/><circle cx="16" cy="15" r="5.5" fill="#fff"/></svg>';

/**
 * Picks the venue on an OpenStreetMap: search by address, tap the map, drag the marker.
 * Returns coordinates; the caller turns them into a maps link for guests.
 */
export function InvitationMapPicker({
  initial,
  initialQuery,
  locale,
  dictionary,
  onApply,
  onCancel,
}: {
  initial: MapCoords | null;
  /** Venue name + address, used to centre the map when there is no pin yet. */
  initialQuery: string;
  locale: string;
  dictionary: Dictionary;
  onApply: (coords: MapCoords) => void;
  onCancel: () => void;
}) {
  const copy = dictionary.invitations;
  const boxRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const markerRef = useRef<LeafletMarker | null>(null);
  const [coords, setCoords] = useState<MapCoords | null>(initial);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[] | null>(null);
  const [searching, setSearching] = useState(false);
  const searchSeq = useRef(0);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  // Build the map once Leaflet is loaded; centre on the pin, else on the typed address, else on Tashkent.
  useEffect(() => {
    let cancelled = false;
    loadLeaflet()
      .then(async (L) => {
        if (cancelled || !boxRef.current) return;
        let centre = initial;
        if (!centre && initialQuery.trim()) {
          const found = await geocode(initialQuery, locale).catch(() => []);
          if (found[0]) centre = found[0].coords;
        }
        if (cancelled || !boxRef.current) return;
        const start = centre ?? TASHKENT;
        const map = L.map(boxRef.current, { zoomControl: true, attributionControl: true });
        map.setView([start.lat, start.lng], centre ? 16 : 12);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        }).addTo(map);
        const icon = L.divIcon({ html: pinSvg, className: "", iconSize: [32, 44], iconAnchor: [16, 42] });
        const marker = L.marker([start.lat, start.lng], { draggable: true, icon }).addTo(map);
        marker.on("dragend", () => {
          const p = marker.getLatLng();
          setCoords({ lat: p.lat, lng: p.lng });
        });
        map.on("click", (event) => {
          marker.setLatLng([event.latlng.lat, event.latlng.lng]);
          setCoords({ lat: event.latlng.lat, lng: event.latlng.lng });
        });
        mapRef.current = map;
        markerRef.current = marker;
        setCoords(centre ?? (initial ? initial : null));
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // The map is built once per open; later prop changes do not rebuild it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function search(text: string) {
    const seq = ++searchSeq.current;
    setSearching(true);
    const found = await geocode(text, locale).catch(() => []);
    if (seq !== searchSeq.current) return; // a newer search is in flight
    setSearching(false);
    setHits(found);
  }

  function runSearch(event?: React.FormEvent) {
    event?.preventDefault();
    if (query.trim().length < 2) return;
    void search(query.trim());
  }

  // Suggest while typing, without a round trip per keystroke.
  useEffect(() => {
    const text = query.trim();
    if (text.length < 3) return;
    const timer = window.setTimeout(() => void search(text), 450);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  function choose(hit: SearchHit) {
    setHits(null);
    setCoords(hit.coords);
    mapRef.current?.setView([hit.coords.lat, hit.coords.lng], 17);
    markerRef.current?.setLatLng([hit.coords.lat, hit.coords.lng]);
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={copy.mapPickTitle}>
      <div className="flex max-h-[100svh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[1.8rem] bg-white text-ink sm:max-h-[92svh] sm:rounded-[1.8rem]">
        <div className="flex items-start justify-between gap-3 px-5 pt-5">
          <div>
            <p className="font-display text-xl">{copy.mapPickTitle}</p>
            <p className="mt-0.5 text-xs text-ink-soft">{copy.mapPickHint}</p>
          </div>
          <button type="button" onClick={onCancel} aria-label={copy.coverCancel} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-black/5 hover:bg-black/10">
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <form onSubmit={runSearch} className="relative z-20 px-5 pt-4">
          <div className="flex gap-2">
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                if (event.target.value.trim().length < 3) setHits(null);
              }}
              placeholder={copy.mapSearch}
              className="min-w-0 flex-1 rounded-xl border border-line bg-white px-3.5 py-2.5 text-base outline-none focus:border-brand"
            />
            <button type="submit" disabled={searching || query.trim().length < 2} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ink text-white disabled:opacity-50" aria-label={copy.mapSearch}>
              <Search className="h-4 w-4" aria-hidden />
            </button>
          </div>
          {hits ? (
            <ul className="absolute inset-x-5 top-full z-[90] mt-1 max-h-56 overflow-y-auto rounded-xl bg-white p-1 shadow-glow ring-1 ring-line">
              {hits.length === 0 ? <li className="px-3 py-2 text-sm text-ink-soft">{copy.mapSearchEmpty}</li> : null}
              {hits.map((hit) => (
                <li key={`${hit.coords.lat}-${hit.coords.lng}`}>
                  <button type="button" onClick={() => choose(hit)} className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-brand-soft">
                    {hit.label}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </form>

        <div className="relative isolate z-0 mx-5 mt-4 h-[50svh] min-h-[16rem] overflow-hidden rounded-2xl bg-paper-2 ring-1 ring-line sm:h-[24rem]">
          <div ref={boxRef} className="h-full w-full" />
          {!ready ? (
            <div className="pointer-events-none absolute inset-0 grid place-items-center text-sm text-ink-soft">{failed ? copy.coverUploadError : copy.mapLoading}</div>
          ) : null}
        </div>

        <div className="flex items-center gap-2 px-5 pb-5 pt-4">
          <p className={cn("min-w-0 flex-1 truncate text-xs text-ink-soft", !coords && "opacity-0")}>
            {coords ? `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}` : "—"}
          </p>
          <button type="button" onClick={onCancel} className="min-h-11 rounded-full px-4 text-sm text-ink-soft hover:text-ink">
            {copy.coverCancel}
          </button>
          <button
            type="button"
            disabled={!coords}
            onClick={() => coords && onApply(coords)}
            className="min-h-11 rounded-full bg-brand-grad px-6 text-sm text-white shadow-glow disabled:opacity-50"
          >
            {copy.mapUseThis}
          </button>
        </div>
      </div>
    </div>
  );
}
