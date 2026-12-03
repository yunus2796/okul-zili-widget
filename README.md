# Okul Zili Widget
Okul derslerini, teneffüsleri ve özel etkinlikleri takip eden Windows masaüstü uygulaması.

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

- Ders ve teneffüs sayaçları
- Ders programını uygulama içinden düzenleme
- Yeni saat ekleme ve mevcut saatleri silme
- Manuel zil çalma
- Etkinlik geri sayacı
- Otomatik ve manuel güncelleme kontrolü
- GitHub Releases üzerinden sürüm bildirimi

## Çalıştırma

Python ile çalıştırmak için:

```powershell
python -m pip install pywebview pyinstaller
python main.py
```

## Dosyalar

- `main.py`: Uygulama mantığı ve masaüstü API
- `index.html`: Kullanıcı arayüzü
- `program.json`: Ders ve teneffüs saatleri
- `zil.mp3`: Zil sesi

## Derleme

```powershell
python -m PyInstaller --noconfirm --windowed --add-data "index.html;." --add-data "program.json;." --add-data "zil.mp3;." --name OkulZiliWidget main.py
```

Derleme sonucunda oluşturulan Exe tek başına dağıtılabilir. Program ilk çalıştırıldığında gömülü `program.json` ve `zil.mp3` dosyalarını Exe’nin bulunduğu klasöre çıkarır.
