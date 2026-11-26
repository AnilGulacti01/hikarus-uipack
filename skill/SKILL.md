---
name: hikarus-uipack
description: 2.500+ ücretsiz UI paketini (buton, form, input, tablo, grafik, ikon, animasyon, editör, modal, admin panel, AI chat) yerel katalogdan arar ve kurulum komutuyla birlikte önerir. Kullanıcı arayüz için hazır kütüphane/bileşen istediğinde, "hangi UI paketini kullanayım", "buton/input/tablo kiti", "ücretsiz UI kütüphanesi" dediğinde veya yeni bir arayüz kurmadan önce kullan.
---

# Hikarus UIPack

Yerel UI paketi kataloğu. **Tamamı ücretsiz** 2.583 paket:

- **271 elle seçilmiş** paket (kalite kontrolünden geçmiş, Türkçe açıklamalı)
- **2.312 npm taraması** paketi (registry'den otomatik; ücretsiz lisanslı ve gerçek indirmesi olan)

Lisans alanı her kayıtta dolu ve npm registry'den doğrulanmıştır. 11 kayıt ücretsiz ama
**özel lisanslı** (`licenseStatus: custom`, ör. GSAP, ApexCharts, Shopify Polaris) — bunlarda
kullanıcıyı uyar.

19 kategorinin her birinde **en az 100 ücretsiz paket** var.

Katalog: `../data/*.json` · Site: `../index.html` · Birleşik veri: `../ui-packages.json`

## Ne zaman kullan

- Kullanıcı "hazır buton / input / form / tablo / grafik / ikon / modal / toast / editör / admin panel" istiyorsa
- Yeni arayüz veya landing page kurulacak ve stil kararı verilecekse
- "Bunun için ücretsiz hangi kütüphane var?" sorusunda
- Kendi yazacağın bileşen yerine olgun bir paket mantıklıysa

Kullanma: tek bir `div` + CSS yeterliyse, proje zaten bir tasarım sistemi kullanıyorsa.

## Arama

```bash
node skill/ui-search.mjs "buton" --kind form --for react --limit 6
node skill/ui-search.mjs "veri tablosu" --kind table --for vue --lang ts --curated
node skill/ui-search.mjs --for react --kind form --style headless
node skill/ui-search.mjs --show shadcn-ui
node skill/ui-search.mjs --kinds
node skill/ui-search.mjs --compat
node skill/ui-search.mjs "grafik" --json
```

Filtreler: `--for` (hedef framework), `--kind` (virgülle çoklu), `--style`, `--lang`,
`--curated`, `--limit`, `--json`. Eski `--fw` çalışır ama `--for` kullan.
Türkçe serbest metin çalışır ("buton", "textbox", "takvim", "ikon", "dashboard"); kelimeler
`data/terms.json` üzerinden kategoriye çevrilir.

`--for`, `--style` ve `--lang` yalnızca filtre değil **sıralama** da etkiler: hedefe uyan paket
öne çıkar, framework-agnostik (`any`) paketler aday olarak kalır.

## Seçim kuralları

1. **Önce `--curated` dene.** Kalite ve doğru açıklama için elle seçilmiş 271 paket daha güvenilir.
   Orada yoksa npm taramasına geç.
2. **Projenin stack'ini belirle, sonra `--for` ver.** `compat` alanı birden fazla framework
   içerebilir (headless kütüphaneler çoğu zaman React + Vue + Svelte). `any` = framework-agnostik
   (CSS, ikon, utility) — her stack'te adaydır. React Native paketleri (`native`) web React
   filtresine girmez.
3. **Sunum yaklaşımını eşle.** Tasarım kullanıcıya aitse `--style headless`; hızlı teslimat için
   `styled` / `tailwind`. Dil şartı varsa `--lang ts` (tip tanımı) veya `--lang css`.
4. **Stack'i ezme.** React projesinde Vue kiti önerme; `compat` alanına bak.
5. **Lisansı söyle.** Katalogdaki kayıtlar ücretsizdir; çoğu permissif lisanslıdır (MIT, Apache-2.0,
   ISC, BSD, MPL-2.0, CC0, Unlicense). GPL/AGPL ve ticari ürünler dışarıda bırakıldı. Çıktıda
   `⚠ özel lisans` görürsen kullanıcıya "ücretsiz ama kullanım şartı var" de ve `license` alanını aktar.
6. **`deprecated: true` olanı önerme.** Araç varsayılan olarak gizler; `--include-deprecated`
   ile görünür.
7. **En fazla 2–3 aday sun.** Her biri için: ne işe yarar, neden uygun, kurulum komutu.
   Katalogda olmayan paket adı uydurma.
8. **`auto: true` kayıtları doğrula.** npm taraması kayıtları birebir incelenmedi; kurmadan önce
   paketin son sürümüne ve dokümantasyonuna bak, terk edilmişse alternatifine geç.
9. **Kurulumu doğrula.** Import edildiğini ve render olduğunu kontrol et.

## Tipik akış

1. İhtiyacı kategoriye çevir → 2. `ui-search.mjs --curated` ile 3–5 aday çıkar →
2. framework filtresiyle ele → 3. kullanıcıya kısa gerekçeli öneri sun →
3. seçilen paketi kur, tema/tokenları bağla → 4. ilk bileşeni çalışır halde göster.

## Veri alanları

`slug, name, url, npm, install, compat[], fw[], kinds[], style, langs[], version, deprecated,
price, desc, tags[], popular, license, rank, auto`

`price` her zaman `free`. `rank` = haftalık npm indirmesi (yalnızca `auto` kayıtlarda).
`compat`: `react|preact|vue|svelte|angular|solid|wc|native|any` (birden fazla olabilir).
`style`: `headless|styled|css-in-js|tailwind|scss|css`. `langs`: `ts|js|css`.
`fw` eski alandır; `compat` ile aynı değeri taşır. Etiketler `data/compat.json`'dan gelir
(`node scripts/enrich.mjs`).

Veri elle düzenlenir; yeni paket eklerken `../data/` içindeki uygun dosyaya aynı şemada ekle,
`node scripts/validate.mjs` ve `node scripts/build.mjs` çalıştır.
