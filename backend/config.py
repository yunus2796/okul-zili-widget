"""Sabitler, yollar, Win32 tek-örnek kilidi ve ortak yardımcılar."""

import ctypes
from ctypes import wintypes
from datetime import datetime
import json
import os
import sys

APP_VERSION = "1.4.0"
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

VALID_THEMES = ("neon", "light", "emerald", "midnight")
VALID_LANGUAGES = ("tr", "en")
BACKEND_I18N = {
    "tr": {
        "app_short": "Okul Zili",
        "tray_toggle": "Göster / Gizle",
        "tray_ring": "Zili Çal / Durdur",
        "tray_exit": "Çıkış",
        "tray_balloon": "Arka planda çalışıyor. Açmak için tepsi simgesine tıklayın.",
        "tray_empty": "Program boş",
        "tray_off_today": "Bugün zil kapalı",
        "tray_idle": "Beklemede",
        "tray_min_unit": "dk",
        "audio_files": "Ses Dosyaları (*.mp3;*.wav;*.ogg;*.m4a)",
        "all_files": "Tüm Dosyalar (*.*)",
    },
    "en": {
        "app_short": "School Bell",
        "tray_toggle": "Show / Hide",
        "tray_ring": "Ring / Stop Bell",
        "tray_exit": "Exit",
        "tray_balloon": "Running in the background. Click the tray icon to reopen.",
        "tray_empty": "Schedule empty",
        "tray_off_today": "Bell off today",
        "tray_idle": "Idle",
        "tray_min_unit": "min",
        "audio_files": "Audio Files (*.mp3;*.wav;*.ogg;*.m4a)",
        "all_files": "All Files (*.*)",
    },
}
DEFAULT_SETTINGS = {
    "x": 1050,
    "y": 300,
    "width": BASE_WIDTH,
    "is_muted": False,
    "on_top": True,
    "opacity": 1.0,
    "volume": 1.0,
    "theme": "neon",
    "language": "tr",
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


def get_project_root():
    """Geliştirme veya PyInstaller ortamına göre kök dizini döndürür."""
    if hasattr(sys, "_MEIPASS"):
        return sys._MEIPASS
    return os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def get_resource_path(relative_path):
    """Uygulama içine gömülen dosyaların tam yolunu döndürür."""
    return os.path.join(get_project_root(), relative_path)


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


def acquire_single_instance_mutex():
    """Tek örnek kilidi alır; uygulama zaten açıksa mevcut pencereyi öne getirir."""
    mutex = _KERNEL32.CreateMutexW(None, True, APP_MUTEX_NAME)
    last_err = ctypes.get_last_error()
    if last_err == 183:  # ERROR_ALREADY_EXISTS
        if mutex:
            _KERNEL32.CloseHandle(mutex)
        try:
            hwnd = _USER32.FindWindowW(None, APP_TITLE)
            if hwnd:
                _USER32.ShowWindow(hwnd, 5)  # SW_SHOW
                _USER32.ShowWindow(hwnd, 9)  # SW_RESTORE
                _USER32.SetForegroundWindow(hwnd)
        except Exception:
            pass
        return None
    return mutex


def release_single_instance_mutex(mutex_handle):
    if mutex_handle:
        _KERNEL32.CloseHandle(mutex_handle)


def atomic_write_json(path, data):
    """Elektrik kesintisinde dosya bozulmasını önlemek için atomik JSON yazımı yapar."""
    directory = os.path.dirname(os.path.abspath(path))
    os.makedirs(directory, exist_ok=True)
    tmp_path = f"{path}.tmp"
    with open(tmp_path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.flush()
        os.fsync(f.fileno())
    os.replace(tmp_path, path)


def is_valid_time(value):
    try:
        parts = value.split(":")
        if len(parts) != 2:
            return False
        hour = int(parts[0])
        minute = int(parts[1])
        return 0 <= hour <= 23 and 0 <= minute <= 59
    except (ValueError, AttributeError):
        return False


def time_to_seconds(time_str):
    h, m = map(int, time_str.split(":"))
    return h * 3600 + m * 60


def compute_slot_info(schedule, now=None):
    if now is None:
        now = datetime.now()
    current_seconds = now.hour * 3600 + now.minute * 60 + now.second
    for slot in schedule:
        try:
            start_sec = time_to_seconds(slot["start"])
            end_sec = time_to_seconds(slot["end"])
        except Exception:
            continue
        if start_sec <= current_seconds < end_sec:
            remaining = end_sec - current_seconds
            return f"{slot['name']}_{slot['start']}", slot.get("type", "lesson"), slot["name"], remaining
    return "DERS_DISI", "break", None, 0


def compute_slot_state(schedule, now=None):
    key, slot_type, _, _ = compute_slot_info(schedule, now)
    return key, slot_type


def compute_slot_key(schedule, now=None):
    key, _, _, _ = compute_slot_info(schedule, now)
    return key
