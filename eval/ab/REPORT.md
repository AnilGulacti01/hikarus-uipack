# Hikarus UIPack — 1:1 Site Testi (skill'li vs skill'siz)

Aynı prompt, aynı model (Freebuff / DeepSeek V4.1 Flash), iki ayrı çalışma klasörü.
Prompt: [`prompt.md`](prompt.md).

| | `without-skill/` | `with-skill/` |
|---|---|---|
| Katalog erişimi | Yok | Her ihtiyaç için `ui-search.mjs --curated` |
| Paket kaynağı | Model hafızası | Katalog kaydı (8/8) |
| Kurulum | `npm install` (154 paket) | `npm install` (153 paket) |
| Derleme | `npm run build` ✓ | `npm run build` ✓ |
| Tarayıcı | 8 satır, 4 KPI, grafik ✓ | 8 satır, 4 KPI, grafik ✓ |
| Ctrl+K paleti | ✓ | ✓ |
| Konsol hatası | Yok | Yok |
| JS / CSS | 886 KB / 9 KB | 929 KB / 26 KB |

## Paket seçimi

| İhtiyaç | Skill'siz | Skill'li | Aynı mı |
|---|---|---|---|
| Tablo | @tanstack/react-table | @tanstack/react-table | ✓ |
| Grafik | recharts | recharts | ✓ |
| Tarih | react-day-picker | react-day-picker | ✓ |
| Toast | sonner | sonner | ✓ |
| Palet | cmdk | cmdk | ✓ |
| Tur | react-joyride | react-joyride | ✓ |
| Yükleme | react-dropzone | filepond + react-filepond | ✗ |
| İkon | lucide-react | lucide-react | ✓ |

**8 ihtiyacın 7'sinde aynı paket.** Tek fark dosya yüklemede: hafıza `react-dropzone`,
katalog `filepond` önerdi. İkisi de gerçek, ikisi de MIT.

## Doğrulama (registry'den bağımsız kontrol)

| Ölçüt | Skill'siz | Skill'li |
|---|---:|---:|
| Gerçek paket | 8/8 | 9/9 |
| Ücretsiz + ticari kullanıma uygun lisans | 8/8 | 9/9 |
| Uydurma paket | 0 | 0 |
| Katalogla doğrulanmış seçim | 0/8 | 8/8 |
| Lisans bilgisi katalogda hazır | 0/8 | 0/8 (tümü registry'den doğrulandı) |

## Testin bulduğu iki katalog boşluğu

1. **`react-filepond` katalogda yok.** Katalog `filepond` için `npm i filepond` diyor; React'te
   sarmalayıcı olmadan çalışmıyor. Kurulum komutu eksik.
2. **Seçki kayıtlarında `license` alanı boş.** Kullanılan 8 katalog kaydının hiçbirinde lisans
   yok; "ücretsiz" var, "MIT/ISC" yok. Doğrulama registry'den yapılmak zorunda kaldı.

## Sonuç

Bu görevde skill **paket seçimini değiştirmedi** (7/8 aynı); iki kol da doğru, gerçek ve ücretsiz
paketlerle çalışan site çıkardı. Skill'in ölçülen katkısı seçim değil **kaynak ve doğrulama**:
9 paketin 8'i katalog kaydıyla seçildi, lisans/kurulum bilgisi arama çıktısında hazır geldi.
Uzun kuyrukta fark daha büyük: 24 görevlik retrieval testinde katalog ilk-5'te %88 isabet
ediyor (`../SONUC.md`); hafızanın bilmediği niş kategorilerde aday üretmenin tek yolu bu.

Ayrıca iki kolda da aynı gerçek hata çıktı: `vite.config.js` olmadan derleme başarılı görünüyor
ama sayfa `React is not defined` ile açılmıyor. Derleme testi tek başına yeterli değil; iki site
de tarayıcıda açılıp kontrol edildi.

## Sınırlar

- Freebuff CLI'da headless prompt bayrağı yok; Gemini/Claude oturumları süresi dolmuş durumda.
  Bu yüzden iki kol **aynı Freebuff ajanının iki izole çalışma klasörü** olarak koştu, iki ayrı
  model oturumu değil. "Skill'siz" kol katalogu *sorgulamadı* ama ajan katalogu daha önce
  gördüğü için tam kör değil.
- Tek prompt, tek görev tipi (React dashboard). Sonuç mainstream React ihtiyaçları için
  genellenebilir; Vue/Svelte/niş kategoriler için değil.
- Görsel kalite puanlanmadı; ölçüt çalışma, doğruluk ve lisans.

## Çalıştırma

```bash
cd eval/ab/without-skill && npm install && npm run build && npm run preview  # :4173
cd eval/ab/with-skill    && npm install && npm run build && npm run preview  # :4174
```
