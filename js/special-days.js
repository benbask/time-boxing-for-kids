/**
 * Hari penting (libur nasional, cuti bersama, hari keagamaan, libur sekolah,
 * ulang tahun, lainnya). Entri manual disimpan di data.specialDays sebagai
 * rentang tanggal inklusif: startDate <= tanggal <= endDate.
 */

import { getData, update } from './state.js';
import { confirmAction, showToast, showUndoToast } from './ui.js';
import {
  diffInDays,
  escapeHtml,
  icon,
  isDateKey,
  parseDateKey,
  todayKey,
  uid,
} from './utils.js';

export const SPECIAL_CATEGORIES = {
  national: { label: 'Libur nasional', icon: 'flag' },
  collective: { label: 'Cuti bersama', icon: 'briefcase' },
  religious: { label: 'Hari keagamaan', icon: 'mosque' },
  school: { label: 'Libur sekolah', icon: 'school' },
  birthday: { label: 'Ulang tahun', icon: 'cake' },
  other: { label: 'Lainnya', icon: 'star' },
};

export const MAX_SPECIAL_RANGE_DAYS = 366;

export function specialCategory(value) {
  return SPECIAL_CATEGORIES[value] || SPECIAL_CATEGORIES.other;
}

/** SVG icon for a special-day category key. */
export function specialCategoryIcon(value) {
  return icon(specialCategory(value).icon);
}

export function specialDayCovers(entry, dateKey) {
  if (!entry || !dateKey) return false;
  const start = entry.startDate || entry.date || '';
  const end = entry.endDate || start;
  return Boolean(start && end) && start <= dateKey && dateKey <= end;
}

export function specialDaysSorted(data) {
  return [...(data?.specialDays || [])].sort((a, b) => (
    String(a.startDate || '').localeCompare(String(b.startDate || ''))
    || String(a.endDate || '').localeCompare(String(b.endDate || ''))
    || String(a.title || '').localeCompare(String(b.title || ''))
    || String(a.id || '').localeCompare(String(b.id || ''))
  ));
}

export function specialDaysOn(data, dateKey) {
  return specialDaysSorted(data).filter((entry) => specialDayCovers(entry, dateKey));
}

export function specialDayDuration(entry) {
  const start = entry?.startDate || entry?.date || '';
  const end = entry?.endDate || start;
  if (!isDateKey(start) || !isDateKey(end)) return 1;
  return Math.max(1, diffInDays(start, end) + 1);
}

function shortDate(key, withYear = true) {
  const options = { day: 'numeric', month: 'short' };
  if (withYear) options.year = 'numeric';
  return parseDateKey(key).toLocaleDateString('id-ID', options);
}

/** "25 Des 2026" atau "20 Des – 5 Jan 2027". */
export function specialRangeLabel(entry) {
  const start = entry?.startDate || entry?.date || '';
  const end = entry?.endDate || start;
  if (!isDateKey(start)) return '';
  if (!isDateKey(end) || start === end) return shortDate(start, true);
  const sameYear = start.slice(0, 4) === end.slice(0, 4);
  return sameYear
    ? `${shortDate(start, false)} – ${shortDate(end, true)}`
    : `${shortDate(start, true)} – ${shortDate(end, true)}`;
}

/* ----------------------------------------------------------- settings card --- */

function specialItemMarkup(entry) {
  const category = specialCategory(entry.category);
  const days = specialDayDuration(entry);
  const meta = [category.label, specialRangeLabel(entry), days > 1 ? `${days} hari` : '']
    .filter(Boolean)
    .join(', ');
  const note = entry.note
    ? `<span class="special-item-note">${escapeHtml(entry.note)}</span>`
    : '';
  return `
    <li class="special-item" data-special-row="${escapeHtml(entry.id)}">
      <button type="button" class="special-item-main" data-action="edit-special-day"
        data-special-id="${escapeHtml(entry.id)}"
        aria-label="Ubah hari penting ${escapeHtml(entry.title)}, ${escapeHtml(meta)}">
        <span class="special-icon" aria-hidden="true">${icon(category.icon)}</span>
        <span class="special-item-text">
          <span class="special-item-title">${escapeHtml(entry.title)}</span>
          <span class="special-item-meta">${escapeHtml(meta)}</span>
          ${note}
        </span>
      </button>
      <button type="button" class="special-item-delete" data-action="delete-special-day"
        data-special-id="${escapeHtml(entry.id)}"
        aria-label="Hapus hari penting ${escapeHtml(entry.title)}" title="Hapus">${icon('trash')}</button>
    </li>`;
}

export function renderSpecialDays(data) {
  const list = document.getElementById('specialDaysList');
  if (!list) return;
  const days = specialDaysSorted(data);
  if (!days.length) {
    list.innerHTML = '<p class="special-empty">Belum ada hari penting.</p>';
    return;
  }
  list.innerHTML = `<ul class="special-list">${days.map(specialItemMarkup).join('')}</ul>`;
}

/* ---------------------------------------------------------------- dialog --- */

const els = {};
let editingId = '';
let selectedCategory = 'other';

function setFormError(message = '') {
  if (!els.formError) return;
  els.formError.textContent = message;
  els.formError.hidden = !message;
}

function renderCategoryPicker(selected) {
  selectedCategory = SPECIAL_CATEGORIES[selected] ? selected : 'other';
  if (!els.categoryPicker) return;
  els.categoryPicker.innerHTML = Object.entries(SPECIAL_CATEGORIES).map(([key, meta]) => `
    <button type="button" class="category-option" data-category="${key}"
      aria-pressed="${key === selectedCategory}">
      <span class="category-icon" aria-hidden="true">${icon(meta.icon)}</span>
      <span>${escapeHtml(meta.label)}</span>
    </button>`).join('');
}

function openSpecialDayDialog(entryId = '') {
  if (!els.dialog || !els.form) return;
  const entry = entryId
    ? getData().specialDays.find((item) => item.id === entryId)
    : null;
  if (entryId && !entry) return;

  editingId = entry ? entry.id : '';
  els.form.reset();
  setFormError('');
  els.dialogTitle.textContent = entry ? 'Ubah hari penting' : 'Tambah hari penting';
  els.deleteBtn.hidden = !entry;

  const data = getData();
  const defaultDate = isDateKey(data.settings.selectedDate)
    ? data.settings.selectedDate
    : todayKey();
  els.title.value = entry ? entry.title : '';
  els.startDate.value = entry ? entry.startDate : defaultDate;
  els.endDate.value = entry ? entry.endDate : '';
  els.note.value = entry ? (entry.note || '') : '';
  renderCategoryPicker(entry ? entry.category : 'other');

  els.dialog.showModal();
  els.title.focus();
}

function closeSpecialDayDialog() {
  if (els.dialog?.open) els.dialog.close();
}

function restoreSpecialDay(before) {
  let restored = false;
  const saved = update((draft) => {
    if (draft.specialDays.some((entry) => entry.id === before.id)) return;
    draft.specialDays.push({ ...before, updatedAt: new Date().toISOString() });
    restored = true;
  });
  if (saved && restored) showToast('Hari penting dipulihkan.');
  else showToast('Tidak bisa mengurungkan perubahan.');
}

async function deleteSpecialDay(entryId) {
  const before = getData().specialDays.find((entry) => entry.id === entryId);
  if (!before) return;

  const confirmed = await confirmAction({
    title: `Hapus "${before.title}"?`,
    message: `${specialRangeLabel(before)} tidak akan ditandai lagi di kalender. Kegiatan tidak terpengaruh.`,
    confirmLabel: 'Hapus hari penting',
  });
  if (!confirmed) return;

  let removed = false;
  const saved = update((draft) => {
    const next = draft.specialDays.filter((entry) => entry.id !== entryId);
    if (next.length === draft.specialDays.length) return;
    draft.specialDays = next;
    removed = true;
  });
  if (!saved) {
    showToast('Data gagal disimpan. Penyimpanan browser mungkin penuh.');
    return;
  }
  if (!removed) return;
  if (editingId === entryId) closeSpecialDayDialog();
  showUndoToast('Hari penting dihapus.', () => restoreSpecialDay(before));
}

function handleSubmit(event) {
  event.preventDefault();
  if (!els.form) return;
  const title = els.title.value.trim();
  const startDate = els.startDate.value;
  const endInput = els.endDate.value;
  const note = els.note.value.trim();

  if (!title) {
    setFormError('Nama hari penting tidak boleh kosong.');
    els.title.focus();
    return;
  }
  if (!isDateKey(startDate)) {
    setFormError('Pilih tanggal mulai yang valid.');
    els.startDate.focus();
    return;
  }
  if (endInput && !isDateKey(endInput)) {
    setFormError('Tanggal selesai tidak valid.');
    els.endDate.focus();
    return;
  }
  const endDate = endInput || startDate;
  if (endDate < startDate) {
    setFormError('Tanggal selesai tidak boleh sebelum tanggal mulai.');
    els.endDate.focus();
    return;
  }
  const duration = diffInDays(startDate, endDate) + 1;
  if (duration > MAX_SPECIAL_RANGE_DAYS) {
    setFormError(`Rentang terlalu panjang (${duration} hari). Maksimal ${MAX_SPECIAL_RANGE_DAYS} hari.`);
    els.endDate.focus();
    return;
  }

  const existing = editingId
    ? getData().specialDays.find((entry) => entry.id === editingId)
    : null;
  const now = new Date().toISOString();
  const entry = {
    id: existing ? existing.id : uid('special'),
    title: title.slice(0, 60),
    category: selectedCategory,
    startDate,
    endDate,
    note: note.slice(0, 200),
    updatedAt: now,
  };

  let saved = false;
  if (existing) {
    saved = update((draft) => {
      const target = draft.specialDays.find((item) => item.id === entry.id);
      if (!target) return;
      Object.assign(target, entry);
    });
  } else {
    saved = update((draft) => {
      draft.specialDays.push(entry);
    });
  }
  if (!saved) {
    setFormError('Data gagal disimpan. Penyimpanan browser mungkin penuh.');
    return;
  }
  closeSpecialDayDialog();
  showToast(existing ? 'Hari penting diperbarui.' : 'Hari penting ditambahkan.');
}

export function initSpecialDays() {
  els.dialog = document.getElementById('specialDayDialog');
  els.form = document.getElementById('specialDayForm');
  if (!els.dialog || !els.form) return;
  els.dialogTitle = document.getElementById('specialDayDialogTitle');
  els.formError = document.getElementById('specialDayFormError');
  els.title = document.getElementById('specialTitle');
  els.startDate = document.getElementById('specialStartDate');
  els.endDate = document.getElementById('specialEndDate');
  els.note = document.getElementById('specialNote');
  els.categoryPicker = document.getElementById('specialCategoryPicker');
  els.deleteBtn = document.getElementById('specialDelete');

  els.form.addEventListener('submit', handleSubmit);
  els.categoryPicker?.addEventListener('click', (event) => {
    const option = event.target.closest('.category-option');
    if (!option) return;
    selectedCategory = SPECIAL_CATEGORIES[option.dataset.category] ? option.dataset.category : 'other';
    els.categoryPicker.querySelectorAll('.category-option').forEach((button) => {
      button.setAttribute('aria-pressed', String(button === option));
    });
  });
  els.deleteBtn?.addEventListener('click', () => {
    if (editingId) deleteSpecialDay(editingId);
  });
  els.dialog.addEventListener('click', (event) => {
    if (event.target === els.dialog) closeSpecialDayDialog();
  });
  els.dialog.addEventListener('close', () => {
    editingId = '';
    setFormError('');
  });

  document.addEventListener('click', (event) => {
    const target = event.target.closest?.('[data-action]');
    if (!target) return;
    switch (target.dataset.action) {
      case 'new-special-day':
        openSpecialDayDialog();
        break;
      case 'edit-special-day':
        openSpecialDayDialog(target.dataset.specialId || '');
        break;
      case 'delete-special-day':
        deleteSpecialDay(target.dataset.specialId || '');
        break;
      case 'close-special-day-dialog':
        closeSpecialDayDialog();
        break;
      default:
        break;
    }
  });
}
