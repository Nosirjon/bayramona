import {
  Baby,
  Briefcase,
  Cake,
  CalendarHeart,
  Church,
  Gem,
  Gift,
  Heart,
  Music,
  PartyPopper,
  Sparkles,
  Users,
  type LucideIcon,
} from "lucide-react";

const EVENT_TYPE_ICONS: Record<string, LucideIcon> = {
  Heart,
  Sparkles,
  Cake,
  Briefcase,
  PartyPopper,
  Users,
  Gift,
  Gem,
  CalendarHeart,
  Music,
  Baby,
  Church,
};

export function eventTypeIcon(name?: string | null): LucideIcon {
  if (name && EVENT_TYPE_ICONS[name]) return EVENT_TYPE_ICONS[name];
  return Sparkles;
}
