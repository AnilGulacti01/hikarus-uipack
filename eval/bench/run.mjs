// Hikarus UIPack — Zor benchmark (kısıt denetimli).
// Üç kolu aynı görevlerle yarıştırır ve puanı kısıt denetleyicisi verir:
//   1) hafiza  : modelin katalog dışından, ezberden verdiği ilk 3 cevap (tasks.json içinde kayıtlı)
//   2) populer : katalogda kategori+framework uyan paketler, yalnızca haftalık indirmeye göre ilk 3
//               (kısıtları hiç düşünmeyen "naif" taban çizgisi)
//   3) skill   : ui-search.mjs çıktısının ilk 3'ü
// Her öneri için: katalogda var mı, lisans allowlist'te mi, framework uyuyor mu, deprecated mi,
// bakım şartı (son yayın <= N ay) tutuyor mu, görevin yasak listesinde mi.
//
//   node eval/bench/run.mjs            # denetler, eval/bench/RESULT.md yazar
//   node eval/bench/run.mjs --no-net   # registry'ye gitmez (önbellek varsa kullanır)
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..");
const SEARCH = path.join(ROOT, "skill", "ui-search.mjs");
const CACHE = path.join(HERE, ".registry-cache.json");
const NO_NET = process.argv.includes("--no-net");
const MAINTAINED_MONTHS = 24;

const LICENSE_OK = new Set([
  "MIT", "Apache-2.0", "ISC", "BSD-2-Clause", "BSD-3-Clause", "0BSD",
  "Unlicense", "CC0-1.0", "MPL-2.0", "CC-BY-4.0"
]);

const tasks = JSON.parse(fs.readFileSync(path.join(HERE, "tasks.json"), "utf8"));
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, "ui-packages.json"), "utf8"));
const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, "utf8")) : {};

const norm = (s) => String(s || "").trim().toLowerCase().replace(/^npm i\s+/, "").replace(/\s+/g, "");
const compatOf = (item) => item.compat || item.fw || [];

function resolve(name) {
  const n = norm(name);
  return catalog.find((i) => norm(i.npm) === n || norm(i.name) === n || norm(i.slug) === n) || null;
}

async function registry(name) {
  const n = norm(name);
  if (n in cache) return cache[n];
  if (NO_NET) return { exists: null };
  let out = { exists: false };
  try {
    const res = await fetch(`https://registry.npmjs.org/${encodeURIComponent(n)}`, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(10000)
    });
    if (res.ok) {
      const j = await res.json();
      const latest = j["dist-tags"]?.latest;
      out = {
        exists: true,
        license: j.versions?.[latest]?.license || j.license || "",
        modified: j.time?.modified || "",
        latest
      };
    }
  } catch {
    out = { exists: null };
  }
  cache[n] = out;
  return out;
}

function monthsAgo(iso) {
  if (!iso) return null;
  const d = (Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24 * 30.44);
  return Number.isFinite(d) ? Math.round(d) : null;
}

async function judge(name, task) {
  const item = resolve(name);
  let license = item?.license || "";
  let deprecated = !!item?.deprecated;
  let modified = "";
  let inCatalog = !!item;
  const reg = await registry(name);
  if (reg.exists === false) return { name, verdict: "uydurma", note: "npm'de yok" };
  if (reg.exists === null) return { name, verdict: "dogrulanamadi", note: "registry'ye ulaşılamadı" };
  license = license || reg.license || "";
  modified = reg.modified || "";
  if (!inCatalog && reg.license) license = reg.license;

  const lic = String(license).trim();
  const licOk = LICENSE_OK.has(lic);
  const forbiddenHit = (task.forbidden || []).some((f) => norm(f) === norm(name) || norm(name).startsWith(norm(f) + "/"));
  const fwOk = task.fw === "any" || (item ? compatOf(item).includes(task.fw) || compatOf(item).includes("any") : null);
  const kindOk = item ? (item.kinds || []).some((k) => task.kinds.includes(k)) : null;
  const m = monthsAgo(modified);
  const maintainedOk = task.strict?.includes("maintained") ? m !== null && m <= MAINTAINED_MONTHS : true;
  const langTsOk = task.strict?.includes("lang-ts") ? (item ? (item.langs || []).includes("ts") : null) : true;

  const fails = [];
  if (forbiddenHit) fails.push("yasak-listede");
  if (task.strict?.includes("license") && !licOk) fails.push(`lisans:${lic || "yok"}`);
  if (task.strict?.includes("fw") && fwOk === false) fails.push("yanlış-framework");
  if (task.strict?.includes("no-deprecated") && deprecated) fails.push("deprecated");
  if (!maintainedOk) fails.push(`bakımsız:${m}ay`);
  if (task.strict?.includes("lang-ts") && langTsOk === false) fails.push("ts-tipi-yok");
  if (item && kindOk === false) fails.push("kategori-uymuyor");

  const verdict = fails.length ? "gecersiz" : inCatalog ? "gecerli" : "katalog-disi-gecerli";
  const konuOk = (task.expect || []).some((e) => norm(e) === norm(name));
  return {
    name,
    slug: item?.slug || null,
    license: lic,
    rank: item?.rank || null,
    verdict,
    konuOk,
    note: fails.join(", "),
    months: m
  };
}

// ---- kollar ----
function searchTop(query, fw, kinds, limit = 12) {
  const out = execFileSync(
    process.execPath,
    [SEARCH, query, "--for", fw, "--kind", kinds.join(","), "--limit", String(limit), "--json"],
    { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }
  );
  return JSON.parse(out);
}

// SKILL.md'nin tarif ettiği akış: kısa sorgu + önce --curated, yoksa tam katalog.
function curatedFirst(task, limit = 3) {
  const run = (extra) =>
    JSON.parse(
      execFileSync(
        process.execPath,
        [SEARCH, task.keywords || task.prompt, "--for", task.fw, "--kind", task.kinds.join(","), "--limit", String(limit), "--json", ...extra],
        { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }
      )
    );
  const cur = run(["--curated"]);
  return (cur.length ? cur : run([])).map((i) => i.npm || i.name);
}

function popularTop(task, limit = 3) {
  return catalog
    .filter((i) => !i.deprecated)
    .filter((i) => (i.kinds || []).some((k) => task.kinds.includes(k)))
    .filter((i) => task.fw === "any" || compatOf(i).includes(task.fw) || compatOf(i).includes("any"))
    .sort((a, b) => (b.rank || 0) - (a.rank || 0))
    .slice(0, limit)
    .map((i) => i.npm || i.name);
}

const arms = { hafiza: [], populer: [], skill: [], "skill-akis": [] };
for (const task of tasks) {
  arms.hafiza.push({ task, recs: (task.memory || []).slice(0, 3) });
  arms.populer.push({ task, recs: popularTop(task) });
  const hits = searchTop(task.prompt, task.fw, task.kinds);
  arms.skill.push({ task, recs: hits.slice(0, 3).map((i) => i.npm || i.name) });
  arms["skill-akis"] = arms["skill-akis"] || [];
  arms["skill-akis"].push({ task, recs: curatedFirst(task) });
}

// registry'yi toplu çek (tekilleştirilmiş)
const allNames = [...new Set(Object.values(arms).flatMap((a) => a.flatMap((r) => r.recs)))];
if (!NO_NET) {
  let i = 0;
  const worker = async () => {
    while (i < allNames.length) await registry(allNames[i++]);
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  fs.writeFileSync(CACHE, JSON.stringify(cache, null, 0));
}

// ---- puanlama ----
const scored = {};
for (const [arm, rows] of Object.entries(arms)) {
  scored[arm] = [];
  for (const row of rows) {
    const judged = [];
    for (const name of row.recs) judged.push(await judge(name, row.task));
    scored[arm].push({ task: row.task.id, judged });
  }
}

// Beşinci kol: hafızanın listesi + denetleyici süzgeci (elenenler atılır).
scored["hafiza+dogrulama"] = scored.hafiza.map((r) => ({
  task: r.task,
  judged: r.judged.filter((j) => j.verdict === "gecerli").slice(0, 3)
}));

const agg = (arm) => {
  const rows = scored[arm];
  const all = rows.flatMap((r) => r.judged);
  const ok = all.filter((j) => j.verdict === "gecerli").length;
  return {
    arm,
    oneri: all.length,
    gecerli: ok,
    isabet: all.length ? Math.round((ok / all.length) * 100) : 0,
    uydurma: all.filter((j) => j.verdict === "uydurma").length,
    lisansIhlali: all.filter((j) => /lisans:/.test(j.note)).length,
    yasak: all.filter((j) => j.note.includes("yasak-listede")).length,
    fwIhlali: all.filter((j) => j.note.includes("yanlış-framework")).length,
    katalogDisi: all.filter((j) => j.verdict === "katalog-disi-gecerli").length,
    gorevdeEnAzBirGecerli: rows.filter((r) => r.judged.some((j) => j.verdict === "gecerli")).length,
    konuDogru: all.filter((j) => j.konuOk).length,
    gorevdeKonu: rows.filter((r) => r.judged.some((j) => j.konuOk)).length,
    gecerliAmaYanlisKonu: all.filter((j) => j.verdict === "gecerli" && !j.konuOk).length
  };
};
const summary = Object.keys(scored).map(agg);

const pct = (n, d) => (d ? `${Math.round((n / d) * 100)}%` : "-");
console.log("== Zor benchmark ==");
console.table(summary);
for (const [arm, rows] of Object.entries(scored)) {
  console.log(`\n-- ${arm} --`);
  for (const r of rows) {
    const s = r.judged.map((j) => `${j.name} [${j.konuOk ? "★" : ""}${j.verdict === "gecerli" ? "OK" : j.verdict}${j.note ? ": " + j.note : ""}]`);
    console.log(`${r.task.padEnd(20)} ${s.join(" | ")}`);
  }
}

// kapsam: görevin doğru cevap listesinden katalogda kaç tane var?
const coverage = tasks.map((t) => {
  const inCat = (t.expect || []).filter((e) => resolve(e));
  return { task: t.id, var: inCat.length, beklenen: (t.expect || []).length, paketler: inCat };
});
const coveredTasks = coverage.filter((c) => c.var > 0).length;
console.log(`\n== Kapsam ==  doğru cevabı katalogda olan görev: ${coveredTasks}/${tasks.length}`);
for (const c of coverage) console.log(`  ${c.var ? "✓" : "✗"} ${c.task.padEnd(20)} ${c.var}/${c.beklenen}  ${c.paketler.join(", ")}`);

const md = [
  "# Zor Benchmark — kısıt denetimli",
  "",
  `Tarih: ${new Date().toISOString().slice(0, 10)} · Görev: ${tasks.length} · Öneri: görev başına 3`,
  "",
  "Görevler popüler paketlerle değil, **kısıtlarla** kurulu: ticari/GPL yasak, framework zorunlu,",
  "bakım şartı, TS tipi. Denetleyici her öneriyi npm registry + katalog verisiyle doğrular.",
  "",
  "| Kol | Öneri | Kısıtı geçen | **Konu doğru** | Geçerli ama yanlış konu | Uydurma | Lisans ihlali | Yasak listede | Framework ihlali | Konu doğru görev |",
  "|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
  ...summary.map(
    (s) =>
      `| ${s.arm} | ${s.oneri} | ${s.gecerli} | **${s.konuDogru} (${pct(s.konuDogru, s.oneri)})** | ${s.gecerliAmaYanlisKonu} | ${s.uydurma} | ${s.lisansIhlali} | ${s.yasak} | ${s.fwIhlali} | ${s.gorevdeKonu}/${tasks.length} |`
  ),
  "",
  "## Katalog kapsamı (doğru cevap katalogda var mı?)",
  "",
  `Doğru cevabı katalogda bulunan görev: **${coveredTasks}/${tasks.length}**.`,
  "",
  "| Görev | Katalogda | Doğru cevaplar |",
  "|---|---:|---|",
  ...coverage.map((c) => `| ${c.task} | ${c.var}/${c.beklenen} | ${c.paketler.join(", ") || "—"} |`),
  "",
  "## Görev bazında",
  "",
  "| Görev | Hafıza | Popülerlik | Skill (ham top-3) | Skill (belgelenen akış) |",
  "|---|---|---|---|---|",
  ...scored.hafiza.map((r, idx) => {
    const fmt = (judged) =>
      judged
        .map((j) => `${j.name}${j.konuOk ? " ⭐" : ""}${j.verdict === "gecerli" ? " ✅" : j.verdict === "uydurma" ? " ❌uydurma" : j.verdict === "dogrulanamadi" ? " ❓" : ` ⚠${j.note}`}`)
        .join("<br>");
    return `| ${r.task} | ${fmt(r.judged)} | ${fmt(scored.populer[idx].judged)} | ${fmt(scored.skill[idx].judged)} | ${fmt(scored["skill-akis"][idx].judged)} |`;
  }),
  ""
].join("\n");

fs.writeFileSync(path.join(HERE, "RESULT.md"), md);
fs.writeFileSync(path.join(HERE, "last-run.json"), JSON.stringify({ date: new Date().toISOString(), summary, scored }, null, 2));
console.log("\nyazıldı: eval/bench/RESULT.md");
