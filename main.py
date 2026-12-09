import os
import sys
import json
import time
import glob
import ctypes
import mimetypes
import threading
from datetime import datetime
from ctypes import wintypes
import base64
import shutil
import webview

APP_VERSION = "1.2.0"
APP_TITLE = "Okul Zili Widget"
APP_MUTEX_NAME = "OkulZiliWidget_SingleInstance_Mutex"
BASE_WIDTH = 410
BASE_HEIGHT = 106
MAX_BELL_FILE_BYTES = 10 * 1024 * 1024  # 10 MB
AUDIO_MIME_MAP = {
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".ogg": "audio/ogg",
    ".m4a": "audio/mp4",
}
SOUND_SLOTS = ("lesson", "break", "timer")
DEFAULT_SOUND_FILES = {
    "lesson": "custom_lesson_bell.mp3",
    "break": "custom_break_bell.mp3",
    "timer": "custom_timer_bell.mp3",
}
DEFAULT_SETTINGS = {
    "x": 1050,
    "y": 300,
    "width": BASE_WIDTH,
    "is_muted": False,
    "on_top": True,
    "opacity": 1.0,
    "volume": 1.0,
    "active_days": [1, 2, 3, 4, 5, 6, 7],
    "event_minute_chime": True,
    "lesson_bell_path": "",
    "lesson_bell_name": "",
    "break_bell_path": "",
    "break_bell_name": "",
    "timer_bell_path": "",
    "timer_bell_name": "",
}


_USER32 = ctypes.WinDLL("user32", use_last_error=True)
_KERNEL32 = ctypes.WinDLL("kernel32", use_last_error=True)

_KERNEL32.CreateMutexW.argtypes = [wintypes.LPVOID, wintypes.BOOL, wintypes.LPCWSTR]
_KERNEL32.CreateMutexW.restype = wintypes.HANDLE
_KERNEL32.CloseHandle.argtypes = [wintypes.HANDLE]
_KERNEL32.CloseHandle.restype = wintypes.BOOL
_USER32.FindWindowW.argtypes = [wintypes.LPCWSTR, wintypes.LPCWSTR]
_USER32.FindWindowW.restype = wintypes.HWND
_USER32.ShowWindow.argtypes = [wintypes.HWND, ctypes.c_int]
_USER32.ShowWindow.restype = wintypes.BOOL
_USER32.SetForegroundWindow.argtypes = [wintypes.HWND]
_USER32.SetForegroundWindow.restype = wintypes.BOOL


def acquire_single_instance_mutex():
    """Tek örnek kilidi alır; uygulama zaten açıksa mevcut pencereyi öne getirip None döndürür."""
    mutex = _KERNEL32.CreateMutexW(None, True, APP_MUTEX_NAME)
    last_err = ctypes.get_last_error()
    if last_err == 183:  # ERROR_ALREADY_EXISTS
        if mutex:
            _KERNEL32.CloseHandle(mutex)
        try:
            hwnd = _USER32.FindWindowW(None, APP_TITLE)
            if hwnd:
                _USER32.ShowWindow(hwnd, 5)  # SW_SHOW (tepside gizliyse görünür yap)
                _USER32.ShowWindow(hwnd, 9)  # SW_RESTORE
                _USER32.SetForegroundWindow(hwnd)
        except Exception:
            pass
        return None
    return mutex


def _atomic_write_json(path, data):
    """Elektrik kesintisinde dosya bozulmasını önlemek için atomik JSON yazımı yapar."""
    directory = os.path.dirname(os.path.abspath(path))
    os.makedirs(directory, exist_ok=True)
    tmp_path = f"{path}.tmp"
    with open(tmp_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.flush()
        os.fsync(f.fileno())
    os.replace(tmp_path, path)


def _time_to_seconds(time_str):
    h, m = map(int, time_str.split(":"))
    return h * 3600 + m * 60


def _compute_slot_info(schedule, now=None):
    if now is None:
        now = datetime.now()
    current_seconds = now.hour * 3600 + now.minute * 60 + now.second
    for slot in schedule:
        try:
            start_sec = _time_to_seconds(slot["start"])
            end_sec = _time_to_seconds(slot["end"])
        except Exception:
            continue
        if start_sec <= current_seconds < end_sec:
            remaining = end_sec - current_seconds
            return f"{slot['name']}_{slot['start']}", slot.get("type", "lesson"), slot["name"], remaining
    return "DERS_DISI", "break", None, 0


def _compute_slot_state(schedule, now=None):
    key, slot_type, _, _ = _compute_slot_info(schedule, now)
    return key, slot_type


def _compute_slot_key(schedule, now=None):
    key, _, _, _ = _compute_slot_info(schedule, now)
    return key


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
        self._last_tray_text = ""
        self._data_dir = None
        self._schedule_lock = threading.Lock()
        self._cached_schedule = []
        self._watcher_stop_event = threading.Event()
        self._watcher_thread = None
        self._watcher_last_slot_key = None

    def get_app_version(self):
        return APP_VERSION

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

    def get_profiles_path(self):
        return os.path.join(self.get_app_directory(), "profiles.json")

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

        raw_days = settings.get("active_days", DEFAULT_SETTINGS["active_days"])
        if isinstance(raw_days, list):
            active_days = sorted({int(d) for d in raw_days if isinstance(d, (int, float)) and 1 <= int(d) <= 7})
        else:
            active_days = list(DEFAULT_SETTINGS["active_days"])

        # Eski bell_path ayarını geriye dönük uyumlu olarak lesson_bell_path'e taşı
        legacy_bell_path = str(settings.get("bell_path", "") or "").strip()
        legacy_bell_name = str(settings.get("bell_display_name", "") or "").strip()
        lesson_bell_path = str(settings.get("lesson_bell_path", "") or "").strip() or legacy_bell_path
        lesson_bell_name = str(settings.get("lesson_bell_name", "") or "").strip() or (legacy_bell_name if not settings.get("lesson_bell_path") else "")

        return {
            "x": x,
            "y": y,
            "width": width,
            "is_muted": bool(settings.get("is_muted", False)),
            "on_top": bool(settings.get("on_top", True)),
            "opacity": opacity,
            "volume": volume,
            "active_days": active_days,
            "event_minute_chime": bool(settings.get("event_minute_chime", True)),
            "lesson_bell_path": lesson_bell_path,
            "lesson_bell_name": lesson_bell_name,
            "break_bell_path": str(settings.get("break_bell_path", "") or "").strip(),
            "break_bell_name": str(settings.get("break_bell_name", "") or "").strip(),
            "timer_bell_path": str(settings.get("timer_bell_path", "") or "").strip(),
            "timer_bell_name": str(settings.get("timer_bell_name", "") or "").strip(),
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
        allowed_keys = (
            "x",
            "y",
            "width",
            "is_muted",
            "on_top",
            "opacity",
            "volume",
            "active_days",
            "event_minute_chime",
            "lesson_bell_path",
            "lesson_bell_name",
            "break_bell_path",
            "break_bell_name",
            "timer_bell_path",
            "timer_bell_name",
        )
        for key in allowed_keys:
            if key in updates:
                current[key] = updates[key]

        clamped = self.clamp_settings(current)
        settings_path = self.get_settings_path()
        try:
            _atomic_write_json(settings_path, clamped)
            return {"success": True, "settings": clamped}
        except Exception as e:
            print("Ayarlar kaydedilemedi:", e)
            return {"success": False, "error": str(e)}

    def get_bell_path(self):
        return os.path.join(self.get_app_directory(), DEFAULT_SOUND_FILES["lesson"])

    def get_timer_end_path(self):
        return os.path.join(self.get_app_directory(), DEFAULT_SOUND_FILES["timer"])

    def prepare_external_files(self):
        app_dir = self.get_app_directory()
        os.makedirs(app_dir, exist_ok=True)

        bundled_files = ("program.json",) + tuple(DEFAULT_SOUND_FILES.values())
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

    def _guess_audio_mime(self, path):
        ext = os.path.splitext(path)[1].lower()
        if ext in AUDIO_MIME_MAP:
            return AUDIO_MIME_MAP[ext]
        return mimetypes.guess_type(path)[0] or "audio/mpeg"

    def _cleanup_old_custom_bells(self, slot):
        pattern = os.path.join(self.get_app_directory(), f"user_{slot}_bell.*")
        for old_file in glob.glob(pattern):
            try:
                os.remove(old_file)
            except OSError:
                pass

    def _get_default_sound_path(self, slot):
        default_name = DEFAULT_SOUND_FILES[slot]
        external_path = os.path.join(self.get_app_directory(), default_name)
        bundled_path = get_resource_path(default_name)
        if os.path.exists(external_path):
            return external_path
        return bundled_path

    def get_sound_audio(self, slot):
        if slot not in SOUND_SLOTS:
            return {"success": False, "error": "Geçersiz ses türü"}

        settings = self.get_settings()
        custom_path = settings.get(f"{slot}_bell_path", "")
        display_name = settings.get(f"{slot}_bell_name", "")
        is_custom = False

        if custom_path and os.path.isfile(custom_path):
            sound_path = custom_path
            is_custom = True
        else:
            sound_path = self._get_default_sound_path(slot)

        try:
            if os.path.getsize(sound_path) > MAX_BELL_FILE_BYTES:
                return {"success": False, "error": "Ses dosyası 10 MB sınırını aşıyor"}
            mime_type = self._guess_audio_mime(sound_path)
            with open(sound_path, "rb") as f:
                encoded = base64.b64encode(f.read()).decode("ascii")
            return {
                "success": True,
                "slot": slot,
                "data": f"data:{mime_type};base64,{encoded}",
                "filename": display_name if (is_custom and display_name) else os.path.basename(sound_path),
                "is_custom": is_custom,
            }
        except Exception as e:
            print(f"{slot} sesi okunamadı:", e)
            return {"success": False, "slot": slot, "error": str(e)}

    def get_all_audio(self):
        return {slot: self.get_sound_audio(slot) for slot in SOUND_SLOTS}

    def get_bell_audio(self):
        return self.get_sound_audio("lesson")

    def get_timer_end_audio(self):
        return self.get_sound_audio("timer")

    def choose_sound_file(self, slot):
        if slot not in SOUND_SLOTS:
            return {"success": False, "error": "Geçersiz ses türü"}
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

        try:
            file_size = os.path.getsize(chosen)
        except OSError as e:
            return {"success": False, "error": str(e)}

        if file_size > MAX_BELL_FILE_BYTES:
            return {"success": False, "error": "Ses dosyası en fazla 10 MB olabilir"}

        ext = os.path.splitext(chosen)[1].lower()
        if ext not in AUDIO_MIME_MAP:
            return {"success": False, "error": "Desteklenen biçimler: .mp3, .wav, .ogg, .m4a"}

        dest_path = os.path.join(self.get_app_directory(), f"user_{slot}_bell{ext}")
        try:
            self._cleanup_old_custom_bells(slot)
            if os.path.abspath(chosen) != os.path.abspath(dest_path):
                shutil.copy2(chosen, dest_path)
        except Exception as e:
            return {"success": False, "error": f"Ses dosyası kopyalanamadı: {e}"}

        self.save_settings({
            f"{slot}_bell_path": dest_path,
            f"{slot}_bell_name": os.path.basename(chosen),
        })
        result = self.get_sound_audio(slot)
        result["cancelled"] = False
        return result

    def reset_sound_file(self, slot):
        if slot not in SOUND_SLOTS:
            return {"success": False, "error": "Geçersiz ses türü"}
        self._cleanup_old_custom_bells(slot)
        self.save_settings({
            f"{slot}_bell_path": "",
            f"{slot}_bell_name": "",
        })
        return self.get_sound_audio(slot)

    def _read_raw_schedule_file(self):
        json_path = self.get_schedule_path()
        if os.path.exists(json_path):
            try:
                with open(json_path, "r", encoding="utf-8") as f:
                    data = json.load(f)
                if isinstance(data, list):
                    return data
            except Exception as e:
                print("JSON okuma hatası:", e)

        bundled_path = get_resource_path("program.json")
        if os.path.exists(bundled_path):
            try:
                with open(bundled_path, "r", encoding="utf-8") as f:
                    data = json.load(f)
                if isinstance(data, list):
                    return data
            except Exception as e:
                print("JSON okuma hatası:", e)
        return []

    def _load_profiles_store(self):
        profiles_path = self.get_profiles_path()
        if os.path.exists(profiles_path):
            try:
                with open(profiles_path, "r", encoding="utf-8") as f:
                    data = json.load(f)
                if (
                    isinstance(data, dict)
                    and isinstance(data.get("profiles"), dict)
                    and len(data["profiles"]) > 0
                ):
                    active = str(data.get("active", "")).strip()
                    if active not in data["profiles"]:
                        active = next(iter(data["profiles"].keys()))
                    return {"active": active, "profiles": data["profiles"]}
            except Exception as e:
                print("Profiller okunamadı:", e)

        initial_slots = self._read_raw_schedule_file()
        store = {"active": "Varsayılan", "profiles": {"Varsayılan": initial_slots}}
        try:
            _atomic_write_json(profiles_path, store)
        except Exception:
            pass
        return store

    def _save_profiles_store(self, store):
        _atomic_write_json(self.get_profiles_path(), store)
        active_slots = store["profiles"].get(store["active"], [])
        _atomic_write_json(self.get_schedule_path(), active_slots)
        with self._schedule_lock:
            self._cached_schedule = list(active_slots)
            self._watcher_last_slot_key = _compute_slot_key(self._cached_schedule)

    def get_profiles(self):
        store = self._load_profiles_store()
        return {
            "active": store["active"],
            "names": list(store["profiles"].keys()),
        }

    def switch_profile(self, name):
        target = str(name or "").strip()
        store = self._load_profiles_store()
        if target not in store["profiles"]:
            return {"success": False, "error": "Profil bulunamadı"}

        store["active"] = target
        try:
            self._save_profiles_store(store)
            return {
                "success": True,
                "active": target,
                "names": list(store["profiles"].keys()),
                "schedule": store["profiles"][target],
            }
        except Exception as e:
            return {"success": False, "error": str(e)}

    def create_profile(self, name, copy_current=True):
        clean_name = str(name or "").strip()
        if not clean_name:
            return {"success": False, "error": "Profil adı boş olamaz"}
        if len(clean_name) > 32:
            return {"success": False, "error": "Profil adı en fazla 32 karakter olabilir"}

        store = self._load_profiles_store()
        if clean_name in store["profiles"]:
            return {"success": False, "error": "Bu adda bir profil zaten var"}

        base_slots = list(store["profiles"].get(store["active"], [])) if copy_current else []
        store["profiles"][clean_name] = base_slots
        store["active"] = clean_name
        try:
            self._save_profiles_store(store)
            return {
                "success": True,
                "active": clean_name,
                "names": list(store["profiles"].keys()),
                "schedule": base_slots,
            }
        except Exception as e:
            return {"success": False, "error": str(e)}

    def delete_profile(self, name):
        target = str(name or "").strip()
        store = self._load_profiles_store()
        if target not in store["profiles"]:
            return {"success": False, "error": "Profil bulunamadı"}
        if len(store["profiles"]) <= 1:
            return {"success": False, "error": "En az bir profil kalmalıdır"}

        del store["profiles"][target]
        if store["active"] == target:
            store["active"] = next(iter(store["profiles"].keys()))

        try:
            self._save_profiles_store(store)
            return {
                "success": True,
                "active": store["active"],
                "names": list(store["profiles"].keys()),
                "schedule": store["profiles"][store["active"]],
            }
        except Exception as e:
            return {"success": False, "error": str(e)}

    def export_schedule_json(self):
        if not webview.windows:
            return {"success": False, "error": "Pencere hazır değil"}

        store = self._load_profiles_store()
        active_name = store["active"]
        slots = store["profiles"].get(active_name, [])
        safe_filename = "".join(c if c.isalnum() or c in ("-", "_") else "_" for c in active_name).strip("_") or "program"

        dialog_type = getattr(getattr(webview, "FileDialog", None), "SAVE", webview.SAVE_DIALOG)
        try:
            selection = webview.windows[0].create_file_dialog(
                dialog_type,
                save_filename=f"okul_zili_{safe_filename}.json",
                file_types=("JSON Dosyaları (*.json)", "Tüm Dosyalar (*.*)"),
            )
        except Exception as e:
            return {"success": False, "error": str(e)}

        if not selection:
            return {"success": True, "cancelled": True}

        target_path = selection[0] if isinstance(selection, (list, tuple)) else str(selection)
        if not target_path:
            return {"success": True, "cancelled": True}
        if not target_path.lower().endswith(".json"):
            target_path += ".json"

        try:
            _atomic_write_json(target_path, slots)
            return {"success": True, "cancelled": False, "path": target_path, "filename": os.path.basename(target_path)}
        except Exception as e:
            return {"success": False, "error": str(e)}

    def import_schedule_json(self):
        if not webview.windows:
            return {"success": False, "error": "Pencere hazır değil"}

        dialog_type = getattr(getattr(webview, "FileDialog", None), "OPEN", webview.OPEN_DIALOG)
        try:
            selection = webview.windows[0].create_file_dialog(
                dialog_type,
                allow_multiple=False,
                file_types=("JSON Dosyaları (*.json)", "Tüm Dosyalar (*.*)"),
            )
        except Exception as e:
            return {"success": False, "error": str(e)}

        if not selection:
            return {"success": True, "cancelled": True}

        chosen = selection[0] if isinstance(selection, (list, tuple)) else str(selection)
        if not chosen or not os.path.isfile(chosen):
            return {"success": False, "error": "Seçilen dosya bulunamadı"}

        try:
            with open(chosen, "r", encoding="utf-8") as f:
                data = json.load(f)
        except Exception as e:
            return {"success": False, "error": f"JSON okunamadı: {e}"}

        res = self.save_schedule(data)
        if not res.get("success"):
            return res
        res["cancelled"] = False
        res["filename"] = os.path.basename(chosen)
        return res

    def get_schedule(self):
        store = self._load_profiles_store()
        loaded = store["profiles"].get(store["active"], [])
        if isinstance(loaded, list):
            with self._schedule_lock:
                self._cached_schedule = list(loaded)
                if self._watcher_last_slot_key is None:
                    self._watcher_last_slot_key = _compute_slot_key(self._cached_schedule)
            return loaded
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

        for i in range(len(normalized) - 1):
            prev_slot = normalized[i]
            next_slot = normalized[i + 1]
            if prev_slot["end"] > next_slot["start"]:
                return {
                    "success": False,
                    "error": (
                        f"Saat çakışması: '{prev_slot['name']}' ({prev_slot['start']}-{prev_slot['end']}) "
                        f"ile '{next_slot['name']}' ({next_slot['start']}-{next_slot['end']}) çakışıyor"
                    ),
                }

        try:
            store = self._load_profiles_store()
            store["profiles"][store["active"]] = normalized
            self._save_profiles_store(store)
            return {"success": True, "schedule": normalized, "active_profile": store["active"]}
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
                    def _invoke():
                        if webview.windows:
                            try:
                                webview.windows[0].evaluate_js("toggleManualBellSound()")
                            except Exception as ex:
                                print("Zil tetiklenemedi:", ex)
                    threading.Thread(target=_invoke, daemon=True).start()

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

    def start_background_services(self):
        """Sistem tepsisini ve arka plan ders saati izleyiciyi başlatır."""
        self.setup_tray()
        self._start_schedule_watcher()

    def _start_schedule_watcher(self):
        if self._watcher_thread and self._watcher_thread.is_alive():
            return
        self._watcher_stop_event.clear()
        self._watcher_thread = threading.Thread(
            target=self._schedule_watcher_loop,
            name="OkulZiliScheduleWatcher",
            daemon=True,
        )
        self._watcher_thread.start()

    def _stop_schedule_watcher(self):
        self._watcher_stop_event.set()

    def _update_tray_tooltip(self, text):
        if self._tray_icon is None:
            return
        safe_text = str(text or APP_TITLE)[:63]
        if safe_text == self._last_tray_text:
            return
        self._last_tray_text = safe_text

        def _set():
            if self._tray_icon is not None:
                try:
                    self._tray_icon.Text = safe_text
                except Exception:
                    pass

        self._run_on_ui_thread(_set)

    def _schedule_watcher_loop(self):
        """Pencere tepsiye gizlendiğinde WebView2 yavaşlatmasından etkilenmeden geçişleri izler ve tepsi ipucunu günceller."""
        while not self._watcher_stop_event.wait(1.0):
            with self._schedule_lock:
                schedule_snapshot = list(self._cached_schedule)

            now = datetime.now()
            settings = self.get_settings()
            active_days = settings.get("active_days", [1, 2, 3, 4, 5, 6, 7])
            is_today_active = now.isoweekday() in active_days

            if not schedule_snapshot:
                self._update_tray_tooltip(f"{APP_TITLE} — Program boş")
                continue

            curr_key, curr_type, slot_name, remaining_sec = _compute_slot_info(schedule_snapshot, now)

            if not is_today_active:
                self._update_tray_tooltip("Okul Zili — Bugün zil kapalı")
                with self._schedule_lock:
                    self._watcher_last_slot_key = curr_key
                continue

            if slot_name:
                mins_left = max(1, (remaining_sec + 59) // 60)
                self._update_tray_tooltip(f"Okul Zili — {slot_name} ({mins_left} dk)")
            else:
                self._update_tray_tooltip("Okul Zili — Beklemede")

            with self._schedule_lock:
                prev_key = self._watcher_last_slot_key
                self._watcher_last_slot_key = curr_key

            if prev_key is not None and curr_key != prev_key and webview.windows:
                transition_id = f"{now.strftime('%Y-%m-%d')}_{prev_key}_to_{curr_key}"
                bell_slot = "lesson" if curr_type == "lesson" else "break"
                try:
                    webview.windows[0].evaluate_js(
                        f"window.onBackendSlotTransition && window.onBackendSlotTransition({json.dumps(transition_id)}, {json.dumps(bell_slot)})"
                    )
                except Exception:
                    pass

    def set_on_top(self, enabled):
        flag = bool(enabled)
        error_holder = [None]

        def _apply():
            instance = self._get_winforms_instance()
            if instance is not None:
                try:
                    instance.TopMost = flag
                except Exception as ex:
                    error_holder[0] = str(ex)

        self._run_on_ui_thread(_apply)
        if error_holder[0]:
            print("Her zaman üstte ayarlanamadı:", error_holder[0])
            return {"success": False, "error": error_holder[0]}

        self.save_settings({"on_top": flag})
        return {"success": True, "on_top": flag}

    def set_opacity(self, opacity, persist=True):
        try:
            clamped = round(max(0.35, min(1.0, float(opacity))), 2)
        except (TypeError, ValueError):
            return {"success": False, "error": "Geçersiz opaklık değeri"}

        def _apply():
            instance = self._get_winforms_instance()
            if instance is not None:
                try:
                    instance.Opacity = float(clamped)
                except Exception as ex:
                    print("Opaklık uygulanamadı:", ex)

        self._run_on_ui_thread(_apply)

        if persist:
            self.save_settings({"opacity": clamped})
        return {"success": True, "opacity": clamped}

    def close_app(self):
        self._stop_schedule_watcher()
        self.dispose_tray()
        if webview.windows:
            webview.windows[0].destroy()

if __name__ == '__main__':
    mutex_handle = acquire_single_instance_mutex()
    if mutex_handle is None:
        sys.exit(0)

    try:
        api = WidgetAPI()
        api.prepare_external_files()
        initial_settings = api.get_settings()
        initial_width = initial_settings["width"]
        initial_height = max(65, round(BASE_HEIGHT * (initial_width / BASE_WIDTH)))
        html_path = get_resource_path("index.html")

        window = webview.create_window(
            title=APP_TITLE,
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

        def _on_closing():
            api._stop_schedule_watcher()
            api.dispose_tray()

        window.events.closing += _on_closing
        webview.start(func=api.start_background_services)
    finally:
        if mutex_handle:
            _KERNEL32.CloseHandle(mutex_handle)