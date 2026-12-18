"""Ayarlar, çoklu profiller, ders programı doğrulama ve JSON içe/dışa aktarım."""

import json
import os
import shutil
import sys
import webview

from backend.config import (
    BASE_HEIGHT,
    BASE_WIDTH,
    DEFAULT_SETTINGS,
    DEFAULT_SOUND_FILES,
    VALID_LANGUAGES,
    VALID_THEMES,
    atomic_write_json,
    get_project_root,
    get_resource_path,
    get_virtual_screen_bounds,
    is_valid_time,
)

ALLOWED_SETTING_KEYS = (
    "x",
    "y",
    "width",
    "is_muted",
    "on_top",
    "opacity",
    "volume",
    "theme",
    "language",
    "active_days",
    "event_minute_chime",
    "lesson_bell_path",
    "lesson_bell_name",
    "break_bell_path",
    "break_bell_name",
    "timer_bell_path",
    "timer_bell_name",
)


class StorageManager:
    def __init__(self, on_schedule_updated=None):
        self._data_dir = None
        self._on_schedule_updated = on_schedule_updated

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

        if hasattr(sys, "_MEIPASS"):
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
            self._data_dir = get_project_root()

        return self._data_dir

    def get_schedule_path(self):
        return os.path.join(self.get_app_directory(), "program.json")

    def get_profiles_path(self):
        return os.path.join(self.get_app_directory(), "profiles.json")

    def get_settings_path(self):
        return os.path.join(self.get_app_directory(), "settings.json")

    def prepare_external_files(self):
        app_dir = self.get_app_directory()
        os.makedirs(app_dir, exist_ok=True)

        bundled_files = ("program.json",) + tuple(DEFAULT_SOUND_FILES.values())
        for filename in bundled_files:
            destination = os.path.join(app_dir, filename)
            if os.path.exists(destination):
                continue

            bundled = get_resource_path(os.path.join("assets", filename))
            if os.path.exists(bundled):
                try:
                    shutil.copy2(bundled, destination)
                except Exception as e:
                    print(f"{filename} dışarı kopyalanamadı:", e)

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

        legacy_bell_path = str(settings.get("bell_path", "") or "").strip()
        legacy_bell_name = str(settings.get("bell_display_name", "") or "").strip()
        lesson_bell_path = str(settings.get("lesson_bell_path", "") or "").strip() or legacy_bell_path
        lesson_bell_name = str(settings.get("lesson_bell_name", "") or "").strip() or (
            legacy_bell_name if not settings.get("lesson_bell_path") else ""
        )

        theme = str(settings.get("theme", DEFAULT_SETTINGS["theme"]) or "neon").strip().lower()
        if theme not in VALID_THEMES:
            theme = "neon"

        language = str(settings.get("language", DEFAULT_SETTINGS["language"]) or "tr").strip().lower()
        if language not in VALID_LANGUAGES:
            language = "tr"

        return {
            "x": x,
            "y": y,
            "width": width,
            "is_muted": bool(settings.get("is_muted", False)),
            "on_top": bool(settings.get("on_top", True)),
            "opacity": opacity,
            "volume": volume,
            "theme": theme,
            "language": language,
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
        for key in ALLOWED_SETTING_KEYS:
            if key in updates:
                current[key] = updates[key]

        clamped = self.clamp_settings(current)
        try:
            atomic_write_json(self.get_settings_path(), clamped)
            return {"success": True, "settings": clamped}
        except Exception as e:
            print("Ayarlar kaydedilemedi:", e)
            return {"success": False, "error": str(e)}

    def _read_raw_schedule_file(self):
        for candidate in (
            self.get_schedule_path(),
            get_resource_path(os.path.join("assets", "program.json")),
        ):
            if os.path.exists(candidate):
                try:
                    with open(candidate, "r", encoding="utf-8") as f:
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
            atomic_write_json(profiles_path, store)
        except Exception:
            pass
        return store

    def _save_profiles_store(self, store):
        atomic_write_json(self.get_profiles_path(), store)
        active_slots = store["profiles"].get(store["active"], [])
        atomic_write_json(self.get_schedule_path(), active_slots)
        if self._on_schedule_updated:
            self._on_schedule_updated(active_slots)

    def get_profiles(self):
        store = self._load_profiles_store()
        return {"active": store["active"], "names": list(store["profiles"].keys())}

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

    def get_schedule(self):
        store = self._load_profiles_store()
        loaded = store["profiles"].get(store["active"], [])
        return loaded if isinstance(loaded, list) else []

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
            if not is_valid_time(start) or not is_valid_time(end):
                return {"success": False, "error": "Saat biçimi SS:DD olmalı"}
            if end <= start:
                return {"success": False, "error": "Bitiş saati başlangıç saatinden sonra olmalıdır"}

            normalized.append({"name": name, "type": slot_type, "start": start, "end": end})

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
            atomic_write_json(target_path, slots)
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
