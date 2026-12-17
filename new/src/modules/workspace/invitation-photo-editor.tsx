"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { RotateCcw, RotateCw, X } from "lucide-react";
import type { Dictionary } from "@/shared/i18n/dictionaries";
import { cn } from "@/shared/lib/cn";

const MAX_ZOOM = 4;
const OUTPUT_MAX = 1600;

type Frame = { aspect: number; shapeClass: string };
type Offset = { x: number; y: number };

export type PhotoEditorResult = { blob: Blob; previewUrl: string };

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("image"));
    image.src = src;
  });
}

/** Width/height of the image after rotation by a multiple of 90°. */
function rotatedSize(image: HTMLImageElement, rotation: number) {
  const quarter = ((rotation % 360) + 360) % 360;
  return quarter === 90 || quarter === 270
    ? { w: image.naturalHeight, h: image.naturalWidth }
    : { w: image.naturalWidth, h: image.naturalHeight };
}

/**
 * Instagram-style crop: the photo sits inside a frame shaped like the template's photo slot,
 * the user drags, pinches or scrolls to zoom, and the visible part is exported as a JPEG.
 */
export function InvitationPhotoEditor({
  file,
  frame,
  dictionary,
  onApply,
  onCancel,
}: {
  file: File | Blob;
  frame: Frame;
  dictionary: Dictionary;
  onApply: (result: PhotoEditorResult) => void;
  onCancel: () => void;
}) {
  const copy = dictionary.invitations;
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 });
  const [frameSize, setFrameSize] = useState({ w: 0, h: 0 });
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Offset>());
  const gesture = useRef<{
    offset: Offset;
    center: Offset;
    distance: number;
    zoom: number;
  } | null>(null);

  useEffect(() => {
    const url = URL.createObjectURL(file);
    let cancelled = false;
    loadImage(url)
      .then((loaded) => {
        if (!cancelled) setImage(loaded);
      })
      .catch(() => {
        // The object URL was revoked by an unmount (e.g. StrictMode's double effect); nothing to show.
      });
    return () => {
      cancelled = true;
      URL.revokeObjectURL(url);
    };
  }, [file]);

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const measure = () => {
      const width = box.clientWidth;
      setFrameSize({ w: width, h: Math.round(width / frame.aspect) });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [frame.aspect]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);

  // Scale at which the rotated image exactly covers the frame; zoom multiplies it.
  const baseScale =
    image && frameSize.w
      ? Math.max(
          frameSize.w / rotatedSize(image, rotation).w,
          frameSize.h / rotatedSize(image, rotation).h,
        )
      : 1;
  const scale = baseScale * zoom;

  const clamp = useCallback(
    (next: Offset, nextZoom = zoom, nextRotation = rotation): Offset => {
      if (!image || !frameSize.w) return next;
      const size = rotatedSize(image, nextRotation);
      const s = baseScale * nextZoom;
      const maxX = Math.max(0, (size.w * s - frameSize.w) / 2);
      const maxY = Math.max(0, (size.h * s - frameSize.h) / 2);
      return {
        x: Math.min(maxX, Math.max(-maxX, next.x)),
        y: Math.min(maxY, Math.max(-maxY, next.y)),
      };
    },
    [image, frameSize, baseScale, zoom, rotation],
  );

  function applyZoom(nextZoom: number, around?: Offset) {
    const z = Math.min(MAX_ZOOM, Math.max(1, nextZoom));
    const ratio = z / zoom;
    // Keep the point under the cursor/fingers still while zooming.
    const pivot = around ?? { x: 0, y: 0 };
    const next = {
      x: pivot.x + (offset.x - pivot.x) * ratio,
      y: pivot.y + (offset.y - pivot.y) * ratio,
    };
    setZoom(z);
    setOffset(clamp(next, z));
  }

  function rotate(delta: number) {
    const next = (rotation + delta + 360) % 360;
    setRotation(next);
    setOffset((current) => clamp(current, zoom, next));
  }

  function framePoint(event: { clientX: number; clientY: number }): Offset {
    const rect = boxRef.current!.getBoundingClientRect();
    return {
      x: event.clientX - rect.left - rect.width / 2,
      y: event.clientY - rect.top - rect.height / 2,
    };
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, framePoint(event));
    startGesture();
    setDragging(true);
  }

  function startGesture() {
    const points = [...pointers.current.values()];
    if (points.length === 0) return;
    const center = points.reduce(
      (acc, p) => ({
        x: acc.x + p.x / points.length,
        y: acc.y + p.y / points.length,
      }),
      { x: 0, y: 0 },
    );
    const distance =
      points.length > 1
        ? Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y)
        : 0;
    gesture.current = { offset, center, distance, zoom };
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(event.pointerId) || !gesture.current) return;
    pointers.current.set(event.pointerId, framePoint(event));
    const points = [...pointers.current.values()];
    const start = gesture.current;
    const center = points.reduce(
      (acc, p) => ({
        x: acc.x + p.x / points.length,
        y: acc.y + p.y / points.length,
      }),
      { x: 0, y: 0 },
    );
    let nextZoom = start.zoom;
    if (points.length > 1 && start.distance > 0) {
      const distance = Math.hypot(
        points[0].x - points[1].x,
        points[0].y - points[1].y,
      );
      nextZoom = Math.min(
        MAX_ZOOM,
        Math.max(1, (start.zoom * distance) / start.distance),
      );
    }
    const ratio = nextZoom / start.zoom;
    const next = {
      x: center.x + (start.offset.x - start.center.x) * ratio,
      y: center.y + (start.offset.y - start.center.y) * ratio,
    };
    setZoom(nextZoom);
    setOffset(clamp(next, nextZoom));
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size === 0) {
      gesture.current = null;
      setDragging(false);
    } else {
      startGesture();
    }
  }

  // React registers wheel listeners as passive, so a native one is needed to stop the page from scrolling.
  const applyZoomRef = useRef(applyZoom);
  applyZoomRef.current = applyZoom;
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const rect = box.getBoundingClientRect();
      applyZoomRef.current(zoomRef.current * (event.deltaY < 0 ? 1.08 : 0.92), {
        x: event.clientX - rect.left - rect.width / 2,
        y: event.clientY - rect.top - rect.height / 2,
      });
    };
    box.addEventListener("wheel", onWheel, { passive: false });
    return () => box.removeEventListener("wheel", onWheel);
  }, []);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  async function apply() {
    if (!image || !frameSize.w) return;
    setBusy(true);
    const pixelsPerFramePx = 1 / scale;
    const outW = Math.min(
      OUTPUT_MAX,
      Math.round(frameSize.w * pixelsPerFramePx),
    );
    const outH = Math.round(outW / frame.aspect);
    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d")!;
    const k = outW / frameSize.w;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, outW, outH);
    ctx.translate(outW / 2, outH / 2);
    ctx.scale(k, k);
    ctx.translate(offset.x, offset.y);
    ctx.scale(scale, scale);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.88),
    );
    setBusy(false);
    if (!blob) return;
    onApply({ blob, previewUrl: URL.createObjectURL(blob) });
  }

  const imageStyle = image
    ? {
        width: image.naturalWidth,
        height: image.naturalHeight,
        transform: `translate(-50%, -50%) translate(${offset.x}px, ${offset.y}px) scale(${scale}) rotate(${rotation}deg)`,
      }
    : undefined;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/80 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={copy.coverEditTitle}
    >
      <div className="flex max-h-[100svh] w-full max-w-md flex-col overflow-hidden rounded-t-[1.8rem] bg-[#141211] text-white sm:max-h-[92svh] sm:rounded-[1.8rem]">
        <div className="flex items-center justify-between px-5 pt-5">
          <div>
            <p className="font-display text-xl">{copy.coverEditTitle}</p>
            <p className="mt-0.5 text-xs text-white/60">{copy.coverEditHint}</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={copy.coverCancel}
            className="grid h-10 w-10 place-items-center rounded-full bg-white/10 hover:bg-white/20"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        <div className="px-5 pt-5">
          <div
            ref={boxRef}
            // Tall frames (9:16) shrink so the whole editor still fits a phone screen.
            style={{
              maxWidth: `min(100%, calc((100svh - 17rem) * ${frame.aspect}))`,
            }}
            className="mx-auto"
          >
            <div
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              className={cn(
                "relative w-full touch-none select-none overflow-hidden bg-black",
                dragging ? "cursor-grabbing" : "cursor-grab",
              )}
              style={{
                height: frameSize.h || undefined,
                aspectRatio: frameSize.h ? undefined : String(frame.aspect),
              }}
            >
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={image.src}
                  alt=""
                  draggable={false}
                  className="absolute left-1/2 top-1/2 max-w-none origin-center"
                  style={imageStyle}
                />
              ) : (
                <div className="absolute inset-0 grid place-items-center text-sm text-white/60">
                  …
                </div>
              )}
              {/* Mask: dims everything outside the template's photo shape. */}
              <div
                className={cn(
                  "pointer-events-none absolute inset-0 shadow-[0_0_0_999px_rgba(0,0,0,0.6)] ring-1 ring-white/70",
                  frame.shapeClass,
                )}
                aria-hidden
              />
              <div
                className={cn(
                  "pointer-events-none absolute inset-0 transition-opacity",
                  dragging ? "opacity-100" : "opacity-0",
                )}
                aria-hidden
              >
                <span className="absolute inset-y-0 left-1/3 w-px bg-white/40" />
                <span className="absolute inset-y-0 left-2/3 w-px bg-white/40" />
                <span className="absolute inset-x-0 top-1/3 h-px bg-white/40" />
                <span className="absolute inset-x-0 top-2/3 h-px bg-white/40" />
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-4 px-5 pb-5 pt-4">
          <label className="flex items-center gap-3 text-xs uppercase tracking-[0.18em] text-white/60">
            <span className="w-16 shrink-0">{copy.coverZoom}</span>
            <input
              type="range"
              min={1}
              max={MAX_ZOOM}
              step={0.01}
              value={zoom}
              onChange={(event) => applyZoom(Number(event.target.value))}
              className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-white/20 accent-white"
              aria-label={copy.coverZoom}
            />
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => rotate(-90)}
              aria-label={copy.coverRotate}
              className="grid h-11 w-11 place-items-center rounded-full bg-white/10 hover:bg-white/20"
            >
              <RotateCcw className="h-5 w-5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => rotate(90)}
              aria-label={copy.coverRotate}
              className="grid h-11 w-11 place-items-center rounded-full bg-white/10 hover:bg-white/20"
            >
              <RotateCw className="h-5 w-5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="ml-auto min-h-11 rounded-full px-4 text-sm text-white/70 hover:text-white"
            >
              {copy.coverCancel}
            </button>
            <button
              type="button"
              onClick={apply}
              disabled={!image || busy}
              className="min-h-11 rounded-full bg-white px-6 text-sm font-medium text-[#141211] transition hover:bg-white/90 disabled:opacity-50"
            >
              {copy.coverApply}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
