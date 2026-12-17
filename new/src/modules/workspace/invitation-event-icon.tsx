import { Building2, Cake, Flower, Flower2, Gem, GraduationCap, PartyPopper, Snowflake, Sparkles, Wine, type LucideProps } from "lucide-react";
import type { InvitationEventType } from "@/modules/workspace/invitation-events";

const icons: Record<InvitationEventType, React.ComponentType<LucideProps>> = {
  wedding: Gem,
  engagement: Flower2,
  anniversary: Wine,
  birthday: Cake,
  kids: PartyPopper,
  graduation: GraduationCap,
  corporate: Building2,
  newyear: Snowflake,
  navruz: Flower,
  other: Sparkles,
};

/** One consistent line icon per event type; emoji render differently on every phone. */
export function EventIcon({ id, className }: { id: InvitationEventType; className?: string }) {
  const Icon = icons[id] ?? Sparkles;
  return <Icon className={className} strokeWidth={1.75} aria-hidden />;
}
