"""Ders, teneffüs ve sayaç zil seslerinin yönetimi."""

import base64
import glob
import mimetypes
import os
import shutil
import webview

from backend.config import (
    AUDIO_MIME_MAP,
    BACKEND_I18N,
    DEFAULT_SOUND_FILES,
    MAX_BELL_FILE_BYTES,
    SOUND_SLOTS,
    get_resource_path,
)


class AudioManager:
    def __init__(self, storage):
        self._storage = storage

    def _guess_audio_mime(self, path):
        ext = os.path.splitext(path)[1].lower()
        if ext in AUDIO_MIME_MAP:
            return AUDIO_MIME_MAP[ext]
        return mimetypes.guess_type(path)[0] or "audio/mpeg"

    def _cleanup_old_custom_bells(self, slot):
        pattern = os.path.join(self._storage.get_app_directory(), f"user_{slot}_bell.*")
        for old_file in glob.glob(pattern):
            try:
                os.remove(old_file)
            except OSError:
                pass

    def _get_default_sound_path(self, slot):
        default_name = DEFAULT_SOUND_FILES[slot]
        external_path = os.path.join(self._storage.get_app_directory(), default_name)
        if os.path.exists(external_path):
            return external_path
        return get_resource_path(os.path.join("assets", default_name))

    def get_sound_audio(self, slot):
        if slot not in SOUND_SLOTS:
            return {"success": False, "error": "Geçersiz ses türü"}

        settings = self._storage.get_settings()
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

    def choose_sound_file(self, slot):
        if slot not in SOUND_SLOTS:
            return {"success": False, "error": "Geçersiz ses türü"}
        if not webview.windows:
            return {"success": False, "error": "Pencere hazır değil"}

        dialog_type = getattr(getattr(webview, "FileDialog", None), "OPEN", webview.OPEN_DIALOG)
        lang = self._storage.get_settings().get("language", "tr")
        strings = BACKEND_I18N.get(lang, BACKEND_I18N["tr"])
        try:
            selection = webview.windows[0].create_file_dialog(
                dialog_type,
                allow_multiple=False,
                file_types=(
                    strings["audio_files"],
                    strings["all_files"],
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

        dest_path = os.path.join(self._storage.get_app_directory(), f"user_{slot}_bell{ext}")
        try:
            self._cleanup_old_custom_bells(slot)
            if os.path.abspath(chosen) != os.path.abspath(dest_path):
                shutil.copy2(chosen, dest_path)
        except Exception as e:
            return {"success": False, "error": f"Ses dosyası kopyalanamadı: {e}"}

        self._storage.save_settings({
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
        self._storage.save_settings({
            f"{slot}_bell_path": "",
            f"{slot}_bell_name": "",
        })
        return self.get_sound_audio(slot)
