"""Okul Zili Widget — Masaüstü Uygulaması Giriş Noktası."""

import os
import sys
import webview

from backend.api import WidgetAPI
from backend.config import (
    APP_TITLE,
    BASE_HEIGHT,
    BASE_WIDTH,
    acquire_single_instance_mutex,
    get_resource_path,
    release_single_instance_mutex,
)


def main():
    mutex_handle = acquire_single_instance_mutex()
    if mutex_handle is None:
        sys.exit(0)

    try:
        api = WidgetAPI()
        api.prepare_external_files()
        initial_settings = api.get_settings()
        initial_width = initial_settings["width"]
        initial_height = max(65, round(BASE_HEIGHT * (initial_width / BASE_WIDTH)))
        html_path = get_resource_path(os.path.join("ui", "index.html"))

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
            background_color="#0d0f16",
            on_top=initial_settings["on_top"],
            resizable=True,
            js_api=api,
        )

        def _on_closing():
            api.stop_background_services()
            api.window.dispose_tray()

        window.events.closing += _on_closing
        webview.start(func=api.start_background_services)
    finally:
        release_single_instance_mutex(mutex_handle)


if __name__ == "__main__":
    main()
