import Image from "next/image";
import { cn } from "@/shared/lib/cn";
import { FESTIVE } from "@/shared/lib/festive";

const files = FESTIVE
  ? { dark: "/logo-2027.webp", light: "/logo-2027-white.webp", width: 1280, height: 390 }
  : { dark: "/logo.svg", light: "/logo-white.svg", width: 1178, height: 294 };

// The New Year drawing has air and a hanging toy around the name, so it needs more height to read as well.
const sizes = {
  header: FESTIVE ? { box: "h-11 min-[360px]:h-14 md:h-12 lg:h-[4.25rem]", height: 68 } : { box: "h-10", height: 44 },
  footer: FESTIVE ? { box: "h-16", height: 64 } : { box: "h-6", height: 34 },
  crm: FESTIVE ? { box: "h-12", height: 48 } : { box: "h-6", height: 28 },
  page: FESTIVE ? { box: "h-20 sm:h-24", height: 96 } : { box: "h-11 sm:h-12", height: 48 },
};

/** `tone` is the colour of the lettering: "dark" for light backgrounds, "light" for dark ones. */
export function BrandLogo({
  tone = "dark",
  place,
  priority,
  className,
}: {
  tone?: "dark" | "light";
  place: keyof typeof sizes;
  priority?: boolean;
  className?: string;
}) {
  const { box, height } = sizes[place];
  return (
    <Image
      src={files[tone]}
      alt="Bayramona"
      width={Math.round((height * files.width) / files.height)}
      height={height}
      priority={priority}
      className={cn("w-auto max-w-none", box, className)}
    />
  );
}