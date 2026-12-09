# Okul Zili Widget

Okul derslerini, teneffüsleri ve özel sınıf etkinliklerini takip eden, tamamen çevrimdışı çalışabilen Windows masaüstü uygulaması.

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

## Çalıştırma

Python ile çalıştırmak için:

```powershell
python -m pip install pywebview pyinstaller
python main.py
```

## Dosyalar

- `main.py`: Uygulama mantığı, sistem tepsisi ve masaüstü API
- `index.html`: Kullanıcı arayüzü yapısı
- `style.css`: Yerel (çevrimdışı) stil dosyası
- `app.js`: Arayüz mantığı, sayaçlar ve kısayollar
- `icon.ico`: Uygulama ve sistem tepsisi simgesi
- `program.json`: Ders ve teneffüs saatleri
- `custom_lesson_bell.mp3`: Varsayılan ders zili
- `custom_break_bell.mp3`: Varsayılan teneffüs zili
- `custom_timer_bell.mp3`: Varsayılan etkinlik sayacı bitiş zili
- `version_info.txt`: Windows `.exe` sürüm ve dosya bilgileri
- `OkulZiliWidget.spec`: PyInstaller (`--onedir`, `upx=False`) derleme yapılandırması
- `installer.iss`: Inno Setup kurulum paketi betiği
- `build_msix.py`: Microsoft Store (`.msix`) paketleme betiği
- `GELISTIRME_NOTLARI.md`: Geliştirme yol haritası ve yapılacaklar notları

## Derleme ve Kurulum Paketi

### 1. Uygulamayı Klasör (`--onedir`) Olarak Derleme

```powershell
python -m PyInstaller --noconfirm OkulZiliWidget.spec
```

Bu komut `upx=False` ve Windows sürüm bilgileri (`version_info.txt`) ile `dist\OkulZiliWidget\` klasörünü oluşturur. Program ilk çalıştırıldığında gömülü `program.json` ve varsayılan zil seslerini (`custom_lesson_bell.mp3`, `custom_break_bell.mp3`, `custom_timer_bell.mp3`) uygulamanın veri klasörüne çıkarır.

### 2. Inno Setup ile Kurulum Paketi (`.exe` Setup) Oluşturma

[Inno Setup](https://jrsoftware.org/isinfo.php) kuruluysa `installer.iss` dosyasını açıp **Compile** diyerek (veya `iscc installer.iss` komutuyla) `installer_output\` altında kurulum dosyasını üretebilirsin. Kurulum yönetici izni gerektirmez ve isteğe bağlı masaüstü / Windows başlangıç kısayolu ekler.

### 3. Microsoft Store (`.msix`) Paketi Oluşturma

Windows SDK (`makeappx.exe`) kuruluysa PyInstaller derlemesinden sonra:

```powershell
python build_msix.py
```

komutuyla Store’a yüklenmeye hazır `.msix` paketi ve `store_assets\` logoları otomatik oluşturulur.
