// Okul Zili Widget — Çoklu Dil (TR / EN) Sözlüğü ve Yardımcıları

const I18N = {
  tr: {
    appTitle: 'Okul Zili Widget',
    loading: 'YÜKLENİYOR...',
    tagAuto: 'OTOMATİK',
    tagLesson: 'DERS',
    tagBreak: 'ARA',
    tagIdle: 'BEKLEMEDE',
    tagFinalSeconds: 'SON SANİYELER',
    tagOffDay: 'PASİF GÜN',
    tagDone: 'BİTTİ',
    tagRunning: 'ÇALIŞIYOR',
    tagReady: 'HAZIR',

    // Üst araç çubuğu
    tipEventToggle: 'Etkinlik Sayacı Aç/Kapat (E)',
    tipBoardModeOff: 'Büyük Tahta Modu (F)',
    tipBoardModeOn: 'Normal Boyuta Dön (F)',
    tipPinOn: 'Her Zaman Üstte: Açık (T)',
    tipPinOff: 'Her Zaman Üstte: Kapalı (T)',
    tipSettings: 'Ayarlar ve Araçlar',
    tipMinimize: 'Sistem Tepsisine Küçült',
    tipClose: 'Uygulamayı Kapat',
    tipResize: 'Boyutlandırmak için sürükleyin',
    tipToastClose: 'Kapat',
    ariaToastClose: 'Bildirimi kapat',

    // Etkinlik sayacı çubuğu
    unitMinShort: 'dk',
    placeholderMin: 'dk',
    tipCustomMin: "Özel dakika yazıp Enter'a basın",
    tipEventChime: 'Her dakika başında kısa bip sesi aç/kapat',
    chimeOn: 'Dk: Açık',
    chimeOff: 'Dk: Kapalı',
    btnStart: 'Başlat',
    btnPause: 'Duraklat',
    btnResume: 'Devam',
    btnRestart: 'Tekrar',
    btnReset: 'Sıfırla',
    eventTitleDefault: 'ETKİNLİK SAYACI',
    eventTimeUp: 'ETKİNLİK SÜRESİ DOLDU',
    eventTimeUpCustom: '{name} — SÜRE DOLDU',
    eventTitlePlaceholder: 'Etkinlik adı...',
    tipEditEventTitle: 'Etkinlik adını düzenlemek için tıklayın',
    shortBreak: 'ARA',

    // Ana başlık durumları
    bellOffToday: 'BUGÜN ZİL KAPALI',
    nextPrefix: 'SONRAKİ',
    outsideSchedule: 'DERS PROGRAMI DIŞI',
    tomorrowAt: 'Yarın {time}',
    countdownSec: '{s} sn kaldı',
    countdownMin: '{m} dk kaldı',
    countdownHourMin: '{h}s {m}dk kaldı',
    countdownHour: '{h} saat kaldı',

    // Ayarlar paneli
    btnSchedule: 'Ders Programı',
    tipScheduleBtn: 'Ders Saatlerini Göster/Gizle (L)',
    tipSoundBtn: 'Zil Sesini Aç/Kapat (M)',
    soundOn: 'Ses: Açık',
    soundOff: 'Ses: Kapalı',
    labelVolume: 'Ses',
    ariaVolume: 'Zil ses seviyesi',
    labelOpacity: 'Opaklık',
    ariaOpacity: 'Pencere opaklığı',
    labelDays: 'Günler',
    dayMonShort: 'Pt',
    dayTueShort: 'Sa',
    dayWedShort: 'Ça',
    dayThuShort: 'Pe',
    dayFriShort: 'Cu',
    daySatShort: 'Ct',
    daySunShort: 'Pz',
    dayMon: 'Pazartesi',
    dayTue: 'Salı',
    dayWed: 'Çarşamba',
    dayThu: 'Perşembe',
    dayFri: 'Cuma',
    daySat: 'Cumartesi',
    daySun: 'Pazar',
    labelTheme: 'Tema',
    themeNeon: 'Koyu Neon',
    themeLight: 'Aydınlık',
    themeLightTip: 'Aydınlık (Akıllı Tahta)',
    themeEmerald: 'Zümrüt',
    themeMidnight: 'Gece Moru',
    labelLang: 'Dil',
    langTrTip: 'Türkçe',
    langEnTip: 'English',

    // Zil sesleri
    bellLesson: 'Ders:',
    bellBreak: 'Teneffüs:',
    bellTimer: 'Sayaç:',
    soundLabelLesson: 'Ders zili',
    soundLabelBreak: 'Teneffüs zili',
    soundLabelTimer: 'Sayaç zili',
    tipPlayLesson: 'Ders zilini dinle / durdur',
    tipPlayBreak: 'Teneffüs zilini dinle / durdur',
    tipPlayTimer: 'Sayaç zilini dinle / durdur',
    tipChooseLesson: 'Ders zili seç (.mp3, .wav, .ogg, .m4a)',
    tipChooseBreak: 'Teneffüs zili seç (.mp3, .wav, .ogg, .m4a)',
    tipChooseTimer: 'Sayaç zili seç (.mp3, .wav, .ogg, .m4a)',
    tipResetLesson: 'Varsayılan ders ziline dön',
    tipResetBreak: 'Varsayılan teneffüs ziline dön',
    tipResetTimer: 'Varsayılan sayaç ziline dön',
    btnChoose: 'Seç',

    // Ders programı & profiller & sihirbaz
    ariaProfileSelect: 'Aktif profil',
    btnNewProfile: '+ Profil',
    tipNewProfile: 'Yeni profil oluştur',
    btnDelete: 'Sil',
    tipDeleteProfile: 'Aktif profili sil',
    btnImport: 'İçe',
    tipImport: 'JSON dosyasından program içe aktar',
    btnExport: 'Dışa',
    tipExport: 'Aktif programı JSON olarak dışa aktar',
    labelNewProfile: 'Profil adı (örn: Cuma, Sınav)',
    btnAdd: 'Ekle',
    btnCancel: 'İptal',
    drawerTitle: 'Ders / Etkinlik',
    btnWizard: 'Sihirbaz',
    tipWizard: 'Otomatik program oluşturma sihirbazı',
    tipAddSlot: 'Yeni saat ekle',
    wizStart: 'İlk Ders',
    wizCount: 'Ders Sayısı',
    wizLesson: 'Ders (dk)',
    wizBreak: 'Teneffüs (dk)',
    wizLunchAfter: 'Öğle (ders sonra)',
    wizLunchAfterTip: '0 = öğle arası yok',
    wizLunchMin: 'Öğle (dk)',
    btnWizApply: 'Programı Oluştur',

    // Liste satırları
    badgeNow: 'ŞU AN',
    confirmDeleteText: 'Silinsin mi?',
    tipCancelDelete: 'Silme işlemini iptal et',
    tipConfirmDelete: 'Kaydı sil',
    labelSlotName: 'Saat adı',
    ariaSlotType: 'Saat türü',
    optLesson: 'Ders',
    optBreak: 'Ara',
    ariaStartTime: 'Başlangıç',
    ariaEndTime: 'Bitiş',
    tipSave: 'Kaydet',
    tipEdit: 'Düzenle',
    pillEdit: 'Düzenle',
    pillDelete: 'Sil',
    newSlotDefaultName: 'Yeni Saat',
    wizLessonName: '{n}. Ders',
    wizBreakName: '{n}. Teneffüs',
    wizLunchName: 'Öğle Arası',

    // Toast bildirimleri
    toastMutedFirst: 'Zil sesi kapalı. Önce sesi açın.',
    toastPinFailed: 'Ayarlanamadı: {err}',
    toastPinOn: 'Her zaman üstte: Açık',
    toastPinOff: 'Her zaman üstte: Kapalı',
    toastSoundChooseFail: '{slot} seçilemedi: {err}',
    toastSoundChanged: '{slot} değişti: {file}',
    toastSoundChooseErr: 'Ses seçilemedi: {err}',
    toastSoundResetFail: 'Varsayılan ses yüklenemedi',
    toastSoundResetOk: '{slot} varsayılana döndü.',
    toastSoundResetErr: 'Sıfırlanamadı: {err}',
    toastBoardModeOn: 'Tam ekran modu açık (F veya Esc ile çık)',
    toastChimeOn: 'Dakika başı ses: Açık',
    toastChimeOff: 'Dakika başı ses: Kapalı',
    toastThemeChanged: 'Tema: {theme}',
    toastLangChanged: 'Dil: Türkçe',
    toastSaveFailed: 'Kayıt yapılamadı: {err}',
    toastSlotNameEmpty: 'Saat adı boş olamaz.',
    toastSlotTimeMissing: 'Başlangıç ve bitiş saatlerini girin.',
    toastSlotTimeOrder: 'Bitiş saati başlangıç saatinden sonra olmalıdır.',
    toastScheduleSaved: 'Ders programı kaydedildi.',
    toastSlotDeleted: 'Saat kaydı silindi.',
    toastProfileSwitchFail: 'Profil değiştirilemedi: {err}',
    toastProfileActive: 'Aktif profil: {name}',
    toastProfileNameEmpty: 'Profil adı boş olamaz.',
    toastProfileCreateFail: 'Profil oluşturulamadı',
    toastProfileCreated: 'Profil oluşturuldu: {name}',
    toastProfileDeleteFail: 'Profil silinemedi',
    toastProfileDeleted: '"{name}" profili silindi.',
    toastExportFail: 'Dışa aktarılamadı: {err}',
    toastExportOk: 'Dışa aktarıldı: {file}',
    toastImportFail: 'İçe aktarılamadı: {err}',
    toastImportOk: 'İçe aktarıldı: {file}',
    toastWizInvalidCount: 'Geçerli bir başlangıç saati ve ders sayısı (1-16) girin.',
    toastWizInvalidDur: 'Ders ve teneffüs sürelerini kontrol edin.',
    toastWizOverflow: 'Oluşturulan program gün sonunu (23:59) aşıyor.',
    toastWizLunchOverflow: 'Öğle arası gün sonunu (23:59) aşıyor.',
    toastWizBreakOverflow: 'Teneffüs gün sonunu (23:59) aşıyor.',
    toastWizCreated: '{count} derslik program oluşturuldu.',
  },

  en: {
    appTitle: 'School Bell Widget',
    loading: 'LOADING...',
    tagAuto: 'AUTO',
    tagLesson: 'LESSON',
    tagBreak: 'BREAK',
    tagIdle: 'IDLE',
    tagFinalSeconds: 'FINAL SECONDS',
    tagOffDay: 'OFF DAY',
    tagDone: 'DONE',
    tagRunning: 'RUNNING',
    tagReady: 'READY',

    // Top toolbar
    tipEventToggle: 'Toggle Event Timer (E)',
    tipBoardModeOff: 'Fullscreen Board Mode (F)',
    tipBoardModeOn: 'Return to Normal Size (F)',
    tipPinOn: 'Always on Top: On (T)',
    tipPinOff: 'Always on Top: Off (T)',
    tipSettings: 'Settings & Tools',
    tipMinimize: 'Minimize to System Tray',
    tipClose: 'Close App',
    tipResize: 'Drag to resize',
    tipToastClose: 'Close',
    ariaToastClose: 'Close notification',

    // Event bar
    unitMinShort: 'm',
    placeholderMin: 'min',
    tipCustomMin: 'Type custom minutes and press Enter',
    tipEventChime: 'Toggle short beep at each minute',
    chimeOn: 'Min: On',
    chimeOff: 'Min: Off',
    btnStart: 'Start',
    btnPause: 'Pause',
    btnResume: 'Resume',
    btnRestart: 'Restart',
    btnReset: 'Reset',
    eventTitleDefault: 'EVENT TIMER',
    eventTimeUp: "TIME'S UP",
    eventTimeUpCustom: "{name} — TIME'S UP",
    eventTitlePlaceholder: 'Event name...',
    tipEditEventTitle: 'Click to edit event name',
    shortBreak: 'BREAK',

    // Main title states
    bellOffToday: 'BELL OFF TODAY',
    nextPrefix: 'NEXT',
    outsideSchedule: 'OUTSIDE SCHEDULE',
    tomorrowAt: 'Tomorrow {time}',
    countdownSec: '{s}s left',
    countdownMin: '{m}m left',
    countdownHourMin: '{h}h {m}m left',
    countdownHour: '{h}h left',

    // Settings panel
    btnSchedule: 'Schedule',
    tipScheduleBtn: 'Show/Hide Schedule (L)',
    tipSoundBtn: 'Toggle Bell Sound (M)',
    soundOn: 'Sound: On',
    soundOff: 'Sound: Off',
    labelVolume: 'Volume',
    ariaVolume: 'Bell volume',
    labelOpacity: 'Opacity',
    ariaOpacity: 'Window opacity',
    labelDays: 'Days',
    dayMonShort: 'Mo',
    dayTueShort: 'Tu',
    dayWedShort: 'We',
    dayThuShort: 'Th',
    dayFriShort: 'Fr',
    daySatShort: 'Sa',
    daySunShort: 'Su',
    dayMon: 'Monday',
    dayTue: 'Tuesday',
    dayWed: 'Wednesday',
    dayThu: 'Thursday',
    dayFri: 'Friday',
    daySat: 'Saturday',
    daySun: 'Sunday',
    labelTheme: 'Theme',
    themeNeon: 'Dark Neon',
    themeLight: 'Light',
    themeLightTip: 'Light (Smartboard)',
    themeEmerald: 'Emerald',
    themeMidnight: 'Midnight',
    labelLang: 'Lang',
    langTrTip: 'Türkçe',
    langEnTip: 'English',

    // Bell sounds
    bellLesson: 'Lesson:',
    bellBreak: 'Break:',
    bellTimer: 'Timer:',
    soundLabelLesson: 'Lesson bell',
    soundLabelBreak: 'Break bell',
    soundLabelTimer: 'Timer bell',
    tipPlayLesson: 'Preview / stop lesson bell',
    tipPlayBreak: 'Preview / stop break bell',
    tipPlayTimer: 'Preview / stop timer bell',
    tipChooseLesson: 'Choose lesson bell (.mp3, .wav, .ogg, .m4a)',
    tipChooseBreak: 'Choose break bell (.mp3, .wav, .ogg, .m4a)',
    tipChooseTimer: 'Choose timer bell (.mp3, .wav, .ogg, .m4a)',
    tipResetLesson: 'Reset to default lesson bell',
    tipResetBreak: 'Reset to default break bell',
    tipResetTimer: 'Reset to default timer bell',
    btnChoose: 'Pick',

    // Schedule & profiles & wizard
    ariaProfileSelect: 'Active profile',
    btnNewProfile: '+ Profile',
    tipNewProfile: 'Create new profile',
    btnDelete: 'Del',
    tipDeleteProfile: 'Delete active profile',
    btnImport: 'Import',
    tipImport: 'Import schedule from JSON file',
    btnExport: 'Export',
    tipExport: 'Export active schedule as JSON',
    labelNewProfile: 'Profile name (e.g., Friday, Exam)',
    btnAdd: 'Add',
    btnCancel: 'Cancel',
    drawerTitle: 'Schedule / Events',
    btnWizard: 'Wizard',
    tipWizard: 'Auto schedule generator wizard',
    tipAddSlot: 'Add new slot',
    wizStart: 'First Lesson',
    wizCount: 'Lessons',
    wizLesson: 'Lesson (m)',
    wizBreak: 'Break (m)',
    wizLunchAfter: 'Lunch (after #)',
    wizLunchAfterTip: '0 = no lunch break',
    wizLunchMin: 'Lunch (m)',
    btnWizApply: 'Generate Schedule',

    // Schedule rows
    badgeNow: 'NOW',
    confirmDeleteText: 'Delete?',
    tipCancelDelete: 'Cancel deletion',
    tipConfirmDelete: 'Delete slot',
    labelSlotName: 'Slot name',
    ariaSlotType: 'Slot type',
    optLesson: 'Lesson',
    optBreak: 'Break',
    ariaStartTime: 'Start time',
    ariaEndTime: 'End time',
    tipSave: 'Save',
    tipEdit: 'Edit',
    pillEdit: 'Edit',
    pillDelete: 'Delete',
    newSlotDefaultName: 'New Slot',
    wizLessonName: 'Lesson {n}',
    wizBreakName: 'Break {n}',
    wizLunchName: 'Lunch Break',

    // Toasts
    toastMutedFirst: 'Bell is muted. Unmute first.',
    toastPinFailed: 'Could not update: {err}',
    toastPinOn: 'Always on top: On',
    toastPinOff: 'Always on top: Off',
    toastSoundChooseFail: 'Could not select {slot}: {err}',
    toastSoundChanged: '{slot} updated: {file}',
    toastSoundChooseErr: 'Could not select audio: {err}',
    toastSoundResetFail: 'Could not load default audio',
    toastSoundResetOk: '{slot} reset to default.',
    toastSoundResetErr: 'Reset failed: {err}',
    toastBoardModeOn: 'Fullscreen mode on (press F or Esc to exit)',
    toastChimeOn: 'Minute chime: On',
    toastChimeOff: 'Minute chime: Off',
    toastThemeChanged: 'Theme: {theme}',
    toastLangChanged: 'Language: English',
    toastSaveFailed: 'Save failed: {err}',
    toastSlotNameEmpty: 'Slot name cannot be empty.',
    toastSlotTimeMissing: 'Enter both start and end times.',
    toastSlotTimeOrder: 'End time must be after start time.',
    toastScheduleSaved: 'Schedule saved.',
    toastSlotDeleted: 'Slot deleted.',
    toastProfileSwitchFail: 'Could not switch profile: {err}',
    toastProfileActive: 'Active profile: {name}',
    toastProfileNameEmpty: 'Profile name cannot be empty.',
    toastProfileCreateFail: 'Could not create profile',
    toastProfileCreated: 'Profile created: {name}',
    toastProfileDeleteFail: 'Could not delete profile',
    toastProfileDeleted: 'Profile "{name}" deleted.',
    toastExportFail: 'Export failed: {err}',
    toastExportOk: 'Exported: {file}',
    toastImportFail: 'Import failed: {err}',
    toastImportOk: 'Imported: {file}',
    toastWizInvalidCount: 'Enter a valid start time and lesson count (1-16).',
    toastWizInvalidDur: 'Check lesson and break durations.',
    toastWizOverflow: 'Generated schedule exceeds 23:59.',
    toastWizLunchOverflow: 'Lunch break exceeds 23:59.',
    toastWizBreakOverflow: 'Break exceeds 23:59.',
    toastWizCreated: 'Generated schedule with {count} lessons.',
  },
};

let currentLanguage = 'tr';

function t(key, params = null) {
  const dict = I18N[currentLanguage] || I18N.tr;
  let text = Object.prototype.hasOwnProperty.call(dict, key)
    ? dict[key]
    : (I18N.tr[key] || key);
  if (params) {
    Object.keys(params).forEach((k) => {
      text = text.replaceAll(`{${k}}`, String(params[k]));
    });
  }
  return text;
}

function getSoundLabel(slot) {
  if (slot === 'break') return t('soundLabelBreak');
  if (slot === 'timer') return t('soundLabelTimer');
  return t('soundLabelLesson');
}

function getThemeLabel(theme) {
  if (theme === 'light') return t('themeLight');
  if (theme === 'emerald') return t('themeEmerald');
  if (theme === 'midnight') return t('themeMidnight');
  return t('themeNeon');
}

function applyStaticTranslations() {
  document.documentElement.lang = currentLanguage;
  document.title = t('appTitle');
  document.documentElement.style.setProperty('--label-edit', `"${t('pillEdit')}"`);
  document.documentElement.style.setProperty('--label-delete', `"${t('pillDelete')}"`);

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (key) el.textContent = t(key);
  });
  document.querySelectorAll('[data-i18n-title]').forEach((el) => {
    const key = el.dataset.i18nTitle;
    if (key) el.title = t(key);
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.dataset.i18nPlaceholder;
    if (key) el.placeholder = t(key);
  });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => {
    const key = el.dataset.i18nAria;
    if (key) el.setAttribute('aria-label', t(key));
  });
}
