import type { InvitationOrnament } from "@/modules/workspace/invitation-templates";
import { cn } from "@/shared/lib/cn";

/* Decorative SVG pieces used by the invitation templates. All are `aria-hidden` and use currentColor. */

export function BotanicalSprig({ className, flip = false }: { className?: string; flip?: boolean }) {
  return (
    <svg viewBox="0 0 200 120" className={cn(flip && "-scale-x-100", className)} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden>
      <path d="M4 116C40 92 70 70 120 46c26-12 48-20 74-26" />
      <path d="M62 76c-10-14-10-30-2-42 10 8 14 24 2 42zM90 60c-14-6-24-18-26-32 14 2 26 14 26 32zM116 48c-4-16 2-32 14-40 6 14 2 30-14 40zM144 36c-14-2-26-12-30-26 14-2 26 8 30 26zM170 28c-2-14 6-26 18-30 2 12-6 24-18 30z" />
      <path d="M40 100c-8-8-10-20-6-30 8 6 10 18 6 30zM24 108c-10-2-16-10-18-18 8 0 16 6 18 18z" />
    </svg>
  );
}

export function SunArcs({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 170" className={className} fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
      <path d="M10 166a150 150 0 0 1 300 0" />
      <path d="M40 166a120 120 0 0 1 240 0" />
      <path d="M70 166a90 90 0 0 1 180 0" />
      <path d="M100 166a60 60 0 0 1 120 0" />
      <circle cx="160" cy="166" r="28" fill="currentColor" fillOpacity="0.25" stroke="none" />
    </svg>
  );
}

export function GirihStar({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
      <path d="M32 2l8 22 22 8-22 8-8 22-8-22L2 32l22-8z" />
      <path d="M32 14l5 13 13 5-13 5-5 13-5-13-13-5 13-5z" />
      <circle cx="32" cy="32" r="3" fill="currentColor" />
    </svg>
  );
}

export function Sparkle({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12 7-1 11-5 12-12z" />
    </svg>
  );
}

/** Six-armed snowflake with small branches on each arm. */
export function Snowflake({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <path d="M32 6v52M9.5 19l45 26M9.5 45l45-26" />
      <path d="M32 14l-5-5M32 14l5-5M32 50l-5 5M32 50l5 5M16.4 23l-6.8-1.8M16.4 23l-1.8-6.8M47.6 41l6.8 1.8M47.6 41l1.8 6.8M16.4 41l-6.8 1.8M16.4 41l-1.8 6.8M47.6 23l6.8-1.8M47.6 23l1.8-6.8" />
    </svg>
  );
}

/** Suzani-style rosette: eight petals around a pomegranate heart. */
export function SuzaniRosette({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden>
      <g>
        <path d="M60 10c8 12 8 24 0 36-8-12-8-24 0-36z" />
        <path d="M60 10c8 12 8 24 0 36-8-12-8-24 0-36z" transform="rotate(45 60 60)" />
        <path d="M60 10c8 12 8 24 0 36-8-12-8-24 0-36z" transform="rotate(90 60 60)" />
        <path d="M60 10c8 12 8 24 0 36-8-12-8-24 0-36z" transform="rotate(135 60 60)" />
        <path d="M60 10c8 12 8 24 0 36-8-12-8-24 0-36z" transform="rotate(180 60 60)" />
        <path d="M60 10c8 12 8 24 0 36-8-12-8-24 0-36z" transform="rotate(225 60 60)" />
        <path d="M60 10c8 12 8 24 0 36-8-12-8-24 0-36z" transform="rotate(270 60 60)" />
        <path d="M60 10c8 12 8 24 0 36-8-12-8-24 0-36z" transform="rotate(315 60 60)" />
      </g>
      <circle cx="60" cy="60" r="11" />
      <circle cx="60" cy="60" r="4" fill="currentColor" stroke="none" />
      <circle cx="60" cy="60" r="52" strokeDasharray="2 6" />
    </svg>
  );
}

/** A string of fairy lights sagging across the top: wire plus glowing bulbs. */
export function StringLights({ className }: { className?: string }) {
  const bulbs = [20, 62, 104, 146, 188, 230, 272, 314, 356, 398];
  const y = (x: number) => 10 + 22 * Math.sin((x / 420) * Math.PI);
  return (
    <svg viewBox="0 0 420 60" className={className} fill="none" aria-hidden>
      <path d="M0 8c80 40 130 40 210 24s130-16 210-24" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.2" />
      {bulbs.map((x, i) => (
        <g key={x} transform={`translate(${x} ${y(x).toFixed(2)})`}>
          <circle r="9" fill="currentColor" fillOpacity="0.14" />
          <circle r="3.4" fill="currentColor" fillOpacity={i % 3 === 1 ? 0.95 : 0.75} />
          <path d="M0-6v-4" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.2" />
        </g>
      ))}
    </svg>
  );
}

/** Window frost: a branching ice fern grown from one corner. */
export function FrostFern({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={className} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" aria-hidden>
      <path d="M4 116C30 90 60 60 110 10" />
      <path d="M30 90l-6-20M30 90l20-4M44 76l-4-20M44 76l20-2M58 62l-2-18M58 62l18 0M72 48l0-16M72 48l16 2M86 34l2-14M86 34l14 4" />
      <path d="M24 70l-8-6M24 70l-10 4M40 56l-8-6M40 56l-10 2M56 44l-6-8M74 32l-4-10M90 20l-2-10" strokeOpacity="0.7" />
      <path d="M50 86l-4 18M50 86l16 6M64 74l-2 18M64 74l18 4M80 62l2 16M80 62l16 2M96 46l6 12M96 46l14-2" strokeOpacity="0.8" />
    </svg>
  );
}

/** A firework burst: rays from the centre with sparks at the tips. */
export function Firework({ className }: { className?: string }) {
  const rays = Array.from({ length: 16 }, (_, i) => (i * 360) / 16);
  const rad = (d: number) => (d * Math.PI) / 180;
  return (
    <svg viewBox="0 0 200 200" className={className} fill="none" stroke="currentColor" strokeLinecap="round" aria-hidden>
      {rays.map((deg, i) => {
        const long = i % 2 === 0;
        const r1 = long ? 22 : 34;
        const r2 = long ? 92 : 68;
        const x1 = (100 + r1 * Math.cos(rad(deg))).toFixed(2);
        const y1 = (100 + r1 * Math.sin(rad(deg))).toFixed(2);
        const x2 = (100 + r2 * Math.cos(rad(deg))).toFixed(2);
        const y2 = (100 + r2 * Math.sin(rad(deg))).toFixed(2);
        return (
          <g key={deg}>
            <path d={`M${x1} ${y1}L${x2} ${y2}`} strokeWidth={long ? 1.4 : 1} strokeOpacity={long ? 0.9 : 0.55} />
            <circle cx={x2} cy={y2} r={long ? 2.4 : 1.6} fill="currentColor" stroke="none" />
          </g>
        );
      })}
      <circle cx="100" cy="100" r="5" fill="currentColor" stroke="none" fillOpacity="0.9" />
    </svg>
  );
}

/** A fir sprig: a stem with needle pairs, denser toward the tip. */
export function PineSprig({ className, flip = false }: { className?: string; flip?: boolean }) {
  const needles = Array.from({ length: 11 }, (_, i) => 20 + i * 15);
  return (
    <svg viewBox="0 0 200 90" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden style={flip ? { transform: "scaleX(-1)" } : undefined}>
      <path d="M8 70C60 60 120 40 194 14" strokeWidth="2" />
      {needles.map((x, i) => {
        const y = 70 - ((x - 8) / 186) * 56;
        const len = 14 + (i % 3) * 3;
        return <path key={x} d={`M${x} ${y.toFixed(1)}l${(-len * 0.55).toFixed(1)} ${(-len * 0.8).toFixed(1)}M${x} ${y.toFixed(1)}l${(len * 0.1).toFixed(1)} ${(len * 0.95).toFixed(1)}`} strokeOpacity={0.85} />;
      })}
      <circle cx="40" cy="78" r="3.2" fill="currentColor" stroke="none" fillOpacity="0.8" />
      <circle cx="48" cy="84" r="2.6" fill="currentColor" stroke="none" fillOpacity="0.8" />
    </svg>
  );
}

export function DecoFan({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 120" className={className} fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
      <path d="M120 118V8M120 118L30 28M120 118l90-90M120 118L8 70M120 118l112-48M120 118L60 10M120 118l60-108" />
      <path d="M40 118a80 80 0 0 1 160 0M70 118a50 50 0 0 1 100 0" />
      <path d="M0 118h240" strokeWidth="2" />
    </svg>
  );
}

export function IkatBand({ className }: { className?: string }) {
  // One chevron line with a small diamond in every valley — the classic adras motif.
  return (
    <svg viewBox="0 0 240 24" className={className} fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" preserveAspectRatio="none" aria-hidden>
      <path d="M0 16l15-10 15 10 15-10 15 10 15-10 15 10 15-10 15 10 15-10 15 10 15-10 15 10 15-10 15 10 15-10 15 10" fill="none" />
      <path d="M30 16l3 3-3 3-3-3zM60 16l3 3-3 3-3-3zM90 16l3 3-3 3-3-3zM120 16l3 3-3 3-3-3zM150 16l3 3-3 3-3-3zM180 16l3 3-3 3-3-3zM210 16l3 3-3 3-3-3z" stroke="none" opacity="0.8" />
    </svg>
  );
}

export function Constellation({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 60" className={className} fill="currentColor" stroke="currentColor" strokeWidth="0.8" aria-hidden>
      <path d="M12 44L52 20l36 14 40-24 48 30" fill="none" opacity="0.5" />
      <circle cx="12" cy="44" r="2.2" />
      <circle cx="52" cy="20" r="3" />
      <circle cx="88" cy="34" r="1.8" />
      <circle cx="128" cy="10" r="3.4" />
      <circle cx="176" cy="40" r="2.4" />
    </svg>
  );
}

export function Moon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} fill="currentColor" aria-hidden>
      <path d="M44 6a26 26 0 1 0 14 46A22 22 0 0 1 44 6z" />
    </svg>
  );
}

/** Two laurel branches around a circle, built from leaf pairs along an arc (drawn once per module). */
function laurelBranch(startDeg: number, endDeg: number, leaves: number, r: number, cx: number, cy: number, leafScale = 1) {
  const rad = (d: number) => (d * Math.PI) / 180;
  // Two decimals: Node and browsers print the last digit of a float differently, which would break hydration.
  const n = (value: number) => value.toFixed(2);
  const stem = `M${n(cx + r * Math.cos(rad(startDeg)))} ${n(cy + r * Math.sin(rad(startDeg)))} A${r} ${r} 0 0 1 ${n(cx + r * Math.cos(rad(endDeg)))} ${n(cy + r * Math.sin(rad(endDeg)))}`;
  const parts: string[] = [];
  for (let i = 1; i <= leaves; i += 1) {
    const t = startDeg + ((endDeg - startDeg) * i) / (leaves + 1);
    const px = cx + r * Math.cos(rad(t));
    const py = cy + r * Math.sin(rad(t));
    // Leaves taper toward the branch tip; each pair points along the branch, one leaf in, one out.
    const size = (22 + 14 * (1 - i / leaves)) * leafScale;
    const angle = t + 90 + 34;
    const angle2 = t + 90 - 34;
    const leaf = (a: number, inward: boolean) => {
      const dir = inward ? -1 : 1;
      const ox = px + dir * 3 * Math.cos(rad(t));
      const oy = py + dir * 3 * Math.sin(rad(t));
      // A pointed leaf: two mirrored curves from the stem to the tip.
      return `M${n(ox)} ${n(oy)} q${n(size * 0.5 * Math.cos(rad(a - 26)))} ${n(size * 0.5 * Math.sin(rad(a - 26)))} ${n(size * Math.cos(rad(a)))} ${n(size * Math.sin(rad(a)))} q${n(-size * 0.5 * Math.cos(rad(a - 26)))} ${n(-size * 0.5 * Math.sin(rad(a - 26)))} ${n(-size * Math.cos(rad(a)))} ${n(-size * Math.sin(rad(a)))}z`;
    };
    parts.push(leaf(angle, false), leaf(angle2, true));
  }
  return { stem, leaves: parts.join(" ") };
}

const wreathLeft = laurelBranch(112, 248, 14, 162, 200, 200);
const wreathRight = laurelBranch(-68, 68, 14, 162, 200, 200);

export function LaurelWreath({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden>
      <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <path d={wreathLeft.stem} />
        <path d={wreathRight.stem} />
      </g>
      <g fill="currentColor" fillOpacity="0.9">
        <path d={wreathLeft.leaves} />
        <path d={wreathRight.leaves} />
      </g>
      <g fill="currentColor">
        <circle cx="200" cy="30" r="3" />
        <circle cx="200" cy="370" r="3" />
      </g>
    </svg>
  );
}

export function LaurelSprig({ className, flip = false }: { className?: string; flip?: boolean }) {
  const b = laurelBranch(200, 340, 6, 60, 60, 70, 0.55);
  return (
    <svg viewBox="0 0 120 60" className={cn(flip && "-scale-x-100", className)} aria-hidden>
      <path d={b.stem} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d={b.leaves} fill="currentColor" fillOpacity="0.85" />
    </svg>
  );
}

/** Section divider in the template's visual language. */
export function Divider({ ornament, className }: { ornament: InvitationOrnament; className?: string }) {
  const line = "h-px flex-1 bg-gradient-to-r from-transparent via-(--inv-accent-2) to-transparent";
  if (ornament === "botanical") {
    return (
      <div className={cn("flex items-center justify-center text-(--inv-accent)", className)} aria-hidden>
        <BotanicalSprig className="h-8 w-16 opacity-80" flip />
        <span className="mx-2 h-1 w-1 rounded-full bg-current" />
        <BotanicalSprig className="h-8 w-16 opacity-80" />
      </div>
    );
  }
  if (ornament === "girih") {
    return (
      <div className={cn("flex items-center gap-3 text-(--inv-accent)", className)} aria-hidden>
        <span className={line} />
        <GirihStar className="h-7 w-7" />
        <span className={line} />
      </div>
    );
  }
  if (ornament === "sun") {
    return (
      <div className={cn("flex items-center gap-3 text-(--inv-accent)", className)} aria-hidden>
        <span className={line} />
        <span className="h-2.5 w-2.5 rounded-full bg-current" />
        <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
        <span className="h-2.5 w-2.5 rounded-full bg-current" />
        <span className={line} />
      </div>
    );
  }
  if (ornament === "sparkle") {
    return (
      <div className={cn("flex items-center justify-center gap-2 text-(--inv-accent)", className)} aria-hidden>
        <Sparkle className="h-2.5 w-2.5 opacity-60" />
        <Sparkle className="h-4 w-4" />
        <Sparkle className="h-2.5 w-2.5 opacity-60" />
      </div>
    );
  }
  if (ornament === "watercolor") {
    return (
      <div className={cn("flex items-center justify-center gap-2 text-(--inv-accent)", className)} aria-hidden>
        <span className="h-1.5 w-1.5 rounded-full bg-current opacity-40" />
        <span className="h-2 w-2 rounded-full bg-current opacity-70" />
        <span className="h-2.5 w-2.5 rounded-full bg-current" />
        <span className="h-2 w-2 rounded-full bg-current opacity-70" />
        <span className="h-1.5 w-1.5 rounded-full bg-current opacity-40" />
      </div>
    );
  }
  if (ornament === "wreath") {
    return (
      <div className={cn("flex items-center justify-center text-(--inv-accent)", className)} aria-hidden>
        <LaurelSprig className="h-6 w-12 opacity-85" />
        <span className="mx-2 h-1.5 w-1.5 rounded-full bg-current" />
        <LaurelSprig className="h-6 w-12 opacity-85" flip />
      </div>
    );
  }
  if (ornament === "deco") {
    return (
      <div className={cn("flex items-center gap-3 text-(--inv-accent-2)", className)} aria-hidden>
        <span className={line} />
        <span className="flex items-end gap-0.5">
          <span className="h-2 w-0.5 bg-current" />
          <span className="h-3.5 w-0.5 bg-current" />
          <span className="h-5 w-0.5 bg-current" />
          <span className="h-3.5 w-0.5 bg-current" />
          <span className="h-2 w-0.5 bg-current" />
        </span>
        <span className={line} />
      </div>
    );
  }
  if (ornament === "ikat") {
    return (
      <div className={cn("flex items-center justify-center text-(--inv-accent-2)", className)} aria-hidden>
        <IkatBand className="h-4 w-40" />
      </div>
    );
  }
  if (ornament === "stars") {
    return (
      <div className={cn("flex items-center justify-center text-(--inv-accent)", className)} aria-hidden>
        <Constellation className="h-7 w-44 opacity-80" />
      </div>
    );
  }
  if (ornament === "snow") {
    return (
      <div className={cn("flex items-center gap-3 text-(--inv-accent)", className)} aria-hidden>
        <span className={line} />
        <Snowflake className="h-5 w-5 text-(--inv-accent-2)" />
        <span className={line} />
      </div>
    );
  }
  if (ornament === "suzani") {
    return (
      <div className={cn("flex items-center gap-3 text-(--inv-accent)", className)} aria-hidden>
        <span className={line} />
        <SuzaniRosette className="h-6 w-6" />
        <span className={line} />
      </div>
    );
  }
  if (ornament === "garland") {
    return (
      <div className={cn("flex items-center justify-center gap-2.5 text-(--inv-accent)", className)} aria-hidden>
        <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
        <span className="h-2 w-2 rounded-full bg-current opacity-80" />
        <span className="h-2.5 w-2.5 rounded-full bg-current" />
        <span className="h-2 w-2 rounded-full bg-current opacity-80" />
        <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
      </div>
    );
  }
  if (ornament === "frostfern") {
    return (
      <div className={cn("flex items-center gap-3 text-(--inv-accent)", className)} aria-hidden>
        <span className={line} />
        <Snowflake className="h-4 w-4" />
        <span className={line} />
      </div>
    );
  }
  if (ornament === "fireworks") {
    return (
      <div className={cn("flex items-center justify-center gap-4 text-(--inv-accent)", className)} aria-hidden>
        <Sparkle className="h-2.5 w-2.5 text-(--inv-accent-2)" />
        <Firework className="h-8 w-8" />
        <Sparkle className="h-2.5 w-2.5 text-(--inv-accent-2)" />
      </div>
    );
  }
  if (ornament === "pine") {
    return (
      <div className={cn("flex items-center justify-center gap-2 text-(--inv-accent)", className)} aria-hidden>
        <PineSprig className="h-5 w-12" flip />
        <span className="h-1.5 w-1.5 rounded-full bg-(--inv-accent-2)" />
        <PineSprig className="h-5 w-12" />
      </div>
    );
  }
  if (ornament === "gold") {
    return (
      <div className={cn("flex items-center gap-3 text-(--inv-accent)", className)} aria-hidden>
        <span className={line} />
        <span className="h-2 w-2 rotate-45 border border-current" />
        <span className={line} />
      </div>
    );
  }
  return (
    <div className={cn("flex items-center justify-center text-(--inv-accent)", className)} aria-hidden>
      <span className="h-px w-16 bg-current opacity-60" />
    </div>
  );
}

/** Inset double frame drawn over a full-bleed photo. */
export function DoubleFrame({ className }: { className?: string }) {
  return (
    <div className={cn("pointer-events-none absolute inset-0", className)} aria-hidden>
      <div className="absolute inset-4 border border-(--inv-accent)/60" />
      <div className="absolute inset-[1.35rem] border border-(--inv-accent)/30" />
    </div>
  );
}

/** One rose petal, drawn once and tinted with currentColor. */
function Petal({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 32" className={className} fill="currentColor" aria-hidden>
      <path d="M12 0C20 8 24 18 12 32 0 18 4 8 12 0z" />
    </svg>
  );
}

/** Slow petal fall for the hero. Positions are fixed (no randomness) so server and client render the same; motion is CSS only. */
const PETALS = [
  { left: 6, size: 14, delay: 0, duration: 13, tone: 0 },
  { left: 17, size: 10, delay: 4, duration: 16, tone: 1 },
  { left: 28, size: 16, delay: 8, duration: 14, tone: 0 },
  { left: 39, size: 9, delay: 2, duration: 18, tone: 1 },
  { left: 50, size: 13, delay: 10, duration: 15, tone: 0 },
  { left: 61, size: 11, delay: 6, duration: 17, tone: 1 },
  { left: 72, size: 15, delay: 1, duration: 14, tone: 0 },
  { left: 83, size: 10, delay: 9, duration: 16, tone: 1 },
  { left: 93, size: 13, delay: 5, duration: 13, tone: 0 },
];

export function FallingPetals({ className }: { className?: string }) {
  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)} aria-hidden>
      {PETALS.map((p) => (
        <span
          key={p.left}
          className={cn("inv-petal absolute -top-8 block", p.tone ? "text-(--inv-accent-2)" : "text-(--inv-accent)")}
          style={{ left: `${p.left}%`, width: p.size, height: p.size * 1.33, animationDelay: `-${p.delay}s`, animationDuration: `${p.duration}s` }}
        >
          <Petal className="h-full w-full" />
        </span>
      ))}
    </div>
  );
}
