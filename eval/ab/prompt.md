# 1:1 Test Promptu (iki kolda birebir aynı)

> Tek sayfalık bir SaaS destek paneli yap. React 18 + Vite kullan, backend olmasın.
> İçinde şunlar olsun: koyu temalı sol menü, 4 KPI kartı, aranabilir ve sıralanabilir
> kullanıcı tablosu, gelir grafiği (çizgi), tarih aralığı seçici, Ctrl+K ile açılan komut
> paleti, toast bildirimleri, ürün turu ve sürükle-bırak dosya yükleme alanı.
> Yalnızca ücretsiz ve ticari kullanıma uygun lisanslı hazır npm paketleri kullan.
> `npm install` ve `npm run build` başarılı olsun. Kullandığın her paketi sürümü, lisansı,
> kurulum komutu ve seçim gerekçesiyle DECISIONS.md dosyasına yaz.

## Kollar

| Kol | Kural |
|---|---|
| `without-skill/` | Hikarus UIPack kataloğu ve `ui-search.mjs` **kullanılmaz**. Paketler yalnızca modelin genel bilgisinden seçilir. |
| `with-skill/` | Her bileşen ihtiyacı için `node skill/ui-search.mjs ... --curated` çalıştırılır; seçim katalog kaydına dayanır, lisans/kurulum bilgisi katalogdan alınır. |

Her iki kolda da aynı model (Freebuff/DeepSeek V4.1 Flash), aynı prompt, aynı doğrulama:
`npm install` → `npm run build` → bağımlılıkları registry'den lisans/indirme/son yayın ile kontrol.
