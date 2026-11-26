#!/usr/bin/env node
// Seçki kayıtlarının lisansını npm registry'den doğrular ve data/*.json içine yazar.
// Katalog politikası: yalnızca permissif lisanslar (MIT, Apache-2.0, ISC, BSD, 0BSD,
// Unlicense, CC0, MPL-2.0, CC-BY-4.0). Politika dışı kayıtlar raporlanır.
//
//   node scripts/verify-licenses.mjs            # doğrula + yaz
//   node scripts/verify-licenses.mjs --dry      # yalnızca raporla
//   node scripts/verify-licenses.mjs --refresh  # önbelleği yok say
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DATA_DIR = join(ROOT, "data");
const CACHE = join(ROOT, ".cache", "npm-license.json");
const CUSTOM = join(DATA_DIR, "licenses.json");
const META_FILES = new Set(["terms.json", "compat.json", "licenses.json"]);
const DATA_FILES = ["design-systems.json", "foundations.json", "interactions.json", "kits.json", "more-free.json", "ui-parts.json"];
const DRY = process.argv.includes("--dry");
const REFRESH = process.argv.includes("--refresh");

const ALLOWED = new Set([
  "MIT", "Apache-2.0", "ISC", "BSD-2-Clause", "BSD-3-Clause", "0BSD",
  "Unlicense", "CC0-1.0", "MPL-2.0", "CC-BY-4.0"
]);

mkdirSync(join(ROOT, ".cache"), { recursive: true });
const cache = existsSync(CACHE) ? JSON.parse(readFileSync(CACHE, "utf8")) : {};

function normalize(raw) {
  if (!raw) return "";
  if (typeof raw === "object") raw = raw.type || raw.name || "";
  const s = String(raw).trim();
  // SPDX ifadeleri: "(0BSD OR MIT)" → MIT, "A AND B" ayrık kalsın.
  if (/\s(OR)\s/i.test(s)) {
    const parts = s.replace(/[()]/g, "").split(/\s+OR\s+/i).map((p) => normalize(p));
    const ok = parts.find((p) => ALLOWED.has(p));
    if (ok) return ok;
    return parts.join(" OR ");
  }
  const map = {
    mit: "MIT", "apache-2.0": "Apache-2.0", apache: "Apache-2.0", isc: "ISC",
    "bsd-2-clause": "BSD-2-Clause", "bsd 2-clause": "BSD-2-Clause", "bsd-3-clause": "BSD-3-Clause", "0bsd": "0BSD",
    "apache 2.0": "Apache-2.0", "mit license": "MIT",
    unlicense: "Unlicense", "cc0-1.0": "CC0-1.0", "mpl-2.0": "MPL-2.0", "cc-by-4.0": "CC-BY-4.0",
    agpl: "AGPL-3.0", "agpl-3.0": "AGPL-3.0", gpl: "GPL-3.0", "gpl-3.0": "GPL-3.0",
    "gpl-2.0": "GPL-2.0", lgpl: "LGPL-3.0", "commercial": "Commercial", "see license in license": "Custom"
  };
  return map[s.toLowerCase()] || s;
}

async function lookup(npm) {
  if (!REFRESH && npm in cache) return cache[npm];
  let out = { license: "", version: "", modified: "" };
  try {
    const res = await fetch("https://registry.npmjs.org/" + encodeURIComponent(npm).replace("%40", "@"), {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(15000)
    });
    if (res.ok) {
      const j = await res.json();
      const latest = j["dist-tags"]?.latest;
      out.license = normalize(j.versions?.[latest]?.license || j.license);
      out.version = latest || "";
      out.modified = j.time?.modified || "";
    }
  } catch {
    out.license = "";
  }
  cache[npm] = out;
  return out;
}

const custom = existsSync(CUSTOM) ? JSON.parse(readFileSync(CUSTOM, "utf8")) : {};
const curated = [];
for (const file of DATA_FILES) curated.push(...JSON.parse(readFileSync(join(DATA_DIR, file), "utf8")));

// registry'yi toplu çek
let cursor = 0;
const names = [...new Set(curated.map((i) => i.npm).filter(Boolean))];
await Promise.all(
  Array.from({ length: 8 }, async () => {
    while (cursor < names.length) await lookup(names[cursor++]);
  })
);
writeFileSync(CACHE, JSON.stringify(cache, null, 0));

const violations = [];
const missing = [];
const applied = [];
for (const item of curated) {
  const manual = custom[item.slug] || {};
  const registryLicense = cache[item.npm]?.license || "";
  const isCustom = manual.licenseStatus === "custom";
  let license = isCustom ? manual.license : normalize(manual.license || registryLicense);
  const source = manual.license ? "manual" : item.npm ? "npm" : "manual";
  if (!license) {
    missing.push(`${item.slug} (${item.npm || "npm yok"})`);
    continue;
  }
  item.license = license;
  if (manual.licenseSource) item.licenseSource = manual.licenseSource;
  if (isCustom) item.licenseStatus = "custom";
  else delete item.licenseStatus;
  applied.push({ slug: item.slug, license, source, custom: isCustom });
  if (!ALLOWED.has(license) && !isCustom) violations.push(`${item.slug} (${item.npm || "npm yok"}) → ${license}`);
}

// değişiklikleri geri yaz (yalnızca seçki dosyaları)
if (!DRY) {
  for (const file of DATA_FILES) {
    const items = JSON.parse(readFileSync(join(DATA_DIR, file), "utf8"));
    const byslug = new Map(applied.map((a) => [a.slug, a]));
    for (const item of items) {
      const hit = byslug.get(item.slug);
      if (!hit) continue;
      item.license = hit.license;
      const manual = custom[item.slug] || {};
      if (manual.licenseSource) item.licenseSource = manual.licenseSource;
      if (manual.licenseStatus === "custom") item.licenseStatus = "custom";
      else delete item.licenseStatus;
    }
    writeFileSync(join(DATA_DIR, file), JSON.stringify(items, null, 2) + "\n");
  }
}

console.log(`lisans yazıldı: ${applied.length}/${curated.length}${DRY ? " (dry)" : ""}`);
const dist = {};
for (const a of applied) dist[a.license] = (dist[a.license] || 0) + 1;
console.log("dağılım: " + Object.entries(dist).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(", "));
const customCount = applied.filter((a) => a.custom).length;
if (customCount) console.log(`özel lisans (licenseStatus: custom): ${customCount}`);
if (violations.length) console.log(`\n✗ politika dışı lisans (${violations.length}):\n` + violations.map((v) => "  " + v).join("\n"));
if (missing.length) console.log(`\n? lisans bulunamadı (${missing.length}):\n` + missing.map((v) => "  " + v).join("\n"));
if (violations.length) process.exitCode = 1;
