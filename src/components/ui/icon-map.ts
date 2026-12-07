import {
  Activity,
  BookOpen,
  BrainCircuit,
  Briefcase,
  Church,
  Gem,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export const iconMap = {
  Activity,
  BookOpen,
  BrainCircuit,
  Briefcase,
  Church,
  Gem,
  GraduationCap,
  ShieldCheck,
  Sparkles,
  Wallet,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof iconMap;
