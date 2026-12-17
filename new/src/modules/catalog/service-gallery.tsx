"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { CatalogImage } from "@/shared/ui/catalog-image";

type Media = { type: "image" | "video"; src: string; poster?: string };

function PlayMark({ compact }: { compact?: boolean }) {
  return (
    <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#1c1614]/35">
      <span
        className={cn(
          "flex items-center justify-center rounded-full bg-white/95 text-ink shadow-[0_8px_28px_rgba(0,0,0,0.18)]",
          compact ? "h-10 w-10" : "h-14 w-14",
        )}
      >
        <Play className={cn("fill-current", compact ? "h-4 w-4" : "h-5 w-5")} />
      </span>
    </span>
  );
}

function Tile({
  item,
  alt,
  sizes,
  className,
  priority,
  videoLabel,
  compact,
  objectPosition,
}: {
  item: Media;
  alt: string;
  sizes: string;
  className?: string;
  priority?: boolean;
  videoLabel?: string;
  compact?: boolean;
  objectPosition?: { x?: number; y?: number };
}) {
  const src = item.type === "video" ? (item.poster ?? item.src) : item.src;
  return (
    <>
      <CatalogImage
        src={src}
        alt={alt}
        sizes={sizes}
        priority={priority}
        className={cn("object-cover", className)}
        objectPosition={objectPosition}
      />
      {item.type === "video" ? <PlayMark compact={compact} /> : null}
      {item.type === "video" && videoLabel ? (
        <span className="absolute bottom-2 left-2 rounded-full bg-[#1c1614]/80 px-2.5 py-0.5 text-xs uppercase tracking-wider text-white">
          {videoLabel}
        </span>
      ) : null}
    </>
  );
}

export function ServiceGallery({
  images,
  videos,
  alt,
  closeLabel,
  prevLabel,
  nextLabel,
  videoLabel,
  coverFocus,
}: {
  images: string[];
  videos?: string[];
  alt: string;
  closeLabel: string;
  prevLabel: string;
  nextLabel: string;
  videoLabel: string;
  coverFocus?: { x?: number; y?: number };
}) {
  const items = useMemo<Media[]>(() => {
    const photos = images.map((src) => ({ type: "image" as const, src }));
    const clips = (videos ?? []).map((src) => ({ type: "video" as const, src, poster: images[0] }));
    if (!photos.length) return clips;
    return [photos[0], ...clips, ...photos.slice(1)];
  }, [images, videos]);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const cover = items[0];
  const thumbs = items.slice(1);
  const viewer = items[active] ?? cover;
  const sideLimit = 3;
  const sideThumbs = thumbs.slice(0, sideLimit);
  const sideExtra = Math.max(0, thumbs.length - sideLimit);

  const go = useCallback(
    (dir: number) => {
      setActive((index) => (index + dir + items.length) % items.length);
    },
    [items.length],
  );

  const show = (index: number) => {
    setActive(index);
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
      if (event.key === "ArrowLeft") go(-1);
      if (event.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, go]);

  if (!cover) return null;

  const focusFor = (item: Media) => {
    if (!coverFocus || !images[0]) return undefined;
    if (item.type === "image" && item.src === images[0]) return coverFocus;
    if (item.type === "video" && item.poster === images[0]) return coverFocus;
    return undefined;
  };

  return (
    <>
      <div className={thumbs.length ? "grid gap-3 lg:grid-cols-[1.55fr_0.72fr] lg:items-stretch" : "block"}>
        <button
          type="button"
          onClick={() => show(0)}
          className={cn(
            "relative block w-full cursor-zoom-in overflow-hidden rounded-[1.6rem]",
            thumbs.length
              ? "min-h-[300px] lg:min-h-[540px] lg:h-full"
              : "aspect-[4/3] sm:aspect-[16/10] lg:min-h-[540px] lg:aspect-auto",
          )}
        >
          <Tile
            item={cover}
            alt={alt}
            sizes="(min-width: 1024px) 55vw, 100vw"
            priority
            videoLabel={videoLabel}
            objectPosition={focusFor(cover)}
          />
        </button>

        {thumbs.length > 0 ? (
          <>
            {/* Mobile / tablet: wrap grid, no inner scrollbar */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:hidden">
              {thumbs.map((item, index) => (
                <button
                  key={`${item.src}-m-${index + 1}`}
                  type="button"
                  onClick={() => show(index + 1)}
                  className="relative aspect-[4/3] w-full cursor-zoom-in overflow-hidden rounded-2xl"
                >
                  <Tile item={item} alt="" sizes="280px" videoLabel={videoLabel} compact />
                </button>
              ))}
            </div>

            {/* Desktop: fixed slots, overflow as +N on last tile — no scrollbar */}
            <div
              className={cn(
                "hidden h-full min-h-[540px] gap-3 lg:grid",
                sideThumbs.length === 1 && "grid-rows-1",
                sideThumbs.length === 2 && "grid-rows-2",
                sideThumbs.length >= 3 && "grid-rows-3",
              )}
            >
              {sideThumbs.map((item, index) => {
                const mediaIndex = index + 1;
                const isOverflowTile = sideExtra > 0 && index === sideThumbs.length - 1;
                return (
                  <button
                    key={`${item.src}-d-${mediaIndex}`}
                    type="button"
                    onClick={() => show(isOverflowTile ? sideLimit + 1 : mediaIndex)}
                    className="relative min-h-0 w-full cursor-zoom-in overflow-hidden rounded-2xl ring-1 ring-white/70 transition hover:ring-brand/30"
                  >
                    <Tile item={item} alt="" sizes="280px" videoLabel={videoLabel} compact />
                    {isOverflowTile ? (
                      <span className="absolute inset-0 flex items-center justify-center bg-[#1c1614]/45 backdrop-blur-[1px]">
                        <span className="rounded-full bg-white/95 px-3.5 py-1.5 text-sm font-medium tabular-nums text-ink shadow-[0_8px_24px_rgba(0,0,0,0.16)]">
                          +{sideExtra}
                        </span>
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </>
        ) : null}
      </div>

      {open
        ? createPortal(
            <div
              className="fixed inset-0 z-[80] flex flex-col bg-[#1c1614]/92 px-3 py-4 sm:px-8 sm:py-6"
              role="dialog"
              aria-modal="true"
              aria-label={alt}
              onClick={() => setOpen(false)}
            >
              <div className="flex items-center justify-between text-white/80">
                <p className="text-sm tabular-nums">
                  {active + 1} / {items.length}
                </p>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                  aria-label={closeLabel}
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="relative flex min-h-0 flex-1 items-center justify-center" onClick={(event) => event.stopPropagation()}>
                {items.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => go(-1)}
                    className="absolute left-1 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:left-0 sm:h-12 sm:w-12"
                    aria-label={prevLabel}
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </button>
                ) : null}

                <div className="relative flex h-[min(72vh,780px)] w-full max-w-5xl items-center justify-center px-12 sm:px-16">
                  {viewer.type === "video" ? (
                    <video
                      key={viewer.src}
                      src={viewer.src}
                      poster={viewer.poster}
                      controls
                      autoPlay
                      playsInline
                      preload="metadata"
                      className="max-h-full max-w-full rounded-2xl bg-black"
                    />
                  ) : (
                    <div className="relative h-full w-full">
                      <CatalogImage src={viewer.src} alt={alt} sizes="90vw" className="object-contain" />
                    </div>
                  )}
                </div>

                {items.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => go(1)}
                    className="absolute right-1 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 sm:right-0 sm:h-12 sm:w-12"
                    aria-label={nextLabel}
                  >
                    <ChevronRight className="h-6 w-6" />
                  </button>
                ) : null}
              </div>

              {items.length > 1 ? (
                <div
                  className="mt-4 flex justify-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                  onClick={(event) => event.stopPropagation()}
                >
                  {items.map((item, index) => (
                    <button
                      key={`${item.src}-strip-${index}`}
                      type="button"
                      onClick={() => setActive(index)}
                      className={cn(
                        "relative h-16 w-24 shrink-0 overflow-hidden rounded-xl ring-2 transition",
                        index === active ? "ring-champagne" : "ring-transparent opacity-70 hover:opacity-100",
                      )}
                    >
                      <Tile item={item} alt="" sizes="96px" videoLabel={videoLabel} compact />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
