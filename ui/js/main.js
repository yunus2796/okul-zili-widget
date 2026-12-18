// Okul Zili Widget — Başlatma, Klavye Kısayolları ve Pencere Kontrolleri

window.addEventListener('pywebviewready', async () => {
  if (window.pywebview && window.pywebview.api) {
    try {
      if (window.pywebview.api.get_settings) {
        const settings = await window.pywebview.api.get_settings();
        if (settings) {
          isMuted = Boolean(settings.is_muted);
          applyMuteUI();
          isOnTop = settings.on_top !== undefined ? Boolean(settings.on_top) : true;
          applyPinUI();
          if (Number.isFinite(Number(settings.opacity))) {
            currentOpacity = Number(settings.opacity);
            applyOpacityUI();
            if (currentOpacity < 0.99 && window.pywebview.api.set_opacity) {
              await window.pywebview.api.set_opacity(currentOpacity);
            }
          }
          if (Number.isFinite(Number(settings.volume))) {
            currentVolume = Number(settings.volume);
            applyVolumeUI();
          }
          if (settings.theme) {
            currentTheme = String(settings.theme);
            applyThemeUI();
          }
          if (settings.language) {
            currentLanguage = String(settings.language);
            applyLanguageUI();
          }
          if (Array.isArray(settings.active_days)) {
            activeDays = settings.active_days.map(Number);
            applyActiveDaysUI();
          }
          if (settings.event_minute_chime !== undefined) {
            isEventMinuteChimeEnabled = Boolean(settings.event_minute_chime);
            applyEventChimeUI();
          }
          if (Number.isFinite(Number(settings.width))) {
            widthBeforeBoardMode = Number(settings.width);
            applyScale(Number(settings.width));
          }
        }
      }

      await loadProfiles();

      if (window.pywebview.api.get_all_audio) {
        const allAudio = await window.pywebview.api.get_all_audio();
        ['lesson', 'break', 'timer'].forEach((slot) => {
          const item = allAudio && allAudio[slot];
          if (item && item.success) {
            soundPlayers[slot].src = item.data;
            applySoundInfoUI(slot, item.filename, Boolean(item.is_custom));
          }
        });
      } else {
        const bellResult = await window.pywebview.api.get_bell_audio();
        if (bellResult.success) {
          soundPlayers.lesson.src = bellResult.data;
          soundPlayers.break.src = bellResult.data;
          applySoundInfoUI('lesson', bellResult.filename, Boolean(bellResult.is_custom));
          applySoundInfoUI('break', bellResult.filename, Boolean(bellResult.is_custom));
        }
        const timerEndResult = await window.pywebview.api.get_timer_end_audio();
        if (timerEndResult.success) {
          soundPlayers.timer.src = timerEndResult.data;
        }
      }
      applyAudioVolume();
    } catch (err) {
      console.error("Başlangıç verileri yüklenemedi:", err);
    }
  }
  loadScheduleFromJSON();
  setInterval(loadScheduleFromJSON, 10000);
});


// Büyük Tahta (Tam Ekran / Sınav) Modu
async function toggleBoardMode() {
  isBoardMode = !isBoardMode;
  if (isBoardMode) {
    widthBeforeBoardMode = currentWidth;
    // Tam ekrana geçerken ayarlar ve liste açıksa temiz bir görünüm için kapat
    if (isSettingsOpen) {
      isSettingsOpen = false;
      settingsPanel.classList.add('hidden');
      settingsBtn.classList.remove('active-cyan');
    }
    closeScheduleDrawer();
    syncControlsVisibility();

    document.body.classList.add('fullscreen-mode');
    if (window.pywebview && window.pywebview.api && window.pywebview.api.set_fullscreen) {
      await window.pywebview.api.set_fullscreen(true);
    }
    applyBoardModeUI();
    showToast(t('toastBoardModeOn'), 'info', 2200);
  } else {
    document.body.classList.remove('fullscreen-mode');
    if (window.pywebview && window.pywebview.api && window.pywebview.api.set_fullscreen) {
      await window.pywebview.api.set_fullscreen(false);
    }
    applyBoardModeUI();
    applyScale(widthBeforeBoardMode);
  }
}

boardModeBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  toggleBoardMode();
});

// Etkinlik Sayacı Dakika Sesi Aç / Kapat
eventChimeBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  isEventMinuteChimeEnabled = !isEventMinuteChimeEnabled;
  applyEventChimeUI();
  saveAppSettings({ event_minute_chime: isEventMinuteChimeEnabled });
  showToast(isEventMinuteChimeEnabled ? t('toastChimeOn') : t('toastChimeOff'), 'info', 1800);
});

// Tema Seçici
themeSwatches.forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const nextTheme = btn.dataset.theme || 'neon';
    if (nextTheme === currentTheme) return;
    currentTheme = nextTheme;
    applyThemeUI();
    saveAppSettings({ theme: currentTheme });
    showToast(t('toastThemeChanged', { theme: getThemeLabel(currentTheme) }), 'info', 1800);
  });
});

// Dil Seçici (TR / EN)
function switchLanguage(nextLang) {
  if (!nextLang || nextLang === currentLanguage) return;
  currentLanguage = nextLang;
  applyLanguageUI();
  saveAppSettings({ language: currentLanguage });
  showToast(t('toastLangChanged'), 'info', 1800);
}

if (langToggleInput) {
  langToggleInput.addEventListener('change', (e) => {
    e.stopPropagation();
    switchLanguage(langToggleInput.checked ? 'en' : 'tr');
  });
}

langCodeLabels.forEach((lbl) => {
  lbl.addEventListener('click', (e) => {
    e.stopPropagation();
    switchLanguage(lbl.dataset.langLabel || 'tr');
  });
});

// Aktif Günler Seçimi
dayChips.forEach((chip) => {
  chip.addEventListener('click', (e) => {
    e.stopPropagation();
    const dayNum = Number(chip.dataset.day);
    if (activeDays.includes(dayNum)) {
      activeDays = activeDays.filter((d) => d !== dayNum);
    } else {
      activeDays = [...activeDays, dayNum].sort((a, b) => a - b);
    }
    applyActiveDaysUI();
    saveAppSettings({ active_days: activeDays });
    updateSchedule(false, true);
  });
});


// KLAVYE KISAYOLLARI
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  const tag = document.activeElement ? document.activeElement.tagName : '';
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

  if (e.code === 'Space' && isEventMode) {
    e.preventDefault();
    eventStartBtn.click();
  } else if (e.key === 'r' || e.key === 'R') {
    if (isEventMode) {
      e.preventDefault();
      eventResetBtn.click();
    }
  } else if (e.key === 'm' || e.key === 'M') {
    e.preventDefault();
    soundBtn.click();
  } else if (e.key === 'e' || e.key === 'E') {
    e.preventDefault();
    toggleEventBtn.click();
  } else if (e.key === 'l' || e.key === 'L') {
    e.preventDefault();
    toggleListBtn.click();
  } else if (e.key === 't' || e.key === 'T') {
    e.preventDefault();
    pinBtn.click();
  } else if (e.key === 'f' || e.key === 'F') {
    e.preventDefault();
    toggleBoardMode();
  } else if (e.key === 'Escape' && isBoardMode) {
    e.preventDefault();
    toggleBoardMode();
  }
});

document.getElementById('minimize-btn').addEventListener('click', (e) => {
  e.stopPropagation();
  if (window.pywebview) {
    window.pywebview.api.minimize_app();
  }
});

document.getElementById('close-btn').addEventListener('click', (e) => {
  e.stopPropagation();
  if (window.pywebview) {
    window.pywebview.api.close_app();
  }
});

// KÖŞEDEN BOYUTLANDIRMA
let resizeStartMouseX = 0;
let resizeStartWidth = BASE_WIDTH;

document.getElementById('resize-handle').addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;
  e.stopPropagation();
  isResizing = true;
  resizeStartMouseX = e.screenX;
  resizeStartWidth = currentWidth;
});

// PENCERE SÜRÜKLEME
let dragStartMouseX = 0;
let dragStartMouseY = 0;
let dragStartWinX = 0;
let dragStartWinY = 0;
let lastDraggedX = null;
let lastDraggedY = null;

document.getElementById('widget-container').addEventListener('mousedown', async (e) => {
  if (e.button !== 0 || isResizing || isBoardMode) return;
  if (
    e.target.closest('button') ||
    e.target.closest('input') ||
    e.target.closest('select') ||
    e.target.closest('#session-title.editable-title') ||
    e.target.closest('#controls-row') ||
    e.target.closest('#settings-panel') ||
    e.target.closest('#event-bar') ||
    e.target.closest('#toast-banner') ||
    e.target.closest('#schedule-drawer') ||
    e.target.closest('#resize-handle')
  ) return;

  dragStartMouseX = e.screenX;
  dragStartMouseY = e.screenY;

  if (window.pywebview) {
    const pos = await window.pywebview.api.get_position();
    dragStartWinX = pos.x;
    dragStartWinY = pos.y;
    lastDraggedX = pos.x;
    lastDraggedY = pos.y;
    isDragging = true;
  }
});

let dragRafPending = false;
let pendingMoveX = null;
let pendingMoveY = null;
let resizeRafPending = false;
let pendingResizeWidth = null;

function finishPointerInteraction() {
  if (isDragging && lastDraggedX !== null && lastDraggedY !== null) {
    saveAppSettings({ x: lastDraggedX, y: lastDraggedY });
  }
  if (isResizing && !isBoardMode) {
    saveAppSettings({ width: Math.round(currentWidth) });
  }
  isDragging = false;
  isResizing = false;
  lastDraggedX = null;
  lastDraggedY = null;
}

window.addEventListener('mousemove', (e) => {
  if (isResizing) {
    if (isBoardMode) {
      isBoardMode = false;
      applyBoardModeUI();
    }
    const deltaX = e.screenX - resizeStartMouseX;
    pendingResizeWidth = resizeStartWidth + deltaX;
    if (!resizeRafPending) {
      resizeRafPending = true;
      requestAnimationFrame(() => {
        resizeRafPending = false;
        if (isResizing && pendingResizeWidth !== null) {
          applyScale(pendingResizeWidth);
        }
      });
    }
    return;
  }
  if (isDragging) {
    const newX = dragStartWinX + (e.screenX - dragStartMouseX);
    const newY = dragStartWinY + (e.screenY - dragStartMouseY);
    lastDraggedX = newX;
    lastDraggedY = newY;
    pendingMoveX = newX;
    pendingMoveY = newY;
    if (!dragRafPending) {
      dragRafPending = true;
      requestAnimationFrame(() => {
        dragRafPending = false;
        if (isDragging && pendingMoveX !== null && pendingMoveY !== null && window.pywebview) {
          window.pywebview.api.move_window(pendingMoveX, pendingMoveY);
        }
      });
    }
  }
});

window.addEventListener('mouseup', finishPointerInteraction);
window.addEventListener('blur', finishPointerInteraction);
