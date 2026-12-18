"""
Okul Zili Widget — Microsoft Store MSIX Hazırlama Betiği

Bu betik:
1. dist/OkulZiliWidget/ klasörünü msix_build/ içine kopyalar.
2. icon.ico dosyasından Microsoft Store için gerekli PNG logoları üretir.
3. Partner Center kimlik bilgileriyle AppxManifest.xml dosyasını oluşturur.
4. Bilgisayarda makeappx.exe varsa doğrudan OkulZiliWidget_1.4.0.0_x64.msix dosyasını paketler.
"""

import glob
import os
import shutil
import subprocess
import sys
import tempfile
from PIL import Image

APP_VERSION = "1.4.0.0"
PACKAGE_NAME = "YunusSevimli.OkulZiliWidget"
PUBLISHER = "CN=81858061-103F-432D-8770-9E5D45936978"
PUBLISHER_DISPLAY_NAME = "Yunus Sevimli"
DISPLAY_NAME = "Okul Zili Widget"
DESCRIPTION = "Okul derslerini, teneffusleri ve ozel etkinlikleri takip eden masaustu sayaci ve zil uygulamasi."

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DIST_DIR = os.path.join(BASE_DIR, "dist", "OkulZiliWidget")
STORE_LISTING_DIR = os.path.join(BASE_DIR, "store_assets")
OUTPUT_MSIX = os.path.join(BASE_DIR, f"OkulZiliWidget_{APP_VERSION}_x64.msix")
ICON_PATH = os.path.join(BASE_DIR, "assets", "icon.ico")

APPX_MANIFEST = f"""<?xml version="1.0" encoding="utf-8"?>
<Package
  xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
  xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
  xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
  IgnorableNamespaces="uap rescap">

  <Identity
    Name="{PACKAGE_NAME}"
    Publisher="{PUBLISHER}"
    Version="{APP_VERSION}"
    ProcessorArchitecture="x64" />

  <Properties>
    <DisplayName>{DISPLAY_NAME}</DisplayName>
    <PublisherDisplayName>{PUBLISHER_DISPLAY_NAME}</PublisherDisplayName>
    <Logo>Assets\\StoreLogo.png</Logo>
  </Properties>

  <Dependencies>
    <TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.19041.0" MaxVersionTested="10.0.26100.0" />
  </Dependencies>

  <Resources>
    <Resource Language="tr-TR" />
    <Resource Language="en-US" />
  </Resources>

  <Applications>
    <Application
      Id="OkulZiliWidget"
      Executable="OkulZiliWidget.exe"
      EntryPoint="Windows.FullTrustApplication">
      <uap:VisualElements
        DisplayName="{DISPLAY_NAME}"
        Description="{DESCRIPTION}"
        BackgroundColor="#0d0f16"
        Square150x150Logo="Assets\\Square150x150Logo.png"
        Square44x44Logo="Assets\\Square44x44Logo.png">
        <uap:DefaultTile Wide310x150Logo="Assets\\Wide310x150Logo.png" />
        <uap:SplashScreen Image="Assets\\SplashScreen.png" BackgroundColor="#0d0f16" />
      </uap:VisualElements>
    </Application>
  </Applications>

  <Capabilities>
    <rescap:Capability Name="runFullTrust" />
  </Capabilities>
</Package>
"""


def make_centered_png(source_img: Image.Image, size: tuple[int, int], padding_ratio: float, out_path: str, bg_rgba=(0, 0, 0, 0)):
    canvas = Image.new("RGBA", size, bg_rgba)
    max_w = int(size[0] * (1.0 - padding_ratio * 2))
    max_h = int(size[1] * (1.0 - padding_ratio * 2))
    icon = source_img.copy()
    icon.thumbnail((max_w, max_h), Image.Resampling.LANCZOS)
    x = (size[0] - icon.width) // 2
    y = (size[1] - icon.height) // 2
    canvas.alpha_composite(icon, (x, y))
    canvas.save(out_path, format="PNG")


def generate_assets(assets_dir: str):
    os.makedirs(assets_dir, exist_ok=True)
    os.makedirs(STORE_LISTING_DIR, exist_ok=True)

    with Image.open(ICON_PATH) as ico:
        # En yüksek çözünürlüklü katmanı al
        src = ico.convert("RGBA")

    make_centered_png(src, (50, 50), 0.08, os.path.join(assets_dir, "StoreLogo.png"))
    make_centered_png(src, (100, 100), 0.08, os.path.join(assets_dir, "StoreLogo.scale-200.png"))
    make_centered_png(src, (44, 44), 0.08, os.path.join(assets_dir, "Square44x44Logo.png"))
    make_centered_png(src, (88, 88), 0.08, os.path.join(assets_dir, "Square44x44Logo.scale-200.png"))
    make_centered_png(src, (48, 48), 0.06, os.path.join(assets_dir, "Square44x44Logo.targetsize-48.png"))
    make_centered_png(src, (48, 48), 0.06, os.path.join(assets_dir, "Square44x44Logo.targetsize-48_altform-unplated.png"))
    make_centered_png(src, (150, 150), 0.16, os.path.join(assets_dir, "Square150x150Logo.png"))
    make_centered_png(src, (300, 300), 0.16, os.path.join(assets_dir, "Square150x150Logo.scale-200.png"))
    make_centered_png(src, (310, 150), 0.18, os.path.join(assets_dir, "Wide310x150Logo.png"))
    make_centered_png(src, (620, 300), 0.18, os.path.join(assets_dir, "Wide310x150Logo.scale-200.png"))
    make_centered_png(src, (620, 300), 0.22, os.path.join(assets_dir, "SplashScreen.png"))
    make_centered_png(src, (1240, 600), 0.22, os.path.join(assets_dir, "SplashScreen.scale-200.png"))

    # Partner Center mağaza listelemesi için 300x300 logo (koyu arka planlı)
    make_centered_png(src, (300, 300), 0.14, os.path.join(STORE_LISTING_DIR, "StoreLogo_300x300.png"), bg_rgba=(13, 15, 22, 255))


def find_makeappx():
    in_path = shutil.which("makeappx") or shutil.which("makeappx.exe")
    if in_path:
        return in_path

    patterns = [
        r"C:\Program Files (x86)\Windows Kits\10\bin\*\x64\makeappx.exe",
        r"C:\Program Files\Windows Kits\10\bin\*\x64\makeappx.exe",
        r"C:\Program Files\WindowsApps\Microsoft.MsixPackagingTool*\*\makeappx.exe",
    ]
    matches = []
    for pat in patterns:
        matches.extend(glob.glob(pat))
    return sorted(matches)[-1] if matches else None


def main():
    if not os.path.isdir(DIST_DIR):
        print(f"HATA: {DIST_DIR} bulunamadı. Önce PyInstaller ile derleyin:")
        print("  python -m PyInstaller --noconfirm OkulZiliWidget.spec")
        sys.exit(1)

    with tempfile.TemporaryDirectory(prefix="okulzili_msix_", ignore_cleanup_errors=True) as tmp_root:
        staging_dir = os.path.join(tmp_root, "pkg")
        assets_dir = os.path.join(staging_dir, "Assets")
        shutil.copytree(DIST_DIR, staging_dir)

        generate_assets(assets_dir)

        manifest_path = os.path.join(staging_dir, "AppxManifest.xml")
        with open(manifest_path, "w", encoding="utf-8") as f:
            f.write(APPX_MANIFEST)

        print(f"MSIX hazırlık klasörü oluşturuldu: {staging_dir}")
        print(f"Mağaza 300x300 logosu oluşturuldu: {os.path.join(STORE_LISTING_DIR, 'StoreLogo_300x300.png')}")

        makeappx = find_makeappx()
        if makeappx:
            print(f"makeappx bulundu: {makeappx}")
            cmd = [makeappx, "pack", "/d", staging_dir, "/p", OUTPUT_MSIX, "/o"]
            result = subprocess.run(cmd, check=False)
            if result.returncode == 0:
                print(f"\nBAŞARILI! MSIX paketi hazır: {OUTPUT_MSIX}")
            else:
                print("\nHATA: makeappx paketleme sırasında hata döndürdü.")
                sys.exit(result.returncode)
        else:
            print("\nBILGI: makeappx.exe bulunamadı.")
            print("Windows SDK App Certification / Packaging araçlarını kurduktan sonra bu betiği tekrar çalıştırın:")
            print("  winget install Microsoft.WindowsSDK.10.0.26100")
            print("  python build_msix.py")


if __name__ == "__main__":
    main()
