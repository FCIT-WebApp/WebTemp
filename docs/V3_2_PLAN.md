# V3.2 plan — one role-adaptive website

Source: "MASTER DEVELOPMENT PROMPT — IU FCIT V3.2". This file records the audit of
V3.1 and the decisions taken, so the work can be reviewed against the prompt.

## 1. Audit of V3.1 (what had to change)

| V3.1 | Problem for V3.2 |
|---|---|
| Public site `(site)` with its own header/footer **and** a separate portal at `/portal` with a dark sidebar shell (`AppShell`) | Two visual applications. |
| After sign-in every role was redirected to a role landing dashboard (`/portal/dashboard/<role>`) | Prompt: stay on the same site, return to the original page or the homepage. |
| Ten role dashboards as separate landing pages | Prompt: one homepage with authorised widgets; executive information inside the shared pages. |
| V2 "college" portal pages (`/portal/college/home`, `overview`, `dean`, …) — a second copy of the public website inside the portal | Duplicate website. |
| Demo mode kept CMS edits in the browser (localStorage) while public pages were rendered on the server from static content | An edit could never appear on the public page; demo authorisation was client-side only. |
| Navigation: About / Study / Programmes items, a public Postgraduate page, no Academic tab, no Partnerships page | Prompt: new main navigation with an Academic mega-menu; Postgraduate removed. |
| No media galleries / videos, no document library, no partnerships, no laboratory or research-project pages, no faculty profile pages | Required content model. |

## 2. Decisions

1. **One shell.** The `(site)` layout (social bar, header with main navigation and
   account area, footer) wraps every page — public pages, `/login`, `/account`, and the
   internal tools that remain at `/portal/<module>/<page>` for compatibility. The dark
   portal shell is removed; internal tools render as ordinary site pages with a page
   header and section tabs.
2. **Viewer-aware rendering.** The layout resolves the viewer on the server (live:
   Supabase session + `user_roles`; demo: labelled persona cookie) and every page can
   render extra sections and contextual actions from the viewer's permissions. Hiding
   is never the protection: the route guard, server actions and RLS are.
3. **Login returns you where you were** (`next` = any same-site page; default `/`).
   Multi-role users keep their primary role as the active context and can switch in
   the account menu; no forced selector, no role dashboard redirect.
4. **Demo data on the server.** Demo mode now uses a server-side store
   (`.demo-store/`, JSON) through the same server actions as live mode, with the same
   permission checks (default permission matrix, persona from the demo cookie) and the
   same workflow rules. Public pages read the published records from it, so
   *edit → preview → publish → public page* works end-to-end in the demo. Demo personas
   are still never accepted by Supabase.
5. **Connected content model.** New CMS collections and tables: laboratories,
   research projects, publications, partnerships, academic documents
   (regulations, study plans, quality documents — PDF upload / replace / version /
   academic year), student activities, social links, contact messages; media galleries
   (images and videos with captions, alt text, ordering) on news, events, laboratories
   and activities; faculty profiles extended (slug, qualifications, publications,
   courses, links, council membership). Migration `20261211090000_unified_site.sql`
   with foreign keys, checks, indexes and RLS.
6. **Illustrative content.** Every page is populated. Official content (verified on
   iu.edu.eg) is used where it exists; everything else is clearly labelled
   *illustrative* in the data (`illustrative: true`) and on screen. No text is
   attributed to the real Dean; no photographs of real people are used (portrait
   placeholders, generated illustrations, the official campus photographs).
7. **Contextual management.** Editors see *Edit / Add / Manage* actions on the page
   itself; they open a side panel with the CMS editor for that record (draft →
   review → approved → published, preview on desktop/mobile and AR/EN). Complex tools
   (evidence workflow, users & roles, audit) remain dedicated pages in the same shell.
8. **Existing role model kept**, plus one role the prompt names that did not exist:
   **Teaching Assistant** (narrower than Faculty Member).

## 3. Routes

`/`, `/faculty-identity`, `/dean-message`, `/leadership`, `/academic`,
`/academic/programmes[/slug]`, `/academic/departments[/slug]`,
`/academic/faculty[/slug]`, `/academic/laboratories[/slug]`, `/academic/study-plans`,
`/academic/regulations`, `/research[/projects/slug]`, `/partnerships`,
`/news[/slug]`, `/events[/slug]`, `/student-activities`, `/quality-assurance`,
`/contact`, `/login`, `/account`, `/portal/<module>/<page>` (internal tools, same shell).
Old V3 addresses (`/about…`, `/departments…`, `/programs…`, `/faculty`,
`/laboratories`, `/study/…`) redirect permanently; `/study/postgraduate` is removed.
