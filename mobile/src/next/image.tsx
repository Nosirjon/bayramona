import type { CSSProperties, ImgHTMLAttributes } from "react";

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, "src"> & {
  src: string;
  fill?: boolean;
  priority?: boolean;
  unoptimized?: boolean;
  quality?: number;
};

const cover: CSSProperties = { position: "absolute", inset: 0, width: "100%", height: "100%" };

/** Stands in for next/image: a plain picture, the app has no image server of its own. */
export default function Image({ fill, priority, unoptimized: _u, quality: _q, style, alt = "", ...props }: Props) {
  return <img {...props} alt={alt} loading={priority ? "eager" : "lazy"} decoding="async" style={fill ? { ...cover, ...style } : style} />;
}
