"""Ön yüz (pywebview js_api) köprüsü ve arka plan ders saati izleyici."""

from datetime import datetime
import json
import threading
import webview

from backend.audio import AudioManager
from backend.config import APP_TITLE, APP_VERSION, BACKEND_I18N, compute_slot_info, compute_slot_key
from backend.storage import StorageManager
from backend.window_manager import WindowManager


class WidgetAPI:
    def __init__(self):
        self._schedule_lock = threading.Lock()
        self._cached_schedule = []
        self._watcher_stop_event = threading.Event()
        self._watcher_thread = None
        self._watcher_last_slot_key = None

        self.storage = StorageManager(on_schedule_updated=self._on_schedule_updated)
        self.audio = AudioManager(self.storage)
        self.window = WindowManager(self.storage, on_exit=self.stop_background_services)

    def _on_schedule_updated(self, slots):
        with self._schedule_lock:
            self._cached_schedule = list(slots)
            self._watcher_last_slot_key = compute_slot_key(self._cached_schedule)

    # --- Genel ---
    def get_app_version(self):
        return APP_VERSION

    def prepare_external_files(self):
        self.storage.prepare_external_files()

    # --- Ayarlar ---
    def get_settings(self):
        return self.storage.get_settings()

    def save_settings(self, updates):
        res = self.storage.save_settings(updates)
        if isinstance(updates, dict) and "language" in updates and res.get("success"):
            lang = res.get("settings", {}).get("language", "tr")
            self.window.apply_tray_language(lang)
        return res

    # --- Profiller & Ders Programı ---
    def get_profiles(self):
        return self.storage.get_profiles()

    def switch_profile(self, name):
        return self.storage.switch_profile(name)

    def create_profile(self, name, copy_current=True):
        return self.storage.create_profile(name, copy_current)

    def delete_profile(self, name):
        return self.storage.delete_profile(name)

    def get_schedule(self):
        slots = self.storage.get_schedule()
        with self._schedule_lock:
            self._cached_schedule = list(slots)
            if self._watcher_last_slot_key is None:
                self._watcher_last_slot_key = compute_slot_key(self._cached_schedule)
        return slots

    def save_schedule(self, schedule):
        return self.storage.save_schedule(schedule)

    def export_schedule_json(self):
        return self.storage.export_schedule_json()

    def import_schedule_json(self):
        return self.storage.import_schedule_json()

    # --- Sesler ---
    def get_all_audio(self):
        return self.audio.get_all_audio()

    def get_sound_audio(self, slot):
        return self.audio.get_sound_audio(slot)

    def get_bell_audio(self):
        return self.audio.get_sound_audio("lesson")

    def get_timer_end_audio(self):
        return self.audio.get_sound_audio("timer")

    def choose_sound_file(self, slot):
        return self.audio.choose_sound_file(slot)

    def reset_sound_file(self, slot):
        return self.audio.reset_sound_file(slot)

    # --- Pencere & Sistem Tepsisi ---
    def get_position(self):
        return self.window.get_position()

    def move_window(self, x, y):
        self.window.move_window(x, y)

    def resize_window(self, width, height):
        self.window.resize_window(width, height)

    def minimize_app(self):
        return self.window.minimize_app()

    def set_on_top(self, enabled):
        return self.window.set_on_top(enabled)

    def set_opacity(self, opacity, persist=True):
        return self.window.set_opacity(opacity, persist)

    def set_fullscreen(self, enabled):
        return self.window.set_fullscreen(enabled)

    def close_app(self):
        self.stop_background_services()
        self.window.dispose_tray()
        if webview.windows:
            webview.windows[0].destroy()

    # --- Arka Plan Servisleri ---
    def start_background_services(self):
        self.window.setup_tray()
        self._start_schedule_watcher()

    def stop_background_services(self):
        self._watcher_stop_event.set()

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

    def _schedule_watcher_loop(self):
        while not self._watcher_stop_event.wait(1.0):
            with self._schedule_lock:
                schedule_snapshot = list(self._cached_schedule)

            now = datetime.now()
            settings = self.storage.get_settings()
            lang = settings.get("language", "tr")
            strings = BACKEND_I18N.get(lang, BACKEND_I18N["tr"])
            app_short = strings["app_short"]
            active_days = settings.get("active_days", [1, 2, 3, 4, 5, 6, 7])
            is_today_active = now.isoweekday() in active_days

            if not schedule_snapshot:
                self.window.update_tray_tooltip(f"{app_short} — {strings['tray_empty']}")
                continue

            curr_key, curr_type, slot_name, remaining_sec = compute_slot_info(schedule_snapshot, now)

            if not is_today_active:
                self.window.update_tray_tooltip(f"{app_short} — {strings['tray_off_today']}")
                with self._schedule_lock:
                    self._watcher_last_slot_key = curr_key
                continue

            if slot_name:
                mins_left = max(1, (remaining_sec + 59) // 60)
                self.window.update_tray_tooltip(f"{app_short} — {slot_name} ({mins_left} {strings['tray_min_unit']})")
            else:
                self.window.update_tray_tooltip(f"{app_short} — {strings['tray_idle']}")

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
