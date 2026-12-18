import {
  BarChart3, BookOpen, Briefcase, Building2, ClipboardList, FolderKanbanIcon,
  HelpCircleIcon, LayoutDashboardIcon, ReceiptTextIcon, ShieldCheck, UsersIcon,
  WorkflowIcon,
} from "lucide-react";
import type { InternalNavIconKey } from "@/lib/internal-navigation";

// Existing Lucide icon exports; consistent line icons instead of emoji.
const icons = {
  overview: LayoutDashboardIcon,
  users: UsersIcon,
  receipt: ReceiptTextIcon,
  building: Building2,
  workflow: WorkflowIcon,
  projects: FolderKanbanIcon,
  tasks: ClipboardList,
  knowledge: BookOpen,
  finance: ReceiptTextIcon,
  payment: ReceiptTextIcon,
  chart: BarChart3,
  document: BookOpen,
  recurring: WorkflowIcon,
  trend: BarChart3,
  shield: ShieldCheck,
  team: UsersIcon,
  lock: ShieldCheck,
  audit: Briefcase,
  support: HelpCircleIcon,
} satisfies Record<InternalNavIconKey, typeof LayoutDashboardIcon>;

export function InternalNavIcon({ name, className }: { name: InternalNavIconKey; className?: string }) {
  const Icon = icons[name];
  return <Icon className={className} aria-hidden="true" />;
}
