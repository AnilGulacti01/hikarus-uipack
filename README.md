# Hikarus UIPack

**English** · [Türkçe](README.tr.md)

A local catalog that puts the web's UI packages in one place. **2,583 packages, all free**, with
**100+ free options in each of the 19 categories**.

- **271 hand-picked** packages (curated, quality-checked, Turkish descriptions)
- **2,312 npm-scanned** packages (pulled from the npm registry; permissive license + real downloads)
- The `license` field is **filled in for every record** and verified against the npm registry
  (11 of the 271 curated entries are free but not permissive: `licenseStatus: custom`)

Buttons, inputs, forms, tables, charts, icons, animations, editors, modals, toasts, calendars,
admin templates, AI chat UIs — all in the same dataset. The static site and the agent skill are
generated from the same source.

## Quick start

```bash
start index.html          # Windows
open index.html           # macOS
xdg-open index.html       # Linux
```

The site works without a server (data is inlined into `data.js`). Search, category chips,
framework/style/source filters, 60-per-page pagination, and a detail dialog with the install
command when you click a card.

## Agent skill

`skill/SKILL.md` + `skill/ui-search.mjs`. Link it into your agent skills directory:

```bash
ln -s "$PWD/skill" ~/.agents/skills/hikarus-uipack
```

```bash
node ~/.agents/skills/hikarus-uipack/ui-search.mjs "textbox" --for react --curated --limit 6
node ~/.agents/skills/hikarus-uipack/ui-search.mjs "data table" --kind table --for vue --lang ts
node ~/.agents/skills/hikarus-uipack/ui-search.mjs --for react --kind form --style headless
node ~/.agents/skills/hikarus-uipack/ui-search.mjs --show shadcn-ui
node ~/.agents/skills/hikarus-uipack/ui-search.mjs --kinds
node ~/.agents/skills/hikarus-uipack/ui-search.mjs --compat
```

`--for` selects the target framework, `--style` (headless/styled/tailwind/css/…) the presentation
approach, and `--lang` (ts/js/css) the language layer. Results are ranked by how well they match
those three. `--curated` returns only the 271 hand-picked packages — use it when quality matters
more than breadth. Turkish queries are mapped to categories through `data/terms.json`
("buton" → design system/tailwind/headless/CSS framework); English keywords work directly.

## Repository layout

```
hikarus-uipack/
├── index.html              # site
├── assets/                 # styles + filtering/pagination
├── data.js                 # generated site data (2,583 records)
├── ui-packages.json        # generated combined catalog
├── hikarus-uipack.xlsx     # spreadsheet export of the catalog
├── data/
│   ├── design-systems.json # hand-picked full kits
│   ├── foundations.json    # headless + CSS frameworks
│   ├── kits.json           # Tailwind kits, admin, AI
│   ├── ui-parts.json       # charts, icons, animation, grids
│   ├── interactions.json   # forms, date, editors, overlay, tour
│   ├── more-free.json      # extra icon/CSS/admin/form sets
│   ├── terms.json          # Turkish search dictionary
│   ├── licenses.json       # hand-verified licenses (when npm has none)
│   ├── compat.json         # framework/language/style tags (generated)
│   └── discovered.json     # npm scan (generated, do not edit)
├── scripts/
│   ├── discover.mjs        # npm registry scanner
│   ├── enrich.mjs          # compatibility tags from npm manifests
│   ├── validate.mjs        # schema + license policy + npm check
│   ├── verify-licenses.mjs # fetches licenses from the registry into records
│   ├── export-xlsx.mjs     # catalog → multi-sheet .xlsx
│   └── build.mjs           # merge → ui-packages.json + data.js
├── eval/
│   ├── tasks.json          # 24 realistic UI tasks
│   ├── run.mjs             # retrieval + model A/B test
│   ├── SONUC.md            # latest retrieval report
│   └── bench/              # hard, constraint-checked benchmark
│       ├── tasks.json      # 14 tasks + expected answers + memory answers
│       ├── run.mjs         # scores memory / popularity / skill arms
│       ├── RESULT.md       # latest table
│       └── REPORT.md       # commentary, catalog bugs, limits
└── skill/
    ├── SKILL.md
    └── ui-search.mjs
```

## How the scan works

`scripts/discover.mjs` issues 3–10 npm search queries per category (`data visualization`,
`date picker`, `chat ui library`, …), takes 250 results per query, and applies:

1. **License filter:** only MIT, Apache-2.0, ISC, BSD-2/3, 0BSD, Unlicense, CC0, MPL-2.0,
   CC-BY-4.0. GPL/AGPL and commercial licenses are excluded.
2. **UI filter:** a real interface signal in the description (component, ui, widget, picker,
   grid…) plus a category-specific required pattern; parsers, CLIs, SDKs and utilities are dropped.
3. **Quality filter:** weekly download floor, description length, commercial/pro package names,
   and sub-packages of large libraries.
4. **Ranking:** weekly npm downloads; the best 130 candidates per category are kept.

Requests run sequentially with a 2.5 s delay and a `.cache/npm-search` cache (waits and retries on
429). Fresh scan:

```bash
node scripts/discover.mjs                 # uses the cache
node scripts/discover.mjs --refresh       # ignores the cache
node scripts/discover.mjs --per-kind 200  # candidates per category
```

The per-category target can be raised with `--per-kind`; the "curated + scan" total is reported
for each category.

## Language and framework compatibility

`scripts/enrich.mjs` reads each package's npm manifest (`/latest`) and generates
`data/compat.json`:

- **compat** — `react, preact, vue, svelte, angular, solid, wc, native, any`. Priority goes to
  `peerDependencies`/`dependencies`, then keywords, then name/description. If none match, `any`
  (framework-agnostic: CSS/icon/utility packages).
- **style** — `headless, styled, css-in-js, tailwind, scss, css`.
- **langs** — `ts` (if type definitions exist), `js`, `css` (Tailwind/SCSS/CSS frameworks).
- **version / deprecated** — the registry's latest version and deprecation state.

Distribution: 1,289 React, 609 agnostic, 327 Vue, 243 React Native, 165 Angular, 118 Web
Components, 111 Svelte, 38 Solid, 13 Preact; styles: 1,941 styled, 232 headless, 205 Tailwind,
179 CSS; languages: 1,798 TypeScript, 2,581 JavaScript, 325 CSS. Tags are cached for 14 days in
`.cache/npm-pkg`; refresh with `node scripts/enrich.mjs --refresh`.

## Validation and build

```bash
node scripts/validate.mjs            # schema, slug uniqueness, license policy + compat fields
node scripts/validate.mjs --npm      # validates curated npm names against the registry
node scripts/verify-licenses.mjs     # fetches licenses from the registry into records
node scripts/build.mjs               # merges compat.json into records → ui-packages.json + data.js
```

Current state: **2,583 records**, all 228 curated npm packages exist in the registry, licenses are
present on all 271 curated records. Category distribution (a package can belong to several
categories):

| Category | Total | | Category | Total |
|---|---:|---|---|---:|
| Design System | 184 | | Editor | 138 |
| Icons | 173 | | Table | 136 |
| Tailwind Kit | 156 | | Modal/Menu | 135 |
| Form | 147 | | AI | 135 |
| Headless | 145 | | Loading | 133 |
| Animation | 144 | | Tour | 132 |
| Mobile | 143 | | Notification | 123 |
| Media/List | 143 | | Admin | 107 |
| Chart | 141 | | CSS Framework | 102 |
| Date/Calendar | 138 | | | |

## Adding a package

Add it to the right file under `data/` using the same schema (slugs must be unique), then validate
and build:

```json
{
  "slug": "example-ui",
  "name": "Example UI",
  "url": "https://example.dev",
  "npm": "example-ui",
  "fw": ["react"],
  "kinds": ["design-system"],
  "price": "free",
  "desc": "Short description.",
  "tags": ["dashboard"]
}
```

`auto: true` records are produced by the scanner; they also carry `license` and `rank` (weekly
downloads). `fw`: `react|vue|svelte|angular|solid|vanilla|wc|native|multi`. `kinds`:
`design-system|headless|tailwind-kit|css-framework|chart|icon|animation|table|form|overlay|notification|editor|media|tour|upload|date|admin|mobile|ai`.

## Measuring the AI contribution

Two layers measure what the skill actually adds:

```bash
node eval/run.mjs                 # retrieval only, no model (~5 s)

# Model A/B: same task, once from memory and once with skill output
EVAL_API_KEY=... EVAL_MODEL=... node eval/run.mjs --model
# Any OpenAI-compatible provider: EVAL_BASE_URL=https://api.groq.com/openai/v1 ...
```

The retrieval test asks "does the top 5 contain a package that fits the UI task?" across 24 tasks.
The model test answers each task in two arms and compares: suitable recommendations, real
packages outside the catalog, invented packages, and average prompt tokens. Outputs:
`eval/SONUC.md` (retrieval) and `eval/last-run.json` (A/B detail).

Context cost: SKILL.md is ~1,200 tokens and a search costs ~280 tokens; the 2,583-record dataset
(~290K tokens) is never loaded, it is queried through the CLI.

End-to-end test: `eval/ab/` contains two working sites generated from the same prompt (with and
without the skill) plus a 1:1 comparison report (`eval/ab/REPORT.md`).

Hard benchmark (`eval/bench/`): 14 constraint-heavy tasks (no commercial/GPL, mandatory framework,
maintenance requirement). Five arms compete on the same tasks — memory, naive popularity, raw
skill, the documented skill flow, memory + verification — and every recommendation is checked
against the npm registry license and catalog tags.

```bash
node eval/bench/run.mjs           # verifies, writes eval/bench/RESULT.md + last-run.json
node eval/bench/run.mjs --no-net  # no registry calls (cache only)
```

Latest measurement: topic accuracy memory 69%, popularity 10%, raw skill 33%, documented flow 47%;
memory + verification together 92% with zero license/framework violations. Catalog coverage is
14/14 tasks (gantt, kanban, Solid table, PDF and email-editor gaps are closed). Commentary and the
fix list: `eval/bench/REPORT.md`.

## Limitations

- **npm-scanned records are not individually reviewed.** They are real packages with free licenses
  and real downloads, but descriptions are English and quality varies. Use `--curated` when quality
  is critical.
- License data comes from the registry at scan time and can change with a release.
- The 2,500+ documentation URLs were not checked one by one.
- The site was not visually inspected in a browser; check the filter and pagination flow yourself.

## License

The catalog data and code in this repository are free to use. Each listed package keeps its own
license — check the `license` field of the package you install. Records marked
`licenseStatus: custom` are free to use but carry terms (attribution, key requirements, product
restrictions); the search output prints a `⚠ custom license` warning for them.
