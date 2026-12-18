// Okul Zili Widget — Ders Programı, Profiller, Dışa/İçe Aktarım ve Sihirbaz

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
        <span class="confirm-text">${escapeHtml(t('confirmDeleteText'))}</span>
        <span class="confirm-actions">
          <button class="schedule-confirm-btn action-cancel cancel-delete-btn" title="${escapeHtml(t('tipCancelDelete'))}">${escapeHtml(t('btnCancel'))}</button>
          <button class="schedule-confirm-btn confirm-delete-btn" title="${escapeHtml(t('tipConfirmDelete'))}">${escapeHtml(t('btnDelete'))}</button>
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
          <div class="float-input-group float-input-group--inline">
            <input id="edit-slot-name-${index}" class="name-input font-mono-num" type="text" required autocomplete="off" placeholder=" " value="${escapeHtml(slot.name)}" aria-label="${escapeHtml(t('labelSlotName'))}">
            <label for="edit-slot-name-${index}" class="font-mono-num">${escapeHtml(t('labelSlotName'))}</label>
          </div>
          <select class="schedule-edit-select type-input" aria-label="${escapeHtml(t('ariaSlotType'))}">
            <option value="lesson" ${slot.type === 'lesson' ? 'selected' : ''}>${escapeHtml(t('optLesson'))}</option>
            <option value="break" ${slot.type === 'break' ? 'selected' : ''}>${escapeHtml(t('optBreak'))}</option>
          </select>
        </div>
        <div class="edit-group">
          <input class="schedule-edit-input start-input" type="time" value="${escapeHtml(slot.start)}" aria-label="${escapeHtml(t('ariaStartTime'))}">
          <span class="edit-dash">-</span>
          <input class="schedule-edit-input end-input" type="time" value="${escapeHtml(slot.end)}" aria-label="${escapeHtml(t('ariaEndTime'))}">
          <button class="schedule-action-btn action-save save-row-btn" title="${escapeHtml(t('tipSave'))}">✓</button>
          <button class="schedule-action-btn action-cancel cancel-row-btn" title="${escapeHtml(t('btnCancel'))}">×</button>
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
        ${isCurrent ? `<span class="row-now-badge">${escapeHtml(t('badgeNow'))}</span>` : ''}
      </span>
      <span class="row-right ${isCurrent ? 'row-right--current' : ''}">
        <span>${startText} - ${endText}</span>
        <button class="schedule-edit-pill edit-row-btn" title="${escapeHtml(t('tipEdit'))}" aria-label="${escapeHtml(t('tipEdit'))}">
          <svg class="schedule-edit-pill-icon" viewBox="0 0 512 512">
            <path d="M410.3 231l11.3-11.3-33.9-33.9-62.1-62.1L291.7 89.8l-11.3 11.3-22.6 22.6L58.6 322.9c-10.4 10.4-18 23.3-22.2 37.4L1 480.7c-2.5 8.4-.2 17.5 6.1 23.7s15.3 8.5 23.7 6.1l120.3-35.4c14.1-4.2 27-11.8 37.4-22.2L387.7 253.7 410.3 231zM160 399.4l-9.1 22.7c-4 3.1-8.5 5.4-13.3 6.9L59.4 452l23-78.1c1.4-4.9 3.8-9.4 6.9-13.3l22.7-9.1v32c0 8.8 7.2 16 16 16h32zM362.7 18.7L348.3 33.2 325.7 55.8 314.3 67.1l33.9 33.9 62.1 62.1 33.9 33.9 11.3-11.3 22.6-22.6 14.5-14.5c25-25 25-65.5 0-90.5L453.3 18.7c-25-25-65.5-25-90.5 0zm-47.4 168l-144 144c-6.2 6.2-16.4 6.2-22.6 0s-6.2-16.4 0-22.6l144-144c6.2-6.2 16.4-6.2 22.6 0s6.2 16.4 0 22.6z"></path>
          </svg>
        </button>
        <button class="schedule-delete-pill delete-row-btn" title="${escapeHtml(t('btnDelete'))}" aria-label="${escapeHtml(t('btnDelete'))}">
          <svg class="schedule-delete-pill-icon" viewBox="0 0 448 512">
            <path d="M135.2 17.7L128 32H32C14.3 32 0 46.3 0 64S14.3 96 32 96H416c17.7 0 32-14.3 32-32s-14.3-32-32-32H320l-7.2-14.3C307.4 6.8 296.3 0 284.2 0H163.8c-12.1 0-23.2 6.8-28.6 17.7zM416 128H32L53.2 467c1.6 25.3 22.6 45 47.9 45H346.9c25.3 0 46.3-19.7 47.9-45L416 128z"></path>
          </svg>
        </button>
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
      showToast(t('toastSaveFailed', { err: result.error }), 'error', 4000);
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
    showToast(t('toastSaveFailed', { err }), 'error', 4000);
    return false;
  }
}

async function saveScheduleRow(index, row) {
  const name = row.querySelector('.name-input').value.trim();
  const type = row.querySelector('.type-input').value;
  const start = row.querySelector('.start-input').value;
  const end = row.querySelector('.end-input').value;

  if (!name) {
    showToast(t('toastSlotNameEmpty'), 'error');
    return;
  }
  if (!start || !end) {
    showToast(t('toastSlotTimeMissing'), 'error');
    return;
  }
  if (end <= start) {
    showToast(t('toastSlotTimeOrder'), 'error');
    return;
  }

  const previousSlot = schedule[index];
  schedule[index] = { name, type, start, end };
  const ok = await persistSchedule(t('toastScheduleSaved'));
  if (!ok) {
    schedule[index] = previousSlot;
  }
}

async function deleteScheduleRow(index) {
  confirmingDeleteIndex = null;
  const removed = schedule.splice(index, 1);
  const ok = await persistSchedule(t('toastSlotDeleted'));
  if (!ok && removed.length) {
    schedule.splice(index, 0, removed[0]);
    renderScheduleList(lastActiveSlotKey);
  }
}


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
  const newSlot = { name: t('newSlotDefaultName'), type: "lesson", start, end };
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


// Profil Yönetimi & Dışa / İçe Aktar
profileSelect.addEventListener('change', async (e) => {
  e.stopPropagation();
  const target = profileSelect.value;
  if (!(window.pywebview && window.pywebview.api && window.pywebview.api.switch_profile)) return;
  const res = await window.pywebview.api.switch_profile(target);
  if (!res || !res.success) {
    showToast(t('toastProfileSwitchFail', { err: res ? res.error : '' }), 'error', 3000);
    return;
  }
  schedule = Array.isArray(res.schedule) ? res.schedule : [];
  lastScheduleSignature = JSON.stringify(schedule);
  editingScheduleIndex = null;
  addingScheduleIndex = null;
  confirmingDeleteIndex = null;
  renderProfilesUI(res.active, res.names);
  updateSchedule(true, true);
  showToast(t('toastProfileActive', { name: res.active }), 'success', 2000);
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
    showToast(t('toastProfileNameEmpty'), 'error', 2200);
    return;
  }
  if (!(window.pywebview && window.pywebview.api && window.pywebview.api.create_profile)) return;
  const res = await window.pywebview.api.create_profile(name, true);
  if (!res || !res.success) {
    showToast(res ? res.error : t('toastProfileCreateFail'), 'error', 3000);
    return;
  }
  newProfileRow.classList.add('hidden');
  schedule = Array.isArray(res.schedule) ? res.schedule : [];
  lastScheduleSignature = JSON.stringify(schedule);
  renderProfilesUI(res.active, res.names);
  updateSchedule(true, true);
  showToast(t('toastProfileCreated', { name: res.active }), 'success', 2200);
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
    showToast(res ? res.error : t('toastProfileDeleteFail'), 'error', 3000);
    return;
  }
  schedule = Array.isArray(res.schedule) ? res.schedule : [];
  lastScheduleSignature = JSON.stringify(schedule);
  renderProfilesUI(res.active, res.names);
  updateSchedule(true, true);
  showToast(t('toastProfileDeleted', { name: target }), 'info', 2200);
  requestAnimationFrame(() => applyScale(currentWidth));
});

exportScheduleBtn.addEventListener('click', async (e) => {
  e.stopPropagation();
  if (!(window.pywebview && window.pywebview.api && window.pywebview.api.export_schedule_json)) return;
  const res = await window.pywebview.api.export_schedule_json();
  if (!res || res.cancelled) return;
  if (!res.success) {
    showToast(t('toastExportFail', { err: res.error }), 'error', 3500);
    return;
  }
  showToast(t('toastExportOk', { file: res.filename }), 'success', 2500);
});

importScheduleBtn.addEventListener('click', async (e) => {
  e.stopPropagation();
  if (!(window.pywebview && window.pywebview.api && window.pywebview.api.import_schedule_json)) return;
  const res = await window.pywebview.api.import_schedule_json();
  if (!res || res.cancelled) return;
  if (!res.success) {
    showToast(t('toastImportFail', { err: res.error }), 'error', 4000);
    return;
  }
  schedule = Array.isArray(res.schedule) ? res.schedule : [];
  lastScheduleSignature = JSON.stringify(schedule);
  editingScheduleIndex = null;
  addingScheduleIndex = null;
  confirmingDeleteIndex = null;
  updateSchedule(true, true);
  showToast(t('toastImportOk', { file: res.filename }), 'success', 2500);
  requestAnimationFrame(() => applyScale(currentWidth));
});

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
    showToast(t('toastWizInvalidCount'), 'error', 3000);
    return;
  }
  if (!Number.isFinite(lessonMin) || lessonMin < 5 || !Number.isFinite(breakMin) || breakMin < 1) {
    showToast(t('toastWizInvalidDur'), 'error', 3000);
    return;
  }

  const [sh, sm] = startStr.split(':').map(Number);
  let cursor = sh * 60 + sm;
  const generated = [];

  for (let i = 1; i <= lessonCount; i++) {
    const lessonEnd = cursor + lessonMin;
    if (lessonEnd >= 24 * 60) {
      showToast(t('toastWizOverflow'), 'error', 3500);
      return;
    }
    generated.push({
      name: t('wizLessonName', { n: i }),
      type: 'lesson',
      start: minutesToTimeStr(cursor),
      end: minutesToTimeStr(lessonEnd),
    });
    cursor = lessonEnd;

    if (i < lessonCount) {
      if (lunchAfter > 0 && i === lunchAfter) {
        const lunchEnd = cursor + lunchMin;
        if (lunchEnd >= 24 * 60) {
          showToast(t('toastWizLunchOverflow'), 'error', 3500);
          return;
        }
        generated.push({
          name: t('wizLunchName'),
          type: 'break',
          start: minutesToTimeStr(cursor),
          end: minutesToTimeStr(lunchEnd),
        });
        cursor = lunchEnd;
      } else {
        const breakEnd = cursor + breakMin;
        if (breakEnd >= 24 * 60) {
          showToast(t('toastWizBreakOverflow'), 'error', 3500);
          return;
        }
        generated.push({
          name: t('wizBreakName', { n: i }),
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
  const ok = await persistSchedule(t('toastWizCreated', { count: lessonCount }));
  if (ok) {
    wizardPanel.classList.add('hidden');
    toggleWizardBtn.classList.remove('active-purple');
    requestAnimationFrame(() => applyScale(currentWidth));
  }
});
