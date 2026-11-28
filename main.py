import os
import sys
import json
import base64
import shutil
import webbrowser
import urllib.request
import urllib.error
import webview

APP_VERSION = "1.0.0"
GITHUB_REPOSITORY = "yunus2796/okul-zili-widget"

def get_resource_path(relative_path):
    """index.html, program.json ve zil.mp3 gibi .exe içine gömülen dosyaların yolunu döndürür."""
    if hasattr(sys, '_MEIPASS'):
        return os.path.join(sys._MEIPASS, relative_path)
    return os.path.join(os.path.dirname(os.path.abspath(__file__)), relative_path)

class WidgetAPI:
    def get_app_version(self):
        return APP_VERSION

    def check_for_update(self):
        url = f"https://api.github.com/repos/{GITHUB_REPOSITORY}/releases/latest"
        request = urllib.request.Request(
            url,
            headers={
                "Accept": "application/vnd.github+json",
                "User-Agent": "OkulZiliWidget"
            }
        )

        try:
            with urllib.request.urlopen(request, timeout=8) as response:
                release = json.loads(response.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return {
                    "success": True,
                    "update_available": False,
                    "no_release": True,
                    "current_version": APP_VERSION,
                    "latest_version": None
                }
            return {"success": False, "error": f"GitHub yanıt hatası: {e.code}"}
        except Exception as e:
            return {"success": False, "error": str(e)}

        latest = str(release.get("tag_name", "")).strip()
        if not latest:
            return {"success": False, "error": "En son sürüm etiketi bulunamadı"}

        latest_normalized = latest.lstrip("v")
        if self.compare_versions(latest_normalized, APP_VERSION) <= 0:
            return {
                "success": True,
                "update_available": False,
                "current_version": APP_VERSION,
                "latest_version": latest_normalized
            }

        assets = release.get("assets", [])
        download_url = None
        asset_name = None
        for asset in assets:
            name = str(asset.get("name", ""))
            if name.lower().endswith(".exe"):
                asset_name = name
                download_url = asset.get("browser_download_url")
                break

        return {
            "success": True,
            "update_available": True,
            "current_version": APP_VERSION,
            "latest_version": latest_normalized,
            "release_url": release.get("html_url"),
            "download_url": download_url,
            "asset_name": asset_name
        }

    def open_release_page(self, url):
        if not isinstance(url, str) or not url.startswith("https://github.com/"):
            return {"success": False, "error": "Geçersiz GitHub adresi"}
        try:
            webbrowser.open(url)
            return {"success": True}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def compare_versions(self, left, right):
        def parts(value):
            numbers = []
            for piece in str(value).split("."):
                try:
                    numbers.append(int(piece))
                except ValueError:
                    numbers.append(0)
            return numbers

        left_parts = parts(left)
        right_parts = parts(right)
        size = max(len(left_parts), len(right_parts))
        left_parts.extend([0] * (size - len(left_parts)))
        right_parts.extend([0] * (size - len(right_parts)))
        return (left_parts > right_parts) - (left_parts < right_parts)

    def get_app_directory(self):
        if hasattr(sys, '_MEIPASS'):
            return os.path.dirname(sys.executable)
        return os.path.dirname(os.path.abspath(__file__))

    def get_schedule_path(self):
        return os.path.join(self.get_app_directory(), "program.json")

    def get_bell_path(self):
        return os.path.join(self.get_app_directory(), "zil.mp3")

    def prepare_external_files(self):
        app_dir = self.get_app_directory()
        os.makedirs(app_dir, exist_ok=True)

        bundled_files = ("program.json", "zil.mp3")
        for filename in bundled_files:
            destination = os.path.join(app_dir, filename)
            if os.path.exists(destination):
                continue

            bundled = get_resource_path(filename)
            if os.path.exists(bundled):
                try:
                    shutil.copy2(bundled, destination)
                except Exception as e:
                    print(f"{filename} dışarı kopyalanamadı:", e)

    def get_bell_audio(self):
        bell_path = self.get_bell_path()
        bundled_path = get_resource_path("zil.mp3")
        if not os.path.exists(bell_path) and os.path.exists(bundled_path):
            bell_path = bundled_path

        try:
            with open(bell_path, "rb") as f:
                encoded = base64.b64encode(f.read()).decode("ascii")
            return {"success": True, "data": f"data:audio/mpeg;base64,{encoded}"}
        except Exception as e:
            print("Zil sesi okunamadı:", e)
            return {"success": False, "error": str(e)}

    def get_schedule(self):
        json_path = self.get_schedule_path()
        if os.path.exists(json_path):
            try:
                with open(json_path, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception as e:
                print("JSON okuma hatası:", e)

        bundled_path = get_resource_path("program.json")
        if os.path.exists(bundled_path):
            try:
                with open(bundled_path, "r", encoding="utf-8") as f:
                    return json.load(f)
            except Exception as e:
                print("JSON okuma hatası:", e)
        return []

    def save_schedule(self, schedule):
        if not isinstance(schedule, list):
            return {"success": False, "error": "Geçersiz ders programı"}

        normalized = []
        for slot in schedule:
            if not isinstance(slot, dict):
                return {"success": False, "error": "Geçersiz saat kaydı"}

            name = str(slot.get("name", "")).strip()
            slot_type = slot.get("type")
            start = str(slot.get("start", "")).strip()
            end = str(slot.get("end", "")).strip()

            if not name:
                return {"success": False, "error": "Saat adı boş olamaz"}
            if slot_type not in ("lesson", "break"):
                return {"success": False, "error": "Saat türü geçersiz"}
            if not self.is_valid_time(start) or not self.is_valid_time(end):
                return {"success": False, "error": "Saat biçimi SS:DD olmalı"}

            normalized.append({
                "name": name,
                "type": slot_type,
                "start": start,
                "end": end
            })

        json_path = self.get_schedule_path()
        try:
            with open(json_path, "w", encoding="utf-8") as f:
                json.dump(normalized, f, ensure_ascii=False, indent=2)
            return {"success": True}
        except Exception as e:
            print("JSON kaydetme hatası:", e)
            return {"success": False, "error": str(e)}

    def is_valid_time(self, value):
        try:
            parts = value.split(":")
            if len(parts) != 2:
                return False
            hour = int(parts[0])
            minute = int(parts[1])
            return 0 <= hour <= 23 and 0 <= minute <= 59
        except (ValueError, AttributeError):
            return False

    def get_position(self):
        if webview.windows:
            w = webview.windows[0]
            return {"x": w.x, "y": w.y}
        return {"x": 0, "y": 0}

    def move_window(self, x, y):
        if webview.windows:
            webview.windows[0].move(int(x), int(y))

    def resize_window(self, width, height):
        if webview.windows:
            webview.windows[0].resize(int(width), int(height))

    def minimize_app(self):
        if webview.windows:
            webview.windows[0].minimize()

    def close_app(self):
        if webview.windows:
            webview.windows[0].destroy()

if __name__ == '__main__':
    api = WidgetAPI()
    api.prepare_external_files()
    html_path = get_resource_path("index.html")

    webview.create_window(
        title="Okul Zili Widget",
        url=html_path,
        width=410,
        height=106,
        x=1050,
        y=300,
        frameless=True,
        easy_drag=False,
        transparent=False,
        background_color='#0d0f16',
        on_top=True,
        resizable=True,
        js_api=api
    )
    webview.start()