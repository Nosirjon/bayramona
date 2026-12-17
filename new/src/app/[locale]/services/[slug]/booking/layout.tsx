import { noIndex } from "@/shared/lib/seo";

export const metadata = noIndex;

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
