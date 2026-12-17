"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Search } from "lucide-react";
import { geocodeVenue, type GeoHit } from "@/modules/workspace/invitation-geocode";
import type { Dictionary } from "@/shared/i18n/dictionaries";

/**
 * One search box that fills venue, city, address and the map pin from a single hit.
 * The fields below it stay editable, so manual entry is always possible.
 */
export function InvitationVenueSearch({ locale, dictionary, onPick }: { locale: string; dictionary: Dictionary; onPick: (hit: GeoHit) => void }) {
  const copy = dictionary.invitations;
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<GeoHit[] | null>(null);
  const [searching, setSearching] = useState(false);
  const seq = useRef(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus on desktop only: on a phone an auto-opened keyboard hides half the step.
  useEffect(() => {
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) inputRef.current?.focus();
  }, []);

  async function search(text: string) {
    const mine = ++seq.current;
    setSearching(true);
    const found = await geocodeVenue(text, locale).catch(() => []);
    if (mine !== seq.current) return;
    setSearching(false);
    setHits(found);
  }

  useEffect(() => {
    const text = query.trim();
    if (text.length < 3) return;
    const timer = window.setTimeout(() => void search(text), 450);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  // Close the suggestions when focus leaves the box.
  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) setHits(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, []);

  function choose(hit: GeoHit) {
    setHits(null);
    setQuery("");
    onPick(hit);
  }

  return (
    <div ref={boxRef} className="relative">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" aria-hidden />
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            if (event.target.value.trim().length < 3) setHits(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              if (query.trim().length >= 2) void search(query.trim());
            }
            if (event.key === "Escape") setHits(null);
          }}
          placeholder={copy.placeSearch}
          className="w-full rounded-xl border border-brand/40 bg-brand-soft/40 py-3 pl-10 pr-10 text-base outline-none transition focus:border-brand focus:bg-white"
        />
        {searching ? <Loader2 className="absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-ink-soft" aria-hidden /> : null}
      </div>
      <p className="mt-1.5 text-xs text-ink-soft">{copy.placeSearchHint}</p>
      {hits ? (
        <ul className="absolute inset-x-0 top-[calc(100%-1.25rem)] z-30 max-h-64 overflow-y-auto rounded-xl bg-white p-1 shadow-glow ring-1 ring-line">
          {hits.length === 0 ? <li className="px-3 py-2 text-sm text-ink-soft">{copy.mapSearchEmpty}</li> : null}
          {hits.map((hit) => (
            <li key={`${hit.coords.lat}-${hit.coords.lng}`}>
              <button type="button" onClick={() => choose(hit)} className="block w-full rounded-lg px-3 py-2 text-left hover:bg-brand-soft">
                <span className="block text-sm text-ink">{hit.name || hit.address || hit.city || hit.label}</span>
                <span className="block truncate text-xs text-ink-soft">{hit.name ? [hit.address, hit.city].filter(Boolean).join(" · ") || hit.label : hit.label}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
