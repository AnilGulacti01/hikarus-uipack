# DECISIONS — skill'li kol

Kural: Her bileşen ihtiyacı için `node skill/ui-search.mjs ... --curated` çalıştırıldı; seçim
katalog kaydına dayandı. Katalogda `license` alanı boş olan seçki kayıtları registry'den
doğrulandı.

| İhtiyaç | Paket | Kurulu sürüm | Lisans | Haftalık indirme | Kurulum | Katalog kaydı | Neden bu |
|---|---|---:|---|---:|---|---|---|
| Tablo | `@tanstack/react-table` | 8.20.5 | MIT | 37,7M | `npm i @tanstack/react-table` | `tanstack-table` · table/headless | AG Grid'e göre daha hafif, headless |
| Grafik | `recharts` | 2.15.0 | MIT | 68,7M | `npm i recharts` | `recharts` · chart | Katalogda ilk sıradaki React grafiği |
| Tarih aralığı | `react-day-picker` | 9.4.3 | MIT | 52,3M | `npm i react-day-picker` | `react-day-picker` · form/date | Range modu; takvim ihtiyacına birebir |
| Toast | `sonner` | 1.7.1 | MIT | 59,6M | `npm i sonner` | `sonner` · notification | Katalogun ilk önerisi, tek bileşen |
| Komut paleti | `cmdk` | 1.0.4 | MIT | 49,0M | `npm i cmdk` | `cmdk` · overlay | Katalogda overlay kategorisinin ilk adayı |
| Ürün turu | `react-joyride` | 2.9.2 | MIT | 2,2M | `npm i react-joyride` | `react-joyride` · tour | Katalogun ilk önerisi |
| Dosya yükleme | `filepond` + `react-filepond` | 4.32.7 / 7.1.2 | MIT / MIT | 402K / 245K | `npm i filepond react-filepond` | `filepond` · upload | Hazır görsel yükleme alanı |
| İkonlar | `lucide-react` | 0.468.0 | ISC | 139,5M | `npm i lucide-react` | `lucide` · icon | Katalogda ikinci sıra, en yaygın React ikon seti |

## Katalogdan çıkan iki boşluk

1. **`react-filepond` katalogda yok.** Katalog yalnız `filepond` kaydını ve `npm i filepond`
   komutunu veriyor. React'te tek başına yetmiyor; sarmalayıcı paket elle eklendi. Kurulum
   komutu React için eksik kalıyor.
2. **Seçki kayıtlarında `license` alanı boş.** Kullanılan 8 kaydın hiçbirinde lisans alanı yok;
   "ücretsiz" bilgisi var ama MIT/ISC ayrımı registry'den doğrulanmak zorunda kaldı.

## Notlar

- Aynı `vite.config.js` eksikliği bu kolda da çıktı ve aynı şekilde düzeltildi (iki kola eşit).
- 8 ihtiyacın 7'sinde katalog, hafızayla aynı paketi önerdi; tek fark dosya yüklemede FilePond.
