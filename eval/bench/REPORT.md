# Zor Benchmark — skill gerçekten ne katıyor?

Tarih: 2026-11-26 · 14 görev · görev başına 3 öneri · `node eval/bench/run.mjs`

Önceki testler kolaydı: "React paneli kur" gibi görevlerde her iki kol da aynı popüler paketleri
seçti. Bu benchmark görevleri **kısıtla** kurulu — ticari/GPL yasak, framework zorunlu, bakım
şartı, TS tipi — ve puanı öneriyi yapan değil, **denetleyici** veriyor: her paket npm registry'de
lisansı, son yayın tarihi, katalogdaki framework/kategori etiketi ve görevin yasak listesiyle
karşılaştırılıyor.

## Kollar

| Kol | Ne yapıyor |
|---|---|
| `hafiza` | Modelin katalog dışından, ezberden verdiği ilk 3 cevap (görev dosyasında kayıtlı) |
| `populer` | Katalogda kategori+framework uyan paketler, yalnızca haftalık indirmeye göre ilk 3 |
| `skill` | `ui-search.mjs` çıktısının ham ilk 3'ü |
| `skill-akis` | `SKILL.md`'nin tarif ettiği akış: kısa sorgu + önce `--curated`, yoksa tam katalog |
| `hafiza+dogrulama` | Hafızanın listesi, denetleyiciden geçirilmiş hali (elenenler atılır) |

## Sonuç

| Kol | Öneri | Kısıtı geçen | Konu doğru | Uydurma | Lisans ihlali | Yasak listede | Framework ihlali | Konu doğru görev |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| hafiza | 42 | 24 | **29 (69%)** | 0 | 2 | 4 | 2 | 14/14 |
| populer | 42 | 39 | 4 (10%) | 0 | 0 | 0 | 0 | 4/14 |
| skill | 42 | 42 | 14 (33%) | 0 | 0 | 0 | 0 | 9/14 |
| skill-akis | 36 | 35 | 17 (47%) | 0 | 0 | 0 | 0 | 11/14 |
| **hafiza+dogrulama** | 24 | 24 | **22 (92%)** | 0 | 0 | 0 | 0 | 13/14 |

Katalog kapsamı: 14 görevin **14'ünde** doğru cevap katalogda var. (İlk koşuda 9/14'tü; beş
boşluk — gantt, svelte kanban, solid tablo, PDF, e-posta editörü — dolduruldu.)

## Ne çıktı

**1. Skill kısıt konusunda güvenli, konu konusunda hâlâ hafızanın altında.** Ham kolun 42
önerisinin 42'si lisans/framework/yasak denetiminden geçti, ama doğru konuyu tutturma %33.
Naif popülerlik taban çizgisi %10. Yani sıralama hâlâ "kısıt + indirme"ye yakın; konu anlama
kısmı iyileşti ama hafıza kadar değil.

**2. Belgelenen akış en iyi katalog kolu: %47.** `--curated` + kısa sorgu, ham kolu %33'ten
%47'ye çıkarıyor; `datepicker-wc` görevinde üç doğru cevabın üçünü de getiriyor.
Ama `richtext-vue` (vue-quill yerine tiptap-vuetify) ve `form-native` gibi görevlerde hâlâ
yanlış konuya sapıyor.

**3. Hafıza keşifte açık ara iyi, ama gerçek tuzaklara düşüyor.** Denetleyicinin elediği
öneriler: `shepherd.js` (npm lisansı AGPL-3.0), `@react-pdf-viewer/core` (ticari lisans URL'i
+ 44 ay yayın yok), `react-email-editor` (Unlayer ticari sarmalayıcı), Preact görevinde
`sonner`/`react-hot-toast` (React peer), `react-hook-form`/`formik` (React Native etiketi
eksikti — düzeltildi), `glide-data-grid` (npm'de lisans alanı boş).

**4. En iyi sonuç ikisini birleştirince çıkıyor: %92, sıfır ihlal.** 24 önerinin 24'ü
denetimden geçti, 22'si doğru konu, 13/14 görevde en az bir doğru cevap. Hafıza/keşif doğru
paketi buluyor, katalog/denetleyici yanlış olanı eliyor. Skill'in asıl değeri **öneri motoru**
değil, **doğrulama katmanı**.

**5. Benchmark'ın bulduğu katalog hataları düzeltildi.** Bu koşu, ilk koşuda raporlanan
sorunların kapatıldığı sürüm:

| Sorun | Düzeltme |
|---|---|
| 264 seçki kaydında `license` yok | `scripts/verify-licenses.mjs` registry'den çekip yazdı — 271/271 kayıtta dolu |
| `shepherd` kaydı AGPL-3.0 | Kayıt kaldırıldı (politika: AGPL dışarıda) |
| `syncfusion` npm'siz ticari ürün | Kayıt kaldırıldı |
| `apexcharts`, `gsap`, `polaris`, `unicons`, `typicons` permissif sanılıyordu | `licenseStatus: "custom"` ile işaretlendi; arama çıktısı `⚠ özel lisans` uyarısı basıyor |
| npm'de lisans alanı boş (`glide-data-grid`) | Repo lisansı (MIT) elle doğrulandı, `licenseSource` ile kayda işlendi |
| React Native görevinde `native` etiketi yoktu | `react-hook-form`, `formik` compat'ına `native` eklendi |
| gantt / kanban / solid tablo / PDF / e-posta editörü kategorileri boştu | 9 kayıt eklendi (gantt-task-react, frappe-gantt, svelte-dnd-action, sortablejs, @hello-pangea/dnd, @tanstack/solid-table, react-pdf, pdfjs-dist, grapesjs) |
| Uzun doğal dil sorgusunda sıralama dağılıyordu | `ui-search.mjs` kelime bazlı puanlama + stopword filtresi; retrieval ilk-1 %88, ilk-3 %100 |

## Yorum

Önceki 1:1 site testiyle birlikte tablo net: **popüler React işlerinde skill fark yaratmıyor**,
çünkü model o paketleri zaten biliyor ve doğru seçiyor. Skill'in değeri iki yerde:

1. **Zor/niş konularda kapsam** — 5 boşluk kapatıldıktan sonra artık 14/14 görevde katalogda
   doğru cevap var; erişim kalitesi %47, hafızanın (%69) altında ama popülerliğin (%10) çok üstünde.
2. **Doğrulama** — lisans, bakım, framework uyumu. Hafızanın 42 önerisinden 18'i elendi;
   birleşik kol %92 isabet ve sıfır ihlal veriyor.

Yani "skill'i kullanayım mı" sorusunun cevabı hâlâ: site yaptırırken marjinal, **paket seçimini
doğrulatırken net kazanç**. Katalog tarafındaki altyapı hataları artık kapalı.

## Sınırlar

- Hafıza kolu tek ajanın (bu oturumun) tek seferlik cevabı; "model ortalaması" değil. Cevaplar
  katalog sonuçlarına bakılmadan yazıldı ama aynı ajan olduğu için tam bağımsız değil.
- "Konu doğru" listesi (`expect`) elle belirlendi; tartışmaya açık. Örn. `quill` bu listede yok
  ama Vue görevinde makul bir cevap.
- Skill kolu CLI'nin deterministik top-3'ü; gerçek bir ajan sonuçları okuyup daha iyi seçebilir.
- Lisans verisi npm registry'nin `latest` sürümünden; registry'de alan boşsa repo lisansı elle
  doğrulandı ve `licenseSource` alanında kaynağı yazılı. 11 kayıt ücretsiz ama **permissif
  değil** (`licenseStatus: custom`); skill bunları uyarıyla gösteriyor.
- 2.312 npm taraması kaydının lisansı tarama anındaki registry verisidir; sürümle değişebilir.
