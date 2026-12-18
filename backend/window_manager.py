"""WinForms pencere yönetimi, tam ekran, opaklık ve sistem tepsisi (System Tray)."""

import os
import threading
import time
import webview

from backend.config import APP_TITLE, BACKEND_I18N, get_resource_path


class WindowManager:
    def __init__(self, storage, on_exit=None):
        self._storage = storage
        self._on_exit = on_exit
        self._tray_icon = None
        self._tray_item_toggle = None
        self._tray_item_ring = None
        self._tray_item_exit = None
        self._tray_hint_shown = False
        self._last_tray_text = ""
        self._normal_bounds = None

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
                    ContextMenuStrip,
                    FormWindowState,
                    MouseButtons,
                    NotifyIcon,
                    ToolStripMenuItem,
                    ToolStripSeparator,
                )
                from System.Drawing import Icon, SystemIcons

                instance = self._get_winforms_instance()
                if instance is None or self._tray_icon is not None:
                    return

                icon_path = get_resource_path(os.path.join("assets", "icon.ico"))
                app_icon = Icon(icon_path) if os.path.exists(icon_path) else SystemIcons.Application
                try:
                    instance.Icon = app_icon
                except Exception:
                    pass

                tray = NotifyIcon()
                tray.Icon = app_icon
                tray.Text = APP_TITLE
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
                    if self._on_exit:
                        self._on_exit()
                    self.dispose_tray()
                    if webview.windows:
                        try:
                            webview.windows[0].destroy()
                        except Exception:
                            pass

                def on_mouse_click(_sender, args):
                    if args.Button == MouseButtons.Left:
                        toggle_visibility()

                lang = self._storage.get_settings().get("language", "tr")
                strings = BACKEND_I18N.get(lang, BACKEND_I18N["tr"])

                menu = ContextMenuStrip()
                item_toggle = ToolStripMenuItem(strings["tray_toggle"])
                item_toggle.Click += toggle_visibility
                item_ring = ToolStripMenuItem(strings["tray_ring"])
                item_ring.Click += ring_bell
                item_exit = ToolStripMenuItem(strings["tray_exit"])
                item_exit.Click += exit_app

                menu.Items.Add(item_toggle)
                menu.Items.Add(item_ring)
                menu.Items.Add(ToolStripSeparator())
                menu.Items.Add(item_exit)

                tray.ContextMenuStrip = menu
                tray.MouseClick += on_mouse_click
                self._tray_item_toggle = item_toggle
                self._tray_item_ring = item_ring
                self._tray_item_exit = item_exit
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

    def update_tray_tooltip(self, text):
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

    def apply_tray_language(self, lang):
        """Sistem tepsisi menü etiketlerini seçili dile günceller."""
        strings = BACKEND_I18N.get(lang, BACKEND_I18N["tr"])
        self._last_tray_text = ""

        def _update():
            try:
                if self._tray_item_toggle is not None:
                    self._tray_item_toggle.Text = strings["tray_toggle"]
                if self._tray_item_ring is not None:
                    self._tray_item_ring.Text = strings["tray_ring"]
                if self._tray_item_exit is not None:
                    self._tray_item_exit.Text = strings["tray_exit"]
            except Exception as ex:
                print("Tepsi dili güncellenemedi:", ex)

        self._run_on_ui_thread(_update)

    def minimize_app(self):
        """Sistem tepsisine küçültür (arka planda zil çalmaya devam eder)."""
        if self._tray_icon is not None:
            lang = self._storage.get_settings().get("language", "tr")
            strings = BACKEND_I18N.get(lang, BACKEND_I18N["tr"])
            def _hide():
                instance = self._get_winforms_instance()
                if instance is not None:
                    instance.Hide()
                    if not self._tray_hint_shown:
                        self._tray_hint_shown = True
                        try:
                            self._tray_icon.BalloonTipTitle = APP_TITLE
                            self._tray_icon.BalloonTipText = strings["tray_balloon"]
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

        self._storage.save_settings({"on_top": flag})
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
            self._storage.save_settings({"opacity": clamped})
        return {"success": True, "opacity": clamped}

    def set_fullscreen(self, enabled):
        flag = bool(enabled)
        result = {"success": True, "fullscreen": flag}

        def _apply():
            instance = self._get_winforms_instance()
            if instance is None:
                return
            try:
                import clr
                clr.AddReference("System.Windows.Forms")
                clr.AddReference("System.Drawing")
                from System.Drawing import Point, Size
                from System.Windows.Forms import FormWindowState, Screen

                if flag:
                    self._normal_bounds = (
                        int(instance.Left),
                        int(instance.Top),
                        int(instance.Width),
                        int(instance.Height),
                    )
                    bounds = Screen.FromControl(instance).Bounds
                    instance.WindowState = FormWindowState.Normal
                    instance.Location = Point(bounds.Left, bounds.Top)
                    instance.Size = Size(bounds.Width, bounds.Height)
                    instance.Activate()
                    result["width"] = int(bounds.Width)
                    result["height"] = int(bounds.Height)
                else:
                    instance.WindowState = FormWindowState.Normal
                    if self._normal_bounds:
                        left, top, width, height = self._normal_bounds
                        instance.Location = Point(left, top)
                        instance.Size = Size(width, height)
                        self._normal_bounds = None
            except Exception as ex:
                print("Tam ekran ayarlanamadı:", ex)
                result["success"] = False
                result["error"] = str(ex)

        self._run_on_ui_thread(_apply)
        return result
