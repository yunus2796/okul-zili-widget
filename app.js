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
const dayChips = document.querySelectorAll('.day-chip');
const soundPreviewButtons = document.querySelectorAll('.sound-preview-btn');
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
  soundBtnLabel.textContent = isMuted ? "Ses: Kapalı" : "Ses: Açık";
}

function applyPinUI() {
  pinBtn.classList.toggle('active-cyan', isOnTop);
  pinBtn.title = isOnTop ? "Her Zaman Üstte: Açık (T)" : "Her Zaman Üstte: Kapalı (T)";
}

function applyOpacityUI() {
  const pct = Math.round(currentOpacity * 100);
  opacitySlider.value = String(pct);
  opacityValue.textContent = `%${pct}`;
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
  applyAudioVolume();
}

function applyActiveDaysUI() {
  dayChips.forEach((chip) => {
    const dayNum = Number(chip.dataset.day);
    chip.classList.toggle('active', activeDays.includes(dayNum));
  });
}

function applyEventChimeUI() {
  eventChimeBtn.textContent = isEventMinuteChimeEnabled ? 'Dk: Açık' : 'Dk: Kapalı';
  eventChimeBtn.className = `event-chip ${isEventMinuteChimeEnabled ? 'chip-purple' : 'chip-slate'} font-mono-num`;
}

function applyBoardModeUI() {
  boardModeBtn.classList.toggle('active-cyan', isBoardMode);
  boardModeBtn.title = isBoardMode ? "Normal Boyuta Dön (F)" : "Büyük Tahta Modu (F)";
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
  controlsRow.classList.toggle('controls-visible', isListOpen || isSettingsOpen);
}

function syncRingButtonState() {
  soundPreviewButtons.forEach((btn) => {
    const slot = btn.dataset.previewSlot;
    const player = soundPlayers[slot];
    const isSlotPlaying = (player && !player.paused && !player.ended) || (bellPlaybackPending && activeSoundSlot === slot);
    btn.classList.toggle('preview-playing', isSlotPlaying);
    btn.textContent = isSlotPlaying ? '■' : '▶';
  });
}

Object.values(soundPlayers).forEach((audio) => {
  audio.addEventListener('play', syncRingButtonState);
  audio.addEventListener('pause', syncRingButtonState);
  audio.addEventListener('ended', syncRingButtonState);
});

function applyScale(width) {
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

async function loadScheduleFromJSON() {
  if (isDragging || isResizing) return;
  if (editingScheduleIndex !== null || confirmingDeleteIndex !== null) return;
  if (window.pywebview && window.pywebview.api) {
    try {
      const data = await window.pywebview.api.get_schedule();
      if (Array.isArray(data)) {
        const signature = JSON.stringify(data);
        const scheduleChanged = signature !== lastScheduleSignature;
        if (!scheduleChanged && hasLoadedSchedule) return;

        const isFirstScheduleLoad = !hasLoadedSchedule;
        schedule = data;
        lastScheduleSignature = signature;
        if (isFirstScheduleLoad) {
          isInitialLoad = true;
          hasLoadedSchedule = true;
        }
        updateSchedule(true);
        if (isListOpen || isEventMode) applyScale(currentWidth);
      }
    } catch (err) {
      console.error("Program yükleme hatası:", err);
    }
  }
}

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

function playSynthesizedBell() {
  if (!synthesizedBellAudioContext) {
    synthesizedBellAudioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  const ctx = synthesizedBellAudioContext;
  if (ctx.state === 'suspended') {
    ctx.resume().catch((err) => console.error("Zil sesi başlatılamadı:", err));
  }
  const peakGain = Math.max(0.001, 0.3 * currentVolume);
  const notes = [523.25, 659.25, 783.99, 1046.50];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.25);
    gain.gain.setValueAtTime(peakGain, ctx.currentTime + i * 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.25 + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    synthesizedBellOscillators.push(osc);
    osc.addEventListener('ended', () => {
      synthesizedBellOscillators = synthesizedBellOscillators.filter((activeOsc) => activeOsc !== osc);
      syncRingButtonState();
    }, { once: true });
    osc.start(ctx.currentTime + i * 0.25);
    osc.stop(ctx.currentTime + i * 0.25 + 0.6);
  });
  syncRingButtonState();
}

function stopBellSound() {
  bellPlaybackRequest += 1;
  bellPlaybackPending = false;
  activeSoundSlot = null;
  Object.values(soundPlayers).forEach((audio) => {
    audio.pause();
    audio.currentTime = 0;
  });
  synthesizedBellOscillators.forEach((osc) => {
    try {
      osc.stop();
    } catch (err) {
      if (err.name !== 'InvalidStateError') throw err;
    }
  });
  synthesizedBellOscillators = [];
  syncRingButtonState();
}

function isBellSoundPlaying() {
  const anyAudioPlaying = Object.values(soundPlayers).some((audio) => !audio.paused && !audio.ended);
  return bellPlaybackPending || anyAudioPlaying || synthesizedBellOscillators.length > 0;
}

function getEventAudioContext() {
  if (!eventAudioContext) {
    eventAudioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  return eventAudioContext;
}

function resumeEventAudioContext() {
  if (isMuted) return;
  const ctx = getEventAudioContext();
  if (ctx.state === 'suspended') {
    ctx.resume().catch((err) => console.error("Sayaç sesi başlatılamadı:", err));
  }
}

function playEventMinuteChime() {
  if (isMuted || currentVolume <= 0 || !isEventMinuteChimeEnabled) return;
  const ctx = getEventAudioContext();
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(1046.5, ctx.currentTime);
  gain.gain.setValueAtTime(Math.max(0.001, 0.18 * currentVolume), ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.35);
}

function playEventAlarm() {
  playSoundSlot('timer');
}

function playSoundSlot(slot = 'lesson') {
  if (isMuted || currentVolume <= 0) return;
  const targetSlot = soundPlayers[slot] ? slot : 'lesson';
  const player = soundPlayers[targetSlot];

  stopBellSound();
  applyAudioVolume();

  const request = ++bellPlaybackRequest;
  bellPlaybackPending = true;
  activeSoundSlot = targetSlot;
  syncRingButtonState();

  player.currentTime = 0;
  player.play()
    .then(() => {
      if (request === bellPlaybackRequest) bellPlaybackPending = false;
      syncRingButtonState();
    })
    .catch(() => {
      if (request !== bellPlaybackRequest) return;
      bellPlaybackPending = false;
      activeSoundSlot = null;
      if (!isMuted) playSynthesizedBell();
      syncRingButtonState();
    });
}

function playBellSound(slot = 'lesson') {
  playSoundSlot(slot);
}

function toggleManualBellSound(slot = 'lesson') {
  if (isMuted) {
    showToast("Zil sesi kapalı. Önce sesi açın.", 'info', 2200);
    return;
  }
  const targetSlot = soundPlayers[slot] ? slot : 'lesson';
  const player = soundPlayers[targetSlot];
  const isTargetPlaying = (player && !player.paused && !player.ended) || (bellPlaybackPending && activeSoundSlot === targetSlot);
  if (isTargetPlaying || (slot === 'lesson' && isBellSoundPlaying())) {
    stopBellSound();
  } else {
    playSoundSlot(targetSlot);
  }
}

function timeToSeconds(timeStr) {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 3600 + m * 60;
}

function findNextSlot(currentSeconds) {
  if (!schedule.length) return null;

  let bestToday = null;
  let earliestSlot = null;

  for (const slot of schedule) {
    const startSec = timeToSeconds(slot.start);
    if (!earliestSlot || startSec < earliestSlot.startSec) {
      earliestSlot = { slot, startSec };
    }
    if (startSec > currentSeconds && (!bestToday || startSec < bestToday.startSec)) {
      bestToday = { slot, startSec };
    }
  }

  if (bestToday) {
    return {
      slot: bestToday.slot,
      diffSeconds: bestToday.startSec - currentSeconds,
      isTomorrow: false,
    };
  }
  if (earliestSlot) {
    return {
      slot: earliestSlot.slot,
      diffSeconds: (86400 - currentSeconds) + earliestSlot.startSec,
      isTomorrow: true,
    };
  }
  return null;
}

function formatCountdownShort(diffSeconds) {
  if (diffSeconds < 60) {
    return `${diffSeconds} sn kaldı`;
  }
  const totalMins = Math.ceil(diffSeconds / 60);
  if (totalMins < 60) {
    return `${totalMins} dk kaldı`;
  }
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return mins > 0 ? `${hours}s ${mins}dk kaldı` : `${hours} saat kaldı`;
}

function beginEventTitleEdit() {
  if (!isEventMode || eventFinished || isEditingEventTitle) return;
  isEditingEventTitle = true;

  const input = document.createElement('input');
  input.type = 'text';
  input.maxLength = 28;
  input.className = 'event-title-input font-mono-num';
  input.placeholder = 'Etkinlik adı...';
  input.value = customEventTitle;

  sessionTitle.innerHTML = '';
  sessionTitle.classList.remove('editable-title');
  sessionTitle.appendChild(input);
  input.focus();
  input.select();

  const finish = (save) => {
    if (!isEditingEventTitle) return;
    isEditingEventTitle = false;
    if (save) {
      customEventTitle = input.value.trim();
    }
    updateSchedule();
  };

  input.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      finish(true);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      finish(false);
    }
  });
  input.addEventListener('blur', () => finish(true));
  input.addEventListener('mousedown', (e) => e.stopPropagation());
}

sessionTitle.addEventListener('click', (e) => {
  if (isEventMode && !eventFinished) {
    e.stopPropagation();
    beginEventTitleEdit();
  }
});

function renderScheduleList(activeKey) {
  if (!isListOpen) return;
  lastRenderedSlotKey = activeKey;
  scheduleListItems.innerHTML = '';

  schedule.forEach((slot, index) => {
    const slotKey = `${slot.name}_${slot.start}`;
    const isCurrent = slotKey === activeKey;
    const isLesson = slot.type === 'lesson';

    const row = document.createElement('div');
    row.className = `schedule-row font-mono-num ${isCurrent
      ? (isLesson ? 'schedule-row--current-lesson' : 'schedule-row--current-break')
      : (isLesson ? 'schedule-row--lesson' : 'schedule-row--break')}`;

    if (confirmingDeleteIndex === index) {
      row.classList.add('schedule-row--confirm');
      row.innerHTML = `
        <span class="confirm-text">Silinsin mi?</span>
        <span class="confirm-actions">
          <button class="schedule-confirm-btn action-cancel cancel-delete-btn" title="Silme işlemini iptal et">İptal</button>
          <button class="schedule-confirm-btn confirm-delete-btn" title="Kaydı sil">Sil</button>
        </span>
      `;

      row.querySelector('.cancel-delete-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        confirmingDeleteIndex = null;
        renderScheduleList(lastActiveSlotKey);
        requestAnimationFrame(() => applyScale(currentWidth));
      });
      row.querySelector('.confirm-delete-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        deleteScheduleRow(index);
      });
      scheduleListItems.appendChild(row);
      return;
    }

    if (editingScheduleIndex === index) {
      row.innerHTML = `
        <div class="edit-group">
          <input class="schedule-edit-input name-input" style="width: calc(82px * var(--scale))" value="${escapeHtml(slot.name)}" aria-label="Saat adı">
          <select class="schedule-edit-select type-input" aria-label="Saat türü">
            <option value="lesson" ${slot.type === 'lesson' ? 'selected' : ''}>Ders</option>
            <option value="break" ${slot.type === 'break' ? 'selected' : ''}>Ara</option>
          </select>
        </div>
        <div class="edit-group">
          <input class="schedule-edit-input start-input" type="time" value="${escapeHtml(slot.start)}" aria-label="Başlangıç">
          <span class="edit-dash">-</span>
          <input class="schedule-edit-input end-input" type="time" value="${escapeHtml(slot.end)}" aria-label="Bitiş">
          <button class="schedule-action-btn action-save save-row-btn" title="Kaydet">✓</button>
          <button class="schedule-action-btn action-cancel cancel-row-btn" title="İptal">×</button>
        </div>
      `;

      row.querySelector('.save-row-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        saveScheduleRow(index, row);
      });
      row.querySelector('.cancel-row-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        if (addingScheduleIndex === index) {
          schedule.splice(index, 1);
          addingScheduleIndex = null;
        }
        editingScheduleIndex = null;
        renderScheduleList(lastActiveSlotKey);
        requestAnimationFrame(() => applyScale(currentWidth));
      });
      scheduleListItems.appendChild(row);
      return;
    }

    const nameText = escapeHtml(slot.name);
    const startText = escapeHtml(slot.start);
    const endText = escapeHtml(slot.end);
    row.innerHTML = `
      <span class="row-left">
        <span class="row-dot ${isCurrent ? 'row-dot--current' : (isLesson ? 'row-dot--lesson' : 'row-dot--break')}"></span>
        <span class="row-name">${nameText}</span>
        ${isCurrent ? '<span class="row-now-badge">ŞU AN</span>' : ''}
      </span>
      <span class="row-right ${isCurrent ? 'row-right--current' : ''}">
        <span>${startText} - ${endText}</span>
        <button class="schedule-action-btn action-edit edit-row-btn" title="Düzenle">✎</button>
        <button class="schedule-action-btn action-delete delete-row-btn" title="Sil">×</button>
      </span>
    `;

    row.querySelector('.edit-row-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      confirmingDeleteIndex = null;
      let targetIndex = index;
      if (addingScheduleIndex !== null) {
        if (addingScheduleIndex < targetIndex) targetIndex -= 1;
        schedule.splice(addingScheduleIndex, 1);
        addingScheduleIndex = null;
      }
      editingScheduleIndex = targetIndex;
      renderScheduleList(lastActiveSlotKey);
      requestAnimationFrame(() => applyScale(currentWidth));
    });
    row.querySelector('.delete-row-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      let targetIndex = index;
      if (addingScheduleIndex !== null) {
        if (addingScheduleIndex < targetIndex) targetIndex -= 1;
        schedule.splice(addingScheduleIndex, 1);
        addingScheduleIndex = null;
      }
      confirmingDeleteIndex = targetIndex;
      editingScheduleIndex = null;
      renderScheduleList(lastActiveSlotKey);
      requestAnimationFrame(() => applyScale(currentWidth));
    });

    scheduleListItems.appendChild(row);
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

async function persistSchedule(successMsg = null) {
  if (!(window.pywebview && window.pywebview.api)) {
    console.error("Program kaydı için Python API hazır değil.");
    return false;
  }

  try {
    const result = await window.pywebview.api.save_schedule(schedule);
    if (!result.success) {
      showToast(`Kayıt yapılamadı: ${result.error}`, 'error', 4000);
      return false;
    }
    if (Array.isArray(result.schedule)) {
      schedule = result.schedule;
    }
    lastScheduleSignature = JSON.stringify(schedule);
    editingScheduleIndex = null;
    addingScheduleIndex = null;
    updateSchedule(true, true);
    if (successMsg) {
      showToast(successMsg, 'success', 2200);
    }
    requestAnimationFrame(() => applyScale(currentWidth));
    return true;
  } catch (err) {
    showToast(`Kayıt yapılamadı: ${err}`, 'error', 4000);
    return false;
  }
}

async function saveScheduleRow(index, row) {
  const name = row.querySelector('.name-input').value.trim();
  const type = row.querySelector('.type-input').value;
  const start = row.querySelector('.start-input').value;
  const end = row.querySelector('.end-input').value;

  if (!name) {
    showToast("Saat adı boş olamaz.", 'error');
    return;
  }
  if (!start || !end) {
    showToast("Başlangıç ve bitiş saatlerini girin.", 'error');
    return;
  }
  if (end <= start) {
    showToast("Bitiş saati başlangıç saatinden sonra olmalıdır.", 'error');
    return;
  }

  const previousSlot = schedule[index];
  schedule[index] = { name, type, start, end };
  const ok = await persistSchedule("Ders programı kaydedildi.");
  if (!ok) {
    schedule[index] = previousSlot;
  }
}

async function deleteScheduleRow(index) {
  confirmingDeleteIndex = null;
  const removed = schedule.splice(index, 1);
  const ok = await persistSchedule("Saat kaydı silindi.");
  if (!ok && removed.length) {
    schedule.splice(index, 0, removed[0]);
    renderScheduleList(lastActiveSlotKey);
  }
}

function setEventStartButtonState(text, styleClass) {
  eventStartBtn.textContent = text;
  eventStartBtn.className = `event-chip ${styleClass} font-mono-num`;
}

window.setEventPreset = function (minutes) {
  isEventRunning = false;
  eventHasStarted = false;
  eventFinished = false;
  eventEndTime = null;
  lastEventMinute = null;
  eventTotalSeconds = minutes * 60;
  eventRemainingSeconds = eventTotalSeconds;
  setEventStartButtonState("Başlat", "chip-emerald");
  updateEventPresetLabels();
  updateSchedule();
};

function updateEventPresetLabels() {
  eventPresetButtons.forEach((button) => {
    const minutes = button.dataset.eventMinutes;
    button.textContent = `${eventHasStarted ? '+' : ''}${minutes}dk`;
  });
}

function addEventMinutes(minutes) {
  const wasFinished = eventFinished;
  if (isEventRunning && eventEndTime !== null) {
    eventRemainingSeconds = Math.max(0, Math.ceil((eventEndTime - Date.now()) / 1000));
  }

  eventTotalSeconds += minutes * 60;
  eventRemainingSeconds += minutes * 60;
  eventFinished = false;

  if (isEventRunning) {
    eventEndTime = Date.now() + eventRemainingSeconds * 1000;
  }

  if (wasFinished && eventRemainingSeconds > 0) {
    isEventRunning = true;
    eventEndTime = Date.now() + eventRemainingSeconds * 1000;
    lastEventMinute = Math.ceil(eventRemainingSeconds / 60);
    setEventStartButtonState("Duraklat", "chip-amber");
  }

  updateSchedule();
}

eventPresetButtons.forEach((button) => {
  button.addEventListener('click', (e) => {
    e.stopPropagation();
    const minutes = Number(button.dataset.eventMinutes);
    if (eventHasStarted) {
      addEventMinutes(minutes);
    } else {
      window.setEventPreset(minutes);
    }
  });
});

function applyCustomEventMinutes() {
  const minutes = Number.parseInt(customMinInput.value, 10);
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 180) {
    customMinInput.value = "";
    customMinInput.classList.add('input-error');
    window.setTimeout(() => {
      customMinInput.classList.remove('input-error');
    }, 700);
    return;
  }

  if (eventHasStarted) {
    addEventMinutes(minutes);
  } else {
    window.setEventPreset(minutes);
  }
  customMinInput.value = "";
}

customMinInput.addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key === 'Enter') {
    e.preventDefault();
    applyCustomEventMinutes();
  }
});

customMinInput.addEventListener('change', () => {
  if (customMinInput.value !== "") {
    applyCustomEventMinutes();
  }
});

eventStartBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  const shouldChimeAtStart = !eventHasStarted || eventFinished;
  if (eventFinished) {
    eventRemainingSeconds = eventTotalSeconds;
    eventFinished = false;
  }
  isEventRunning = !isEventRunning;
  if (isEventRunning) {
    eventHasStarted = true;
    lastEventMinute = Math.ceil(eventRemainingSeconds / 60);
    resumeEventAudioContext();
    if (shouldChimeAtStart) playEventMinuteChime();
    eventEndTime = Date.now() + (eventRemainingSeconds * 1000);
    setEventStartButtonState("Duraklat", "chip-amber");
  } else {
    if (eventEndTime) {
      eventRemainingSeconds = Math.max(0, Math.ceil((eventEndTime - Date.now()) / 1000));
    }
    eventEndTime = null;
    setEventStartButtonState("Devam", "chip-emerald");
  }
  updateEventPresetLabels();
  updateSchedule();
});

eventResetBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  isEventRunning = false;
  eventHasStarted = false;
  eventFinished = false;
  eventEndTime = null;
  lastEventMinute = null;
  eventRemainingSeconds = eventTotalSeconds;
  setEventStartButtonState("Başlat", "chip-emerald");
  updateEventPresetLabels();
  updateSchedule();
});

function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function triggerTransitionBell(transitionId, slot = 'lesson') {
  if (!transitionId || transitionId === lastBellTransitionId) return;
  lastBellTransitionId = transitionId;
  playBellSound(slot);
}

window.onBackendSlotTransition = function (transitionId, slot = 'lesson') {
  triggerTransitionBell(transitionId, slot);
  updateSchedule();
};

function updateSchedule(forceRenderList = false, suppressBell = false) {
  const now = new Date();
  const currentSeconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

  // 1. Ders / Teneffüs Hesaplaması
  let activeSlot = null;
  for (const slot of schedule) {
    const startSec = timeToSeconds(slot.start);
    const endSec = timeToSeconds(slot.end);
    if (currentSeconds >= startSec && currentSeconds < endSec) {
      activeSlot = { ...slot, startSec, endSec };
      break;
    }
  }

  let currentSlotKey = null;
  let lessonRemainingText = now.toLocaleTimeString('tr-TR', { hour12: false });
  const todayActive = isTodayActiveDay(now);
  const nextKey = activeSlot ? `${activeSlot.name}_${activeSlot.start}` : "DERS_DISI";

  if (todayActive && !isInitialLoad && !suppressBell && lastActiveSlotKey !== null && lastActiveSlotKey !== nextKey) {
    const transitionId = `${formatDateKey(now)}_${lastActiveSlotKey}_to_${nextKey}`;
    const bellSlot = (activeSlot && activeSlot.type === 'lesson') ? 'lesson' : 'break';
    triggerTransitionBell(transitionId, bellSlot);
  }
  lastActiveSlotKey = nextKey;

  if (activeSlot) {
    currentSlotKey = nextKey;
    const remaining = activeSlot.endSec - currentSeconds;
    const mins = Math.floor(remaining / 60);
    const secs = remaining % 60;
    lessonRemainingText = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  // 2. Etkinlik Sayacı Geri Sayımı
  if (isEventRunning && eventEndTime !== null) {
    const diffMs = eventEndTime - Date.now();
    eventRemainingSeconds = Math.max(0, Math.ceil(diffMs / 1000));
    const currentEventMinute = Math.ceil(eventRemainingSeconds / 60);

    if (lastEventMinute !== null && currentEventMinute < lastEventMinute && currentEventMinute > 0) {
      playEventMinuteChime();
    }
    lastEventMinute = currentEventMinute;

    if (eventRemainingSeconds === 0) {
      isEventRunning = false;
      eventEndTime = null;
      eventFinished = true;
      setEventStartButtonState("Tekrar", "chip-emerald");
      playEventAlarm();
    }
  }

  // 3. Ekran Görünümü
  mainPanel.classList.remove('warning-mode', 'critical-mode');
  timerDisplay.classList.remove('timer-warning', 'timer-critical');

  if (isEventMode) {
    mainPanel.classList.remove('break-mode', 'idle-mode');
    mainPanel.classList.add('event-mode');

    const eMins = Math.floor(eventRemainingSeconds / 60);
    const eSecs = eventRemainingSeconds % 60;
    timerDisplay.textContent = `${String(eMins).padStart(2, '0')}:${String(eSecs).padStart(2, '0')}`;

    if (eventFinished) {
      mainPanel.classList.add('critical-mode');
      timerDisplay.classList.add('timer-critical');
      if (!isEditingEventTitle) {
        const doneLabel = customEventTitle ? `${escapeHtml(customEventTitle)} — SÜRE DOLDU` : 'ETKİNLİK SÜRESİ DOLDU';
        sessionTitle.innerHTML = doneLabel;
        sessionTitle.className = 'font-mono-num theme-rose';
        sessionTitle.title = '';
      }
      sessionTag.textContent = 'BİTTİ';
      sessionTag.className = 'font-mono-num tag-rose';
      statusPing.className = 'status-ping status-rose';
      statusDot.className = 'status-dot status-rose';
      progressBar.style.width = '0%';
      progressBar.className = 'bar-critical';
    } else {
      const isEventCritical = isEventRunning && eventRemainingSeconds <= 10;
      const isEventWarning = isEventRunning && !isEventCritical && eventRemainingSeconds <= 60;

      if (!isEditingEventTitle) {
        const displayEventName = escapeHtml(customEventTitle || 'ETKİNLİK SAYACI');
        sessionTitle.innerHTML = `${displayEventName} <span class="title-meta">• ${Math.floor(eventTotalSeconds / 60)} dk</span>`;
        sessionTitle.className = `font-mono-num editable-title ${isEventCritical ? 'theme-rose' : (isEventWarning ? 'theme-amber' : 'theme-purple')}`;
        sessionTitle.title = 'Etkinlik adını düzenlemek için tıklayın';
      }
      sessionTag.textContent = isEventRunning ? 'ÇALIŞIYOR' : 'HAZIR';
      sessionTag.className = `font-mono-num ${isEventCritical ? 'tag-rose' : (isEventWarning ? 'tag-amber' : 'tag-purple')}`;
      statusPing.className = isEventRunning
        ? `status-ping ${isEventCritical ? 'status-rose' : (isEventWarning ? 'status-amber' : 'status-purple')}`
        : 'hidden';
      statusDot.className = `status-dot ${isEventCritical ? 'status-rose' : (isEventWarning ? 'status-amber' : 'status-purple')}`;
      const ePct = eventTotalSeconds > 0 ? (eventRemainingSeconds / eventTotalSeconds) * 100 : 0;
      progressBar.style.width = `${ePct}%`;

      if (isEventCritical) {
        mainPanel.classList.add('critical-mode');
        timerDisplay.classList.add('timer-critical');
        progressBar.className = 'bar-critical';
      } else if (isEventWarning) {
        mainPanel.classList.add('warning-mode');
        timerDisplay.classList.add('timer-warning');
        progressBar.className = 'bar-warning';
      } else {
        progressBar.className = 'bar-purple';
      }
    }

    if (!todayActive) {
      mainPanel.classList.remove('break-mode');
      mainPanel.classList.add('idle-mode');
      sessionTitle.textContent = 'BUGÜN ZİL KAPALI';
      sessionTitle.className = 'font-mono-num theme-idle';
      timerDisplay.textContent = now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
      sessionTag.textContent = 'PASİF GÜN';
      sessionTag.className = 'font-mono-num tag-idle';
      statusPing.className = 'hidden';
      statusDot.className = 'status-dot status-idle';
      progressBar.style.width = '0%';
      progressBar.className = 'bar-cyan';
      secondaryDisplay.textContent = now.toLocaleTimeString('tr-TR', { hour12: false });
    } else if (activeSlot) {
      const shortName = activeSlot.type === "lesson" ? escapeHtml(activeSlot.name) : "ARA";
      secondaryDisplay.innerHTML = `<span class="secondary-accent">${shortName}: ${lessonRemainingText}</span>`;
    } else {
      secondaryDisplay.textContent = now.toLocaleTimeString('tr-TR', { hour12: false });
    }

  } else {
    mainPanel.classList.remove('event-mode');
    sessionTitle.title = '';

    if (!todayActive) {
      mainPanel.classList.remove('break-mode');
      mainPanel.classList.add('idle-mode');
      sessionTitle.textContent = 'BUGÜN ZİL KAPALI';
      sessionTitle.className = 'font-mono-num theme-idle';
      timerDisplay.textContent = now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
      sessionTag.textContent = 'PASİF GÜN';
      sessionTag.className = 'font-mono-num tag-idle';
      statusPing.className = 'hidden';
      statusDot.className = 'status-dot status-idle';
      progressBar.style.width = '0%';
      progressBar.className = 'bar-cyan';
      secondaryDisplay.textContent = now.toLocaleTimeString('tr-TR', { hour12: false });
    } else if (activeSlot) {
      mainPanel.classList.remove('idle-mode');
      secondaryDisplay.textContent = now.toLocaleTimeString('tr-TR', { hour12: false });
      const remaining = activeSlot.endSec - currentSeconds;
      const total = activeSlot.endSec - activeSlot.startSec;
      timerDisplay.textContent = lessonRemainingText;
      const pct = Math.max(0, Math.min(100, (remaining / total) * 100));
      progressBar.style.width = `${pct}%`;

      const safeName = escapeHtml(activeSlot.name);
      const safeStart = escapeHtml(activeSlot.start);
      const safeEnd = escapeHtml(activeSlot.end);
      const isCritical = remaining <= 10;
      const isWarning = !isCritical && remaining <= 60;

      if (activeSlot.type === "lesson") {
        mainPanel.classList.remove('break-mode');
        sessionTitle.innerHTML = `${safeName} <span class="title-meta">• ${safeStart}-${safeEnd}</span>`;
        sessionTitle.className = `font-mono-num ${isCritical ? 'theme-rose' : (isWarning ? 'theme-amber' : 'theme-cyan')}`;
        sessionTag.textContent = isCritical ? 'SON SANİYELER' : 'DERS';
        sessionTag.className = `font-mono-num ${isCritical ? 'tag-rose' : (isWarning ? 'tag-amber' : 'tag-cyan')}`;
        statusPing.className = `status-ping ${isCritical ? 'status-rose' : (isWarning ? 'status-amber' : 'status-cyan')}`;
        statusDot.className = `status-dot ${isCritical ? 'status-rose' : (isWarning ? 'status-amber' : 'status-cyan')}`;
      } else {
        mainPanel.classList.add('break-mode');
        sessionTitle.innerHTML = `${safeName} <span class="title-meta">• ${safeStart}-${safeEnd}</span>`;
        sessionTitle.className = `font-mono-num ${isCritical ? 'theme-rose' : 'theme-amber'}`;
        sessionTag.textContent = isCritical ? 'SON SANİYELER' : 'ARA';
        sessionTag.className = `font-mono-num ${isCritical ? 'tag-rose' : 'tag-amber'}`;
        statusPing.className = `status-ping ${isCritical ? 'status-rose' : 'status-amber'}`;
        statusDot.className = `status-dot ${isCritical ? 'status-rose' : 'status-amber'}`;
      }

      if (isCritical) {
        mainPanel.classList.add('critical-mode');
        timerDisplay.classList.add('timer-critical');
        progressBar.className = 'bar-critical';
      } else if (isWarning) {
        mainPanel.classList.add('warning-mode');
        timerDisplay.classList.add('timer-warning');
        progressBar.className = 'bar-warning';
      } else {
        progressBar.className = activeSlot.type === "lesson" ? 'bar-cyan' : 'bar-amber';
      }
    } else {
      mainPanel.classList.remove('break-mode');
      mainPanel.classList.add('idle-mode');
      timerDisplay.textContent = now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
      sessionTag.textContent = 'BEKLEMEDE';
      sessionTag.className = 'font-mono-num tag-idle';
      statusPing.className = 'hidden';
      statusDot.className = 'status-dot status-idle';
      progressBar.style.width = '0%';
      progressBar.className = 'bar-cyan';

      const nextInfo = findNextSlot(currentSeconds);
      if (nextInfo && !nextInfo.isTomorrow) {
        sessionTitle.innerHTML = `SONRAKİ: ${escapeHtml(nextInfo.slot.name)} <span class="title-meta">• ${escapeHtml(nextInfo.slot.start)}</span>`;
        sessionTitle.className = 'font-mono-num theme-idle';
        secondaryDisplay.innerHTML = `<span class="secondary-next">${formatCountdownShort(nextInfo.diffSeconds)}</span>`;
      } else if (nextInfo && nextInfo.isTomorrow) {
        sessionTitle.innerHTML = `DERS PROGRAMI DIŞI <span class="title-meta">• Yarın ${escapeHtml(nextInfo.slot.start)}</span>`;
        sessionTitle.className = 'font-mono-num theme-idle';
        secondaryDisplay.textContent = now.toLocaleTimeString('tr-TR', { hour12: false });
      } else {
        sessionTitle.textContent = 'DERS PROGRAMI DIŞI';
        sessionTitle.className = 'font-mono-num theme-idle';
        secondaryDisplay.textContent = now.toLocaleTimeString('tr-TR', { hour12: false });
      }
    }
  }

  isInitialLoad = false;
  if (
    isListOpen &&
    editingScheduleIndex === null &&
    confirmingDeleteIndex === null &&
    (forceRenderList || currentSlotKey !== lastRenderedSlotKey)
  ) {
    renderScheduleList(currentSlotKey);
  }
}

updateSchedule();
setInterval(updateSchedule, 1000);

// Etkinlik Sayacı Modunu Aç / Kapat
toggleEventBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  isEventMode = !isEventMode;
  isEditingEventTitle = false;

  eventBar.classList.toggle('hidden', !isEventMode);
  toggleEventBtn.classList.toggle('active-purple', isEventMode);
  updateSchedule();
  requestAnimationFrame(() => applyScale(currentWidth));
});

function closeScheduleDrawer() {
  if (!isListOpen) return;
  isListOpen = false;
  scheduleDrawer.classList.add('hidden');
  toggleListBtn.classList.remove('active-cyan');
  syncControlsVisibility();
}

// Ders Saatleri Listesini Aç / Kapat
toggleListBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  isListOpen = !isListOpen;

  scheduleDrawer.classList.toggle('hidden', !isListOpen);
  toggleListBtn.classList.toggle('active-cyan', isListOpen);
  syncControlsVisibility();

  if (isListOpen) {
    renderScheduleList(lastActiveSlotKey);
    requestAnimationFrame(() => applyScale(currentWidth));
  } else {
    applyScale(currentWidth);
  }
});

// Ayarlar Menüsünü Aç / Kapat
settingsBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  isSettingsOpen = !isSettingsOpen;
  settingsPanel.classList.toggle('hidden', !isSettingsOpen);
  settingsBtn.classList.toggle('active-cyan', isSettingsOpen);
  if (!isSettingsOpen) {
    closeScheduleDrawer();
  }
  syncControlsVisibility();
  requestAnimationFrame(() => applyScale(currentWidth));
});

function minutesToTimeStr(totalMinutes) {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMinutes));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function suggestNextSlotTimes() {
  if (!schedule.length) {
    return { start: "08:30", end: "09:15" };
  }
  const last = schedule[schedule.length - 1];
  const lastEndMin = Math.floor(timeToSeconds(last.end) / 60);
  if (lastEndMin >= 23 * 60 + 50) {
    return { start: "08:30", end: "09:15" };
  }
  const startMin = lastEndMin;
  const endMin = Math.min(23 * 60 + 59, startMin + 45);
  return {
    start: minutesToTimeStr(startMin),
    end: minutesToTimeStr(endMin),
  };
}

document.getElementById('add-schedule-btn').addEventListener('click', (e) => {
  e.stopPropagation();
  confirmingDeleteIndex = null;

  // Zaten kaydedilmemiş yeni saat taslağı açıksa yeni hayalet satır oluşturma
  if (addingScheduleIndex !== null && editingScheduleIndex === addingScheduleIndex) {
    const existingInput = scheduleListItems.querySelector('.name-input');
    if (existingInput) {
      existingInput.focus();
      existingInput.select();
    }
    scheduleDrawer.scrollTop = scheduleDrawer.scrollHeight;
    return;
  }

  if (addingScheduleIndex !== null) {
    schedule.splice(addingScheduleIndex, 1);
    addingScheduleIndex = null;
  }
  if (editingScheduleIndex !== null) {
    editingScheduleIndex = null;
  }

  const { start, end } = suggestNextSlotTimes();
  const newSlot = { name: "Yeni Saat", type: "lesson", start, end };
  schedule.push(newSlot);
  editingScheduleIndex = schedule.length - 1;
  addingScheduleIndex = editingScheduleIndex;
  renderScheduleList(lastActiveSlotKey);
  requestAnimationFrame(() => {
    applyScale(currentWidth);
    scheduleDrawer.scrollTop = scheduleDrawer.scrollHeight;
    const nameInput = scheduleListItems.querySelector('.name-input');
    if (nameInput) {
      nameInput.focus();
      nameInput.select();
    }
  });
});

soundBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  isMuted = !isMuted;
  applyMuteUI();
  saveAppSettings({ is_muted: isMuted });
  if (isMuted) {
    stopBellSound();
  } else {
    resumeEventAudioContext();
  }
});

pinBtn.addEventListener('click', async (e) => {
  e.stopPropagation();
  isOnTop = !isOnTop;
  applyPinUI();
  if (window.pywebview && window.pywebview.api && window.pywebview.api.set_on_top) {
    const res = await window.pywebview.api.set_on_top(isOnTop);
    if (res && !res.success) {
      isOnTop = !isOnTop;
      applyPinUI();
      showToast(`Ayarlanamadı: ${res.error}`, 'error', 2600);
      return;
    }
  }
  showToast(isOnTop ? "Her zaman üstte: Açık" : "Her zaman üstte: Kapalı", 'info', 1800);
});

opacitySlider.addEventListener('input', (e) => {
  e.stopPropagation();
  const pct = Number(opacitySlider.value);
  currentOpacity = Math.round(pct) / 100;
  opacityValue.textContent = `%${Math.round(pct)}`;
  if (window.pywebview && window.pywebview.api && window.pywebview.api.set_opacity) {
    window.pywebview.api.set_opacity(currentOpacity, false);
  }
});

opacitySlider.addEventListener('change', (e) => {
  e.stopPropagation();
  const pct = Number(opacitySlider.value);
  currentOpacity = Math.round(pct) / 100;
  applyOpacityUI();
  if (window.pywebview && window.pywebview.api && window.pywebview.api.set_opacity) {
    window.pywebview.api.set_opacity(currentOpacity, true);
  }
});

volumeSlider.addEventListener('input', (e) => {
  e.stopPropagation();
  const pct = Number(volumeSlider.value);
  currentVolume = Math.round(pct) / 100;
  volumeValue.textContent = `%${Math.round(pct)}`;
  applyAudioVolume();
});

volumeSlider.addEventListener('change', (e) => {
  e.stopPropagation();
  const pct = Number(volumeSlider.value);
  currentVolume = Math.round(pct) / 100;
  applyVolumeUI();
  saveAppSettings({ volume: currentVolume });
});

soundPreviewButtons.forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const slot = btn.dataset.previewSlot;
    toggleManualBellSound(slot);
  });
});

soundChooseButtons.forEach((btn) => {
  btn.addEventListener('click', async (e) => {
    e.stopPropagation();
    const slot = btn.dataset.chooseSlot;
    if (!(window.pywebview && window.pywebview.api && window.pywebview.api.choose_sound_file)) return;
    try {
      const res = await window.pywebview.api.choose_sound_file(slot);
      if (!res || res.cancelled) return;
      if (!res.success) {
        showToast(`${SOUND_LABELS[slot]} seçilemedi: ${res.error}`, 'error', 3500);
        return;
      }
      stopBellSound();
      soundPlayers[slot].src = res.data;
      applySoundInfoUI(slot, res.filename, Boolean(res.is_custom));
      showToast(`${SOUND_LABELS[slot]} değişti: ${res.filename}`, 'success', 2500);
      requestAnimationFrame(() => applyScale(currentWidth));
    } catch (err) {
      showToast(`Ses seçilemedi: ${err}`, 'error', 3500);
    }
  });
});

soundResetButtons.forEach((btn) => {
  btn.addEventListener('click', async (e) => {
    e.stopPropagation();
    const slot = btn.dataset.resetSlot;
    if (!(window.pywebview && window.pywebview.api && window.pywebview.api.reset_sound_file)) return;
    try {
      const res = await window.pywebview.api.reset_sound_file(slot);
      if (!res || !res.success) {
        showToast(`Varsayılan ses yüklenemedi`, 'error', 3000);
        return;
      }
      stopBellSound();
      soundPlayers[slot].src = res.data;
      applySoundInfoUI(slot, res.filename, Boolean(res.is_custom));
      showToast(`${SOUND_LABELS[slot]} varsayılana döndü.`, 'info', 2200);
      requestAnimationFrame(() => applyScale(currentWidth));
    } catch (err) {
      showToast(`Sıfırlanamadı: ${err}`, 'error', 3000);
    }
  });
});

// Büyük Tahta (Sınav) Modu
function toggleBoardMode() {
  isBoardMode = !isBoardMode;
  if (isBoardMode) {
    widthBeforeBoardMode = currentWidth;
    const availW = (window.screen && window.screen.availWidth) ? window.screen.availWidth : 1366;
    const boardWidth = Math.max(640, Math.min(960, Math.round(availW * 0.62)));
    applyScale(boardWidth);
    showToast("Büyük tahta modu açık (F veya Esc ile çık)", 'info', 2000);
  } else {
    applyScale(widthBeforeBoardMode);
  }
  applyBoardModeUI();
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
  showToast(isEventMinuteChimeEnabled ? "Dakika başı ses: Açık" : "Dakika başı ses: Kapalı", 'info', 1800);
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

// Profil Yönetimi & Dışa / İçe Aktar
profileSelect.addEventListener('change', async (e) => {
  e.stopPropagation();
  const target = profileSelect.value;
  if (!(window.pywebview && window.pywebview.api && window.pywebview.api.switch_profile)) return;
  const res = await window.pywebview.api.switch_profile(target);
  if (!res || !res.success) {
    showToast(`Profil değiştirilemedi: ${res ? res.error : ''}`, 'error', 3000);
    return;
  }
  schedule = Array.isArray(res.schedule) ? res.schedule : [];
  lastScheduleSignature = JSON.stringify(schedule);
  editingScheduleIndex = null;
  addingScheduleIndex = null;
  confirmingDeleteIndex = null;
  renderProfilesUI(res.active, res.names);
  updateSchedule(true, true);
  showToast(`Aktif profil: ${res.active}`, 'success', 2000);
  requestAnimationFrame(() => applyScale(currentWidth));
});

newProfileBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  newProfileRow.classList.remove('hidden');
  newProfileInput.value = '';
  newProfileInput.focus();
  requestAnimationFrame(() => applyScale(currentWidth));
});

cancelProfileBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  newProfileRow.classList.add('hidden');
  requestAnimationFrame(() => applyScale(currentWidth));
});

async function submitNewProfile() {
  const name = newProfileInput.value.trim();
  if (!name) {
    showToast("Profil adı boş olamaz.", 'error', 2200);
    return;
  }
  if (!(window.pywebview && window.pywebview.api && window.pywebview.api.create_profile)) return;
  const res = await window.pywebview.api.create_profile(name, true);
  if (!res || !res.success) {
    showToast(res ? res.error : "Profil oluşturulamadı", 'error', 3000);
    return;
  }
  newProfileRow.classList.add('hidden');
  schedule = Array.isArray(res.schedule) ? res.schedule : [];
  lastScheduleSignature = JSON.stringify(schedule);
  renderProfilesUI(res.active, res.names);
  updateSchedule(true, true);
  showToast(`Profil oluşturuldu: ${res.active}`, 'success', 2200);
  requestAnimationFrame(() => applyScale(currentWidth));
}

saveProfileBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  submitNewProfile();
});

newProfileInput.addEventListener('keydown', (e) => {
  e.stopPropagation();
  if (e.key === 'Enter') {
    e.preventDefault();
    submitNewProfile();
  } else if (e.key === 'Escape') {
    e.preventDefault();
    newProfileRow.classList.add('hidden');
    requestAnimationFrame(() => applyScale(currentWidth));
  }
});

deleteProfileBtn.addEventListener('click', async (e) => {
  e.stopPropagation();
  const target = profileSelect.value;
  if (!(window.pywebview && window.pywebview.api && window.pywebview.api.delete_profile)) return;
  const res = await window.pywebview.api.delete_profile(target);
  if (!res || !res.success) {
    showToast(res ? res.error : "Profil silinemedi", 'error', 3000);
    return;
  }
  schedule = Array.isArray(res.schedule) ? res.schedule : [];
  lastScheduleSignature = JSON.stringify(schedule);
  renderProfilesUI(res.active, res.names);
  updateSchedule(true, true);
  showToast(`"${target}" profili silindi.`, 'info', 2200);
  requestAnimationFrame(() => applyScale(currentWidth));
});

exportScheduleBtn.addEventListener('click', async (e) => {
  e.stopPropagation();
  if (!(window.pywebview && window.pywebview.api && window.pywebview.api.export_schedule_json)) return;
  const res = await window.pywebview.api.export_schedule_json();
  if (!res || res.cancelled) return;
  if (!res.success) {
    showToast(`Dışa aktarılamadı: ${res.error}`, 'error', 3500);
    return;
  }
  showToast(`Dışa aktarıldı: ${res.filename}`, 'success', 2500);
});

importScheduleBtn.addEventListener('click', async (e) => {
  e.stopPropagation();
  if (!(window.pywebview && window.pywebview.api && window.pywebview.api.import_schedule_json)) return;
  const res = await window.pywebview.api.import_schedule_json();
  if (!res || res.cancelled) return;
  if (!res.success) {
    showToast(`İçe aktarılamadı: ${res.error}`, 'error', 4000);
    return;
  }
  schedule = Array.isArray(res.schedule) ? res.schedule : [];
  lastScheduleSignature = JSON.stringify(schedule);
  editingScheduleIndex = null;
  addingScheduleIndex = null;
  confirmingDeleteIndex = null;
  updateSchedule(true, true);
  showToast(`İçe aktarıldı: ${res.filename}`, 'success', 2500);
  requestAnimationFrame(() => applyScale(currentWidth));
});

// Otomatik Program Oluşturucu Sihirbazı
function minutesToTimeStr(totalMinutes) {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

toggleWizardBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  wizardPanel.classList.toggle('hidden');
  toggleWizardBtn.classList.toggle('active-purple', !wizardPanel.classList.contains('hidden'));
  requestAnimationFrame(() => applyScale(currentWidth));
});

wizardCancelBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  wizardPanel.classList.add('hidden');
  toggleWizardBtn.classList.remove('active-purple');
  requestAnimationFrame(() => applyScale(currentWidth));
});

wizardApplyBtn.addEventListener('click', async (e) => {
  e.stopPropagation();
  const startStr = document.getElementById('wiz-start').value;
  const lessonCount = Number.parseInt(document.getElementById('wiz-count').value, 10);
  const lessonMin = Number.parseInt(document.getElementById('wiz-lesson').value, 10);
  const breakMin = Number.parseInt(document.getElementById('wiz-break').value, 10);
  const lunchAfter = Number.parseInt(document.getElementById('wiz-lunch-after').value, 10) || 0;
  const lunchMin = Number.parseInt(document.getElementById('wiz-lunch-min').value, 10) || 45;

  if (!startStr || !Number.isFinite(lessonCount) || lessonCount < 1 || lessonCount > 16) {
    showToast("Geçerli bir başlangıç saati ve ders sayısı (1-16) girin.", 'error', 3000);
    return;
  }
  if (!Number.isFinite(lessonMin) || lessonMin < 5 || !Number.isFinite(breakMin) || breakMin < 1) {
    showToast("Ders ve teneffüs sürelerini kontrol edin.", 'error', 3000);
    return;
  }

  const [sh, sm] = startStr.split(':').map(Number);
  let cursor = sh * 60 + sm;
  const generated = [];

  for (let i = 1; i <= lessonCount; i++) {
    const lessonEnd = cursor + lessonMin;
    if (lessonEnd >= 24 * 60) {
      showToast("Oluşturulan program gün sonunu (23:59) aşıyor.", 'error', 3500);
      return;
    }
    generated.push({
      name: `${i}. Ders`,
      type: 'lesson',
      start: minutesToTimeStr(cursor),
      end: minutesToTimeStr(lessonEnd),
    });
    cursor = lessonEnd;

    if (i < lessonCount) {
      if (lunchAfter > 0 && i === lunchAfter) {
        const lunchEnd = cursor + lunchMin;
        if (lunchEnd >= 24 * 60) {
          showToast("Öğle arası gün sonunu (23:59) aşıyor.", 'error', 3500);
          return;
        }
        generated.push({
          name: 'Öğle Arası',
          type: 'break',
          start: minutesToTimeStr(cursor),
          end: minutesToTimeStr(lunchEnd),
        });
        cursor = lunchEnd;
      } else {
        const breakEnd = cursor + breakMin;
        if (breakEnd >= 24 * 60) {
          showToast("Teneffüs gün sonunu (23:59) aşıyor.", 'error', 3500);
          return;
        }
        generated.push({
          name: `${i}. Teneffüs`,
          type: 'break',
          start: minutesToTimeStr(cursor),
          end: minutesToTimeStr(breakEnd),
        });
        cursor = breakEnd;
      }
    }
  }

  schedule = generated;
  editingScheduleIndex = null;
  addingScheduleIndex = null;
  confirmingDeleteIndex = null;
  const ok = await persistSchedule(`${lessonCount} derslik program oluşturuldu.`);
  if (ok) {
    wizardPanel.classList.add('hidden');
    toggleWizardBtn.classList.remove('active-purple');
    requestAnimationFrame(() => applyScale(currentWidth));
  }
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
  if (e.button !== 0 || isResizing) return;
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
