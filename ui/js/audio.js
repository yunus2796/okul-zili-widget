// Okul Zili Widget — Zil ve Etkinlik Sesleri Yönetimi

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
    showToast(t('toastMutedFirst'), 'info', 2200);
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
      showToast(t('toastPinFailed', { err: res.error }), 'error', 2600);
      return;
    }
  }
  showToast(isOnTop ? t('toastPinOn') : t('toastPinOff'), 'info', 1800);
});

opacitySlider.addEventListener('input', (e) => {
  e.stopPropagation();
  const pct = Number(opacitySlider.value);
  currentOpacity = Math.round(pct) / 100;
  opacityValue.textContent = `%${Math.round(pct)}`;
  updateSliderFill(opacitySlider);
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
  updateSliderFill(volumeSlider);
  applyAudioVolume();
});

volumeSlider.addEventListener('change', (e) => {
  e.stopPropagation();
  const pct = Number(volumeSlider.value);
  currentVolume = Math.round(pct) / 100;
  applyVolumeUI();
  saveAppSettings({ volume: currentVolume });
});

soundPreviewInputs.forEach((input) => {
  input.addEventListener('change', (e) => {
    e.stopPropagation();
    const slot = input.dataset.previewSlot;
    if (isMuted) {
      input.checked = false;
      showToast(t('toastMutedFirst'), 'info', 2200);
      return;
    }
    if (input.checked) {
      playSoundSlot(slot);
    } else {
      stopBellSound();
    }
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
        showToast(t('toastSoundChooseFail', { slot: getSoundLabel(slot), err: res.error }), 'error', 3500);
        return;
      }
      stopBellSound();
      soundPlayers[slot].src = res.data;
      applySoundInfoUI(slot, res.filename, Boolean(res.is_custom));
      showToast(t('toastSoundChanged', { slot: getSoundLabel(slot), file: res.filename }), 'success', 2500);
      requestAnimationFrame(() => applyScale(currentWidth));
    } catch (err) {
      showToast(t('toastSoundChooseErr', { err }), 'error', 3500);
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
        showToast(t('toastSoundResetFail'), 'error', 3000);
        return;
      }
      stopBellSound();
      soundPlayers[slot].src = res.data;
      applySoundInfoUI(slot, res.filename, Boolean(res.is_custom));
      showToast(t('toastSoundResetOk', { slot: getSoundLabel(slot) }), 'info', 2200);
      requestAnimationFrame(() => applyScale(currentWidth));
    } catch (err) {
      showToast(t('toastSoundResetErr', { err }), 'error', 3000);
    }
  });
});
