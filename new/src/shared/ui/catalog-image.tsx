import Image from "next/image";
import { cn } from "@/shared/lib/cn";

function isLocalMedia(src: string) {
  return /127\.0\.0\.1|localhost:\d+/.test(src);
}

function focusStyle(objectPosition?: string | { x?: number; y?: number }) {
  if (!objectPosition) return undefined;
  if (typeof objectPosition === "string") return { objectPosition };
  const x = Number.isFinite(objectPosition.x) ? objectPosition.x : 50;
  const y = Number.isFinite(objectPosition.y) ? objectPosition.y : 50;
  return { objectPosition: `${x}% ${y}%` };
}

export function CatalogImage({
  src,
  alt,
  sizes,
  className,
  fill = true,
  priority,
  objectPosition,
}: {
  src?: string;
  alt: string;
  sizes?: string;
  className?: string;
  fill?: boolean;
  priority?: boolean;
  objectPosition?: string | { x?: number; y?: number };
}) {
  if (!src) {
    return <div className={cn(fill && "absolute inset-0", "bg-[#eadfd4]", className)} aria-hidden />;
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill={fill}
      sizes={sizes}
      priority={priority}
      unoptimized={isLocalMedia(src)}
      className={className}
      style={focusStyle(objectPosition)}
    />
  );
}
