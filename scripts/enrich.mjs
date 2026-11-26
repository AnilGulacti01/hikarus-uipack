#!/usr/bin/env node
// Her paket için gerçek npm manifestinden framework / dil / stil uyumluluğu çıkarır.
// Çıktı: data/compat.json (slug → { compat, langs, style, version, deprecated })
//
// Kullanım:
//   node scripts/enrich.mjs            # önbelleği kullan
//   node scripts/enrich.mjs --refresh  # registry'den yeniden çek
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DATA_DIR = join(ROOT, "data");
const CACHE_DIR = join(ROOT, ".cache", "npm-pkg");
const OUT = join(DATA_DIR, "compat.json");
const META_FILES = new Set(["terms.json", "compat.json"]);
const REFRESH = process.argv.includes("--refresh");

mkdirSync(CACHE_DIR, { recursive: true });

/* ---------- katalog ---------- */

const items = [];
const seen = new Set();
for (const file of readdirSync(DATA_DIR).filter((f) => f.endsWith(".json") && !META_FILES.has(f))) {
  for (const item of JSON.parse(readFileSync(join(DATA_DIR, file), "utf8"))) {
    if (seen.has(item.slug)) continue;
    seen.add(item.slug);
    items.push(item);
  }
}

/* ---------- registry ---------- */

const CACHE_MAX_AGE = 1000 * 60 * 60 * 24 * 14;

function cachePath(slug) {
  return join(CACHE_DIR, slug + ".json");
}

function readCache(slug) {
  const file = cachePath(slug);
  if (REFRESH || !existsSync(file)) return null;
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8"));
    if (Date.now() - parsed.at > CACHE_MAX_AGE) return null;
    // Yalnızca kesin 404'ler önbellekte kalır; geçici hatalar yeniden denenir.
    if (!parsed.meta && parsed.status !== "missing") return null;
    return parsed;
  } catch {
    return null;
  }
}

async function fetchMeta(name) {
  const url = "https://registry.npmjs.org/" + encodeURIComponent(name) + "/latest";
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const res = await fetch(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(20000) });
      if (res.status === 404) return { missing: true };
      if (res.status === 429 || res.status >= 500) {
        await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
        continue;
      }
      if (!res.ok) return { error: "HTTP " + res.status };
      const man = await res.json();
      return {
        version: man.version || "",
        deprecated: Boolean(man.deprecated),
        peer: Object.keys(man.peerDependencies || {}),
        deps: Object.keys({ ...(man.dependencies || {}), ...(man.optionalDependencies || {}) }),
        keywords: Array.isArray(man.keywords) ? man.keywords : [],
        types: Boolean(man.types || man.typings),
        hasCode: Boolean(man.main || man.module || man.exports || man.browser)
      };
    } catch {
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    }
  }
  return { error: "ulaşılamadı" };
}

async function pool(list, limit, worker) {
  let cursor = 0;
  const runners = Array.from({ length: limit }, async () => {
    while (cursor < list.length) {
      const index = cursor++;
      await worker(list[index], index);
    }
  });
  await Promise.all(runners);
}

const stats = { cached: 0, fetched: 0, missing: 0, error: 0 };

await pool(items, 12, async (item) => {
  const cached = readCache(item.slug);
  if (cached) {
    item.__meta = cached.meta;
    stats.cached += 1;
    return;
  }
  if (!item.npm) {
    item.__meta = null;
    return;
  }
  const meta = await fetchMeta(item.npm);
  if (meta.missing) stats.missing += 1;
  else if (meta.error) stats.error += 1;
  else stats.fetched += 1;
  item.__meta = meta.error || meta.missing ? null : meta;
  writeFileSync(
    cachePath(item.slug),
    JSON.stringify({ at: Date.now(), meta: item.__meta, status: meta.missing ? "missing" : meta.error ? "error" : "ok" })
  );
});

/* ---------- sınıflandırma ---------- */

// Anahtar → [peer/dep adı eşleşmesi, metin eşleşmesi]
const STACKS = {
  react: { deps: ["react", "react-dom"], text: /\breact\b(?![- ]?native)|next\.?js|\bgatsby\b|\bremix\b/i },
  preact: { deps: ["preact"], text: /\bpreact\b/i },
  vue: { deps: ["vue", "nuxt"], text: /\bvue\b|\bnuxt\b/i },
  svelte: { deps: ["svelte", "@sveltejs/kit"], text: /\bsvelte(kit)?\b/i },
  angular: { deps: ["@angular/core"], text: /\bangular\b|\bngx-|\bng-?bootstrap\b/i },
  solid: { deps: ["solid-js"], text: /\bsolid[- ]?js\b|\bsolidjs\b/i },
  wc: { deps: ["lit", "@lit/reactive-element", "stencil"], text: /web[- ]?components?|custom[- ]?elements?|\blit\b|\bstencil\b/i },
  native: { deps: ["react-native", "expo"], text: /react[- ]?native|\bexpo\b/i }
};

const STYLE_RULES = [
  ["headless", /headless|unstyled|style[- ]?less|primitives?\b|asChild/i],
  ["css-in-js", /styled[- ]?components|@emotion\//i],
  ["tailwind", /tailwind/i],
  ["scss", /\bs[ac]ss\b/i],
  ["css", /\b(css|stylesheet|classless|utility[- ]?first)\b/i]
];

function detect(item) {
  const meta = item.__meta || {};
  const peer = new Set((meta.peer || []).map((d) => d.toLowerCase()));
  const deps = new Set((meta.deps || []).map((d) => d.toLowerCase()));
  const keywords = (meta.keywords || []).join(" ").toLowerCase();
  const text = [item.name, item.npm, item.desc, keywords, (item.tags || []).join(" ")].join(" ");

  const compat = [];
  const scores = {};
  for (const [key, rule] of Object.entries(STACKS)) {
    let score = 0;
    for (const dep of rule.deps) {
      if (peer.has(dep)) score += 5;
      else if (deps.has(dep)) score += 3;
      if (keywords.includes(dep)) score += 2;
    }
    if (rule.text.test(text)) score += 2;
    if (score >= 2) scores[key] = score;
    if (score >= 3) compat.push(key);
  }
  // Peer bağımlılığı olmayan ama adı/açıklaması net olan paketler de sayılsın.
  if (!compat.length && Object.keys(scores).length) compat.push(...Object.keys(scores));

  // Native paketler web React filtresine düşmesin.
  const nativeOnly = compat.includes("native") && !compat.includes("react") && !compat.includes("preact");
  if (nativeOnly) compat.splice(0, compat.length, "native");

  // Elle seçilmiş kayıtların framework bilgisi güvenilir kabul edilir; registry keywords'ü
  // (ör. daisyUI'nin SEO için "react, vue" yazması) elle veriyi ezmez.
  const manual = (item.fw || []).filter((fw) => fw !== "multi");
  const chosen = !item.auto && manual.length ? manual : compat;

  const clean = [...new Set(chosen)].filter((k) => k !== "vanilla" || !chosen.length);
  if (!clean.length) clean.push("any");

  let style = STYLE_RULES.find(([, re]) => re.test(text))?.[0] || "styled";
  // Kategori, metin sinyalinden daha güçlü: headless kit / Tailwind kiti / CSS framework.
  const kinds = item.kinds || [];
  if (kinds.includes("headless")) style = "headless";
  else if (kinds.includes("tailwind-kit")) style = "tailwind";
  else if (kinds.includes("css-framework")) style = "css";

  const langs = [];
  if (meta.types || /typescript|\bts\b/i.test(keywords) || /typescript/i.test(item.desc || "")) langs.push("ts");
  if (meta.hasCode || !["css-framework"].includes((item.kinds || [])[0]) || item.npm || item.install) langs.push("js");
  if (style === "tailwind" || style === "scss" || (item.kinds || []).includes("css-framework")) langs.push("css");

  return {
    compat: clean,
    langs: [...new Set(langs)],
    style,
    version: meta.version || "",
    deprecated: Boolean(meta.deprecated)
  };
}

const compat = {};
const counts = { compat: {}, style: {}, langs: {}, deprecated: 0, noMeta: 0 };

for (const item of items) {
  const entry = detect(item);
  if (!item.__meta) counts.noMeta += 1;
  if (entry.deprecated) counts.deprecated += 1;
  for (const k of entry.compat) counts.compat[k] = (counts.compat[k] || 0) + 1;
  counts.style[entry.style] = (counts.style[entry.style] || 0) + 1;
  for (const l of entry.langs) counts.langs[l] = (counts.langs[l] || 0) + 1;
  compat[item.slug] = entry;
}

const sorted = Object.fromEntries(Object.entries(compat).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync(OUT, JSON.stringify(sorted, null, 1) + "\n");

console.log(
  `✓ ${items.length} paket etiketlendi (${stats.cached} önbellek, ${stats.fetched} registry, ` +
    `${stats.missing} bulunamadı, ${stats.error} hata)\n` +
    `  framework: ${Object.entries(counts.compat).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(", ")}\n` +
    `  stil: ${Object.entries(counts.style).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(", ")}\n` +
    `  dil: ${Object.entries(counts.langs).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(", ")}\n` +
    `  kullanımdan kalkmış: ${counts.deprecated} · manifest yok: ${counts.noMeta}`
);
