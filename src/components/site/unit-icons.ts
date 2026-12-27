import { GraduationCap, Lightbulb, Network, ServerCog, ShieldCheck, type LucideIcon } from "lucide-react";

const ICONS: Record<string, LucideIcon> = { quality: ShieldCheck, students: GraduationCap, community: Lightbulb, operations: ServerCog };

/** Icon of a unit group (directory page and main navigation). */
export const unitGroupIcon = (group: unknown): LucideIcon => ICONS[String(group)] ?? Network;
