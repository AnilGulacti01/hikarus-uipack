#!/usr/bin/env node
// data/*.json dosyalarını birleştirir; site için data.js ve taşınabilir ui-packages.json üretir.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DATA_DIR = join(ROOT, "data");
const TERMS_FILE = "terms.json";
const COMPAT_FILE = "compat.json";
const META_FILES = new Set([TERMS_FILE, COMPAT_FILE, "licenses.json"]);
const FILES = readdirSync(DATA_DIR)
  .filter((f) => f.endsWith(".json") && !META_FILES.has(f))
  .sort();
const terms = JSON.parse(readFileSync(join(DATA_DIR, TERMS_FILE), "utf8"));
const compat = JSON.parse(readFileSync(join(DATA_DIR, COMPAT_FILE), "utf8"));

const items = [];
const seen = new Set();
for (const file of FILES) {
  const parsed = JSON.parse(readFileSync(join(DATA_DIR, file), "utf8"));
  for (const item of parsed) {
    if (seen.has(item.slug)) throw new Error(`Tekrarlanan slug: ${item.slug} (${file})`);
    seen.add(item.slug);
    items.push(item);
  }
}

// Framework / dil / stil etiketlerini kayda işle (enrich.mjs üretir).
for (const item of items) {
  const extra = compat[item.slug];
  if (!extra) continue;
  item.compat = extra.compat;
  item.fw = extra.compat; // eski alan; uyumluluk verisi tek kaynaktan gelsin
  item.langs = extra.langs;
  item.style = extra.style;
  if (extra.version) item.version = extra.version;
  if (extra.deprecated) item.deprecated = true;
}

items.sort((a, b) => a.name.localeCompare(b.name, "tr"));

writeFileSync(join(ROOT, "ui-packages.json"), JSON.stringify(items) + "\n");
writeFileSync(
  join(ROOT, "data.js"),
  "// Otomatik üretildi: node scripts/build.mjs — elle düzenlemeyin.\nwindow.UI_ATLAS = " +
    JSON.stringify(items) +
    ";\nwindow.UI_ATLAS_TERMS = " +
    JSON.stringify(terms) +
    ";\n"
);

console.log(`✓ ${items.length} paket, ${Object.keys(terms).length} terim → ui-packages.json + data.js (${FILES.join(", ")})`);
