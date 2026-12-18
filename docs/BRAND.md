# Innovation University brand identity (V3.1)

The platform follows the official visual identity of Innovation University. The values
below were **verified on the official website https://iu.edu.eg on 10 December 2026** by
reading the site's own theme variables in a browser (computed CSS of the live pages) and
by sampling the official logo file. Earlier versions used colours chosen by the
developer (navy and gold); those were replaced.

## Verified sources

| Item | Source on iu.edu.eg | Value |
|---|---|---|
| Primary colour | theme variable `--unicamp-color-primary`; used for the top bar, Vision/Mission boxes and "Read more" buttons; identical to the logo's purple pixels | **#654b99** (IU purple) |
| Secondary colour | `--unicamp-color-secondary`; used for "Apply" call-to-action buttons, link hover and form focus | **#f14d20** (IU orange) |
| Third colour | `--unicamp-color-third` | **#031f42** (navy) |
| Heading / body text | theme heading and text colours | #111111 / #696969 |
| Typefaces | site fonts | Gordita (body), Butler (headings), Tajawal (Arabic headings) |
| Logo | `wp-content/uploads/2024/06/innovation-university-Logo-*.png`, `LogoWhite*.png`, `cropped-innovation-university-Logo-270x270.png` | used unmodified (`public/brand/`) |
| Arabic name | site title | **جامعة الإبتكار** |

Gordita and Butler are commercial typefaces that the university licenses for its own
site; they are not redistributed here. The platform uses the closest open fonts —
**Outfit** (geometric sans, for Gordita), **Playfair Display** (high-contrast serif, for
Butler) — and the official **Tajawal** for Arabic, all self-hosted through
`@fontsource`. If the university provides web licences for Gordita and Butler, replace
the three `--font-*` tokens in `src/app/globals.css`.

## Tokens (`src/app/globals.css`)

* Official: `--iu-purple #654b99`, `--iu-orange #f14d20`, `--iu-navy #031f42`,
  `--iu-heading #111111`, `--iu-text #696969`.
* Derived for UI states (same hue as the official purple): `--brand` (= purple),
  `--brand-hover #533d80`, `--brand-ink #3f2d63` (text), `--brand-deep #241a3a`
  (sidebar, dark panels), `--brand-soft #f3f0f9`, `--brand-muted #e6e0f2`.
* Call to action: `--cta #c8401a`. White text on the official orange #f14d20 has a
  contrast ratio of 3.6:1, below WCAG AA for normal text, so filled orange buttons use
  this darker shade of the same orange (5.0:1); the official orange is kept for accents
  (rules, underlines, indicators) where no text sits on it.
* Semantic: `--primary` = IU purple (dominant), `--secondary` = IU navy, `--ring` = IU
  purple, status colours (`--success`, `--warning`, `--danger`) for states only.
* Charts: `#654b99, #d2491b, #0e8f86, #2f63b3` (+ neutral `#8a8799`) — led by IU purple
  and IU orange, validated for colour-vision deficiency and contrast with the
  `dataviz` palette validator.

## Where the identity is applied

Public website (utility bar in IU purple, footer in IU navy, purple primary buttons,
orange-family call to action, hero overlay), `/login` (official white logo on IU purple
over the IU campus building photograph), workspace selector / access-denied / 403 pages,
portal sidebar and active states, buttons, links, dashboards and charts, printed reports
(`print-only` header with the official logo), branded loading screen and navigation
progress bar, browser icon (the emblem cropped from the official logo without
alteration), and the Supabase Auth e-mails (`supabase/templates/*.html`, bilingual).

## Logo rules applied

* Only the official files are used; nothing is redrawn, recoloured or stretched.
* The full-colour logo is used on white, the official white logo on IU purple / dark
  photographs.
* Size is set by height only (`width: auto`), so the aspect ratio of the file
  (1040 × 329) is always preserved.
