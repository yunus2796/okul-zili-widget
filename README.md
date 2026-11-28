# Okul Zili Widget

Okul derslerini, teneffüsleri ve özel etkinlikleri takip eden Windows masaüstü uygulaması.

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
