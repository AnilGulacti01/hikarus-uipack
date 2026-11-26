#!/usr/bin/env node
// npm registry'yi kategori kategori tarar; yalnızca ücretsiz lisanslı, gerçek UI paketlerini
// data/discovered.json dosyasına yazar. Elle kürasyonun yerini almaz, kataloğu büyütür.
//
// Kullanım: node scripts/discover.mjs [--per-kind 130] [--dry] [--refresh]
// npm arama API'si hız sınırı koyduğu için istekler sırayla, 2.5 sn arayla ve önbellekle yapılır.

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DATA_DIR = join(ROOT, "data");
const OUT = join(DATA_DIR, "discovered.json");
const CACHE_DIR = join(ROOT, ".cache", "npm-search");
const PER_KIND = Number(process.argv[process.argv.indexOf("--per-kind") + 1]) || 130;
const DRY = process.argv.includes("--dry");
const REFRESH = process.argv.includes("--refresh");
const DELAY_MS = 2500;

const FREE_LICENSES = new Set([
  "MIT", "Apache-2.0", "ISC", "BSD-2-Clause", "BSD-3-Clause", "0BSD",
  "Unlicense", "CC0-1.0", "MPL-2.0", "CC-BY-4.0"
]);

// UI olmayan, isim benzerliği yüzünden eşleşen bilinen paketler.
const BLOCK = new Set([
  "form-data", "formidable", "multer", "busboy", "body-parser", "iconv-lite", "editorconfig",
  "postcss", "cssnano", "csso", "purgecss", "autoprefixer", "stylelint", "sass", "less", "stylus",
  "table", "cli-table", "cli-table3", "text-table", "console-table-printer", "table-layout",
  "react", "react-dom", "vue", "svelte", "angular", "typescript", "webpack", "vite", "rollup",
  "esbuild", "prettier", "eslint", "jest", "vitest", "mocha", "chai", "express", "axios", "lodash",
  "chalk", "commander", "yargs", "puppeteer", "playwright", "happy-dom", "jsdom", "tailwindcss",
  "style-mod", "rtlcss", "emoji-picker-react", "tw-animate-css", "ag-grid-community",
  "ag-charts-community", "ag-charts-core", "ag-charts-locale", "ag-stack", "admin-lte",
  "minimalcss", "vanillajs-datepicker", "product-fruits", "react-product-fruits",
  "slack-block-builder", "admin", "payload", "ra-core", "ra-ui-materialui", "ra-input-rich-text",
  "svgicons2svgfont", "lucide-solid", "lucide-preact", "lucide-vue-next", "@react-icons/all-files"
]);

const K = (queries, require, forbid, minWeekly) => ({ queries, require, forbid, minWeekly });

const KINDS = {
  "design-system": K(
    ["react component library", "vue component library", "svelte component library", "angular component library", "design system components", "ui component library", "web components library"],
    /(component library|components library|ui library|ui kit|design system|component set|components for)/i,
    /(authentication|auth client|schematics|mesh|ast|parser|compiler|minifier|types for|style toolset|dom implementation|api client)/i, 300),
  headless: K(
    ["headless ui", "unstyled components", "ui primitives", "accessible components", "headless components"],
    /(headless|unstyled|accessible component|ui primitive)/i,
    /(chrome|browser automation|scraper|server|terminal|emoji)/i, 100),
  "tailwind-kit": K(
    ["tailwind components", "tailwind ui kit", "shadcn components", "tailwind blocks", "tailwind templates", "tailwindcss ui library", "shadcn registry"],
    /(tailwind|shadcn)/i,
    /(language.?server|postcss|merge|typography|container.?quer|forms plugin|animate|aspect.ratio|line.clamp|variants|gradient|mask|cli|node)/i, 200),
  // tailwind-kit devamı
  "css-framework": K(
    ["css framework", "minimal css framework", "classless css", "utility css", "css component framework", "semantic css framework", "responsive css framework", "sass css framework", "css boilerplate", "classless css framework", "css ui kit", "atomic css", "html css framework"],
    /(css framework|classless|utility.?first|css library|micro.?css|minimal css|css toolkit)/i,
    /(parser|tokenizer|minifier|types|data|language|tree|modules|nesting|variables|postcss|plugin|loader|syntax|transform|shim|framework for transforming|datepicker|picker|extract|puppeteer)/i, 200),
  chart: K(
    ["chart library", "react charts", "vue charts", "data visualization", "charting library"],
    /(chart|graph|plot)/i,
    /(font|unicode|markdown|text.?table|sparkline.?text|powerpoint|slides?|excel|locale)/i, 300),
  icon: K(
    ["icon set", "react icons", "vue icons", "svg icons", "icon pack", "icon library"],
    /(icon set|icon pack|icons? (for|library|component|react|vue)|svg icons|icon font)/i,
    /(iconv|electron|file.?icon|vscode.?icon|icon.?theme)/i, 300),
  animation: K(
    ["animation library", "react animation", "css animation", "motion library", "scroll animation"],
    /(animation|animate|motion|transition|parallax|tween|spring)/i,
    /(scroll.?area|remove.?scroll|virtual|syntax|highlight|ast|parser|smooth.?scroll|postcss|module)/i, 300),
  table: K(
    ["data grid", "data table", "react table", "vue table", "grid component"],
    /(data.?grid|data.?table|table component|grid component|datatable|spreadsheet)/i,
    /(markdown|micromark|mdast|gfm|ast|parser|sql|database|orm)/i, 200),
  form: K(
    ["form library", "react form", "vue form", "input component", "select component", "form validation"],
    /(form|input|select|checkbox|radio|mask|validation)/i,
    /(data|parser|middleware|http|multipart|body.?parser|server|schema (json|yaml))/i, 300),
  overlay: K(
    ["modal component", "dialog component", "popover", "tooltip component", "dropdown component", "command palette"],
    /(modal|dialog|popover|tooltip|dropdown|drawer|overlay|command palette|context menu)/i,
    /(positioning engine|scroll|ast|parser|server)/i, 150),
  notification: K(
    ["toast notification", "notification component", "alert component", "snackbar"],
    /(toast|notification|snackbar|alert)/i,
    /(push notification|node-notifier|expo|native push|parser|server)/i, 150),
  editor: K(
    ["rich text editor", "wysiwyg editor", "markdown editor", "code editor component"],
    /(rich text editor|wysiwyg|markdown editor|code editor|text editor|editor component)/i,
    /(inquirer|external-editor|render markdown|syntax highlighter|formatter|cli|config)/i, 200),
  media: K(
    ["carousel component", "slider component", "image gallery", "virtual list", "lightbox"],
    /(carousel|slider|gallery|lightbox|virtual list|image viewer)/i,
    /(virtual dom|filesystem|syntax|highlight|parser|scroll.?bar)/i, 150),
  tour: K(
    ["onboarding tour", "product tour", "walkthrough", "spotlight tour", "joyride"],
    /(tour|onboarding|walkthrough|joyride|coachmark|spotlight)/i,
    /(tournament|tourist|metamask|wallet|crypto|sdk|settings|plugin|sentry|devtool|product.?fruits)/i, 20),
  upload: K(
    ["file upload", "dropzone component", "file picker component"],
    /(upload|dropzone|file.?picker|filepond)/i,
    /(s3|ftp|cloud storage|server|multer)/i, 20),
  date: K(
    ["date picker", "calendar component", "datepicker", "time picker"],
    /(date.?picker|calendar|time.?picker|date.?time)/i,
    /(ical|rrule|timezone|parser|cron|server)/i, 100),
  admin: K(
    ["admin dashboard", "admin template", "dashboard template", "admin panel", "free admin template", "bootstrap admin template", "tailwind admin dashboard", "vue admin template", "react admin dashboard", "laravel admin panel"],
    /((admin|dashboard).*(template|theme|panel|ui|kit|layout)|(template|theme|panel|ui|kit|layout).*(admin|dashboard))/i,
    /(babel|handlebars|mustache|template engine|template literal|scaffold|cli|generator|strapi|sdk|backend|firebase|translation|report|queue|database|postgres|mysql|api router|node-red|renderer)/i, 100),
  mobile: K(
    ["react native ui", "mobile ui components", "expo ui", "react native components"],
    /((react.?native|expo|mobile|android|ios).*(ui|component|library|kit|layout|screen|picker|slider|modal|list|grid|input|button)|(ui|component|library|kit|picker|slider).*(react.?native|expo|mobile))/i,
    /(push|build|cli|config|server|file.?system|constants|autolink|crypto|asset|font|keep-awake|worklets|splash|orientation|\bsvg\b|reanimated|gesture|permissions)/i, 100),
  ai: K(
    ["ai chat ui", "chat components", "ai assistant ui", "llm chat interface", "chat widget", "chatbot ui", "ai interface components", "conversational ui kit", "chat ui library"],
    /((chat|assistant|conversational).*(ui|component|interface|widget|kit)|(ai|llm).*(chat|ui|interface|component))/i,
    /(provider|gateway|cli|inquirer|model|server|sdk|stream|schema|cloud|utility|agent|vibing|slack|shared|runtime|state management|rag|webgpu|advertisement|\bads\b|comments)/i, 50)
};

// Aynı büyük kütüphanenin alt paketleriyle kataloğu doldurmayı engelle.
const BLOCK_SCOPE = /^@(radix-ui|mui|material|material-ui|fluentui|microsoft|spectrum-web-components|angular|chakra-ui|mantine|tabler|blueprintjs|primefaces|primevue|primeng|ionic|ionic-team|vaadin|shopify|nordhealth|gravity-ui|carbon|salesforce|adobe|aws-amplify|cloudscape-design|patternfly|clarity|sap|ui5|instructure|uppy|tiptap|codemirror|lezer|prosemirror|floating-ui|dnd-kit|tanstack|ariakit|ark-ui|headlessui|heroui|nextui|shadcn|base-ui|reka-ui|nuxt|vueuse|sveltejs|svelte|storybook|expo|react-native|react-navigation|tailwindcss|ag-grid-community|ag-charts-community|rc-component|xterm|payloadcms|ai-sdk|metamask|zag-js|portabletext|wangeditor|deepseek-ai|ant-design|iconify|iconify-json|lucide|hugeicons|phosphor-icons|heroicons|assistant-ui|copilotkit|react-native-vector-icons)\//;

const SKIP_NAME = /(^|\/)(eslint|prettier|webpack|rollup|vite|babel|storybook|create-|types-)|(-|_)(eslint|prettier|webpack|rollup|vite|storybook)|(^@types\/)|(^@eslint\/)|(-plugin$)|(-loader$)|(-config$)|(-types$)|(-test|-tests|-demo|-docs|-example|-examples|-utils?|-cell|-row|-column|-header)$/i;
const COMMERCIAL = /(^|[-/])(pro|premium|enterprise|commercial)([-/]|$)/i;
const FORK = /(^|[-/])(fork|clone)([-/]|$)/i;
const BAD_DESC = /(view docs|see docs|^docs|todo|coming soon|test package|my package|^\.?$)/i;

// Açıklamada gerçek bir arayüz sinyali olmalı; yoksa SDK/util/parser paketleri sızar.
const UI_SIGNAL = /\b(ui|ux|components?|widgets?|kits?|design system|themes?|css|html|frontend|front-end|react|vue|svelte|angular|solid|native|elements?|layouts?|popups?|modals?|dialogs?|pickers?|buttons?|inputs?|grids?|tables?|charts?|icons?|animations?|editors?|carousels?|uploads?|toasts?|tooltips?|sliders?|calendars?|forms?|menus?|drop-?downs?|badges?|avatars?|navbars?|sidebars?|overlays?|spinners?|loaders?)\b/i;

/* ---------- yardımcılar ---------- */

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function licenseOf(pkg) {
  const raw = pkg.license;
  const value = typeof raw === "string" ? raw : raw?.type || "";
  if (!value || /SEE LICENSE|UNLICENSED|^$/.test(value)) return "";
  const parts = value.split(/\s+(?:OR|AND)\s+/i).map((part) => part.trim());
  return parts.find((part) => FREE_LICENSES.has(part)) || "";
}

function cleanDesc(desc) {
  return String(desc || "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
}

function pickUrl(pkg) {
  const links = pkg.links || {};
  const repo = (links.repository || "").replace(/^git\+/, "").replace(/^git:\/\//, "https://").replace(/\.git$/, "");
  for (const candidate of [links.homepage, repo]) {
    if (!candidate) continue;
    if (/^https:\/\//.test(candidate)) return candidate;
    if (/^http:\/\//.test(candidate)) return candidate.replace(/^http:/, "https:");
  }
  return `https://www.npmjs.com/package/${pkg.name}`;
}

function frameworkOf(blob) {
  if (/react[-\s]?native|expo\b/i.test(blob)) return "native";
  if (/vue|nuxt/i.test(blob)) return "vue";
  if (/svelte/i.test(blob)) return "svelte";
  if (/angular|ngx/i.test(blob)) return "angular";
  if (/solid[-\s]?js|solid-js|solidjs/i.test(blob)) return "solid";
  if (/react|next\.?js|preact|gatsby|remix/i.test(blob)) return "react";
  if (/web[-\s]?components?|custom[-\s]?elements?|\blit\b/i.test(blob)) return "wc";
  return "vanilla";
}

function slugify(name) {
  return name
    .replace(/^@/, "")
    .replace(/[\/._]+/g, "-")
    .replace(/[^a-zA-Z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}

/* ---------- önbellekli, hız sınırlı arama ---------- */

mkdirSync(CACHE_DIR, { recursive: true });
let lastRequest = 0;

function cachePath(query) {
  return join(CACHE_DIR, createHash("sha1").update(query).digest("hex") + ".json");
}

async function search(query) {
  const file = cachePath(query);
  if (!REFRESH && existsSync(file)) {
    const cached = JSON.parse(readFileSync(file, "utf8"));
    if ((Date.now() - cached.at) / 36e5 < 24 * 7) return cached.data;
  }
  const url = `https://registry.npmjs.org/-/v1/search?text=${encodeURIComponent(query)}&size=250`;
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    const wait = DELAY_MS - (Date.now() - lastRequest);
    if (wait > 0) await sleep(wait);
    lastRequest = Date.now();
    let res;
    try {
      res = await fetch(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(30000) });
    } catch (error) {
      if (attempt === 5) throw error;
      await sleep(4000 * attempt);
      continue;
    }
    if (res.status === 429) {
      const retryAfter = Number(res.headers.get("retry-after")) * 1000;
      await sleep(Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : 15000 * attempt);
      continue;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    writeFileSync(file, JSON.stringify({ at: Date.now(), data }));
    return data;
  }
  throw new Error("hız sınırı aşıldı, 5 deneme başarısız");
}

/* ---------- mevcut katalog ---------- */

const curatedItems = [];
const curatedNpm = new Set();
const curatedSlugs = new Set();
for (const file of readdirSync(DATA_DIR).filter((f) => f.endsWith(".json") && !["terms.json", "discovered.json"].includes(f))) {
  for (const item of JSON.parse(readFileSync(join(DATA_DIR, file), "utf8"))) {
    curatedItems.push(item);
    curatedSlugs.add(item.slug);
    if (item.npm) curatedNpm.add(item.npm);
  }
}

function isSubPackage(name) {
  for (const base of curatedNpm) {
    if (name !== base && (name.startsWith(base + "-") || name.startsWith(base + "/"))) return true;
  }
  return false;
}

/* ---------- tarama ---------- */

const found = new Map();
const perKind = {};

async function crawlKind(kind, config) {
  const local = new Map();
  for (const query of config.queries) {
    let json;
    try {
      json = await search(query);
    } catch (error) {
      console.warn(`  ! ${kind} / "${query}": ${error.message}`);
      continue;
    }
    for (const object of json.objects || []) {
      const pkg = object.package;
      if (!pkg || !pkg.name || !pkg.description) continue;
      if (BLOCK.has(pkg.name)) continue;
      if (BLOCK_SCOPE.test(pkg.name)) continue;
      if (SKIP_NAME.test(pkg.name) || COMMERCIAL.test(pkg.name) || FORK.test(pkg.name)) continue;
      if (isSubPackage(pkg.name)) continue;
      const license = licenseOf(pkg);
      if (!license) continue;
      if (curatedNpm.has(pkg.name) || curatedSlugs.has(slugify(pkg.name))) continue;
      const weekly = object.downloads?.weekly || 0;
      if (weekly < config.minWeekly) continue;
      const desc = cleanDesc(pkg.description);
      if (desc.length < 25 || BAD_DESC.test(desc)) continue;
      // Eşleştirmede anahtar kelimeleri kullanmıyoruz: spam keyword'ler alakasız paketleri içeri alıyor.
      const blob = `${pkg.name} ${desc}`;
      if (!UI_SIGNAL.test(blob)) continue;
      if (!config.require.test(blob) || config.forbid.test(blob)) continue;
      const previous = local.get(pkg.name);
      if (!previous || previous.weekly < weekly) local.set(pkg.name, { pkg, license, weekly, desc });
    }
  }
  const ranked = [...local.values()].sort((a, b) => b.weekly - a.weekly).slice(0, PER_KIND);
  for (const entry of ranked) {
    const existing = found.get(entry.pkg.name);
    if (existing) {
      if (!existing.kinds.includes(kind)) existing.kinds.push(kind);
      existing.weekly = Math.max(existing.weekly, entry.weekly);
    } else {
      found.set(entry.pkg.name, { ...entry, kinds: [kind] });
    }
  }
  perKind[kind] = ranked.length;
}

const kindNames = Object.keys(KINDS);
console.log(`npm registry taranıyor — ${kindNames.length} kategori, hedef ${PER_KIND}/kategori`);
console.log(`önbellek: .cache/npm-search (${DELAY_MS} ms istek aralığı)\n`);

for (const kind of kindNames) {
  await crawlKind(kind, KINDS[kind]);
  console.log(`  ${kind.padEnd(14)} ${String(perKind[kind]).padStart(3)} aday`);
}

/* ---------- kayıt üretimi ---------- */

const usedSlugs = new Set(curatedSlugs);
const items = [];

for (const { pkg, license, weekly, desc, kinds } of [...found.values()].sort((a, b) => a.pkg.name.localeCompare(b.pkg.name))) {
  const blob = `${pkg.name} ${desc}`;
  let slug = slugify(pkg.name);
  if (!slug) continue;
  let suffix = 2;
  while (usedSlugs.has(slug)) slug = `${slugify(pkg.name)}-${suffix++}`;
  usedSlugs.add(slug);

  items.push({
    slug,
    name: pkg.name,
    url: pickUrl(pkg),
    npm: pkg.name,
    install: `npm i ${pkg.name}`,
    fw: [frameworkOf(blob)],
    kinds,
    price: "free",
    license,
    desc,
    tags: ["npm taraması"],
    rank: weekly,
    auto: true
  });
}

if (DRY) {
  console.log(`\n[deneme] ${items.length} paket bulunacaktı, yazılmadı.`);
} else {
  const sorted = items.sort((a, b) => b.rank - a.rank);
  writeFileSync(OUT, JSON.stringify(sorted, null, 2) + "\n");
}

/* ---------- rapor ---------- */

console.log(`\n${items.length} benzersiz ücretsiz paket${DRY ? " (deneme)" : " → data/discovered.json"}\n`);
console.log("KATEGORİ        SEÇKİ + TARAMA = TOPLAM   HEDEF");
const short = [];
for (const kind of kindNames) {
  const curated = curatedItems.filter((item) => item.kinds.includes(kind)).length;
  const auto = perKind[kind] || 0;
  const total = curated + auto;
  if (total < 100) short.push(kind);
  console.log(`  ${kind.padEnd(14)} ${String(curated).padStart(3)} + ${String(auto).padStart(4)} = ${String(total).padStart(4)}   ${total >= 100 ? "✓" : `eksik ${100 - total}`}`);
}
console.log(short.length ? `\n100'ün altında kalan: ${short.join(", ")}` : "\nTüm kategorilerde 100+ ücretsiz paket var.");
