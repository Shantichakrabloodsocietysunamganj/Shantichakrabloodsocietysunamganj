import {
  Activity,
  AlertTriangle,
  Ambulance,
  Award,
  BarChart3,
  BookMarked,
  BookOpen,
  CalendarDays,
  ChartColumn,
  CircleCheck,
  CircleHelp,
  CircleX,
  Clapperboard,
  ClipboardCheck,
  ClipboardList,
  Compass,
  Dna,
  Droplet,
  Share2,
  FileText,
  Gem,
  HandCoins,
  Heart,
  HeartHandshake,
  HelpCircle,
  Images,
  Info,
  Landmark,
  Mail,
  Medal,
  MapPin,
  Megaphone,
  MessageCircle,
  Newspaper,
  Phone,
  PhoneCall,
  Radar,
  Radio,
  Scale,
  ScrollText,
  Search,
  Shield,
  ShieldCheck,
  Siren,
  Sparkles,
  Star,
  Stethoscope,
  Syringe,
  Truck,
  Users,
  Vault,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

/**
 * Service/directory icons come from data files (`icon: "Siren"`), so they
 * can't be imported statically at the call site. This registry is the
 * allow-list: a typo renders a neutral dot instead of crashing the page,
 * and no dynamic `import()` sneaks into the client bundle.
 *
 * Emoji were used here before; they render as a different picture on every
 * platform (Apple/Samsung/Windows), can't inherit `currentColor`, and made
 * the UI read as a hobby project. Inline SVG is one shape everywhere.
 */
const ICONS: Record<string, LucideIcon> = {
  Activity,
  AlertTriangle,
  Ambulance,
  Award,
  BarChart3,
  BookMarked,
  BookOpen,
  CalendarDays,
  ChartColumn,
  CircleCheck,
  CircleHelp,
  CircleX,
  Clapperboard,
  ClipboardCheck,
  ClipboardList,
  Compass,
  Dna,
  Droplet,
  FileText,
  HandCoins,
  Heart,
  HeartHandshake,
  HelpCircle,
  Images,
  Info,
  Landmark,
  MapPin,
  Megaphone,
  MessageCircle,
  Newspaper,
  Phone,
  PhoneCall,
  Radar,
  Radio,
  Scale,
  ScrollText,
  Search,
  Shield,
  ShieldCheck,
  Siren,
  Sparkles,
  Star,
  Stethoscope,
  Syringe,
  Truck,
  Users,
  Vault,
  Wallet,
};

export default function ServiceIcon({
  name,
  className = "h-5 w-5",
  strokeWidth = 1.8,
}: {
  name: string;
  className?: string;
  strokeWidth?: number;
}) {
  const Icon = ICONS[name];
  if (!Icon) {
    return (
      <span
        className={`inline-block rounded-full bg-current opacity-40 ${className}`}
        aria-hidden="true"
      />
    );
  }
  return <Icon className={className} strokeWidth={strokeWidth} aria-hidden="true" />;
}
