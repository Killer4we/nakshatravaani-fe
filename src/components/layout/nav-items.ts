import {
  BookOpen,
  Infinity as InfinityIcon,
  MessageSquare,
  Star,
  User,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const navItems: NavItem[] = [
  { label: "Home", href: "/", icon: Star },
  { label: "Chat", href: "/chat", icon: MessageSquare },
  { label: "Kundali", href: "/kundali", icon: InfinityIcon },
  { label: "Reports", href: "/reports", icon: BookOpen },
  { label: "Profile", href: "/profile", icon: User },
];
