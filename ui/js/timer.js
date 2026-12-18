// Okul Zili Widget — Ders/Teneffüs Zamanlayıcısı ve Etkinlik Sayacı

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
    return t('countdownSec', { s: diffSeconds });
  }
  const totalMins = Math.ceil(diffSeconds / 60);
  if (totalMins < 60) {
    return t('countdownMin', { m: totalMins });
  }
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return mins > 0 ? t('countdownHourMin', { h: hours, m: mins }) : t('countdownHour', { h: hours });
}

function beginEventTitleEdit() {
  if (!isEventMode || eventFinished || isEditingEventTitle) return;
  isEditingEventTitle = true;

  const input = document.createElement('input');
  input.type = 'text';
  input.maxLength = 28;
  input.className = 'event-title-input font-mono-num';
  input.placeholder = t('eventTitlePlaceholder');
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
  setEventStartButtonState(t('btnStart'), "chip-emerald");
  updateEventPresetLabels();
  updateSchedule();
};

function updateEventPresetLabels() {
  const unit = t('unitMinShort');
  eventPresetButtons.forEach((button) => {
    const minutes = button.dataset.eventMinutes;
    button.textContent = `${eventHasStarted ? '+' : ''}${minutes}${unit}`;
  });
}

function syncEventButtonsLanguage() {
  updateEventPresetLabels();
  if (eventFinished) {
    setEventStartButtonState(t('btnRestart'), "chip-emerald");
  } else if (isEventRunning) {
    setEventStartButtonState(t('btnPause'), "chip-amber");
  } else if (eventHasStarted) {
    setEventStartButtonState(t('btnResume'), "chip-emerald");
  } else {
    setEventStartButtonState(t('btnStart'), "chip-emerald");
  }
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
    setEventStartButtonState(t('btnPause'), "chip-amber");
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
    setEventStartButtonState(t('btnPause'), "chip-amber");
  } else {
    if (eventEndTime) {
      eventRemainingSeconds = Math.max(0, Math.ceil((eventEndTime - Date.now()) / 1000));
    }
    eventEndTime = null;
    setEventStartButtonState(t('btnResume'), "chip-emerald");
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
  setEventStartButtonState(t('btnStart'), "chip-emerald");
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
      setEventStartButtonState(t('btnRestart'), "chip-emerald");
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
        const doneLabel = customEventTitle
          ? t('eventTimeUpCustom', { name: escapeHtml(customEventTitle) })
          : t('eventTimeUp');
        sessionTitle.innerHTML = doneLabel;
        sessionTitle.className = 'font-mono-num theme-rose';
        sessionTitle.title = '';
      }
      sessionTag.textContent = t('tagDone');
      sessionTag.className = 'font-mono-num tag-rose';
      statusPing.className = 'status-ping status-rose';
      statusDot.className = 'status-dot status-rose';
      progressBar.style.width = '0%';
      progressBar.className = 'bar-critical';
    } else {
      const isEventCritical = isEventRunning && eventRemainingSeconds <= 10;
      const isEventWarning = isEventRunning && !isEventCritical && eventRemainingSeconds <= 60;

      if (!isEditingEventTitle) {
        const displayEventName = escapeHtml(customEventTitle || t('eventTitleDefault'));
        sessionTitle.innerHTML = `${displayEventName} <span class="title-meta">• ${Math.floor(eventTotalSeconds / 60)} ${t('unitMinShort')}</span>`;
        sessionTitle.className = `font-mono-num editable-title ${isEventCritical ? 'theme-rose' : (isEventWarning ? 'theme-amber' : 'theme-purple')}`;
        sessionTitle.title = t('tipEditEventTitle');
      }
      sessionTag.textContent = isEventRunning ? t('tagRunning') : t('tagReady');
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
      sessionTitle.textContent = t('bellOffToday');
      sessionTitle.className = 'font-mono-num theme-idle';
      timerDisplay.textContent = now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
      sessionTag.textContent = t('tagOffDay');
      sessionTag.className = 'font-mono-num tag-idle';
      statusPing.className = 'hidden';
      statusDot.className = 'status-dot status-idle';
      progressBar.style.width = '0%';
      progressBar.className = 'bar-cyan';
      secondaryDisplay.textContent = now.toLocaleTimeString('tr-TR', { hour12: false });
    } else if (activeSlot) {
      const shortName = activeSlot.type === "lesson" ? escapeHtml(activeSlot.name) : t('shortBreak');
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
      sessionTitle.textContent = t('bellOffToday');
      sessionTitle.className = 'font-mono-num theme-idle';
      timerDisplay.textContent = now.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
      sessionTag.textContent = t('tagOffDay');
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
        sessionTag.textContent = isCritical ? t('tagFinalSeconds') : t('tagLesson');
        sessionTag.className = `font-mono-num ${isCritical ? 'tag-rose' : (isWarning ? 'tag-amber' : 'tag-cyan')}`;
        statusPing.className = `status-ping ${isCritical ? 'status-rose' : (isWarning ? 'status-amber' : 'status-cyan')}`;
        statusDot.className = `status-dot ${isCritical ? 'status-rose' : (isWarning ? 'status-amber' : 'status-cyan')}`;
      } else {
        mainPanel.classList.add('break-mode');
        sessionTitle.innerHTML = `${safeName} <span class="title-meta">• ${safeStart}-${safeEnd}</span>`;
        sessionTitle.className = `font-mono-num ${isCritical ? 'theme-rose' : 'theme-amber'}`;
        sessionTag.textContent = isCritical ? t('tagFinalSeconds') : t('tagBreak');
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
      sessionTag.textContent = t('tagIdle');
      sessionTag.className = 'font-mono-num tag-idle';
      statusPing.className = 'hidden';
      statusDot.className = 'status-dot status-idle';
      progressBar.style.width = '0%';
      progressBar.className = 'bar-cyan';

      const nextInfo = findNextSlot(currentSeconds);
      if (nextInfo && !nextInfo.isTomorrow) {
        sessionTitle.innerHTML = `${escapeHtml(t('nextPrefix'))}: ${escapeHtml(nextInfo.slot.name)} <span class="title-meta">• ${escapeHtml(nextInfo.slot.start)}</span>`;
        sessionTitle.className = 'font-mono-num theme-idle';
        secondaryDisplay.innerHTML = `<span class="secondary-next">${formatCountdownShort(nextInfo.diffSeconds)}</span>`;
      } else if (nextInfo && nextInfo.isTomorrow) {
        sessionTitle.innerHTML = `${escapeHtml(t('outsideSchedule'))} <span class="title-meta">• ${escapeHtml(t('tomorrowAt', { time: nextInfo.slot.start }))}</span>`;
        sessionTitle.className = 'font-mono-num theme-idle';
        secondaryDisplay.textContent = now.toLocaleTimeString('tr-TR', { hour12: false });
      } else {
        sessionTitle.textContent = t('outsideSchedule');
        sessionTitle.className = 'font-mono-num theme-idle';
        secondaryDisplay.textContent = now.toLocaleTimeString('tr-TR', { hour12: false });
      }
    }
  }

  if (!isEventMode) {
    sessionTitle.title = sessionTitle.textContent.trim();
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
