# Okul Zili Widget

Okul derslerini, teneffüsleri ve özel sınıf etkinliklerini takip eden, tamamen çevrimdışı çalışabilen Windows masaüstü uygulaması.

## İndirme

Uygulamayı doğrudan **Microsoft Store** üzerinden ücretsiz ve güvenli şekilde indirebilirsiniz:

- **[Microsoft Store’dan İndir — Okul Zili Widget](https://apps.microsoft.com/store/detail/9N449CV839Q1?cid=DevShareMCLPCS)**

## Örnek Proje Görselleri

### 1. Etkinlik Sayacı Süresi Doldu

<img width="657" height="217" alt="Etkinlik sayacı süresi doldu" src="https://github.com/user-attachments/assets/67209af7-5990-4489-b49a-627cc86b234a" />

### 2. Derste Kalan Süre

<img width="657" height="170" alt="Derste kalan süre" src="https://github.com/user-attachments/assets/ce58f16b-4b8b-46fd-a45e-8afa38547373" />

### 3. Ders Programı Düzenleme

<img width="516" height="902" alt="Ders programı düzenleme" src="https://github.com/user-attachments/assets/db7132cb-fa6b-4818-b4ce-48d513785169" />

### 4. Etkinlik Sayacı Kalan Süre

<img width="657" height="217" alt="Etkinlik sayacı kalan süre" src="https://github.com/user-attachments/assets/25cdfd42-a518-4aa6-b0fb-bfaea27a0ed8" />

## Özellikler

- **Ders & Teneffüs Takibi:** Ders ve teneffüs geçişlerinde otomatik zil çalar, ders dışı saatlerde sıradaki dersi ve kalan süreyi gösterir.
- **Kritik Süre Uyarısı:** Son 1 dakikada amber uyarı, son 10 saniyede ve süre dolduğunda kırmızı nabız (pulse) vurgusu.
- **Etkinlik Sayacı:** Hızlı süre butonları (`1dk`, `3dk`, `5dk`, `10dk`, özel dakika), çalışırken süre ekleme (`+1dk`, `+3dk`...) ve başlığa tıklayarak özel etkinlik adı yazabilme.
- **Uygulama İçi Ders Programı Yönetimi:** Saat ekleme, düzenleme, silme, çakışma kontrolü, başlangıç saatine göre otomatik sıralama ve elektrik kesintisine karşı atomik dosya kaydı.
- **Ayrı Zil Sesleri & Kontroller:** **Ders**, **Teneffüs** ve **Sayaç** için ayrı varsayılan zil sesleri; her biri için anlık dinleme (`▶`/`■`), bilgisayardan özel ses (`.mp3`, `.wav`, `.ogg`, `.m4a`) seçme ve varsayılana dönme; `%0–%100` ses seviyesi ve sessiz modu.
- **Sistem Tepsisi & Tek Örnek Koruması:** Küçültüldüğünde görev çubuğundan gizlenip sağ alt saatin yanına iner, Python arka plan zamanlayıcısıyla gecikmesiz zil çalar ve aynı anda ikinci bir kopyanın açılmasını engeller.
- **Esnek Masaüstü Kullanımı:** Köşeden orantılı boyutlandırma, **Her Zaman Üstte** aç/kapat, **Opaklık (`%35–%100`)** ayarı; konum, boyut ve tüm tercihler otomatik hatırlanır.
- **%100 Çevrimdışı Çalışma:** Harici CDN veya internet bağlantısı gerektirmez; tamamen yerel çalışır ve hiçbir veri toplamaz.

## Klavye Kısayolları

Widget odaktayken:

| Kısayol | İşlev |
| :--- | :--- |
| `E` | Etkinlik sayacı modunu aç / kapat |
| `Space` | Etkinlik sayacını başlat / duraklat |
| `R` | Etkinlik sayacını sıfırla |
| `L` | Ders programını göster / gizle |
| `M` | Zil sesini aç / kapat |
| `T` | Her zaman üstte modunu aç / kapat |

## Kaynak Koddan Çalıştırma

Python ile geliştirmek veya çalıştırmak için:

```powershell
python -m pip install pywebview
python main.py
```

## Proje Dosyaları

- `main.py`: Uygulama mantığı, sistem tepsisi ve masaüstü API
- `index.html`: Kullanıcı arayüzü yapısı
- `style.css`: Yerel (çevrimdışı) stil dosyası
- `app.js`: Arayüz mantığı, sayaçlar ve kısayollar
- `icon.ico`: Uygulama ve sistem tepsisi simgesi
- `program.json`: Ders ve teneffüs saatleri
- `custom_lesson_bell.mp3`: Varsayılan ders zili
- `custom_break_bell.mp3`: Varsayılan teneffüs zili
- `custom_timer_bell.mp3`: Varsayılan etkinlik sayacı bitiş zili
