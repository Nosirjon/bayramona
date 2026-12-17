import Image from "next/image";
import { cn } from "@/shared/lib/cn";

/** Toys on threads: side offset, thread length, size, swing time and how far out of focus they are. */
const toys = [
  { place: "left-[1%] sm:left-[2.2%]", thread: "h-[5.5rem] lg:h-60", size: "w-11 md:w-14 lg:w-[5.2rem]", time: 7, delay: -2, look: "" },
  { place: "left-[16%] hidden md:block", thread: "h-36", size: "w-11", time: 5.6, delay: -1, look: "opacity-75 blur-[1px]" },
  { place: "left-[25%] hidden lg:block", thread: "h-28", size: "w-6", time: 5, delay: -3, look: "opacity-45 blur-[3px]" },
  { place: "right-[21%] hidden lg:block", thread: "h-32", size: "w-7", time: 5.2, delay: -1.6, look: "opacity-40 blur-[3px]" },
  { place: "right-[3%] md:right-[10%] lg:right-[9%]", thread: "h-[4.75rem] lg:h-52", size: "w-9 md:w-12 lg:w-[4.7rem]", time: 6.4, delay: -4, look: "" },
  { place: "right-[2.6%] hidden md:block", thread: "h-[7.5rem]", size: "w-11", time: 5.8, delay: -2.4, look: "opacity-80 blur-[0.6px]" },
];

/** Gold dust: left %, top %, size px, delay s. Fixed, so server and client draw the same. */
const dust = [
  [9, 12, 3, 0], [27, 9, 2, 1.4], [6, 61, 3, 2.1], [24, 71, 3, 0.8], [33, 39, 2, 2.8], [43, 55, 2, 1.1], [58, 25, 2, 3.2], [69, 49, 2, 0.4],
  [80, 68, 3, 1.9], [92, 45, 3, 2.6], [95, 75, 2, 0.9], [87, 88, 3, 3], [66, 93, 2, 1.6], [41, 89, 2, 2.3], [12, 86, 3, 0.5], [77, 31, 2, 2],
];

const stars = [
  [15, 60, 22, 0], [72, 66, 16, 2.6], [90, 57, 18, 4.4], [31, 90, 14, 5.8],
];

/** The New Year backdrop of the main screen. Motion is CSS only and stops for people who ask for less of it. */
export function FestiveHero() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden bg-[#100c0a]">
      <Image src="/hero-2027.webp" alt="" fill priority sizes="(max-width: 640px) 1280px, 100vw" quality={75} className="object-cover object-[24%_50%] sm:object-center" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(16,12,10,0.62),transparent_72%)] sm:hidden" />
      {dust.map(([left, top, size, delay]) => (
        <span
          key={`${left}-${top}`}
          className="festive-dust absolute rounded-full bg-[#f0cf86]"
          style={{ left: `${left}%`, top: `${top}%`, width: size, height: size, animationDelay: `${-delay}s` }}
        />
      ))}
      {stars.map(([left, top, size, delay]) => (
        <svg
          key={`${left}-${top}`}
          viewBox="0 0 24 24"
          className="festive-star absolute fill-[#f7e3ac]"
          style={{ left: `${left}%`, top: `${top}%`, width: size, height: size, animationDelay: `${-delay}s` }}
        >
          <path d="M12 0c.9 7.2 4.8 11.1 12 12-7.2.9-11.1 4.8-12 12-.9-7.2-4.8-11.1-12-12C7.200 11.100 11.100 7.200 12 0Z" />
        </svg>
      ))}
      {toys.map((toy) => (
        <div key={toy.place} className={cn("absolute top-0", toy.place)}>
          <div
            className={cn("festive-toy flex flex-col items-center", toy.look)}
            style={{ animationDuration: `${toy.time}s`, animationDelay: `${toy.delay}s` }}
          >
            <span className={cn("w-px bg-gradient-to-b from-[#b88a3e]/50 to-[#e6c67c]", toy.thread)} />
            {/* eslint-disable-next-line @next/next/no-img-element -- a small vector file, nothing to optimise */}
            <img src="/toy-2027.svg" alt="" width={302} height={330} className={cn("h-auto max-w-none drop-shadow-[0_0_10px_rgba(230,190,110,0.35)]", toy.size)} />
          </div>
        </div>
      ))}
    </div>
  );
}