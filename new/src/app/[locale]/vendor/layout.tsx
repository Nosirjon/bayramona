import { noIndex } from "@/shared/lib/seo";
import "./crm.css";

export const metadata = noIndex;

export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
