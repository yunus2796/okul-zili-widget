import os
import sys
import json
import time
import ctypes
import mimetypes
from ctypes import wintypes
import base64
import shutil
import webbrowser
import urllib.request
import urllib.error
import webview

APP_VERSION = "1.1.0"
GITHUB_REPOSITORY = "yunus2796/okul-zili-widget"
BASE_WIDTH = 410
BASE_HEIGHT = 106
DEFAULT_SETTINGS = {
    "x": 1050,
    "y": 300,
    "width": BASE_WIDTH,
    "is_muted": False,
    "on_top": True,
    "opacity": 1.0,
    "volume": 1.0,
    "bell_path": "",
}


_USER32 = ctypes.WinDLL("user32", use_last_error=True)


def get_virtual_screen_bounds():
    """Çoklu monitör dahil ekran sınırlarını döndürür."""
    try:
        left = int(_USER32.GetSystemMetrics(76))    # SM_XVIRTUALSCREEN
        top = int(_USER32.GetSystemMetrics(77))     # SM_YVIRTUALSCREEN
        width = int(_USER32.GetSystemMetrics(78))   # SM_CXVIRTUALSCREEN
        height = int(_USER32.GetSystemMetrics(79))  # SM_CYVIRTUALSCREEN
        if width > 0 and height > 0:
            return left, top, left + width, top + height
    except Exception:
        pass
    return 0, 0, 1920, 1080

def get_resource_path(relative_path):
    """Uygulama içine gömülen dosyaların yolunu döndürür."""
    if hasattr(sys, '_MEIPASS'):
        return os.path.join(sys._MEIPASS, relative_path)
    return os.path.join(os.path.dirname(os.path.abspath(__file__)), relative_path)

class WidgetAPI:
    def __init__(self):
        self._tray_icon = None
        self._tray_hint_shown = False
        self._data_dir = None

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

    def _is_directory_writable(self, directory):
        try:
            os.makedirs(directory, exist_ok=True)
            probe = os.path.join(directory, ".okulzili_write_test")
            with open(probe, "w", encoding="utf-8") as f:
                f.write("ok")
            os.remove(probe)
            return True
        except OSError:
            return False

    def get_app_directory(self):
        if self._data_dir:
            return self._data_dir

        if hasattr(sys, '_MEIPASS'):
            exe_dir = os.path.dirname(sys.executable)
            lower_dir = exe_dir.lower()
            is_protected = ("\\windowsapps\\" in lower_dir) or ("\\program files" in lower_dir)
            if not is_protected and self._is_directory_writable(exe_dir):
                self._data_dir = exe_dir
            else:
                local_base = os.environ.get("LOCALAPPDATA") or os.path.expanduser("~")
                self._data_dir = os.path.join(local_base, "OkulZiliWidget")
                os.makedirs(self._data_dir, exist_ok=True)
        else:
            self._data_dir = os.path.dirname(os.path.abspath(__file__))

        return self._data_dir

    def get_schedule_path(self):
        return os.path.join(self.get_app_directory(), "program.json")

    def get_settings_path(self):
        return os.path.join(self.get_app_directory(), "settings.json")

    def clamp_settings(self, raw_settings):
        settings = dict(DEFAULT_SETTINGS)
        if isinstance(raw_settings, dict):
            settings.update(raw_settings)

        try:
            width = int(round(float(settings.get("width", BASE_WIDTH))))
        except (TypeError, ValueError):
            width = BASE_WIDTH
        width = max(250, min(1920, width))

        min_x, min_y, max_x, max_y = get_virtual_screen_bounds()
        approx_height = max(65, round(BASE_HEIGHT * (width / BASE_WIDTH)))

        try:
            x = int(round(float(settings.get("x", DEFAULT_SETTINGS["x"]))))
        except (TypeError, ValueError):
            x = DEFAULT_SETTINGS["x"]
        try:
            y = int(round(float(settings.get("y", DEFAULT_SETTINGS["y"]))))
        except (TypeError, ValueError):
            y = DEFAULT_SETTINGS["y"]

        max_allowed_x = max(min_x, max_x - min(width, 250))
        max_allowed_y = max(min_y, max_y - max(approx_height, 80))
        x = max(min_x, min(x, max_allowed_x))
        y = max(min_y, min(y, max_allowed_y))

        try:
            opacity = float(settings.get("opacity", DEFAULT_SETTINGS["opacity"]))
        except (TypeError, ValueError):
            opacity = DEFAULT_SETTINGS["opacity"]
        opacity = round(max(0.35, min(1.0, opacity)), 2)

        try:
            volume = float(settings.get("volume", DEFAULT_SETTINGS["volume"]))
        except (TypeError, ValueError):
            volume = DEFAULT_SETTINGS["volume"]
        volume = round(max(0.0, min(1.0, volume)), 2)

        bell_path = str(settings.get("bell_path", "") or "").strip()

        return {
            "x": x,
            "y": y,
            "width": width,
            "is_muted": bool(settings.get("is_muted", False)),
            "on_top": bool(settings.get("on_top", True)),
            "opacity": opacity,
            "volume": volume,
            "bell_path": bell_path,
        }

    def get_settings(self):
        settings_path = self.get_settings_path()
        if os.path.exists(settings_path):
            try:
                with open(settings_path, "r", encoding="utf-8") as f:
                    data = json.load(f)
                return self.clamp_settings(data)
            except Exception as e:
                print("Ayarlar okunamadı:", e)
        return self.clamp_settings(DEFAULT_SETTINGS)

    def save_settings(self, updates):
        if not isinstance(updates, dict):
            return {"success": False, "error": "Geçersiz ayar verisi"}

        current = self.get_settings()
        allowed_keys = ("x", "y", "width", "is_muted", "on_top", "opacity", "volume", "bell_path")
        for key in allowed_keys:
            if key in updates:
                current[key] = updates[key]

        clamped = self.clamp_settings(current)
        settings_path = self.get_settings_path()
        try:
            with open(settings_path, "w", encoding="utf-8") as f:
                json.dump(clamped, f, ensure_ascii=False, indent=2)
            return {"success": True, "settings": clamped}
        except Exception as e:
            print("Ayarlar kaydedilemedi:", e)
            return {"success": False, "error": str(e)}

    def get_bell_path(self):
        return os.path.join(self.get_app_directory(), "zil.mp3")

    def get_timer_end_path(self):
        return os.path.join(self.get_app_directory(), "timeup.mp3")

    def prepare_external_files(self):
        app_dir = self.get_app_directory()
        os.makedirs(app_dir, exist_ok=True)

        bundled_files = ("program.json", "zil.mp3", "timeup.mp3")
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
        settings = self.get_settings()
        custom_path = settings.get("bell_path", "")
        is_custom = False

        if custom_path and os.path.isfile(custom_path):
            bell_path = custom_path
            is_custom = True
        else:
            bell_path = self.get_bell_path()
            bundled_path = get_resource_path("zil.mp3")
            if not os.path.exists(bell_path) and os.path.exists(bundled_path):
                bell_path = bundled_path

        mime_type = mimetypes.guess_type(bell_path)[0] or "audio/mpeg"
        try:
            with open(bell_path, "rb") as f:
                encoded = base64.b64encode(f.read()).decode("ascii")
            return {
                "success": True,
                "data": f"data:{mime_type};base64,{encoded}",
                "filename": os.path.basename(bell_path),
                "is_custom": is_custom,
            }
        except Exception as e:
            print("Zil sesi okunamadı:", e)
            return {"success": False, "error": str(e)}

    def choose_bell_file(self):
        if not webview.windows:
            return {"success": False, "error": "Pencere hazır değil"}

        dialog_type = getattr(getattr(webview, "FileDialog", None), "OPEN", webview.OPEN_DIALOG)
        try:
            selection = webview.windows[0].create_file_dialog(
                dialog_type,
                allow_multiple=False,
                file_types=(
                    "Ses Dosyaları (*.mp3;*.wav;*.ogg;*.m4a)",
                    "Tüm Dosyalar (*.*)",
                ),
            )
        except Exception as e:
            return {"success": False, "error": str(e)}

        if not selection:
            return {"success": True, "cancelled": True}

        chosen = selection[0] if isinstance(selection, (list, tuple)) else str(selection)
        if not chosen or not os.path.isfile(chosen):
            return {"success": False, "error": "Seçilen dosya bulunamadı"}

        self.save_settings({"bell_path": chosen})
        result = self.get_bell_audio()
        result["cancelled"] = False
        return result

    def reset_bell_file(self):
        self.save_settings({"bell_path": ""})
        return self.get_bell_audio()

    def get_timer_end_audio(self):
        audio_path = self.get_timer_end_path()
        bundled_path = get_resource_path("timeup.mp3")
        if not os.path.exists(audio_path) and os.path.exists(bundled_path):
            audio_path = bundled_path

        try:
            with open(audio_path, "rb") as f:
                encoded = base64.b64encode(f.read()).decode("ascii")
            return {"success": True, "data": f"data:audio/mpeg;base64,{encoded}"}
        except Exception as e:
            print("Sayaç bitiş sesi okunamadı:", e)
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
            if end <= start:
                return {"success": False, "error": "Bitiş saati başlangıç saatinden sonra olmalıdır"}

            normalized.append({
                "name": name,
                "type": slot_type,
                "start": start,
                "end": end
            })

        normalized.sort(key=lambda item: (item["start"], item["end"]))

        json_path = self.get_schedule_path()
        try:
            with open(json_path, "w", encoding="utf-8") as f:
                json.dump(normalized, f, ensure_ascii=False, indent=2)
            return {"success": True, "schedule": normalized}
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

    def _get_winforms_instance(self):
        if not webview.windows:
            return None
        try:
            from webview.platforms import winforms
            return winforms.BrowserView.instances.get(webview.windows[0].uid)
        except Exception:
            return None

    def _run_on_ui_thread(self, callback):
        instance = self._get_winforms_instance()
        if instance is None:
            return False
        try:
            from System import Action
            if instance.InvokeRequired:
                instance.Invoke(Action(callback))
            else:
                callback()
            return True
        except Exception as e:
            print("UI thread çağrısı başarısız:", e)
            return False

    def setup_tray(self):
        """Sağ alt sistem tepsisi (System Tray) simgesini oluşturur."""
        for _ in range(40):
            if self._get_winforms_instance() is not None:
                break
            time.sleep(0.1)

        def _create():
            try:
                import clr
                clr.AddReference("System.Windows.Forms")
                clr.AddReference("System.Drawing")
                from System.Windows.Forms import (
                    NotifyIcon,
                    ContextMenuStrip,
                    ToolStripMenuItem,
                    ToolStripSeparator,
                    MouseButtons,
                    FormWindowState,
                )
                from System.Drawing import Icon, SystemIcons

                instance = self._get_winforms_instance()
                if instance is None or self._tray_icon is not None:
                    return

                icon_path = get_resource_path("icon.ico")
                app_icon = Icon(icon_path) if os.path.exists(icon_path) else SystemIcons.Application
                try:
                    instance.Icon = app_icon
                except Exception:
                    pass

                tray = NotifyIcon()
                tray.Icon = app_icon
                tray.Text = "Okul Zili Widget"
                tray.Visible = True

                def show_window(_s=None, _e=None):
                    try:
                        instance.Show()
                        instance.WindowState = FormWindowState.Normal
                        instance.Activate()
                    except Exception as ex:
                        print("Pencere gösterilemedi:", ex)

                def toggle_visibility(_s=None, _e=None):
                    try:
                        if instance.Visible:
                            instance.Hide()
                        else:
                            show_window()
                    except Exception as ex:
                        print("Görünürlük değiştirilemedi:", ex)

                def ring_bell(_s=None, _e=None):
                    if webview.windows:
                        try:
                            webview.windows[0].evaluate_js("toggleManualBellSound()")
                        except Exception as ex:
                            print("Zil tetiklenemedi:", ex)

                def exit_app(_s=None, _e=None):
                    self.dispose_tray()
                    if webview.windows:
                        try:
                            webview.windows[0].destroy()
                        except Exception:
                            pass

                def on_mouse_click(_sender, args):
                    if args.Button == MouseButtons.Left:
                        toggle_visibility()

                menu = ContextMenuStrip()
                item_toggle = ToolStripMenuItem("Göster / Gizle")
                item_toggle.Click += toggle_visibility
                item_ring = ToolStripMenuItem("Zili Çal / Durdur")
                item_ring.Click += ring_bell
                item_exit = ToolStripMenuItem("Çıkış")
                item_exit.Click += exit_app

                menu.Items.Add(item_toggle)
                menu.Items.Add(item_ring)
                menu.Items.Add(ToolStripSeparator())
                menu.Items.Add(item_exit)

                tray.ContextMenuStrip = menu
                tray.MouseClick += on_mouse_click
                self._tray_icon = tray
            except Exception as e:
                print("Sistem tepsisi oluşturulamadı:", e)

        self._run_on_ui_thread(_create)

    def dispose_tray(self):
        if self._tray_icon is None:
            return

        def _dispose():
            if self._tray_icon is not None:
                try:
                    self._tray_icon.Visible = False
                    self._tray_icon.Dispose()
                except Exception:
                    pass
                self._tray_icon = None

        if not self._run_on_ui_thread(_dispose):
            _dispose()

    def minimize_app(self):
        """Sistem tepsisine küçültür (arka planda zil çalmaya devam eder)."""
        if self._tray_icon is not None:
            def _hide():
                instance = self._get_winforms_instance()
                if instance is not None:
                    instance.Hide()
                    if not self._tray_hint_shown:
                        self._tray_hint_shown = True
                        try:
                            self._tray_icon.BalloonTipTitle = "Okul Zili Widget"
                            self._tray_icon.BalloonTipText = "Arka planda çalışıyor. Açmak için tepsi simgesine tıklayın."
                            self._tray_icon.ShowBalloonTip(2500)
                        except Exception:
                            pass
            if self._run_on_ui_thread(_hide):
                return {"success": True, "tray": True}

        if webview.windows:
            webview.windows[0].minimize()
        return {"success": True, "tray": False}

    def set_on_top(self, enabled):
        flag = bool(enabled)
        hwnd = self._get_window_hwnd()
        if hwnd:
            try:
                _USER32.SetWindowPos.argtypes = [
                    wintypes.HWND,
                    wintypes.HWND,
                    ctypes.c_int,
                    ctypes.c_int,
                    ctypes.c_int,
                    ctypes.c_int,
                    ctypes.c_uint,
                ]
                _USER32.SetWindowPos.restype = wintypes.BOOL
                HWND_TOPMOST = ctypes.c_void_p(-1)
                HWND_NOTOPMOST = ctypes.c_void_p(-2)
                SWP_NOSIZE = 0x0001
                SWP_NOMOVE = 0x0002
                SWP_NOACTIVATE = 0x0010
                _USER32.SetWindowPos(
                    hwnd,
                    HWND_TOPMOST if flag else HWND_NOTOPMOST,
                    0,
                    0,
                    0,
                    0,
                    SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE,
                )
            except Exception as e:
                print("Her zaman üstte ayarlanamadı:", e)
                return {"success": False, "error": str(e)}
        self.save_settings({"on_top": flag})
        return {"success": True, "on_top": flag}

    def _get_window_hwnd(self):
        if not webview.windows:
            return None
        w = webview.windows[0]
        try:
            _USER32.FindWindowW.argtypes = [wintypes.LPCWSTR, wintypes.LPCWSTR]
            _USER32.FindWindowW.restype = wintypes.HWND
            hwnd = _USER32.FindWindowW(None, w.title)
            if hwnd:
                return int(hwnd)
        except Exception:
            pass
        return None

    def set_opacity(self, opacity, persist=True):
        try:
            clamped = round(max(0.35, min(1.0, float(opacity))), 2)
        except (TypeError, ValueError):
            return {"success": False, "error": "Geçersiz opaklık değeri"}

        hwnd = self._get_window_hwnd()
        if hwnd:
            try:
                GWL_EXSTYLE = -20
                WS_EX_LAYERED = 0x00080000
                LWA_ALPHA = 0x00000002
                style = _USER32.GetWindowLongW(hwnd, GWL_EXSTYLE)
                if not (style & WS_EX_LAYERED):
                    _USER32.SetWindowLongW(hwnd, GWL_EXSTYLE, style | WS_EX_LAYERED)
                alpha = max(89, min(255, int(round(clamped * 255))))
                _USER32.SetLayeredWindowAttributes(hwnd, 0, alpha, LWA_ALPHA)
            except Exception as e:
                print("Opaklık uygulanamadı:", e)

        if persist:
            self.save_settings({"opacity": clamped})
        return {"success": True, "opacity": clamped}

    def close_app(self):
        self.dispose_tray()
        if webview.windows:
            webview.windows[0].destroy()

if __name__ == '__main__':
    api = WidgetAPI()
    api.prepare_external_files()
    initial_settings = api.get_settings()
    initial_width = initial_settings["width"]
    initial_height = max(65, round(BASE_HEIGHT * (initial_width / BASE_WIDTH)))
    html_path = get_resource_path("index.html")

    window = webview.create_window(
        title="Okul Zili Widget",
        url=html_path,
        width=initial_width,
        height=initial_height,
        x=initial_settings["x"],
        y=initial_settings["y"],
        frameless=True,
        easy_drag=False,
        transparent=False,
        background_color='#0d0f16',
        on_top=initial_settings["on_top"],
        resizable=True,
        js_api=api
    )
    window.events.closing += lambda: api.dispose_tray()
    webview.start(func=api.setup_tray)