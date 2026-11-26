# Hikarus UIPack — Agent Skill Raporu

**Kısa değerlendirme:** Skill, agent'ın "hazır UI kütüphanesi" işlerini hızlandırır ve uydurma
paket adı üretmesini azaltır. Ancak katalogun %90'ı otomatik tarandığı için agent'ın körü körüne
`npm i` çalıştırması risklidir. Doğru kullanım: **önce `--curated`, sonra tarama; kurmadan önce doğrulama.**

## Agent ne görüyor?

| Katman | Boyut | Ne zaman yüklenir |
|---|---:|---|
| Skill adı + açıklama | ~0,3 KB | Her oturumda, tetikleyici olarak |
| `SKILL.md` gövdesi | 3,5 KB (~900 token) | Skill çağrıldığında |
| CLI çıktısı (5 sonuç) | ~1 KB (~250 token) | Her aramada |
| `data.js` (2.583 kayıt) | 1.141 KB (~290K token) | **Asla yüklenmemeli** |

Kritik nokta: veri agent'ın bağlamına girmez, CLI üzerinden sorgulanır. Bu yüzden skill
context açısından ucuz; maliyet yalnızca ~250 token/arama.

## Pratik etkiler

**Olumlu**
- Agent buton/input/tablo için sıfırdan kod yazmak yerine olgun paket önerir.
- Türkçe sorgu çalışır ("textbox", "takvim", "veri tablosu") → doğru kategoriye eşlenir.
- Kurulum komutu ve dokümantasyon linki hazır gelir; "hangi kütüphane vardı?" turu biter.
- `--curated` ile 264 doğrulanmış pakete inmek kaliteyi korur.

**Olumsuz / dikkat**
- 2.312 otomatik kayıt birebir incelenmedi; terk edilmiş veya dar kapsamlı paketler çıkabilir.
- Haftalık indirme sıralaması büyük kütüphaneleri öne çıkarır, niş ama iyi paketleri gizler.
- Lisans bilgisi tarama anındaki registry verisi; sürümle değişebilir.
- `install` komutu her zaman gerçek kurulumu tarif etmez (Tailwind eklentileri, tema paketleri).
- Skill, proje taşınır veya junction bozulursa sessizce çalışmaz hale gelir; agent "paket yok"
  sanıp kendi yazmaya dönebilir.

## Öneriler (öncelik sırası)

1. `SKILL.md`'ye zorunlu kural ekle: **auto kayıt kurulacaksa önce npm sayfası + son yayın tarihi
   kontrol edilir, kullanıcıya sorulur.**
2. Aramalarda varsayılanı `--curated` yap; tarama yalnızca yeterli sonuç yoksa devreye girsin.
3. Tarayıcıya `deprecated`, `lastPublish` ve `version` alanlarını ekle; 2 yıldır güncellenmeyenleri
   işaretle.
4. Lisansı kurulum öncesi teyit eden bir kontrol ekle; "ücretsiz" ile "ticari kullanıma uygun"
   aynı şey değil.
5. Skill çıktısına `--json` + `--limit` standardı koy; agent gereksiz uzun listeleri bağlama almasın.

## Sonuç

Skill **evet, yüklenmeli** — ama "paket önerici" olarak, "otomatik kurucu" olarak değil.
Curated katman + doğrulama kuralıyla agent'ın işini hızlandırır; bunlar olmadan bakımı zayıf
bağımlılık riski taşır.
