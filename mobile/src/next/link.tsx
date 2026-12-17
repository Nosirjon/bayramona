import type { AnchorHTMLAttributes } from "react";

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; prefetch?: boolean; replace?: boolean; scroll?: boolean };

/** Stands in for next/link: the click is handled in native.ts together with all other links. */
export default function Link({ prefetch: _p, replace: _r, scroll: _s, ...props }: Props) {
  return <a {...props} />;
}
