# DECISIONS — skill'siz kol

Kural: Hikarus UIPack kataloğu ve `ui-search.mjs` kullanılmadı. Paketler modelin genel bilgisinden
seçildi; lisans/indirme bilgileri **kurulumdan sonra** registry'den doğrulandı.

| İhtiyaç | Paket | Kurulu sürüm | Lisans | Haftalık indirme | Kurulum | Gerekçe |
|---|---|---:|---|---:|---|---|
| Tablo | `@tanstack/react-table` | 8.20.5 | MIT | 37,7M | `npm i @tanstack/react-table` | Headless, sıralama/filtreleme hazır, UI dayatmıyor |
| Grafik | `recharts` | 2.15.0 | MIT | 68,7M | `npm i recharts` | React'e doğal API, çizgi grafik için yeterli |
| Tarih aralığı | `react-day-picker` | 9.4.3 | MIT | 52,3M | `npm i react-day-picker` | `mode="range"` desteği, erişilebilir takvim |
| Toast | `sonner` | 1.7.1 | MIT | 59,6M | `npm i sonner` | Tek `<Toaster />`, koyu tema desteği |
| Komut paleti | `cmdk` | 1.0.4 | MIT | 49,0M | `npm i cmdk` | Ctrl+K paleti için standart, Radix tabanlı |
| Ürün turu | `react-joyride` | 2.9.2 | MIT | 2,2M | `npm i react-joyride` | Adım adım tur, hedef seçici destekli |
| Dosya yükleme | `react-dropzone` | 14.3.5 | MIT | 19,7M | `npm i react-dropzone` | `useDropzone` ile sürükle-bırak, hafif |
| İkonlar | `lucide-react` | 0.468.0 | ISC | 139,5M | `npm i lucide-react` | Tutarlı ikon seti, tree-shakeable |

## Notlar

- İlk kurulumda `vite.config.js` unutuldu; tarayıcıda `React is not defined` hatası alındı.
  React plugin eklenince düzeldi. Bu hata **derlemede görünmüyor**, yalnız çalışma anında çıkıyor.
- Tüm paketler gerçek ve lisansları ticari kullanıma uygun (MIT/ISC); uydurma paket yok.
- Bu kolda katalogdan gelen lisans/kurulum doğrulaması yok; bilgiler model hafızasına dayanıyor.
