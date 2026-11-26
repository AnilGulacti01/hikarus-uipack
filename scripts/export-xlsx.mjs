// Bağımlılıksız .xlsx dışa aktarıcı (OOXML + ZIP).
// Kullanım: node scripts/export-xlsx.mjs [--out hikarus-uipack.xlsx]
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

const KIND_LABELS = {
  "design-system": "Tasarım Sistemi",
  headless: "Headless / Primitives",
  "tailwind-kit": "Tailwind Kit",
  "css-framework": "CSS Framework",
  chart: "Grafik",
  icon: "İkon",
  animation: "Animasyon / 3D",
  table: "Tablo / Data Grid",
  form: "Form & Input",
  overlay: "Modal & Menü",
  notification: "Bildirim / Toast",
  editor: "Editör",
  media: "Medya / Liste",
  tour: "Tur / Onboarding",
  upload: "Dosya Yükleme",
  date: "Tarih & Takvim",
  admin: "Admin Şablon",
  mobile: "Mobil / Native",
  ai: "AI Arayüzü",
};
const FW_LABELS = {
  react: "React",
  preact: "Preact",
  vue: "Vue",
  svelte: "Svelte",
  angular: "Angular",
  solid: "Solid",
  vanilla: "Vanilla",
  wc: "Web Components",
  native: "React Native",
  any: "Agnostik",
  multi: "Çoklu",
};
const STYLE_LABELS = {
  headless: "Headless",
  styled: "Styled",
  "css-in-js": "CSS-in-JS",
  tailwind: "Tailwind",
  scss: "SCSS",
  css: "CSS",
};
const LANG_LABELS = { js: "JS", ts: "TS", css: "CSS", html: "HTML" };

const items = JSON.parse(fs.readFileSync(path.join(root, "ui-packages.json"), "utf8"));
const args = process.argv.slice(2);
const outArg = args.indexOf("--out");
const outPath = path.resolve(root, outArg >= 0 ? args[outArg + 1] : "hikarus-uipack.xlsx");

function countBy(list, values) {
  const map = new Map();
  list.forEach((item) => {
    const vals = typeof values === "function" ? values(item) : values;
    (Array.isArray(vals) ? vals : [vals]).forEach((v) => {
      if (v == null || v === "") return;
      map.set(v, (map.get(v) || 0) + 1);
    });
  });
  return [...map.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0])));
}

const compatOf = (item) => item.compat || item.fw || [];
const kindList = countBy(items, (item) => item.kinds || []);
const fwList = countBy(items, compatOf);
const styleList = countBy(items, (item) => item.style || "bilinmiyor");
const langList = countBy(items, (item) => item.langs || []);
const licenseList = countBy(items, (item) => item.license || "belirtilmemiş");
const curated = items.filter((i) => !i.auto);
const auto = items.filter((i) => i.auto);
const deprecated = items.filter((i) => i.deprecated);

// ---------- hücre yardımcıları ----------
const esc = (s) =>
  String(s)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const colName = (n) => {
  let s = "";
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
};

function cellXml(ref, value, style) {
  if (value == null || value === "") return "";
  const s = style ? ` s="${style}"` : "";
  if (typeof value === "number" && Number.isFinite(value)) {
    return `<c r="${ref}"${s}><v>${value}</v></c>`;
  }
  return `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${esc(value)}</t></is></c>`;
}

// rows: [{cells:[...], style?: n}]
function sheetXml(rows, opts = {}) {
  const cols = opts.cols || [];
  const colsXml = cols.length
    ? `<cols>${cols
        .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
        .join("")}</cols>`
    : "";
  const body = rows
    .map((row, r) => {
      const cells = (row.cells || row)
        .map((v, c) => cellXml(`${colName(c + 1)}${r + 1}`, v, row.style))
        .join("");
      return `<row r="${r + 1}"${row.height ? ` ht="${row.height}" customHeight="1"` : ""}>${cells}</row>`;
    })
    .join("");
  const freeze = opts.freeze
    ? `<pane ySplit="${opts.freeze}" topLeftCell="A${opts.freeze + 1}" activePane="bottomLeft" state="frozen"/>`
    : "";
  const filter = opts.filter ? `<autoFilter ref="A1:${colName(opts.width)}${rows.length}"/>` : "";
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<sheetViews><sheetView workbookViewId="0" tabSelected="1">${freeze}</sheetView></sheetViews>` +
    `<sheetFormatPr defaultRowHeight="15"/>` +
    colsXml +
    `<sheetData>${body}</sheetData>` +
    filter +
    `</worksheet>`
  );
}

// ---------- sayfalar ----------
const summary = [];
summary.push({ cells: ["Hikarus UIPack — Katalog Özeti"], style: 5, height: 24 });
summary.push([]);
summary.push({ cells: ["Toplam paket", items.length] });
summary.push({ cells: ["Ücretsiz", items.filter((i) => i.price === "free").length] });
summary.push({ cells: ["Ücretli", items.filter((i) => i.price !== "free").length] });
summary.push({ cells: ["Elle seçki", curated.length] });
summary.push({ cells: ["npm taraması", auto.length] });
summary.push({ cells: ["Kategori sayısı", kindList.length] });
summary.push({ cells: ["Kullanımdan kalkan", deprecated.length] });
summary.push({ cells: ["Üretim tarihi", new Date().toISOString().slice(0, 10)] });
summary.push([]);
summary.push({ cells: ["Kategori", "Anahtar", "Paket", "Seçki", "npm taraması"], style: 1 });
kindList.forEach(([kind, total]) => {
  summary.push({
    cells: [
      KIND_LABELS[kind] || kind,
      kind,
      total,
      items.filter((i) => !i.auto && (i.kinds || []).includes(kind)).length,
      items.filter((i) => i.auto && (i.kinds || []).includes(kind)).length,
    ],
  });
});

const packages = [
  {
    cells: ["Paket", "Kategori", "Uyumluluk", "Stil", "Diller", "Sürüm", "Lisans", "Kaynak", "Durum", "Açıklama", "npm", "Kurulum", "Bağlantı"],
    style: 1,
    height: 20,
  },
];
items
  .slice()
  .sort((a, b) => String(a.name).localeCompare(String(b.name), "tr"))
  .forEach((item) => {
    packages.push({
      cells: [
        item.name,
        (item.kinds || []).map((k) => KIND_LABELS[k] || k).join(", "),
        compatOf(item).map((f) => FW_LABELS[f] || f).join(", "),
        STYLE_LABELS[item.style] || item.style || "",
        (item.langs || []).map((l) => LANG_LABELS[l] || l).join(", "),
        item.version || "",
        item.license || "belirtilmemiş",
        item.auto ? "npm taraması" : "elle seçki",
        item.deprecated ? "kullanımdan kalkan" : "aktif",
        item.desc || "",
        item.npm || "",
        item.install || "",
        item.url || (item.npm ? `https://www.npmjs.com/package/${item.npm}` : ""),
      ],
    });
  });

const categories = [
  { cells: ["Kategori", "Anahtar", "Paket", "En çok uyumlu framework'ler"], style: 1 },
];
kindList.forEach(([kind, total]) => {
  const subset = items.filter((i) => (i.kinds || []).includes(kind));
  const top = countBy(subset, compatOf)
    .slice(0, 5)
    .map(([f, n]) => `${FW_LABELS[f] || f} (${n})`)
    .join(", ");
  categories.push({ cells: [KIND_LABELS[kind] || kind, kind, total, top] });
});

const compatibility = [
  { cells: ["Tip", "Değer", "Etiket", "Paket"], style: 1 },
];
fwList.forEach(([f, n]) => compatibility.push({ cells: ["Framework", f, FW_LABELS[f] || f, n] }));
compatibility.push([]);
styleList.forEach(([s, n]) => compatibility.push({ cells: ["Stil", s, STYLE_LABELS[s] || s, n] }));
compatibility.push([]);
langList.forEach(([l, n]) => compatibility.push({ cells: ["Dil", l, LANG_LABELS[l] || l, n] }));

const licenses = [{ cells: ["Lisans", "Paket", "Pay"], style: 1 }];
licenseList.forEach(([lic, n]) =>
  licenses.push({ cells: [lic, n, Math.round((n / items.length) * 1000) / 10 + "%"] })
);

const sheets = [
  { name: "Özet", xml: sheetXml(summary, { cols: [26, 16, 12, 12, 16] }) },
  {
    name: "Paketler",
    xml: sheetXml(packages, {
      cols: [38, 26, 26, 12, 10, 11, 14, 15, 18, 70, 34, 40, 52],
      freeze: 1,
      filter: true,
      width: 13,
    }),
  },
  { name: "Kategoriler", xml: sheetXml(categories, { cols: [26, 20, 10, 80] }) },
  { name: "Uyumluluk", xml: sheetXml(compatibility, { cols: [14, 18, 22, 10] }) },
  { name: "Lisanslar", xml: sheetXml(licenses, { cols: [22, 10, 10] }) },
];

const contentTypes =
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
  `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
  `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
  `<Default Extension="xml" ContentType="application/xml"/>` +
  `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
  sheets
    .map(
      (_, i) =>
        `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    )
    .join("") +
  `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
  `</Types>`;

const rels =
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
  `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
  `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
  `</Relationships>`;

const workbook =
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
  `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
  `<sheets>${sheets
    .map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
    .join("")}</sheets>` +
  `<bookViews><workbookView activeTab="0"/></bookViews>` +
  `</workbook>`;

const workbookRels =
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
  `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
  sheets
    .map(
      (_, i) =>
        `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
    )
    .join("") +
  `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
  `</Relationships>`;

// style 1 = başlık, 2 = başlık dışı sarma (kullanılmıyor), 5 = büyük başlık
const styles =
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
  `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
  `<fonts count="4">` +
  `<font><sz val="11"/><name val="Calibri"/></font>` +
  `<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>` +
  `<font><b/><sz val="14"/><name val="Calibri"/></font>` +
  `<font><b/><sz val="11"/><name val="Calibri"/></font>` +
  `</fonts>` +
  `<fills count="4">` +
  `<fill><patternFill patternType="none"/></fill>` +
  `<fill><patternFill patternType="gray125"/></fill>` +
  `<fill><patternFill patternType="solid"><fgColor rgb="FF1F2937"/><bgColor indexed="64"/></patternFill></fill>` +
  `<fill><patternFill patternType="solid"><fgColor rgb="FFEEF2FF"/><bgColor indexed="64"/></patternFill></fill>` +
  `</fills>` +
  `<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>` +
  `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
  `<cellXfs count="6">` +
  `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>` +
  `<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>` +
  `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>` +
  `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>` +
  `<xf numFmtId="0" fontId="3" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1"/>` +
  `<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>` +
  `</cellXfs>` +
  `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>` +
  `</styleSheet>`;

// ---------- zip ----------
const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function zip(files) {
  const local = [];
  const central = [];
  let offset = 0;
  for (const f of files) {
    const name = Buffer.from(f.name, "utf8");
    const raw = Buffer.from(f.data, "utf8");
    const packed = zlib.deflateRawSync(raw, { level: 9 });
    const crc = crc32(raw);

    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(0x0800, 6);
    lh.writeUInt16LE(8, 8);
    lh.writeUInt16LE(0x6000, 10);
    lh.writeUInt16LE(0x56d0, 12);
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(packed.length, 18);
    lh.writeUInt32LE(raw.length, 22);
    lh.writeUInt16LE(name.length, 26);
    lh.writeUInt16LE(0, 28);
    local.push(lh, name, packed);

    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0);
    ch.writeUInt16LE(20, 4);
    ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(0x0800, 8);
    ch.writeUInt16LE(8, 10);
    ch.writeUInt16LE(0x6000, 12);
    ch.writeUInt16LE(0x56d0, 14);
    ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(packed.length, 20);
    ch.writeUInt32LE(raw.length, 24);
    ch.writeUInt16LE(name.length, 28);
    ch.writeUInt32LE(offset, 42);
    central.push(ch, name);

    offset += 30 + name.length + packed.length;
  }
  const cd = Buffer.concat(central);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(cd.length, 12);
  eocd.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, cd, eocd]);
}

const files = [
  { name: "[Content_Types].xml", data: contentTypes },
  { name: "_rels/.rels", data: rels },
  { name: "xl/workbook.xml", data: workbook },
  { name: "xl/_rels/workbook.xml.rels", data: workbookRels },
  { name: "xl/styles.xml", data: styles },
  ...sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: s.xml })),
];

fs.writeFileSync(outPath, zip(files));
console.log(`yazıldı: ${outPath}`);
console.log(`paket: ${items.length} · sayfa: ${sheets.length} · boyut: ${(fs.statSync(outPath).size / 1024).toFixed(0)} KB`);
console.log(`kategoriler: ${kindList.length} · lisans: ${licenseList.length} · kalkan: ${deprecated.length}`);
