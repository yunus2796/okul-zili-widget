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
- **Uygulama İçi Ders Programı Yönetimi:** Saat ekleme, düzenleme, silme ve başlangıç saatine göre otomatik sıralama.
- **Ses & Zil Kontrolleri:** `%0–%100` ses seviyesi ayarı, sessiz modu, manuel zil çalma/durdurma ve bilgisayardan özel zil sesi (`.mp3`, `.wav`, `.ogg`, `.m4a`) seçebilme.
- **Sistem Tepsisi (System Tray):** Küçültüldüğünde görev çubuğundan gizlenip sağ alt saatin yanına iner ve arka planda zil çalmaya devam eder.
- **Esnek Masaüstü Kullanımı:** Köşeden orantılı boyutlandırma, **Her Zaman Üstte** aç/kapat, **Opaklık (`%35–%100`)** ayarı; konum, boyut ve tüm tercihler otomatik hatırlanır.
- **%100 Çevrimdışı Çalışma:** Harici CDN veya internet bağlantısı gerektirmez; yalnızca güncelleme kontrolü için GitHub Releases’e bağlanır.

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
- `zil.mp3`: Varsayılan zil sesi
- `timeup.mp3`: Etkinlik sayacı bitiş sesi
- `version_info.txt`: Windows `.exe` sürüm ve dosya bilgileri
- `OkulZiliWidget.spec`: PyInstaller (`--onedir`, `upx=False`) derleme yapılandırması
- `installer.iss`: Inno Setup kurulum paketi betiği

## Derleme ve Kurulum Paketi

### 1. Uygulamayı Klasör (`--onedir`) Olarak Derleme

```powershell
python -m PyInstaller --noconfirm OkulZiliWidget.spec
```

Bu komut `upx=False` ve Windows sürüm bilgileri (`version_info.txt`) ile `dist\OkulZiliWidget\` klasörünü oluşturur. Program ilk çalıştırıldığında gömülü `program.json`, `zil.mp3` ve `timeup.mp3` dosyalarını uygulamanın bulunduğu klasöre çıkarır.

### 2. Inno Setup ile Kurulum Paketi (`.exe` Setup) Oluşturma

[Inno Setup](https://jrsoftware.org/isinfo.php) kuruluysa `installer.iss` dosyasını açıp **Compile** diyerek (veya `iscc installer.iss` komutuyla) `installer_output\` altında kurulum dosyasını üretebilirsin. Kurulum yönetici izni gerektirmez ve isteğe bağlı masaüstü / Windows başlangıç kısayolu ekler.
