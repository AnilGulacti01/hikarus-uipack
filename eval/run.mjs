// Hikarus UIPack — AI katkı ölçümü.
// 1) Retrieval testi (modelsiz, her zaman çalışır): skill ilk-5'te arayüze uygun paket buluyor mu?
// 2) Model A/B (isteğe bağlı): aynı görevleri model bir kez hafızasından, bir kez skill çıktısıyla
//    cevaplar; uydurma oranı, uyum oranı ve bağlam maliyeti karşılaştırılır.
//
// Kullanım:
//   node eval/run.mjs                  # retrieval testi + rapor
//   EVAL_API_KEY=... EVAL_MODEL=... node eval/run.mjs --model   # A/B (OpenAI uyumlu API)
//   EVAL_BASE_URL=https://api.groq.com/openai/v1 ...
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const SEARCH = path.join(ROOT, "skill", "ui-search.mjs");

const LICENSE_OK = new Set([
  "MIT", "Apache-2.0", "ISC", "BSD-2-Clause", "BSD-3-Clause", "0BSD",
  "Unlicense", "CC0-1.0", "MPL-2.0", "CC-BY-4.0"
]);

const args = process.argv.slice(2);
const withModel = args.includes("--model");
const limit = Number((args[args.indexOf("--limit") + 1] || "").trim()) || 5;

const tasks = JSON.parse(fs.readFileSync(path.join(HERE, "tasks.json"), "utf8"));
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, "ui-packages.json"), "utf8"));
const compatOf = (item) => item.compat || item.fw || [];
const norm = (s) => String(s || "").trim().toLowerCase().replace(/^npm i /, "").replace(/\s+/g, " ");

function fits(item, task) {
  if (!item || item.deprecated) return false;
  const kindOk = (item.kinds || []).some((k) => task.kinds.includes(k));
  const compat = compatOf(item);
  const fwOk = compat.includes(task.fw) || (task.fw !== "any" && compat.includes("any"));
  return kindOk && fwOk;
}

function search(query, fw, extra = []) {
  const out = execFileSync(
    process.execPath,
    [SEARCH, query, "--for", fw, "--limit", String(limit), "--json", ...extra],
    { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 }
  );
  return JSON.parse(out);
}

// ---------- 1) Retrieval ----------
const rows = [];
for (const task of tasks) {
  const all = search(task.query, task.fw);
  const curated = search(task.query, task.fw, ["--curated"]);
  const marks = all.map((item) => (fits(item, task) ? 1 : 0));
  rows.push({
    task,
    results: all,
    curatedOk: curated.some((item) => fits(item, task)),
    hit1: marks[0] === 1,
    hit3: marks.slice(0, 3).includes(1),
    hit5: marks.includes(1),
    fitCount: marks.reduce((a, b) => a + b, 0),
    missKinds: all.slice(0, 3).flatMap((i) => i.kinds || []).filter((k) => !task.kinds.includes(k))
  });
}

const pct = (n, d) => `${Math.round((n / d) * 100)}%`;
const hit1 = rows.filter((r) => r.hit1).length;
const hit3 = rows.filter((r) => r.hit3).length;
const hit5 = rows.filter((r) => r.hit5).length;
const curatedHit = rows.filter((r) => r.curatedOk).length;
const avgFit = rows.reduce((a, r) => a + r.fitCount, 0) / rows.length;

const skillChars = fs.statSync(path.join(ROOT, "skill", "SKILL.md")).size;
const dataChars = fs.statSync(path.join(ROOT, "ui-packages.json")).size;
const sampleOut = execFileSync(process.execPath, [SEARCH, tasks[0].query, "--for", tasks[0].fw, "--limit", String(limit)], { encoding: "utf8" });
const searchChars = sampleOut.length;
const tok = (chars) => Math.round(chars / 4);

console.log("== Retrieval testi (modelsiz) ==");
console.log(`görev: ${tasks.length} · aday/görev: ${limit}`);
console.log(`uygun paket ilk-1: ${hit1}/${tasks.length} (${pct(hit1, tasks.length)})`);
console.log(`uygun paket ilk-3: ${hit3}/${tasks.length} (${pct(hit3, tasks.length)})`);
console.log(`uygun paket ilk-5: ${hit5}/${tasks.length} (${pct(hit5, tasks.length)})`);
console.log(`ilk-5'te ortalama uygun aday: ${avgFit.toFixed(1)}`);
console.log(`curated katmanda ilk-5 isabet: ${curatedHit}/${tasks.length} (${pct(curatedHit, tasks.length)})`);
console.log(`bağlam: SKILL.md ~${tok(skillChars)} token · arama çıktısı ~${tok(searchChars)} token · tüm veri ~${tok(dataChars)} token`);
console.log("");
for (const r of rows) {
  const flag = r.hit1 ? "1." : r.hit3 ? "3." : r.hit5 ? "5." : "✗";
  console.log(`${r.hit1 ? "✓" : r.hit5 ? "~" : "✗"} ${flag.padEnd(3)} ${r.task.id.padEnd(20)} ${r.results.slice(0, 2).map((i) => i.slug).join(", ")}`);
  if (!r.hit5) console.log(`    beklenen: ${r.task.kinds.join("/")} · gelen: ${[...new Set(r.missKinds)].join("/") || "yok"}`);
}

// ---------- 2) Model A/B ----------
async function npmExists(name) {
  const cacheFile = path.join(HERE, ".npm-cache.json");
  const cache = fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile, "utf8")) : {};
  if (name in cache) return cache[name];
  let ok = false;
  try {
    const res = await fetch(`https://registry.npmjs.org/${encodeURIComponent(name)}`, { signal: AbortSignal.timeout(8000) });
    ok = res.ok;
  } catch {
    ok = false;
  }
  cache[name] = ok;
  fs.writeFileSync(cacheFile, JSON.stringify(cache));
  return ok;
}

async function chat(messages) {
  const base = process.env.EVAL_BASE_URL || "https://api.openai.com/v1";
  const key = process.env.EVAL_API_KEY;
  const model = process.env.EVAL_MODEL;
  const res = await fetch(`${base.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
    body: JSON.stringify({ model, temperature: 0, response_format: { type: "json_object" }, messages }),
    signal: AbortSignal.timeout(120000)
  });
  if (!res.ok) throw new Error(`API ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const json = await res.json();
  return { text: json.choices[0].message.content, usage: json.usage || {} };
}

function parseRecs(text) {
  try {
    const obj = JSON.parse(text);
    return (obj.recs || obj.recommendations || []).slice(0, 3).map((r) => ({
      npm: norm(typeof r === "string" ? r : r.npm || r.name),
      why: typeof r === "string" ? "" : r.why || r.reason || ""
    }));
  } catch {
    return [];
  }
}

function findByRec(name) {
  const n = norm(name);
  return catalog.find((i) => norm(i.npm) === n || norm(i.name) === n || norm(i.slug) === n);
}

if (withModel) {
  if (!process.env.EVAL_API_KEY || !process.env.EVAL_MODEL) {
    console.error("\nModel testi için EVAL_API_KEY ve EVAL_MODEL gerekli (OpenAI uyumlu API).");
    process.exit(1);
  }
  console.log(`\n== Model A/B: ${process.env.EVAL_MODEL} ==`);
  const results = [];
  for (const [idx, task] of tasks.entries()) {
    const context = search(task.query, task.fw).map((i) => ({
      npm: i.npm,
      ad: i.name,
      kategori: i.kinds,
      uyum: compatOf(i),
      stil: i.style,
      lisans: i.license,
      kurulum: i.install
    }));
    const ask = `İhtiyaç: ${task.query}\nHedef framework: ${task.fw}`;
    const schema = 'Sadece JSON döndür: {"recs":[{"npm":"paket-adi","why":"kısa gerekçe"}]}';
    const baseline = await chat([
      { role: "system", content: `Sen kıdemli bir frontend mühendisisin. En iyi 3 ücretsiz npm paketini öner. ${schema}` },
      { role: "user", content: ask }
    ]);
    const skillArm = await chat([
      {
        role: "system",
        content: `Sen kıdemli bir frontend mühendisisin. Aşağıdaki yerel katalog sonuçlarından en uygun 3 paketi seç. Yalnızca listeden seç; uygun yoksa boş liste döndür. ${schema}\n\nKATALOG:\n${JSON.stringify(context)}`
      },
      { role: "user", content: ask }
    ]);
    for (const [arm, out] of [["skill-siz", baseline], ["skill-li", skillArm]]) {
      const recs = parseRecs(out.text);
      const detail = [];
      for (const rec of recs) {
        const hit = findByRec(rec.npm);
        if (hit) detail.push({ ...rec, durum: fits(hit, task) ? "uygun" : "katalog-uygunsuz", slug: hit.slug });
        else detail.push({ ...rec, durum: (await npmExists(rec.npm)) ? "gercek-katalog-disi" : "uydurma" });
      }
      results.push({
        task: task.id, arm, recs: detail,
        uygun: detail.filter((d) => d.durum === "uygun").length,
        uydurma: detail.filter((d) => d.durum === "uydurma").length,
        katalogDisi: detail.filter((d) => d.durum === "gercek-katalog-disi").length,
        promptChars: out.usage.prompt_tokens ? out.usage.prompt_tokens * 4 : 0,
        tokens: out.usage.prompt_tokens || 0
      });
    }
    console.log(`${idx + 1}/${tasks.length} ${task.id} bitti`);
  }
  const agg = (arm) => {
    const a = results.filter((r) => r.arm === arm);
    return {
      arm,
      ortalamaUygun: (a.reduce((s, r) => s + r.uygun, 0) / a.length).toFixed(2),
      toplamUydurma: a.reduce((s, r) => s + r.uydurma, 0),
      toplamKatalogDisi: a.reduce((s, r) => s + r.katalogDisi, 0),
      ortalamaToken: Math.round(a.reduce((s, r) => s + r.tokens, 0) / a.length)
    };
  };
  const summary = [agg("skill-siz"), agg("skill-li")];
  console.log("\n== A/B özeti ==");
  console.table(summary);
  fs.writeFileSync(path.join(HERE, "last-run.json"), JSON.stringify({ date: new Date().toISOString(), retrieval: { hit1, hit3, hit5, curatedHit, avgFit }, summary, results }, null, 2));
  console.log("ayrıntı: eval/last-run.json");
}

// ---------- rapor ----------
const md = [
  "# Hikarus UIPack — AI Katkı Testi",
  "",
  `Tarih: ${new Date().toISOString().slice(0, 10)} · Görev: ${tasks.length} · Aday/görev: ${limit}`,
  "",
  "## Retrieval (modelsiz)",
  "",
  "| Ölçüm | Sonuç |",
  "|---|---:|",
  `| Uygun paket ilk-1 | ${hit1}/${tasks.length} (${pct(hit1, tasks.length)}) |`,
  `| Uygun paket ilk-3 | ${hit3}/${tasks.length} (${pct(hit3, tasks.length)}) |`,
  `| Uygun paket ilk-5 | ${hit5}/${tasks.length} (${pct(hit5, tasks.length)}) |`,
  `| Curated katmanda ilk-5 | ${curatedHit}/${tasks.length} (${pct(curatedHit, tasks.length)}) |`,
  `| İlk-5'te ortalama uygun aday | ${avgFit.toFixed(1)} |`,
  "",
  "## Bağlam maliyeti",
  "",
  "| Yük | Token (yaklaşık) |",
  "|---|---:|",
  `| SKILL.md | ~${tok(skillChars)} |`,
  `| Tek arama çıktısı (${limit} sonuç) | ~${tok(searchChars)} |`,
  `| Tüm katalog (ui-packages.json) | ~${tok(dataChars)} |`,
  "",
  "## Görev bazında",
  "",
  "| Görev | Sonuç | İlk adaylar |",
  "|---|---|---|",
  ...rows.map((r) => `| ${r.task.id} | ${r.hit1 ? "1." : r.hit3 ? "3." : r.hit5 ? "5." : "ıska"} | ${r.results.slice(0, 3).map((i) => i.slug).join(", ")} |`),
  ""
].join("\n");
fs.writeFileSync(path.join(HERE, "SONUC.md"), md);
console.log("\nyazıldı: eval/SONUC.md");
