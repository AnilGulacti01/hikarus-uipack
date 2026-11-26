#!/usr/bin/env node
// Katalog doğrulama: şema + tekillik. `--npm` ile npm registry'de paket varlığını kontrol eder.
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DATA_DIR = join(ROOT, "data");

const KINDS = new Set([
  "design-system", "headless", "tailwind-kit", "css-framework", "chart", "icon",
  "animation", "table", "form", "overlay", "notification", "editor", "media",
  "tour", "upload", "date", "admin", "mobile", "ai"
]);
const FRAMEWORKS = new Set(["react", "preact", "vue", "svelte", "angular", "solid", "vanilla", "wc", "native", "any", "multi"]);
const STYLES = new Set(["headless", "styled", "css-in-js", "tailwind", "scss", "css"]);
const LANGS = new Set(["ts", "js", "css"]);
const PRICES = new Set(["free", "freemium", "paid"]);
const NPM_RE = /^(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/;

const checkNpm = process.argv.includes("--npm");
const TERMS_FILE = "terms.json";
const COMPAT_FILE = "compat.json";
const META_FILES = new Set([TERMS_FILE, COMPAT_FILE, "licenses.json"]);

// Katalog politikası: yalnızca permissif lisanslar; istisnalar licenseStatus ile işaretlenir.
const ALLOWED_LICENSES = new Set([
  "MIT", "Apache-2.0", "ISC", "BSD-2-Clause", "BSD-3-Clause", "0BSD",
  "Unlicense", "CC0-1.0", "MPL-2.0", "CC-BY-4.0"
]);

const errors = [];
const items = [];
const slugs = new Map();
const npmNames = new Map();
const files = readdirSync(DATA_DIR).filter((f) => f.endsWith(".json") && !META_FILES.has(f));
let terms = {};
let compat = {};

for (const file of files) {
  let parsed;
  try {
    parsed = JSON.parse(readFileSync(join(DATA_DIR, file), "utf8"));
  } catch (error) {
    errors.push(`${file}: geçersiz JSON — ${error.message}`);
    continue;
  }
  if (!Array.isArray(parsed)) {
    errors.push(`${file}: kök dizi olmalı`);
    continue;
  }
  for (const [index, item] of parsed.entries()) {
    const where = `${file} [${index}] ${item.slug || item.name || "?"}`;
    for (const field of ["slug", "name", "url", "desc"]) {
      if (typeof item[field] !== "string" || !item[field].trim()) errors.push(`${where}: "${field}" eksik`);
    }
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(item.slug || "")) errors.push(`${where}: slug küçük harf ve tire olmalı`);
    if (slugs.has(item.slug)) errors.push(`${where}: slug tekrarı — ${file} ve ${slugs.get(item.slug)}`);
    slugs.set(item.slug, file);
    if (!/^https:\/\//.test(item.url || "")) errors.push(`${where}: url https ile başlamalı`);
    if (!Array.isArray(item.fw) || !item.fw.length) errors.push(`${where}: fw dizi ve boş olmamalı`);
    else for (const fw of item.fw) if (!FRAMEWORKS.has(fw)) errors.push(`${where}: bilinmeyen fw "${fw}"`);
    if (!Array.isArray(item.kinds) || !item.kinds.length) errors.push(`${where}: kinds dizi ve boş olmamalı`);
    else for (const kind of item.kinds) if (!KINDS.has(kind)) errors.push(`${where}: bilinmeyen kind "${kind}"`);
    if (!PRICES.has(item.price)) errors.push(`${where}: price free|freemium|paid olmalı`);
    if (!Array.isArray(item.tags)) errors.push(`${where}: tags dizi olmalı`);
    if (item.npm !== undefined) {
      if (!NPM_RE.test(item.npm)) errors.push(`${where}: npm adı geçersiz — "${item.npm}"`);
      if (!item.auto) {
        if (npmNames.has(item.npm)) errors.push(`${where}: npm paketi tekrarı — ${npmNames.get(item.npm)}`);
        npmNames.set(item.npm, item.slug);
      }
    }
    if (item.install !== undefined && typeof item.install !== "string") errors.push(`${where}: install metin olmalı`);
    if (item.popular !== undefined && typeof item.popular !== "boolean") errors.push(`${where}: popular boolean olmalı`);
    if (typeof item.license !== "string" || !item.license) {
      errors.push(`${where}: license zorunlu (node scripts/verify-licenses.mjs)`);
    } else if (!ALLOWED_LICENSES.has(item.license) && item.licenseStatus !== "custom") {
      errors.push(`${where}: politika dışı lisans "${item.license}" (licenseStatus: custom değil)`);
    }
    if (item.licenseStatus !== undefined && item.licenseStatus !== "custom") {
      errors.push(`${where}: licenseStatus yalnızca \"custom\" olabilir`);
    }
    if (item.auto !== undefined) {
      if (item.auto !== true) errors.push(`${where}: auto yalnızca true olabilir`);
      if (typeof item.rank !== "number") errors.push(`${where}: auto kayıtta rank sayı olmalı`);
    }
    items.push(item);
  }
}

try {
  terms = JSON.parse(readFileSync(join(DATA_DIR, TERMS_FILE), "utf8"));
  if (!terms || typeof terms !== "object" || Array.isArray(terms)) {
    errors.push(`${TERMS_FILE}: kök nesne olmalı`);
  } else {
    for (const [key, kinds] of Object.entries(terms)) {
      if (!key.trim()) errors.push(`${TERMS_FILE}: boş anahtar`);
      if (!Array.isArray(kinds)) errors.push(`${TERMS_FILE} "${key}": dizi olmalı`);
      else for (const kind of kinds) if (!KINDS.has(kind)) errors.push(`${TERMS_FILE} "${key}": bilinmeyen kind "${kind}"`);
    }
  }
} catch (error) {
  errors.push(`${TERMS_FILE}: okunamadı — ${error.message}`);
}

try {
  compat = JSON.parse(readFileSync(join(DATA_DIR, COMPAT_FILE), "utf8"));
} catch (error) {
  errors.push(`${COMPAT_FILE}: okunamadı — ${error.message}`);
}

for (const item of items) {
  const entry = compat[item.slug];
  if (!entry) {
    errors.push(`${item.slug}: ${COMPAT_FILE} kaydı yok`);
    continue;
  }
  if (!Array.isArray(entry.compat) || !entry.compat.length) errors.push(`${item.slug}: compat boş olmamalı`);
  else for (const fw of entry.compat) if (!FRAMEWORKS.has(fw)) errors.push(`${item.slug}: bilinmeyen compat "${fw}"`);
  if (!Array.isArray(entry.langs) || !entry.langs.length) errors.push(`${item.slug}: langs boş olmamalı`);
  else for (const lang of entry.langs) if (!LANGS.has(lang)) errors.push(`${item.slug}: bilinmeyen dil "${lang}"`);
  if (!STYLES.has(entry.style)) errors.push(`${item.slug}: bilinmeyen stil "${entry.style}"`);
}

for (const slug of Object.keys(compat)) {
  if (!slugs.has(slug)) errors.push(`${COMPAT_FILE}: katalogda olmayan slug — ${slug}`);
}

const report = () => {
  if (!errors.length) return;
  console.error(`\n${errors.length} hata:\n` + errors.map((e) => ` ✗ ${e}`).join("\n"));
  process.exit(1);
};

report();

const byKind = {};
for (const item of items) for (const kind of item.kinds) byKind[kind] = (byKind[kind] || 0) + 1;
console.log(
  `✓ ${items.length} paket (${items.filter((i) => i.auto).length} npm taraması, ${items.filter((i) => !i.auto).length} seçki), ` +
  `${files.length} dosya, ${slugs.size} tekil slug, ${Object.keys(terms).length} arama terimi, ` +
  `${Object.keys(compat).length} uyumluluk etiketi`
);
console.log(
  Object.entries(byKind).sort((a, b) => b[1] - a[1]).map(([k, n]) => `  ${k.padEnd(14)} ${n}`).join("\n")
);

if (checkNpm) {
  // npm taramasından gelenler zaten registry'den geldi; yalnızca elle seçilenleri doğrula.
  const names = [...new Set(items.filter((i) => !i.auto).map((i) => i.npm).filter(Boolean))];
  console.log(`\n${names.length} npm paketi registry'de kontrol ediliyor…`);
  const missing = [];
  let cursor = 0;
  const worker = async () => {
    while (cursor < names.length) {
      const name = names[cursor++];
      try {
        const res = await fetch("https://registry.npmjs.org/" + encodeURIComponent(name), {
          method: "GET",
          headers: { accept: "application/json" },
          signal: AbortSignal.timeout(15000)
        });
        if (res.status === 404) missing.push(name);
        else if (!res.ok && res.status !== 429) console.warn(`  ! ${name} → HTTP ${res.status}`);
      } catch (error) {
        console.warn(`  ! ${name} → ${error.name === "TimeoutError" ? "zaman aşımı" : error.message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  if (missing.length) {
    console.error(`\n${missing.length} npm paketi bulunamadı:\n` + missing.map((n) => ` ✗ ${n}`).join("\n"));
    process.exit(1);
  }
  console.log(`✓ ${names.length} npm paketinin tamamı kayıtlı`);
}
