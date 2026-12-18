# Okul Zili Widget

Okul derslerini, teneffüsleri ve özel sınıf etkinliklerini takip eden, tamamen çevrimdışı çalışabilen Windows masaüstü uygulaması.

## İndirme

Uygulamayı doğrudan **Microsoft Store** üzerinden ücretsiz ve güvenli şekilde indirebilirsiniz:

- **[Microsoft Store’dan İndir — Okul Zili Widget](https://apps.microsoft.com/store/detail/9N449CV839Q1?cid=DevShareMCLPCS)**

## Özellikler

- **Ders & Teneffüs Takibi:** Ders ve teneffüs geçişlerinde otomatik zil çalar, ders dışı saatlerde sıradaki dersi ve kalan süreyi gösterir.
- **Kritik Süre Uyarısı:** Son 1 dakikada amber uyarı, son 10 saniyede ve süre dolduğunda kırmızı nabız (pulse) vurgusu.
- **Etkinlik Sayacı:** Hızlı süre butonları (`1dk`, `3dk`, `5dk`, `10dk`, özel dakika), çalışırken süre ekleme (`+1dk`, `+3dk`...), başlığa tıklayarak özel etkinlik adı yazabilme ve **dakika başı bip sesi** aç/kapat.
- **Tam Ekran (Büyük Tahta / Sınav) Modu:** Tek tıkla (`F`) ekranı tamamen kaplayan dev sayaç görünümü; `F` veya `Esc` ile eski kompakt boyutuna döner.
- **Otomatik Program Sihirbazı & Çoklu Profil:** Başlangıç saati, ders/teneffüs süresi ve öğle arasına göre tüm günü tek tıkla oluşturma; *Hafta İçi*, *Cuma*, *Sınav* gibi profiller arasında geçiş ve JSON dışa/içe aktarım.
- **Aktif Günler:** Haftanın günlerine göre zil çalma/susturma (örn. hafta sonu otomatik sessiz).
- **Ayrı Zil Sesleri & Kontroller:** **Ders**, **Teneffüs** ve **Sayaç** için ayrı varsayılan zil sesleri; her biri için animasyonlu oynat/durdur anahtarı, bilgisayardan özel ses (`.mp3`, `.wav`, `.ogg`, `.m4a`) seçme ve varsayılana dönme; `%0–%100` ses seviyesi ve sessiz modu.
- **Çoklu Tema & Çift Dil (TR / EN):** **Koyu Neon**, **Aydınlık**, **Zümrüt** ve **Gece Moru** olmak üzere 4 farklı tema; Ayarlar menüsünden tek tıkla **Türkçe / İngilizce** dil geçişi (arayüz, bildirimler ve sistem tepsisi dahil).
- **Sistem Tepsisi & Tek Örnek Koruması:** Küçültüldüğünde görev çubuğundan gizlenip sağ alt saatin yanına iner, canlı durum ipucu gösterir, Python arka plan zamanlayıcısıyla gecikmesiz zil çalar ve aynı anda ikinci bir kopyanın açılmasını engeller.
- **%100 Çevrimdışı Çalışma:** Harici CDN veya internet bağlantısı gerektirmez; tamamen yerel çalışır ve hiçbir veri toplamaz.

## Klavye Kısayolları

Widget odaktayken:

| Kısayol | İşlev |
| :--- | :--- |
| `E` | Etkinlik sayacı modunu aç / kapat |
| `Space` | Etkinlik sayacını başlat / duraklat |
| `R` | Etkinlik sayacını sıfırla |
| `F` | Tam ekran (Büyük Tahta) modunu aç / kapat (`Esc` ile çık) |
| `L` | Ders programını göster / gizle |
| `M` | Zil sesini aç / kapat |
| `T` | Her zaman üstte modunu aç / kapat |

## Kaynak Koddan Çalıştırma

```powershell
python -m pip install -r requirements.txt
python main.py
```

## Proje Yapısı

```text
Okul Zil/
├── main.py                  # Uygulama giriş noktası
├── backend/                 # Python arka plan modülleri
│   ├── config.py            # Sabitler, yollar, tek-örnek kilidi ve atomik JSON
│   ├── storage.py           # Ayarlar, çoklu profiller, program doğrulama ve JSON içe/dışa aktar
│   ├── audio.py             # Ders/Teneffüs/Sayaç zil sesleri yönetimi
│   ├── window_manager.py    # Sistem tepsisi, tam ekran, opaklık ve WinForms UI thread
│   └── api.py               # Ön yüz köprüsü (WidgetAPI) ve arka plan zamanlayıcı
├── ui/                      # Ön yüz (HTML, CSS, JS)
│   ├── index.html           # Arayüz yapısı
│   ├── css/                 # base.css, panels.css, components.css, fullscreen.css, themes.css
│   └── js/                  # i18n.js, state.js, audio.js, schedule.js, timer.js, main.js
├── assets/                  # İkon, varsayılan program ve varsayılan zil sesleri
├── OkulZiliWidget.spec      # PyInstaller derleme yapılandırması
├── build_msix.py            # Microsoft Store (MSIX) paketleme betiği
└── version_info.txt         # Windows sürüm bilgileri
```
