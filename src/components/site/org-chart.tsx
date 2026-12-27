/* Organisational chart drawn from nested lists: a tree when there is room for
 * it, an indented list on narrow screens. Styles: .org-chart in globals.css. */

import { leafCount, type OutlineNode } from "@/lib/units";
import type { Lang } from "@/lib/i18n-core";
import { cn } from "@/lib/utils";
import { tr } from "./blocks";

function Branch({ nodes, lang }: { nodes: OutlineNode[]; lang: Lang }) {
  return (
    <ul>{nodes.map((n, i) => (
      <li key={i} style={{ flexGrow: leafCount(n) }}>
        <span className={cn("org-node", n.children.length > 0 && "org-node-lead")}>{tr(n.label, lang)}</span>
        {n.children.length > 0 && <Branch nodes={n.children} lang={lang} />}
      </li>
    ))}</ul>
  );
}

export function OrgChart({ nodes, lang, className }: { nodes: OutlineNode[]; lang: Lang; className?: string }) {
  return <div className={cn("org-chart rounded-xl border border-line bg-white p-5", className)} data-org-chart><Branch nodes={nodes} lang={lang} /></div>;
}
