#!/usr/bin/env node
// Hikarus UIPack — katalog arama CLI'sı.
// Kullanım: node ui-search.mjs "form" --kind form --fw react --price free --limit 5

import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.UI_ATLAS_DATA || join(HERE, "..", "data");

const META_FILES = new Set(["terms.json", "compat.json", "licenses.json"]);

const FW_LABELS = {
  react: "React",
  preact: "Preact",
  vue: "Vue",
  svelte: "Svelte",
  angular: "Angular",
  solid: "Solid",
  wc: "Web Components",
  native: "React Native",
  vanilla: "Vanilla JS",
  any: "Framework-agnostik"
};

const STYLE_LABELS = {
  headless: "headless",
  styled: "styled",
  "css-in-js": "CSS-in-JS",
  tailwind: "Tailwind",
  scss: "SCSS",
  css: "CSS"
};

const KIND_LABELS = {
  "design-system": "Tasarım Sistemi",
  headless: "Headless",
  "tailwind-kit": "Tailwind Kit",
  "css-framework": "CSS Framework",
  chart: "Grafik",
  icon: "İkon",
  animation: "Animasyon/3D",
  table: "Tablo",
  form: "Form",
  overlay: "Modal/Menü",
  notification: "Bildirim",
  editor: "Editör",
  media: "Medya/Liste",
  tour: "Tur",
  upload: "Yükleme",
  date: "Tarih",
  admin: "Admin",
  mobile: "Mobil",
  ai: "AI"
};

function fail(message) {
  console.error("Hata: " + message);
  process.exit(1);
}

function loadCatalog() {
  let files;
  try {
    files = readdirSync(DATA_DIR).filter((f) => f.endsWith(".json") && !META_FILES.has(f));
  } catch {
    fail(`Veri klasörü bulunamadı: ${DATA_DIR}`);
  }
  const seen = new Set();
  const items = [];
  for (const file of files) {
    let parsed;
    try {
      parsed = JSON.parse(readFileSync(join(DATA_DIR, file), "utf8"));
    } catch (error) {
      fail(`${file} geçerli JSON değil: ${error.message}`);
    }
    for (const item of parsed) {
      if (seen.has(item.slug)) continue;
      seen.add(item.slug);
      items.push(item);
    }
  }
  // Framework / dil / stil etiketleri ayrı dosyada tutulur; burada birleştirilir.
  let compat = {};
  try {
    compat = JSON.parse(readFileSync(join(DATA_DIR, "compat.json"), "utf8"));
  } catch {
    compat = {};
  }
  for (const item of items) {
    const extra = compat[item.slug];
    if (!extra) continue;
    item.compat = extra.compat;
    item.langs = extra.langs;
    item.style = extra.style;
    if (extra.version) item.version = extra.version;
    if (extra.deprecated) item.deprecated = true;
  }
  return items;
}

function loadTerms() {
  try {
    return JSON.parse(readFileSync(join(DATA_DIR, "terms.json"), "utf8"));
  } catch {
    return {};
  }
}

// "buton", "tablo", "textbox" gibi kelimeleri kategorilere çevirir.
function expandKinds(query, terms) {
  const needle = tr(query);
  const kinds = new Set();
  for (const [key, list] of Object.entries(terms)) {
    if (needle.includes(tr(key))) for (const kind of list) kinds.add(kind);
  }
  return kinds;
}

function parseArgs(argv) {
  const opts = {
    q: "",
    kind: "",
    fw: "",
    price: "",
    limit: 8,
    json: false,
    show: "",
    curated: false,
    for: "",
    lang: "",
    style: "",
    compat: false,
    includeDeprecated: false
  };
  const words = [];
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--json") opts.json = true;
    else if (arg === "--curated") opts.curated = true;
    else if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--kinds") opts.kinds = true;
    else if (arg === "--compat") opts.compat = true;
    else if (arg === "--include-deprecated") opts.includeDeprecated = true;
    else if (arg === "--show") opts.show = argv[++i] || "";
    else if (arg.startsWith("--")) {
      const key = arg.slice(2);
      if (!["kind", "fw", "price", "limit", "for", "lang", "style"].includes(key)) fail(`Bilinmeyen parametre: ${arg}`);
      const value = argv[++i];
      if (value === undefined) fail(`${arg} bir değer bekliyor`);
      opts[key] = key === "limit" ? Number(value) : value;
    } else words.push(arg);
  }
  opts.q = words.join(" ").trim();
  return opts;
}

const tr = (value) => String(value).toLocaleLowerCase("tr");
const install = (item) => item.install || (item.npm ? `npm i ${item.npm}` : "(kopyala-yapıştır — siteye git)");

// Türkçe eklerini kaba biçimde kırpar: "editörü" → "edito", "tablolar" → "tablo".
const stem = (word) => (word.length > 4 ? word.slice(0, 5) : word);

// Sorguda anlam taşımayan kelimeler; framework adları `--for` ile ele alınır.
const STOPWORDS = new Set([
  "react", "vue", "svelte", "angular", "solid", "solidjs", "preact", "next", "nextjs",
  "için", "ile", "bir", "ve", "ama", "olan", "olsun", "olsun", "istiyorum", "istiyoruz",
  "ücretsiz", "ucretsiz", "lisans", "lisanslı", "kütüphane", "kutuphane", "paket", "bileşen",
  "the", "and", "for", "with", "free", "library", "component", "components", "need", "want"
]);

// Kelime bazlı puanlama: uzun doğal dil sorgusunda tek parça eşleştirmesi kaybolmasın.
function score(item, q) {
  if (!q) return 1;
  const tokens = [
    ...new Set(
      tr(q)
        .split(/[\s,;()]+/)
        .filter((t) => t.length > 2 && !STOPWORDS.has(t))
    )
  ];
  if (!tokens.length) return 1;
  const name = tr(item.name);
  const slug = tr(item.slug);
  const desc = tr(item.desc);
  const npm = tr(item.npm || "");
  const tags = (item.tags || []).map(tr);
  const kinds = (item.kinds || []).map(tr);
  const perToken = [];
  for (const token of tokens) {
    const root = stem(token);
    let points = 0;
    if (name === token) points += 20;
    else if (name.startsWith(token)) points += 8;
    else if (name.includes(token)) points += 6;
    if (slug.includes(token)) points += 3;
    if (tags.some((tag) => tag.includes(token) || (root.length > 4 && tag.includes(root)))) points += 4;
    if (kinds.some((kind) => kind.includes(token))) points += 2;
    if (desc.includes(token) || (root.length > 4 && desc.includes(root))) points += 2;
    if (npm.includes(token)) points += 3;
    perToken.push(points);
  }
  let total = perToken.reduce((a, b) => a + b, 0);
  // Sorgunun tamamı geçiyorsa (tam ifade eşleşmesi) belirgin şekilde öne çıkar.
  const needle = tr(q);
  if (name.includes(needle)) total += 8;
  if (tags.some((tag) => tag.includes(needle))) total += 6;
  if (desc.includes(needle)) total += 4;
  if (item.popular) total += 1;
  return total;
}

const compatOf = (item) => item.compat || item.fw || [];

function format(item) {
  const fw = compatOf(item).map((k) => FW_LABELS[k] || k).join("/");
  const kinds = item.kinds.map((k) => KIND_LABELS[k] || k).join(", ");
  const meta = [
    item.price === "free" ? "ücretsiz" : item.price,
    STYLE_LABELS[item.style] || "",
    (item.langs || []).join("/"),
    item.license || "",
    item.licenseStatus === "custom" ? "⚠ özel lisans — kurmadan önce şartları kontrol et" : "",
    item.rank ? `${Math.round(item.rank / 1000)}K/hafta` : "",
    item.deprecated ? "⚠ kullanımdan kalkmış" : "",
    item.auto ? "npm taraması" : "seçki"
  ].filter(Boolean).join(" · ");
  return [
    `• ${item.name} — ${fw} · ${kinds}`,
    `  ${item.desc}`,
    `  ${meta}`,
    `  Kurulum: ${install(item)}`,
    `  ${item.url}`
  ].join("\n");
}

// Hedef arayüze uygunluk puanı: framework > stil > dil.
function fitBonus(item, opts) {
  let bonus = 0;
  const fw = compatOf(item);
  if (opts.for) {
    if (fw.includes(opts.for)) bonus += 12;
    else if (fw.includes("any")) bonus += 5;
  }
  if (opts.style && item.style === opts.style) bonus += 4;
  if (opts.lang && (item.langs || []).includes(opts.lang)) bonus += 3;
  if (!item.auto) bonus += 3;
  return bonus;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const catalog = loadCatalog();

  if (opts.help) {
    console.log(`Hikarus UIPack arama

Kullanım:
  node ui-search.mjs [arama] [--for F] [--kind K] [--style S] [--lang L] [--limit N] [--json]
  node ui-search.mjs --show shadcn-ui
  node ui-search.mjs --kinds | --compat

Parametreler:
  --for     Hedef framework: react | preact | vue | svelte | angular | solid | wc | native | any
            ("any" framework-agnostik paketleri de getirir)
  --kind    form | table | chart | icon | animation | headless | design-system |
            tailwind-kit | css-framework | editor | overlay | notification | media |
            date | upload | tour | admin | mobile | ai
  --style   headless | styled | css-in-js | tailwind | scss | css
  --lang    ts | js | css
  --fw      Eski filtre; artık --for kullanın
  --price   free | freemium | paid
  --curated Yalnızca elle seçilmiş paketler (npm taramasını dışla)
  --include-deprecated  Kullanımdan kalkmış paketleri de göster
  --compat  Katalogdaki framework/stil/dil dağılımını yazdır
  --json    Makine okunur çıktı`);
    return;
  }

  if (opts.kinds) {
    const counts = {};
    for (const item of catalog) for (const kind of item.kinds) counts[kind] = (counts[kind] || 0) + 1;
    console.log(
      Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .map(([kind, count]) => `${kind.padEnd(14)} ${String(count).padStart(3)}  ${KIND_LABELS[kind] || ""}`)
        .join("\n")
    );
    return;
  }

  if (opts.compat) {
    const fw = {};
    const styles = {};
    const langs = {};
    for (const item of catalog) {
      for (const key of compatOf(item)) fw[key] = (fw[key] || 0) + 1;
      if (item.style) styles[item.style] = (styles[item.style] || 0) + 1;
      for (const lang of item.langs || []) langs[lang] = (langs[lang] || 0) + 1;
    }
    const lines = (obj, labels) =>
      Object.entries(obj)
        .sort((a, b) => b[1] - a[1])
        .map(([key, count]) => `${key.padEnd(12)} ${String(count).padStart(4)}  ${(labels || {})[key] || ""}`)
        .join("\n");
    console.log("Framework:\n" + lines(fw, FW_LABELS) + "\n\nStil:\n" + lines(styles, STYLE_LABELS) + "\n\nDil:\n" + lines(langs));
    return;
  }

  if (opts.show) {
    const item = catalog.find((i) => i.slug === opts.show);
    if (!item) fail(`Paket bulunamadı: ${opts.show}`);
    if (opts.json) console.log(JSON.stringify(item, null, 2));
    else console.log([format(item), "", `Etiketler: ${(item.tags || []).join(", ")}`].join("\n"));
    return;
  }

  if (!["free", "freemium", "paid"].includes(opts.price || "")) {
    if (opts.price !== "") fail("--price free, freemium veya paid olmalı");
  }
  const targets = ["react", "preact", "vue", "svelte", "angular", "solid", "wc", "native", "any"];
  if (opts.for && !targets.includes(opts.for)) {
    fail(`--for değeri şunlardan biri olmalı: ${targets.join(", ")}`);
  }
  if (opts.style && !Object.keys(STYLE_LABELS).includes(opts.style)) {
    fail(`--style değeri şunlardan biri olmalı: ${Object.keys(STYLE_LABELS).join(", ")}`);
  }
  if (opts.lang && !["ts", "js", "css"].includes(opts.lang)) fail("--lang ts, js veya css olmalı");

  const expanded = opts.q ? expandKinds(opts.q, loadTerms()) : new Set();

  const target = opts.for || opts.fw;
  const results = catalog
    .map((item) => ({
      item,
      s:
        score(item, opts.q) +
        (item.kinds.some((k) => expanded.has(k)) ? 6 : 0) +
        fitBonus(item, { ...opts, for: target })
    }))
    .filter(({ s }) => (opts.q ? s > 0 : true))
    .filter(({ item }) => !opts.kind || opts.kind.split(",").some((k) => item.kinds.includes(k)))
    .filter(({ item }) => !target || compatOf(item).includes(target) || compatOf(item).includes("any"))
    .filter(({ item }) => !opts.style || item.style === opts.style)
    .filter(({ item }) => !opts.lang || (item.langs || []).includes(opts.lang))
    .filter(({ item }) => !opts.price || item.price === opts.price)
    .filter(({ item }) => !opts.curated || !item.auto)
    .filter(({ item }) => opts.includeDeprecated || !item.deprecated)
    .sort((a, b) => b.s - a.s || (b.item.popular ? 1 : 0) - (a.item.popular ? 1 : 0) || a.item.name.localeCompare(b.item.name, "tr"))
    .slice(0, opts.limit)
    .map(({ item }) => item);

  if (opts.json) {
    console.log(JSON.stringify(results, null, 2));
    return;
  }

  if (!results.length) {
    console.log("Eşleşen paket yok. Filtreleri gevşet veya `--kinds` ile kategorilere bak.");
    return;
  }

  console.log(`${results.length} sonuç${opts.q ? ` — "${opts.q}"` : ""}\n`);
  console.log(results.map(format).join("\n\n"));
}

main();
