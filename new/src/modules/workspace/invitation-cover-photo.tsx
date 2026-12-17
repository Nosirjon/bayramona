import Image from "next/image";
import { cn } from "@/shared/lib/cn";

function isNextImageHost(src: string) {
  try {
    const host = new URL(src).hostname;
    return (
      host === "images.unsplash.com" ||
      host === "127.0.0.1" ||
      host === "localhost" ||
      host === "api.bayramona.uz"
    );
  } catch {
    return false;
  }
}

export function InvitationCoverPhoto({
  src,
  className,
  sizes,
  priority = false,
}: {
  src: string;
  className?: string;
  sizes: string;
  priority?: boolean;
}) {
  if (!isNextImageHost(src)) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" className={cn("h-full w-full object-cover", className)} />
    );
  }

  return (
    <Image src={src} alt="" fill sizes={sizes} className={cn("object-cover", className)} priority={priority} />
  );
}
