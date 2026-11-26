# Hikarus UIPack

[English](README.md) · **Türkçe**

İnternetteki UI paketlerini tek yerde toplayan yerel katalog. **2.583 paket, tamamı ücretsiz**,
19 kategorinin her birinde **100+ ücretsiz** seçenek.

- **271 elle seçilmiş** paket (Türkçe açıklama, kalite kontrolü)
- **2.312 npm taraması** paketi (npm registry'den otomatik; ücretsiz lisans + gerçek indirme)
- Lisans alanı **her kayıtta dolu** ve npm registry'den doğrulanmış (271 seçkinin 11'i ücretsiz ama
  permissif değil: `licenseStatus: custom`)

Buton, input, form, tablo, grafik, ikon, animasyon, editör, modal, toast, takvim, admin şablonu,
AI sohbet arayüzü — hepsi aynı veri setinde. Statik site + agent skill aynı kaynaktan beslenir.

## Hızlı başlangıç

```bash
start index.html          # Windows
open index.html           # macOS
xdg-open index.html       # Linux
```

Site sunucusuz çalışır (veri `data.js` içine gömülü). Arama, kategori çipleri, framework/stil/kaynak
filtreleri, 60'lık sayfalama ve karta tıklayınca kurulum komutu + detay.

## Agent skill

`skill/SKILL.md` + `skill/ui-search.mjs`. `~/.agents/skills/hikarus-uipack` bağlantısı kurulu:

```bash
node ~/.agents/skills/hikarus-uipack/ui-search.mjs "textbox" --for react --curated --limit 6
node ~/.agents/skills/hikarus-uipack/ui-search.mjs "veri tablosu" --kind table --for vue --lang ts
node ~/.agents/skills/hikarus-uipack/ui-search.mjs --for react --kind form --style headless
node ~/.agents/skills/hikarus-uipack/ui-search.mjs --show shadcn-ui
node ~/.agents/skills/hikarus-uipack/ui-search.mjs --kinds
node ~/.agents/skills/hikarus-uipack/ui-search.mjs --compat
```

`--for` hedef framework'ü, `--style` (headless/styled/tailwind/css…) sunum yaklaşımını,
`--lang` (ts/js/css) dil katmanını filtreler. Sonuç sıralaması bu üçüne uyuma göre yapılır.
`--curated` yalnızca elle seçilmiş 271 paketi getirir; kalite öncelikli aramalarda bunu kullan.
Türkçe sorgular `data/terms.json` ile kategoriye çevrilir ("buton" → tasarım sistemi/tailwind/
headless/CSS framework).

## Yapı

```
hikarus-uipack/
├── index.html              # site
├── assets/                 # stil + filtreleme/pagination
├── data.js                 # üretilen site verisi (2.583 kayıt)
├── ui-packages.json        # üretilen birleşik katalog
├── data/
│   ├── design-systems.json # elle seçilmiş tam kitler
│   ├── foundations.json    # headless + CSS framework'leri
│   ├── kits.json           # Tailwind kitleri, admin, AI
│   ├── ui-parts.json       # grafik, ikon, animasyon, grid
│   ├── interactions.json   # form, tarih, editör, overlay, tur
│   ├── more-free.json      # ek ikon/CSS/admin/form setleri
│   ├── terms.json          # Türkçe arama sözlüğü
│   ├── licenses.json       # elle doğrulanmış lisanslar (npm'de alan yoksa)
│   ├── compat.json         # framework/dil/stil etiketleri (üretilen)
│   └── discovered.json     # npm taraması (üretilen, elle düzenlenmez)
├── scripts/
│   ├── discover.mjs        # npm registry tarayıcısı
│   ├── enrich.mjs          # npm manifestinden uyumluluk etiketleri
│   ├── validate.mjs        # şema + lisans politikası + npm doğrulaması
│   ├── verify-licenses.mjs # lisansları registry'den çekip kayıtlara yazar
│   ├── export-xlsx.mjs     # katalog → çok sayfalı .xlsx
│   └── build.mjs           # birleştir → ui-packages.json + data.js
├── eval/
│   ├── tasks.json          # 24 gerçekçi arayüz görevi
│   ├── run.mjs             # retrieval + model A/B testi
│   ├── SONUC.md            # son ölçüm raporu
│   └── bench/              # zor, kısıt denetimli benchmark
│       ├── tasks.json      # 14 görev + doğru cevap listesi + hafıza kolu cevapları
│       ├── run.mjs         # hafıza / popülerlik / skill kollarını denetler
│       ├── RESULT.md       # son tablo
│       └── REPORT.md       # yorum, katalog hataları, sınırlar
└── skill/
    ├── SKILL.md
    └── ui-search.mjs
```

## Tarama nasıl çalışıyor?

`scripts/discover.mjs`, kategori başına 3–10 npm arama sorgusu atar (`data visualization`,
`date picker`, `chat ui library`…), her sorgudan 250 sonuç alır ve şunları uygular:

1. **Lisans filtresi:** yalnızca MIT, Apache-2.0, ISC, BSD-2/3, 0BSD, Unlicense, CC0, MPL-2.0,
   CC-BY-4.0. GPL/AGPL ve ticari lisanslar katalog dışı.
2. **UI filtresi:** açıklamada gerçek bir arayüz sinyali (component, ui, widget, picker, grid…)
   ve kategoriye özel zorunlu kalıp; parser/CLI/SDK/util paketleri elenir.
3. **Kalite filtresi:** haftalık indirme eşiği, açıklama uzunluğu, ticari/pro paket adları ve
   büyük kütüphanelerin alt paketlerinin elenmesi.
4. **Sıralama:** haftalık npm indirmesi; kategori başına en iyi 130 aday alınır.

İstekler sırayla, 2,5 sn arayla ve `.cache/npm-search` önbelleğiyle yapılır (429'da bekleyip
tekrar dener). Yeni tarama:

```bash
node scripts/discover.mjs                 # önbelleği kullanır
node scripts/discover.mjs --refresh       # önbelleği yok sayar
node scripts/discover.mjs --per-kind 200  # kategori başına aday sayısı
```

Kategori hedefi `--per-kind` ile artırılabilir; her kategori için "seçki + tarama" toplamı
raporlanır.

## Dil ve framework uyumluluğu

`scripts/enrich.mjs` her paket için npm manifestini (`/latest`) okur ve `data/compat.json`
üretir:

- **compat** — `react, preact, vue, svelte, angular, solid, wc, native, any`. Öncelik
  `peerDependencies`/`dependencies`, sonra keywords ve ad/açıklama. Hiçbiri yoksa `any`
  (framework-agnostik: CSS/ikon/utility paketleri).
- **style** — `headless, styled, css-in-js, tailwind, scss, css`.
- **langs** — `ts` (tip tanımı varsa), `js`, `css` (Tailwind/SCSS/CSS framework).
- **version / deprecated** — registry'deki son sürüm ve kullanımdan kalkma durumu.

Dağılım: 1.289 React, 609 agnostik, 327 Vue, 243 React Native, 165 Angular, 118 Web Components,
111 Svelte, 38 Solid, 13 Preact; stillerde 1.941 styled, 232 headless, 205 Tailwind, 179 CSS;
dillerde 1.798 TypeScript, 2.581 JavaScript, 325 CSS. Etiketler 14 gün `.cache/npm-pkg` içinde tutulur;
yenilemek için `node scripts/enrich.mjs --refresh`.

## Doğrulama ve üretim

```bash
node scripts/validate.mjs            # şema, slug tekilliği, lisans politikası + compat alanları
node scripts/validate.mjs --npm      # yalnızca seçki npm adlarını registry'de doğrular
node scripts/verify-licenses.mjs     # lisansları registry'den çekip kayıtlara yazar
node scripts/build.mjs               # compat.json'u kayıtlara işler → ui-packages.json + data.js
```

Son durum: **2.583 kayıt**, 228 seçki npm paketinin tamamı registry'de kayıtlı, 271 kayıtta lisans dolu.
Kategori dağılımı (bir paket birden fazla kategoriye girebilir):

| Kategori | Toplam | | Kategori | Toplam |
|---|---:|---|---|---:|
| Tasarım Sistemi | 184 | | Editör | 138 |
| İkon | 173 | | Tablo | 136 |
| Tailwind Kit | 156 | | Modal/Menü | 135 |
| Form | 147 | | AI | 135 |
| Headless | 145 | | Yükleme | 133 |
| Animasyon | 144 | | Tur | 132 |
| Mobil | 143 | | Bildirim | 123 |
| Medya/Liste | 143 | | Admin | 107 |
| Grafik | 141 | | CSS Framework | 102 |
| Tarih/Takvim | 138 | | | |

## Yeni paket ekleme

`data/` içindeki uygun dosyaya aynı şemada ekle (slug tekil olmalı), sonra doğrula + üret:

```json
{
  "slug": "ornek-ui",
  "name": "Örnek UI",
  "url": "https://ornek.dev",
  "npm": "ornek-ui",
  "fw": ["react"],
  "kinds": ["design-system"],
  "price": "free",
  "desc": "Kısa Türkçe açıklama.",
  "tags": ["panel"]
}
```

`auto: true` kayıtlar tarayıcı tarafından üretilir; bunlarda `license` ve `rank` (haftalık
indirme) alanları da bulunur. `fw`: `react|vue|svelte|angular|solid|vanilla|wc|native|multi`.
`kinds`: `design-system|headless|tailwind-kit|css-framework|chart|icon|animation|table|form|
overlay|notification|editor|media|tour|upload|date|admin|mobile|ai`.

## AI katkı testi

Skill'in modele ne kattığını iki katmanda ölçer:

```bash
node eval/run.mjs                 # modelsiz retrieval testi (~5 sn)

# Model A/B: aynı görev, bir kez hafızadan bir kez skill çıktısıyla
EVAL_API_KEY=... EVAL_MODEL=... node eval/run.mjs --model
# OpenAI uyumlu her sağlayıcı: EVAL_BASE_URL=https://api.groq.com/openai/v1 ...
```

Retrieval testi 24 görevde "ilk-5'te arayüze uygun paket var mı" sorusunu ölçer. Model testi
her görevi iki kolda cevaplatır ve şunları karşılaştırır: uygun öneri sayısı, katalog dışı gerçek
paket, uydurma paket, ortalama prompt token'ı. Çıktı: `eval/SONUC.md` (retrieval) ve
`eval/last-run.json` (A/B ayrıntısı).

Bağlam maliyeti: SKILL.md ~1.200 token, arama başına ~280 token; 2.583 kayıtlık veri (~290K
token) hiç yüklenmez, CLI üzerinden sorgulanır.

Uçtan uca test: `eval/ab/` altında aynı promptla skill'li ve skill'siz üretilmiş iki çalışan
site ve 1:1 karşılaştırma raporu (`eval/ab/REPORT.md`) var.

Zor benchmark (`eval/bench/`): 14 kısıt ağırlıklı görev (ticari/GPL yasak, framework zorunlu,
bakım şartı). Beş kolu aynı görevlerle yarıştırır — hafıza, naif popülerlik, ham skill,
belgelenen skill akışı, hafıza + denetim — ve her öneriyi npm registry lisansı + katalog
etiketleriyle denetler.

```bash
node eval/bench/run.mjs           # denetler, eval/bench/RESULT.md + last-run.json yazar
node eval/bench/run.mjs --no-net  # registry'ye gitmez (önbellek)
```

Son ölçüm: konu doğruluğu hafıza %69, popülerlik %10, ham skill %33, belgelenen akış %47;
hafıza + denetim birlikte %92 ve sıfır lisans/framework ihlali. Katalog kapsamı 14/14 görev
(gantt, kanban, solid tablo, PDF, e-posta editörü boşlukları kapatıldı). Yorum ve düzeltme
listesi: `eval/bench/REPORT.md`.

## Sınırlar

- **npm taraması kayıtları tek tek incelenmedi.** Ücretsiz lisanslı ve indirmesi olan gerçek
  paketler; ancak açıklamalar İngilizce ve kalite değişken. Kalite kritikse `--curated` kullan.
- Lisans bilgisi tarama anındaki registry verisinden alınır; sürümle değişebilir.
- 2.500+ dokümantasyon URL'si tek tek kontrol edilmedi.
- Site görsel olarak tarayıcıda incelenmedi; açtığında filtre ve sayfalama akışını kontrol et.
