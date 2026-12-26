/**
 * Application bootstrap and the single delegated event layer.
 *
 * Modules own their rendering; this file owns wiring, dialogs and toasts.
 */

import {
  dismissNotice,
  hideDurationPill,
  refreshNowIndicator,
  renderCalendar,
  scrollToNow,
} from './calendar.js';
import { initDataTransfer } from './data-transfer.js';
import { dismissEventEditor, initEventEditor, openEventEditor } from './event-editor.js';
import { initCalendarInteractions } from './event-interactions.js';
import {
  dateHeadline,
  goToToday,
  moveSelectedPeriod,
  setSelectedDate,
  setView,
} from './navigation.js';
import {
  COLOR_CHOICES,
  EMOJI_CHOICES,
  eventCountForProfile,
  renderProfileChips,
  renderProfileList,
} from './profiles.js';
import { getData, initState, subscribe, update } from './state.js';
import { getStorageStats } from './storage.js';
import { initSupabaseSync } from './supabase-sync.js';
import { initPwa } from './pwa.js';
import { initSpecialDays, renderSpecialDays } from './special-days.js';
import { THEMES, applyTheme } from './themes.js';
import {
  calculatePrayerTimes,
  CITY_PRESETS,
  PRAYER_LABELS,
  PRAYER_ORDER,
  prayerTimeLabel,
  timezoneForOffset,
} from './prayer-times.js';
import {
  loadCities,
  nearestCity,
  resolveSavedCity,
  searchCities,
} from './city-data.js';
import { confirmAction, initConfirmDialog, showToast, showUndoToast } from './ui.js';
import {
  escapeHtml,
  eventStartMinutes,
  formatBytes,
  formatLongDate,
  icon,
  minutesToTime,
  todayKey,
  uid,
} from './utils.js';
import { initWeekDrag } from './week-drag.js';
import { initSwipeNavigation } from './swipe-navigation.js';
import { initPinchZoom, refreshBlockDetail, resetZoom, syncZoomControls } from './zoom-gesture.js';

const els = {
  calendarView: document.getElementById('calendarView'),
  profilesView: document.getElementById('profilesView'),
  settingsView: document.getElementById('settingsView'),
  calendarStage: document.getElementById('calendarStage'),
  profileChips: document.getElementById('profileChips'),
  profileList: document.getElementById('profileList'),
  dateLabel: document.getElementById('dateLabel'),
  dateLabelLong: document.getElementById('dateLabelLong'),
  dateLabelShort: document.getElementById('dateLabelShort'),
  dateLabelTiny: document.getElementById('dateLabelTiny'),
  todayIconDay: document.getElementById('todayIconDay'),
  todayIconBtn: document.querySelector('.today-icon-btn'),
  dateSub: document.getElementById('dateSub'),
  viewSelectButton: document.getElementById('viewSelectButton'),
  viewSelectLabel: document.getElementById('viewSelectLabel'),
  viewMenu: document.getElementById('viewSelectMenu'),
  focusBar: document.getElementById('focusBar'),
  focusDate: document.getElementById('focusDate'),
  themeGrid: document.getElementById('themeGrid'),
  prayerSettings: document.getElementById('prayerSettings'),
  storageStats: document.getElementById('storageStats'),
  profileDialog: document.getElementById('profileDialog'),
  profileDialogTitle: document.getElementById('profileDialogTitle'),
  profileForm: document.getElementById('profileForm'),
  profileFormError: document.getElementById('profileFormError'),
  emojiSelect: document.getElementById('emojiSelect'),
  colorPicker: document.getElementById('colorPicker'),
  gestureHint: document.getElementById('gestureHint'),
};

/* ------------------------------------------------------------------ render --- */
// Focus mode is temporary UI state: deliberately not written to settings or
// exported, and it resets on reload.
let focusMode = false;

// The full city list is loaded on demand; only the chosen city goes to storage.
let cityList = [];
let cityQuery = '';

const GESTURE_HINT_KEY = 'timeboxing-kids:gesture-hint-dismissed';

function maybeShowGestureHint(data) {
  const view = data.settings.currentView;
  // The hint only describes day-timeline gestures; it is noise in week/month.
  if (view !== 'day') {
    if (els.gestureHint) els.gestureHint.hidden = true;
    return;
  }
  if (localStorage.getItem(GESTURE_HINT_KEY)) return;
  if (els.gestureHint) {
    els.gestureHint.hidden = false;
  }
}

function dismissGestureHint() {
  localStorage.setItem(GESTURE_HINT_KEY, 'true');
  if (els.gestureHint) {
    els.gestureHint.hidden = true;
  }
}

function renderHeadline(data) {
  const { label, sub, short, tiny } = dateHeadline(data.settings.selectedDate, data.settings.currentView);
  // Three spans share the same accessible label; CSS picks long, short or tiny
  // by viewport width, so no resize listener is needed.
  els.dateLabelLong.textContent = label;
  els.dateLabelShort.textContent = short;
  els.dateLabelTiny.textContent = tiny;
  els.dateLabel.setAttribute('aria-label', label);
  els.dateSub.textContent = sub;
  els.focusDate.textContent = short;
  renderTodayIcon();
}

/** The toolbar icon always shows today, even while browsing another date. */
function renderTodayIcon() {
  const today = todayKey();
  const day = String(Number(today.slice(8, 10)));
  if (els.todayIconDay.textContent !== day) els.todayIconDay.textContent = day;

  const long = formatLongDate(today);
  const label = `Kembali ke hari ini, ${long}`;
  if (els.todayIconBtn.getAttribute('aria-label') !== label) {
    els.todayIconBtn.setAttribute('aria-label', label);
    els.todayIconBtn.title = `Hari ini, ${long}`;
  }
}

function applyChrome(data) {
  const view = data.settings.currentView;
  const isCalendar = view === 'day' || view === 'week' || view === 'month';
  if (!isCalendar) focusMode = false;

  const active = focusMode && isCalendar;
  document.body.classList.toggle('is-focus', active);
  els.focusBar.hidden = !active;

  document.querySelectorAll('.focus-toggle, .focus-exit, .focus-menu-item').forEach((button) => {
    button.setAttribute('aria-pressed', String(active));
    button.classList.toggle('is-active', active);
  });
}

function toggleFocus() {
  const view = getData().settings.currentView;
  if (view !== 'day' && view !== 'week' && view !== 'month') return;
  focusMode = !focusMode;
  applyChrome(getData());
}

function openViewMenu() {
  if (!els.viewMenu || !els.viewSelectButton) return;
  els.viewMenu.hidden = false;
  els.viewSelectButton.setAttribute('aria-expanded', 'true');
  els.viewMenu.querySelector('[aria-selected="true"]')?.focus();
}

function closeViewMenu(restoreFocus = false) {
  if (!els.viewMenu || els.viewMenu.hidden) return;
  els.viewMenu.hidden = true;
  els.viewSelectButton?.setAttribute('aria-expanded', 'false');
  if (restoreFocus) els.viewSelectButton?.focus();
}

function renderNav(data) {
  const view = data.settings.currentView;

  document.querySelectorAll('.nav-icon-btn').forEach((button) => {
    const isActive = button.dataset.view === view;
    button.classList.toggle('is-active', isActive);
    if (isActive) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });

  document.querySelectorAll('.seg-btn').forEach((button) => {
    const isActive = button.dataset.view === view;
    button.classList.toggle('is-active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  });

  const selectedViewItem = els.viewMenu?.querySelector(`[data-view="${view}"]`);
  if (selectedViewItem) {
    els.viewSelectLabel.textContent = selectedViewItem.textContent.trim();
    els.viewMenu.querySelectorAll('.view-menu-item').forEach((item) => {
      item.setAttribute('aria-selected', String(item === selectedViewItem));
    });
  }
}

function renderViews(data) {
  const view = data.settings.currentView;
  const isCalendar = view === 'day' || view === 'week' || view === 'month';

  els.calendarView.hidden = !isCalendar;
  els.profilesView.hidden = view !== 'profiles';
  els.settingsView.hidden = view !== 'settings';
}

function themeCardMarkup(theme, activeTheme) {
  const swatches = theme.swatches
    .map((color) => `<i style="background:${color}"></i>`)
    .join('');
  const isActive = theme.id === activeTheme;
  return `
    <button type="button" class="theme-card" role="radio" aria-checked="${isActive}"
      tabindex="${isActive ? '0' : '-1'}"
      data-action="set-theme" data-theme-id="${theme.id}">
      <span class="theme-swatches" aria-hidden="true">${swatches}</span>
      <span class="theme-name">${escapeHtml(theme.name)}</span>
      <span class="theme-check" aria-hidden="true">${isActive ? icon('check') : ''}</span>
    </button>`;
}

function cityButton(city, activeId) {
  const active = city.id === activeId;
  const sub = city.province
    ? `<span class="city-option-sub">${escapeHtml(city.province)}</span>`
    : '';
  return `<button type="button" class="city-option${active ? ' is-active' : ''}"
    role="option" aria-selected="${active}"
    data-action="set-prayer-city" data-city-id="${escapeHtml(city.id)}">
    <span>${escapeHtml(city.name)}</span>${sub}
  </button>`;
}

function renderCityResults() {
  const host = els.prayerSettings?.querySelector('[data-city-results]');
  const count = els.prayerSettings?.querySelector('.city-count');
  if (count) count.textContent = cityList.length ? `${cityList.length} kab/kota` : 'Muat daftar…';
  if (!host) return;
  if (!cityList.length) {
    host.innerHTML = '<p class="city-status">Memuat daftar kota…</p>';
    return;
  }

  const location = getData().settings.location || {};
  const activeId = location.id || resolveSavedCity(cityList, location)?.id || '';
  const query = cityQuery.trim();
  const results = query
    ? searchCities(cityList, query, 30)
    : [
      ...CITY_PRESETS.map((city) => ({ ...city, province: 'Populer' })),
      ...cityList.slice(0, 24),
    ];

  host.innerHTML = results.length
    ? results.map((city) => cityButton(city, activeId)).join('')
    : '<p class="city-status">Kota tidak ditemukan. Coba kata kunci lain.</p>';
}

function ensureCityList() {
  if (cityList.length) {
    renderCityResults();
    return;
  }
  loadCities()
    .then((list) => { cityList = list; renderCityResults(); })
    .catch(() => {
      const host = els.prayerSettings?.querySelector('[data-city-results]');
      if (host) {
        host.innerHTML = '<p class="city-status">Daftar kota gagal dimuat. Periksa koneksi, lalu buka lagi.</p>';
      }
    });
}

function prayerSettingsMarkup(data) {
  const location = data.settings.location || {};
  const prayer = data.settings.prayerSettings || {};
  const times = calculatePrayerTimes(data.settings.selectedDate, location, prayer);
  const cityName = location.name || 'Belum dipilih';
  const markersOn = prayer.showMarkers !== false;

  const rows = times
    ? PRAYER_ORDER.map((key) => (
      `<div><dt>${PRAYER_LABELS[key]}</dt><dd>${prayerTimeLabel(times[key])}</dd></div>`
    )).join('')
    : '';

  return `
    <div class="prayer-city-row">
      <span class="prayer-city-label">Lokasi</span>
      <details class="city-picker">
        <summary class="city-picker-summary">
          <span>${escapeHtml(cityName)}</span>
          <span class="city-caret" aria-hidden="true">▾</span>
        </summary>
        <div class="city-panel">
          <input type="search" class="city-search" data-city-search
            placeholder="Cari kota atau kabupaten…" aria-label="Cari kota"
            value="${escapeHtml(cityQuery)}" autocomplete="off">
          <div class="city-actions">
            <button type="button" class="btn btn-ghost btn-sm city-gps" data-action="use-my-location">${icon('pin')}Gunakan lokasi saya</button>
            <span class="city-count">${cityList.length ? `${cityList.length} kab/kota` : 'Muat daftar…'}</span>
          </div>
          <div class="city-results" data-city-results role="listbox" aria-label="Pilih kota"></div>
          <p class="city-source">Koordinat pusat kabupaten/kota, sumber data wilayah Indonesia (MIT)</p>
        </div>
      </details>
    </div>
    ${times
    ? `<dl class="prayer-preview">${rows}</dl>`
    : '<p class="card-sub">Pilih kota dulu untuk melihat jadwal hari ini.</p>'}
    <button type="button" class="btn btn-ghost btn-sm prayer-toggle"
      data-action="toggle-prayer-markers" aria-pressed="${markersOn}">
      ${markersOn ? 'Garis shalat tampil' : 'Garis shalat disembunyikan'}
    </button>`;
}

function renderSettings(data) {
  els.themeGrid.innerHTML = THEMES
    .map((theme) => themeCardMarkup(theme, data.settings.activeTheme))
    .join('');
  if (els.prayerSettings) {
    els.prayerSettings.innerHTML = prayerSettingsMarkup(data);
    if (data.settings.currentView === 'settings') ensureCityList();
  }
  renderSpecialDays(data);

  const stats = getStorageStats(data);
  els.storageStats.innerHTML = `
    <div><dt>Profil</dt><dd>${stats.profiles}</dd></div>
    <div><dt>Kegiatan</dt><dd>${stats.events}</dd></div>
    <div><dt>Hari penting</dt><dd>${stats.specialDays}</dd></div>
    <div><dt>Ukuran data</dt><dd>${formatBytes(stats.bytes)}</dd></div>
    <div><dt>Penyimpanan</dt><dd>${stats.available ? 'Tersedia' : 'Tidak tersedia'}</dd></div>`;
}

function renderAll() {
  const data = getData();
  applyTheme(data.settings.activeTheme);

  renderHeadline(data);
  renderNav(data);
  renderViews(data);
  renderProfileChips(els.profileChips, data);
  renderProfileList(els.profileList, data);
  renderSettings(data);

  // Keep the calendar untouched while another page is open, so its scroll
  // position survives navigation between Day and Profiles/Settings.
  const view = data.settings.currentView;
  if (view === 'day' || view === 'week' || view === 'month') {
    renderCalendar(els.calendarStage, data);
    refreshBlockDetail();
    syncZoomControls();
  }

  applyChrome(data);

  maybeShowGestureHint(data);
  renderSaveStatus();
}

/* ------------------------------------------------------- home & save status --- */

let syncSnapshot = { connected: false, state: 'idle' };

function closeOverflowMenus() {
  document.querySelectorAll('.overflow-menu[open]').forEach((menu) => {
    menu.open = false;
  });
}

function isAtHome(data = getData()) {
  return data.settings.currentView === 'day' && data.settings.selectedDate === todayKey();
}

/** Title tap: Day view, today, 100% zoom, no open menu, scroll back to now. */
function goHome() {
  closeViewMenu();
  closeOverflowMenus();
  if (els.profileDialog?.open) els.profileDialog.close();
  dismissEventEditor();
  resetZoom({ silent: true });

  if (isAtHome()) {
    // Already home: no store write and no calendar re-render (no flicker).
    scrollToNow();
    return;
  }

  update((draft) => {
    draft.settings.currentView = 'day';
    draft.settings.selectedDate = todayKey();
  });
  scrollToNow();
}

function renderSaveStatus() {
  const host = document.getElementById('saveStatus');
  const label = document.getElementById('saveStatusText');
  if (!host || !label) return;

  let state = 'saved';
  let text = 'Tersimpan di perangkat';
  if (navigator.onLine === false) {
    state = 'offline';
    text = 'Offline — perubahan akan disinkronkan';
  } else if (syncSnapshot.connected) {
    if (syncSnapshot.state === 'syncing') {
      state = 'syncing';
      text = 'Menyinkronkan…';
    } else if (syncSnapshot.state === 'offline') {
      state = 'offline';
      text = 'Offline — perubahan akan disinkronkan';
    } else if (syncSnapshot.state === 'error') {
      state = 'error';
      text = 'Gagal sinkron — coba lagi';
    }
  }

  if (host.dataset.state !== state) host.dataset.state = state;
  if (label.textContent !== text) label.textContent = text;
}

function applySyncSnapshot(detail = {}) {
  syncSnapshot = {
    connected: Boolean(detail.connected),
    state: typeof detail.state === 'string' ? detail.state : 'idle',
  };
  renderSaveStatus();
}

function restoreEventSnapshot(before) {
  let restored = false;
  const saved = update((draft) => {
    const index = draft.events.findIndex((entry) => entry.id === before.id);
    const restoredEvent = { ...before, updatedAt: new Date().toISOString() };
    if (index === -1) draft.events.push(restoredEvent);
    else draft.events[index] = restoredEvent;
    restored = true;
  });
  if (saved && restored) showToast('Perubahan diurungkan.');
  else showToast('Tidak bisa mengurungkan perubahan.');
}

function applyQuickDuration(minutes) {
  const pill = document.getElementById('durationPill');
  const eventId = pill?.dataset.eventId || '';
  if (!pill || !eventId || !minutes) return;

  const event = getData().events.find((entry) => entry.id === eventId);
  if (!event) {
    hideDurationPill();
    return;
  }

  const dateKey = String(event.start).slice(0, 10);
  const start = eventStartMinutes(event);
  const end = Math.min(1439, start + minutes);
  if (end <= start) {
    showToast('Durasi tidak cukup di akhir hari.');
    return;
  }

  const before = JSON.parse(JSON.stringify(event));
  const saved = update((draft) => {
    const target = draft.events.find((entry) => entry.id === eventId);
    if (!target) return;
    target.end = `${dateKey}T${minutesToTime(end)}`;
    target.updatedAt = new Date().toISOString();
  });
  if (!saved) {
    showToast('Data gagal disimpan. Penyimpanan browser mungkin penuh.');
    return;
  }

  hideDurationPill();
  const actual = end - start;
  const message = actual === minutes
    ? `Durasi diubah menjadi ${minutes} menit.`
    : `Durasi diubah menjadi ${actual} menit karena mendekati akhir hari.`;
  showUndoToast(message, () => restoreEventSnapshot(before));
}

/* ------------------------------------------------------------------ mutate --- */

function mutate(mutator, successMessage = '') {
  const saved = update(mutator);
  if (!saved) {
    showToast('Data gagal disimpan. Penyimpanan browser mungkin penuh.');
    return false;
  }
  if (successMessage) showToast(successMessage);
  return true;
}

/* ---------------------------------------------------------------- profiles --- */

function toggleProfile(profileId) {
  const profile = getData().profiles.find((entry) => entry.id === profileId);
  if (!profile) return;
  mutate((draft) => {
    const target = draft.profiles.find((entry) => entry.id === profileId);
    if (target) {
      target.visible = !target.visible;
      target.updatedAt = new Date().toISOString();
    }
  });
}

function setAllProfilesVisible(visible) {
  const data = getData();
  if (data.profiles.length === 0) {
    showToast('Belum ada profil untuk ditampilkan.');
    return;
  }
  if (data.profiles.every((profile) => profile.visible === visible)) {
    showToast(visible ? 'Semua profil sudah ditampilkan.' : 'Semua profil sudah disembunyikan.');
    return;
  }
  mutate((draft) => {
    draft.profiles.forEach((profile) => {
      if (profile.visible === visible) return;
      profile.visible = visible;
      profile.updatedAt = new Date().toISOString();
    });
  }, visible ? 'Semua profil ditampilkan.' : 'Semua profil disembunyikan. Kegiatan tetap tersimpan.');
}

function fillEmojiOptions(selected) {
  const choices = [...EMOJI_CHOICES];
  if (selected && !choices.includes(selected)) choices.unshift(selected);
  els.emojiSelect.innerHTML = choices
    .map((emoji) => `<option value="${emoji}">${emoji}</option>`)
    .join('');
  if (selected) els.emojiSelect.value = selected;
}

function renderColorChoices(selected) {
  const choices = [...COLOR_CHOICES];
  if (selected && !choices.includes(selected.toUpperCase())) choices.unshift(selected.toUpperCase());
  els.colorPicker.innerHTML = choices.map((color) => `
    <button type="button" class="color-swatch" data-color="${color}"
      aria-pressed="${color === (selected || choices[0]).toUpperCase()}"
      aria-label="Warna ${color}" style="--swatch:${color}"></button>`).join('');
}

function nextUnused(choices, usedValues) {
  const used = new Set(usedValues.map((value) => String(value).toUpperCase()));
  return choices.find((value) => !used.has(String(value).toUpperCase())) || choices[0];
}

function openProfileDialog(profile = null) {
  els.profileForm.reset();
  els.profileFormError.hidden = true;
  els.profileDialogTitle.textContent = profile ? 'Ubah profil' : 'Tambah profil';
  els.profileForm.elements.profileId.value = profile ? profile.id : '';
  els.profileForm.elements.name.value = profile ? profile.name : '';

  const data = getData();
  const defaultEmoji = profile
    ? profile.emoji
    : nextUnused(EMOJI_CHOICES, data.profiles.map((entry) => entry.emoji));
  const defaultColor = profile
    ? profile.color
    : nextUnused(COLOR_CHOICES, data.profiles.map((entry) => entry.color));

  fillEmojiOptions(defaultEmoji);
  renderColorChoices(defaultColor);
  els.profileDialog.showModal();
  els.profileForm.elements.name.focus();
}

function closeProfileDialog() {
  if (els.profileDialog.open) els.profileDialog.close();
}

function handleProfileSubmit(event) {
  event.preventDefault();
  const formData = new FormData(els.profileForm);
  const name = String(formData.get('name') || '').trim();
  const emoji = String(formData.get('emoji') || '🙂');
  const profileId = String(formData.get('profileId') || '');
  const color = els.colorPicker.querySelector('[aria-pressed="true"]')?.dataset.color || COLOR_CHOICES[0];

  if (!name) {
    els.profileFormError.textContent = 'Nama profil tidak boleh kosong.';
    els.profileFormError.hidden = false;
    els.profileForm.elements.name.focus();
    return;
  }

  if (profileId) {
    const saved = mutate((draft) => {
      const target = draft.profiles.find((entry) => entry.id === profileId);
      if (!target) return;
      target.name = name;
      target.emoji = emoji;
      target.color = color;
      target.updatedAt = new Date().toISOString();
    }, 'Profil diperbarui.');
    if (saved) closeProfileDialog();
    return;
  }

  const now = new Date().toISOString();
  const saved = mutate((draft) => {
    draft.profiles.push({
      id: uid('prof'),
      name,
      emoji,
      color,
      visible: true,
      createdAt: now,
      updatedAt: now,
    });
  }, 'Profil ditambahkan.');
  if (saved) closeProfileDialog();
}

async function deleteProfile(profileId) {
  const data = getData();
  const profile = data.profiles.find((entry) => entry.id === profileId);
  if (!profile) return;

  const count = eventCountForProfile(data, profileId);
  const confirmed = await confirmAction({
    title: `Hapus profil ${profile.name}?`,
    message: count === 0
      ? 'Profil ini belum memiliki kegiatan. Tindakan ini tidak dapat dibatalkan.'
      : `${count} kegiatan yang melibatkan profil ini tetap tersimpan. Kegiatan bersama tetap dimiliki peserta lain; kegiatan tunggal menjadi kegiatan tanpa peserta. Tindakan ini tidak dapat dibatalkan.`,
    confirmLabel: 'Hapus profil',
  });
  if (!confirmed) return;

  mutate((draft) => {
    draft.profiles = draft.profiles.filter((entry) => entry.id !== profileId);
    const now = new Date().toISOString();
    draft.events.forEach((event) => {
      if (!event.profileIds.includes(profileId)) return;
      event.profileIds = event.profileIds.filter((id) => id !== profileId);
      event.updatedAt = now;
    });
  }, 'Profil dihapus.');
}

/* ------------------------------------------------------------------ events --- */

async function handleActionClick(event) {
  const actionTarget = event.target.closest('[data-action]');
  if (!actionTarget || !document.contains(actionTarget)) return;

  const action = actionTarget.dataset.action;
  // These two are owned by ui.js (confirmation dialog).
  if (action === 'accept-confirm' || action === 'cancel-confirm') return;

  switch (action) {
    case 'set-view':
      setView(actionTarget.dataset.view);
      closeViewMenu();
      break;
    case 'toggle-view-menu':
      if (els.viewMenu?.hidden) openViewMenu();
      else closeViewMenu();
      break;
    case 'reset-zoom':
      resetZoom();
      break;
    case 'go-home':
      goHome();
      break;
    case 'jump-now':
      scrollToNow({ focusRegion: true });
      break;
    case 'quick-duration':
      applyQuickDuration(Number(actionTarget.dataset.minutes) || 0);
      break;
    case 'dismiss-duration-pill':
      hideDurationPill();
      break;
    case 'shift-date':
      moveSelectedPeriod(Number(actionTarget.dataset.days) || 0);
      break;
    case 'go-today':
      goToToday();
      break;
    case 'open-day':
      setSelectedDate(actionTarget.dataset.date);
      setView('day');
      break;
    case 'edit-week-event':
      openEventEditor(actionTarget.dataset.eventId);
      break;
    case 'toggle-focus':
      toggleFocus();
      break;
    case 'toggle-profile':
      toggleProfile(actionTarget.dataset.profileId);
      break;
    case 'show-all-profiles':
      setAllProfilesVisible(true);
      break;
    case 'hide-all-profiles':
      setAllProfilesVisible(false);
      break;
    case 'new-profile':
      openProfileDialog();
      break;
    case 'edit-profile': {
      const profile = getData().profiles.find((entry) => entry.id === actionTarget.dataset.profileId);
      if (profile) openProfileDialog(profile);
      break;
    }
    case 'delete-profile':
      await deleteProfile(actionTarget.dataset.profileId);
      break;
    case 'close-profile-dialog':
      closeProfileDialog();
      break;
    case 'set-theme':
      mutate((draft) => { draft.settings.activeTheme = actionTarget.dataset.themeId; });
      els.themeGrid.querySelector('.theme-card[aria-checked="true"]')?.focus();
      break;
    case 'set-prayer-city': {
      const id = actionTarget.dataset.cityId;
      const city = cityList.find((entry) => entry.id === id)
        || CITY_PRESETS.find((entry) => entry.id === id);
      if (!city) break;
      cityQuery = '';
      mutate((draft) => {
        draft.settings.location = {
          id: city.id || '',
          name: city.name,
          latitude: city.latitude,
          longitude: city.longitude,
          // The dataset carries elevation 0 to match Kemenag's reference times.
          timezone: city.timezone || timezoneForOffset(city.tz),
          elevation: 0,
        };
      }, `Jadwal shalat: ${city.name}`);
      break;
    }
    case 'use-my-location': {
      if (!navigator.geolocation) {
        showToast('Browser tidak mendukung lokasi otomatis. Pilih kota manual ya.');
        break;
      }
      navigator.geolocation.getCurrentPosition((position) => {
        const latitude = Number(position.coords.latitude.toFixed(4));
        const longitude = Number(position.coords.longitude.toFixed(4));
        const nearest = nearestCity(cityList, latitude, longitude);
        const name = `Lokasi saya${nearest ? ` (${nearest.name})` : ''}`.slice(0, 60);
        cityQuery = '';
        mutate((draft) => {
          draft.settings.location = {
            id: 'gps',
            name,
            latitude,
            longitude,
            timezone: nearest?.timezone || 'Asia/Jakarta',
            elevation: 0,
          };
        }, 'Lokasi dari GPS digunakan');
      }, () => {
        showToast('Izin lokasi ditolak atau tidak tersedia. Pilih kota manual ya.');
      }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
      break;
    }
    case 'toggle-prayer-markers':
      mutate((draft) => {
        const prayer = draft.settings.prayerSettings;
        const currentlyOn = prayer.showMarkers !== false;
        prayer.showMarkers = !currentlyOn;
      });
      break;
    case 'dismiss-gesture-hint':
      dismissGestureHint();
      break;
    case 'toggle-conflict-notice': {
      const notice = actionTarget.closest('.notice-collapsible');
      const detail = notice?.querySelector('.notice-detail');
      if (!notice || !detail) break;
      const opening = detail.hidden;
      detail.hidden = !opening;
      notice.classList.toggle('is-open', opening);
      actionTarget.setAttribute('aria-expanded', String(opening));
      break;
    }
    case 'dismiss-notice': {
      const notice = actionTarget.closest('.notice');
      dismissNotice(actionTarget.dataset.noticeKey);
      if (!notice) break;
      const layer = notice.parentElement;
      notice.classList.add('is-dismissing');
      window.setTimeout(() => {
        notice.remove();
        if (layer && !layer.querySelector('.notice')) layer.hidden = true;
      }, 180);
      break;
    }
    default:
      break;
  }
}

/* -------------------------------------------------------------------- boot --- */

function bindEvents() {
  window.addEventListener('tbk:sync-status', (event) => applySyncSnapshot(event.detail));
  window.addEventListener('online', renderSaveStatus);
  window.addEventListener('offline', renderSaveStatus);

  document.addEventListener('click', (event) => {
    // A menu closes as soon as one of its actions is used, and when the tap
    // lands anywhere outside it.
    const openMenu = event.target.closest('.overflow-menu[open]');
    if (openMenu && event.target.closest('[data-action]')) openMenu.open = false;
    document.querySelectorAll('.overflow-menu[open]').forEach((menu) => {
      if (!menu.contains(event.target)) menu.open = false;
    });
    if (els.viewMenu && !els.viewMenu.hidden && !event.target.closest('.view-select-wrap')) {
      closeViewMenu();
    }

    handleActionClick(event).catch((error) => {
      console.error('[app] Aksi gagal.', error);
      showToast('Terjadi kesalahan. Coba lagi.');
    });
  });

  document.addEventListener('input', (event) => {
    if (!event.target.matches('[data-city-search]')) return;
    cityQuery = event.target.value;
    renderCityResults();
  });

  els.viewSelectButton?.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' && els.viewMenu?.hidden) {
      event.preventDefault();
      openViewMenu();
    }
  });

  els.viewMenu?.addEventListener('keydown', (event) => {
    const items = [...els.viewMenu.querySelectorAll('.view-menu-item')];
    const index = items.indexOf(document.activeElement);

    if (event.key === 'Escape') {
      event.preventDefault();
      closeViewMenu(true);
      return;
    }
    if (index === -1 || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;

    event.preventDefault();
    let next = index;
    if (event.key === 'ArrowDown') next = (index + 1) % items.length;
    if (event.key === 'ArrowUp') next = (index - 1 + items.length) % items.length;
    if (event.key === 'Home') next = 0;
    if (event.key === 'End') next = items.length - 1;
    items[next].focus();
  });

  els.profileForm.addEventListener('submit', handleProfileSubmit);

  els.themeGrid.addEventListener('keydown', (event) => {
    const keys = ['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'];
    if (!keys.includes(event.key)) return;
    const cards = [...els.themeGrid.querySelectorAll('.theme-card')];
    const index = cards.indexOf(document.activeElement);
    if (index === -1) return;
    event.preventDefault();
    const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1;
    cards[(index + step + cards.length) % cards.length].click();
  });

  els.colorPicker.addEventListener('click', (event) => {
    const swatch = event.target.closest('.color-swatch');
    if (!swatch) return;
    els.colorPicker.querySelectorAll('.color-swatch').forEach((button) => {
      button.setAttribute('aria-pressed', String(button === swatch));
    });
  });

  els.profileDialog.addEventListener('click', (event) => {
    if (event.target === els.profileDialog) closeProfileDialog();
  });
  els.profileDialog.addEventListener('close', () => {
    els.profileFormError.hidden = true;
  });

  initConfirmDialog();
  initEventEditor();
  initCalendarInteractions(els.calendarStage);
  initWeekDrag(els.calendarStage);
  initPinchZoom(els.calendarStage);
  initSwipeNavigation(els.calendarStage);

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !focusMode) return;
    if (document.querySelector('dialog[open]')) return;
    toggleFocus();
  });

  window.addEventListener('focus', () => refreshNowIndicator(getData()));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refreshNowIndicator(getData());
  });
}

function startClock() {
  const tick = () => {
    if (!document.hidden) {
      refreshNowIndicator(getData());
      renderTodayIcon();
    }
    // Selaraskan tick ke awal detik berikutnya agar label detik tidak terlambat.
    window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
  };
  tick();
}

function init() {
  initState();
  bindEvents();
  subscribe(renderAll);
  renderAll();
  startClock();
  initSpecialDays();
  initDataTransfer();
  initSupabaseSync();
  initPwa();
}

init();
