// Okul Zili Widget — Paylaşılan Durum, DOM Referansları ve Yardımcılar

const BASE_WIDTH = 410;
const BASE_HEIGHT = 106;

let currentWidth = BASE_WIDTH;
let currentScale = 1;
let schedule = [];
let lastScheduleSignature = "";
let lastRenderedSlotKey = undefined;
let isMuted = false;
let isOnTop = true;
let currentOpacity = 1.0;
let currentVolume = 1.0;
let currentTheme = 'neon';
const THEME_LABELS = {
  neon: 'Koyu Neon',
  light: 'Aydınlık',
  emerald: 'Zümrüt',
  midnight: 'Gece Moru',
};
let activeDays = [1, 2, 3, 4, 5, 6, 7];
let isEventMinuteChimeEnabled = true;
let isBoardMode = false;
let widthBeforeBoardMode = BASE_WIDTH;
let isSettingsOpen = false;
let isDragging = false;
let isResizing = false;
let isListOpen = false;
let isInitialLoad = true;
let hasLoadedSchedule = false;
let lastActiveSlotKey = null;
let lastBellTransitionId = null;
let toastTimer = null;

// Etkinlik Sayacı Değişkenleri (Sistem Saati Tabanlı)
let isEventMode = false;
let customEventTitle = "";
let isEditingEventTitle = false;
let eventTotalSeconds = 300;
let eventRemainingSeconds = 300;
let eventEndTime = null;
let isEventRunning = false;
let eventHasStarted = false;
let eventFinished = false;
let lastEventMinute = null;
let eventAudioContext = null;
let synthesizedBellAudioContext = null;
let synthesizedBellOscillators = [];
let bellPlaybackRequest = 0;
let bellPlaybackPending = false;

const soundPlayers = {
  lesson: new Audio(),
  break: new Audio(),
  timer: new Audio(),
};
const SOUND_LABELS = {
  lesson: 'Ders zili',
  break: 'Teneffüs zili',
  timer: 'Sayaç zili',
};
let activeSoundSlot = null;

const mainPanel = document.getElementById('main-panel');
const sessionTitle = document.getElementById('session-title');
const timerDisplay = document.getElementById('timer-display');
const secondaryDisplay = document.getElementById('secondary-display');
const progressBar = document.getElementById('progress-bar');
const sessionTag = document.getElementById('session-tag');
const statusPing = document.getElementById('status-ping');
const statusDot = document.getElementById('status-dot');
const soundBtn = document.getElementById('sound-btn');
const soundOn = document.getElementById('sound-icon-on');
const soundOff = document.getElementById('sound-icon-off');
const soundBtnLabel = document.getElementById('sound-btn-label');
const toggleListBtn = document.getElementById('toggle-list-btn');
const toggleEventBtn = document.getElementById('toggle-event-btn');
const boardModeBtn = document.getElementById('board-mode-btn');
const pinBtn = document.getElementById('pin-btn');
const settingsBtn = document.getElementById('settings-btn');
const settingsPanel = document.getElementById('settings-panel');
const opacitySlider = document.getElementById('opacity-slider');
const opacityValue = document.getElementById('opacity-value');
const volumeSlider = document.getElementById('volume-slider');
const volumeValue = document.getElementById('volume-value');
const themeSwatches = document.querySelectorAll('.theme-swatch');
const langToggleInput = document.getElementById('lang-toggle-input');
const langCodeLabels = document.querySelectorAll('.lang-code');
const dayChips = document.querySelectorAll('.day-chip');
const soundPreviewInputs = document.querySelectorAll('.sound-play-input');
const soundChooseButtons = document.querySelectorAll('.sound-choose-btn');
const soundResetButtons = document.querySelectorAll('.sound-reset-btn');
const eventBar = document.getElementById('event-bar');
const eventChimeBtn = document.getElementById('event-chime-btn');
const eventStartBtn = document.getElementById('event-start-btn');
const eventResetBtn = document.getElementById('event-reset-btn');
const customMinInput = document.getElementById('custom-min-input');
const eventPresetButtons = document.querySelectorAll('.event-preset');
const scheduleDrawer = document.getElementById('schedule-drawer');
const scheduleListItems = document.getElementById('schedule-list-items');
const profileSelect = document.getElementById('profile-select');
const newProfileBtn = document.getElementById('new-profile-btn');
const deleteProfileBtn = document.getElementById('delete-profile-btn');
const newProfileRow = document.getElementById('new-profile-row');
const newProfileInput = document.getElementById('new-profile-input');
const saveProfileBtn = document.getElementById('save-profile-btn');
const cancelProfileBtn = document.getElementById('cancel-profile-btn');
const importScheduleBtn = document.getElementById('import-schedule-btn');
const exportScheduleBtn = document.getElementById('export-schedule-btn');
const toggleWizardBtn = document.getElementById('toggle-wizard-btn');
const wizardPanel = document.getElementById('wizard-panel');
const wizardApplyBtn = document.getElementById('wizard-apply-btn');
const wizardCancelBtn = document.getElementById('wizard-cancel-btn');
const controlsRow = document.getElementById('controls-row');
const toastBanner = document.getElementById('toast-banner');
const toastMessage = document.getElementById('toast-message');
const toastCloseBtn = document.getElementById('toast-close-btn');

let editingScheduleIndex = null;
let addingScheduleIndex = null;
let confirmingDeleteIndex = null;

function showToast(message, type = 'info', durationMs = 3200) {
  if (toastTimer) {
    window.clearTimeout(toastTimer);
    toastTimer = null;
  }

  toastMessage.textContent = String(message);
  toastBanner.className = `toast-${type}`;
  toastBanner.classList.remove('hidden');
  requestAnimationFrame(() => applyScale(currentWidth));

  if (durationMs > 0) {
    toastTimer = window.setTimeout(() => {
      hideToast();
    }, durationMs);
  }
}

function hideToast() {
  if (toastTimer) {
    window.clearTimeout(toastTimer);
    toastTimer = null;
  }
  if (!toastBanner.classList.contains('hidden')) {
    toastBanner.classList.add('hidden');
    requestAnimationFrame(() => applyScale(currentWidth));
  }
}

toastCloseBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  hideToast();
});

function saveAppSettings(updates) {
  if (window.pywebview && window.pywebview.api && window.pywebview.api.save_settings) {
    window.pywebview.api.save_settings(updates).catch((err) => {
      console.error("Ayarlar kaydedilemedi:", err);
    });
  }
}

function applyMuteUI() {
  soundOn.classList.toggle('hidden', isMuted);
  soundOff.classList.toggle('hidden', !isMuted);
  soundBtn.classList.toggle('active-rose', isMuted);
  soundBtnLabel.textContent = isMuted ? t('soundOff') : t('soundOn');
}

function applyPinUI() {
  pinBtn.classList.toggle('active-cyan', isOnTop);
  pinBtn.title = isOnTop ? t('tipPinOn') : t('tipPinOff');
}

function updateSliderFill(slider) {
  if (!slider) return;
  const min = Number(slider.min || 0);
  const max = Number(slider.max || 100);
  const val = Number(slider.value || 0);
  const pct = max > min ? Math.max(0, Math.min(100, ((val - min) / (max - min)) * 100)) : 0;
  slider.style.setProperty('--slider-pct', `${pct}%`);
}

function applyOpacityUI() {
  const pct = Math.round(currentOpacity * 100);
  opacitySlider.value = String(pct);
  opacityValue.textContent = `%${pct}`;
  updateSliderFill(opacitySlider);
}

function applyAudioVolume() {
  const vol = Math.max(0, Math.min(1, currentVolume));
  Object.values(soundPlayers).forEach((audio) => {
    audio.volume = vol;
  });
}

function applyVolumeUI() {
  const pct = Math.round(currentVolume * 100);
  volumeSlider.value = String(pct);
  volumeValue.textContent = `%${pct}`;
  updateSliderFill(volumeSlider);
  applyAudioVolume();
}

function applyThemeUI() {
  const valid = Object.prototype.hasOwnProperty.call(THEME_LABELS, currentTheme) ? currentTheme : 'neon';
  currentTheme = valid;
  if (valid === 'neon') {
    delete document.body.dataset.theme;
  } else {
    document.body.dataset.theme = valid;
  }
  themeSwatches.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.theme === valid);
  });
}

updateSliderFill(opacitySlider);
updateSliderFill(volumeSlider);
applyThemeUI();

function applyActiveDaysUI() {
  dayChips.forEach((chip) => {
    const dayNum = Number(chip.dataset.day);
    chip.classList.toggle('active', activeDays.includes(dayNum));
  });
}

function applyEventChimeUI() {
  eventChimeBtn.textContent = isEventMinuteChimeEnabled ? t('chimeOn') : t('chimeOff');
  eventChimeBtn.className = `event-chip ${isEventMinuteChimeEnabled ? 'chip-purple' : 'chip-slate'} font-mono-num`;
}

function applyBoardModeUI() {
  boardModeBtn.classList.toggle('active-cyan', isBoardMode);
  boardModeBtn.title = isBoardMode ? t('tipBoardModeOn') : t('tipBoardModeOff');
}

function applyLanguageUI() {
  const valid = Object.prototype.hasOwnProperty.call(I18N, currentLanguage) ? currentLanguage : 'tr';
  currentLanguage = valid;
  applyStaticTranslations();
  if (langToggleInput) {
    langToggleInput.checked = valid === 'en';
  }
  langCodeLabels.forEach((lbl) => {
    lbl.classList.toggle('active', lbl.dataset.langLabel === valid);
  });
  applyMuteUI();
  applyPinUI();
  applyEventChimeUI();
  applyBoardModeUI();
  if (typeof syncEventButtonsLanguage === 'function') {
    syncEventButtonsLanguage();
  }
  if (typeof updateSchedule === 'function') {
    updateSchedule(true, true);
  }
}

function isTodayActiveDay(date = new Date()) {
  const jsDay = date.getDay(); // 0=Sun, 1=Mon..6=Sat
  const isoDay = jsDay === 0 ? 7 : jsDay;
  return activeDays.includes(isoDay);
}

function renderProfilesUI(activeName, names) {
  if (!profileSelect) return;
  profileSelect.innerHTML = '';
  const list = Array.isArray(names) && names.length ? names : ['Varsayılan'];
  list.forEach((name) => {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = name;
    if (name === activeName) opt.selected = true;
    profileSelect.appendChild(opt);
  });
  deleteProfileBtn.classList.toggle('hidden', list.length <= 1);
}

async function loadProfiles() {
  if (!(window.pywebview && window.pywebview.api && window.pywebview.api.get_profiles)) return;
  try {
    const info = await window.pywebview.api.get_profiles();
    if (info && Array.isArray(info.names)) {
      renderProfilesUI(info.active, info.names);
    }
  } catch (err) {
    console.error("Profiller yüklenemedi:", err);
  }
}

const DEFAULT_SOUND_NAMES = {
  lesson: 'custom_lesson_bell.mp3',
  break: 'custom_break_bell.mp3',
  timer: 'custom_timer_bell.mp3',
};

function applySoundInfoUI(slot, filename, isCustom) {
  const defaultName = DEFAULT_SOUND_NAMES[slot] || 'custom_lesson_bell.mp3';
  const label = filename || defaultName;
  const nameEl = document.getElementById(`sound-name-${slot}`);
  if (nameEl) {
    nameEl.textContent = label;
    nameEl.title = label;
  }
  const resetBtn = document.querySelector(`.sound-reset-btn[data-reset-slot="${slot}"]`);
  if (resetBtn) {
    resetBtn.classList.toggle('hidden', !isCustom);
  }
}

function syncControlsVisibility() {
  const open = isListOpen || isSettingsOpen;
  controlsRow.classList.toggle('controls-visible', open);
  document.body.classList.toggle('drawer-open', open);
}

function syncRingButtonState() {
  soundPreviewInputs.forEach((input) => {
    const slot = input.dataset.previewSlot;
    const player = soundPlayers[slot];
    const isSlotPlaying = (player && !player.paused && !player.ended) || (bellPlaybackPending && activeSoundSlot === slot);
    input.checked = Boolean(isSlotPlaying);
  });
}

Object.values(soundPlayers).forEach((audio) => {
  audio.addEventListener('play', syncRingButtonState);
  audio.addEventListener('pause', syncRingButtonState);
  audio.addEventListener('ended', syncRingButtonState);
});

function applyScale(width) {
  if (isBoardMode) {
    return;
  }

  currentWidth = Math.max(250, Math.min(1920, width));
  currentScale = currentWidth / BASE_WIDTH;
  document.documentElement.style.setProperty('--scale', currentScale.toFixed(3));

  const topHeight = Math.round(BASE_HEIGHT * currentScale);
  const eventHeight = isEventMode ? eventBar.offsetHeight || Math.round(34 * currentScale) : 0;
  const settingsHeight = isSettingsOpen ? settingsPanel.offsetHeight || Math.round(135 * currentScale) : 0;
  const toastHeight = !toastBanner.classList.contains('hidden')
    ? toastBanner.offsetHeight || Math.round(28 * currentScale)
    : 0;
  let totalHeight = topHeight + eventHeight + settingsHeight + toastHeight;

  if (isListOpen) {
    const drawerStyles = getComputedStyle(scheduleDrawer);
    let childrenHeight = 0;
    Array.from(scheduleDrawer.children).forEach((child) => {
      if (child.classList.contains('hidden')) return;
      const st = getComputedStyle(child);
      const mb = Number.parseFloat(st.marginBottom) || 0;
      const mt = Number.parseFloat(st.marginTop) || 0;
      const h = child === scheduleListItems ? child.scrollHeight : child.offsetHeight;
      childrenHeight += h + mt + mb;
    });
    const naturalListHeight = childrenHeight
      + (Number.parseFloat(drawerStyles.paddingTop) || 0)
      + (Number.parseFloat(drawerStyles.paddingBottom) || 0)
      + (Number.parseFloat(drawerStyles.borderTopWidth) || 0);

    const availHeight = (window.screen && window.screen.availHeight) ? window.screen.availHeight : 768;
    const maxDrawerHeight = Math.min(
      Math.round(360 * currentScale),
      Math.max(180, availHeight - totalHeight - 80)
    );
    const cappedListHeight = Math.min(naturalListHeight, maxDrawerHeight);
    scheduleDrawer.style.maxHeight = `${maxDrawerHeight}px`;
    totalHeight += Math.ceil(cappedListHeight);
  } else {
    scheduleDrawer.style.maxHeight = '';
  }

  if (window.pywebview && window.pywebview.api) {
    window.pywebview.api.resize_window(Math.round(currentWidth), Math.round(totalHeight));
  }
}
