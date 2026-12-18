/** Navigation node of the unified website menus (CMS navigation items). */
import type { LText } from "@/lib/i18n-core";

export type NavNode = { id: string; label: LText; href: string; external: boolean; children: NavNode[] };
