# Development patterns (V3)

## Visual identity

* Use design tokens only (`bg-navy`, `text-brand`, `border-line`, `bg-primary`, `text-muted-foreground`…);
  never hard-code hex colours in components. Tokens live in `src/app/globals.css`.
* Navy is structural, IU purple (`brand`) is an accent, IU orange (`gold`) highlights only.
* Public headings use `font-display` (Source Serif 4 in English, IBM Plex Sans Arabic in Arabic).
* Charts use `var(--chart-1…4)` in fixed order (CVD-validated) and status colours for states.

## Bilingual & RTL

* Every string is bilingual: `L("English", "العربية")`, rendered with `t()` / `loc()`.
* Server Components: `const { lang, t } = await getTranslator()` (`src/server/lang.ts`).
  Client components: `const { t, lang } = useLang()`.
* Use logical utilities (`ms-`, `pe-`, `start-`, `text-start`) and `rtl:rotate-180` on directional icons.
* Dates and numbers: `fmtDate`, `fmtDateTime`, `fmtNum` from `@/lib/i18n-core`.
* Bilingual form fields: `type: "lang"` (single line) or `"langtext"` (long text) — both store `{ en, ar }`.

## Data

* Portals: `useCollection(key)` → `{ items, create, update, setArchived, hardDelete, status }`.
  Always check `res.ok` and toast `res.error`. In live mode the call goes to a server action;
  failures are rolled back and reported automatically.
* A new collection backed by a real table: add the table + RLS in a migration, then a
  `COLLECTION_SPECS` entry in `src/server/data/collection-map.ts`. Without an entry the
  collection uses `module_records` (register the module key in `matrix.ts`).
* Public pages read through `src/server/content/repository.ts` only.
* Never import the service-role client outside `src/server/actions/records.ts#inviteUser`.

## Permissions

* Add/modify grants in `src/lib/permissions/matrix.ts`, then `npm run db:generate-seed`.
* Gate UI with `canAct(role, action, module, { departmentId, ownerId })`; the server and RLS enforce anyway.
* Workflow-managed entities: set `workflow: { previewPath }` on the `EntityDef`; status changes
  must go through `contentTransitions()` actions, never a free status field.

## Content

* Never add institutional facts without a source; use `verification: "pending_approval"` for placeholders.
* Edit verified content in `src/content/institution.ts` and regenerate the seed.

## Checks before committing

`npm run check` · `npm run test:db` (when SQL changes) · `npm run test:e2e` (UI journeys).
