/**
 * Lightweight editor for one activity: title, participating profiles, notes.
 * Save and delete live here so the timeline module never owns dialog logic.
 * Times are edited directly on the timeline (move / resize), not in this form.
 */

import { getData, update } from './state.js';
import { confirmAction, showToast, showUndoToast } from './ui.js';
import { escapeHtml } from './utils.js';

const els = {};
let editingId = null;
let baseline = null;
let closePromptPending = false;
let viewportFrame = 0;
let viewportTimer = 0;
let viewportTracking = false;

function ensureFocusedFieldVisible() {
  const field = document.activeElement;
  if (!field || !els.form?.contains(field)) return;
  const box = els.form.getBoundingClientRect();
  const rect = field.getBoundingClientRect();
  const margin = 12;
  if (rect.bottom > box.bottom - margin) {
    els.form.scrollTop += rect.bottom - (box.bottom - margin);
  } else if (rect.top < box.top + margin) {
    els.form.scrollTop -= box.top + margin - rect.top;
  }
}

function syncDialogViewport() {
  viewportFrame = 0;
  if (!els.dialog?.open) return;
  const viewport = window.visualViewport;
  const height = viewport ? viewport.height : window.innerHeight;
  const offsetTop = viewport ? viewport.offsetTop : 0;
  els.dialog.style.setProperty('--event-dialog-height', `${height}px`);
  els.dialog.style.setProperty('--event-dialog-center', `${offsetTop + height / 2}px`);
  ensureFocusedFieldVisible();
}

function scheduleDialogViewportSync() {
  if (!viewportTracking || viewportFrame) return;
  viewportFrame = requestAnimationFrame(syncDialogViewport);
}

function handleDialogFocusIn() {
  // The keyboard animates in after focus; sync now and once more when it settles.
  scheduleDialogViewportSync();
  if (viewportTimer) clearTimeout(viewportTimer);
  viewportTimer = setTimeout(scheduleDialogViewportSync, 350);
}

function startViewportTracking() {
  if (viewportTracking) return;
  viewportTracking = true;
  window.addEventListener('resize', scheduleDialogViewportSync);
  window.visualViewport?.addEventListener('resize', scheduleDialogViewportSync);
  window.visualViewport?.addEventListener('scroll', scheduleDialogViewportSync);
  els.dialog.addEventListener('focusin', handleDialogFocusIn);
  syncDialogViewport();
}

function stopViewportTracking() {
  if (!viewportTracking) return;
  viewportTracking = false;
  window.removeEventListener('resize', scheduleDialogViewportSync);
  window.visualViewport?.removeEventListener('resize', scheduleDialogViewportSync);
  window.visualViewport?.removeEventListener('scroll', scheduleDialogViewportSync);
  els.dialog.removeEventListener('focusin', handleDialogFocusIn);
  if (viewportFrame) cancelAnimationFrame(viewportFrame);
  if (viewportTimer) clearTimeout(viewportTimer);
  viewportFrame = 0;
  viewportTimer = 0;
}

function checkedProfileIds() {
  return [...els.profiles.querySelectorAll('input[type="checkbox"]:checked')]
    .map((input) => input.value);
}

function renderProfileOptions(profiles, selectedIds) {
  if (profiles.length === 0) {
    els.profiles.innerHTML = '<p class="event-profiles-empty">Belum ada profil. Tambahkan profil di halaman Profil untuk menandai peserta.</p>';
    return;
  }

  const selected = new Set(selectedIds);
  els.profiles.innerHTML = profiles.map((profile) => `
    <label class="event-profile-option" style="--person-color:${escapeHtml(profile.color)}">
      <input type="checkbox" value="${escapeHtml(profile.id)}"${selected.has(profile.id) ? ' checked' : ''}>
      <span class="event-profile-emoji" aria-hidden="true">${escapeHtml(profile.emoji)}</span>
      <span class="event-profile-name">${escapeHtml(profile.name)}</span>
    </label>`).join('');
}

function captureFormState() {
  return {
    title: els.title.value,
    note: els.note.value,
    profileIds: checkedProfileIds().slice().sort(),
  };
}

function isDirty() {
  if (!baseline || !els.dialog?.open) return false;
  const current = captureFormState();
  return current.title !== baseline.title
    || current.note !== baseline.note
    || current.profileIds.join('|') !== baseline.profileIds.join('|');
}

function closeEditor() {
  editingId = null;
  baseline = null;
  closePromptPending = false;
  if (els.dialog?.open) els.dialog.close();
}

/** Close without a dirty confirmation; used when the app navigates home. */
export function dismissEventEditor() {
  closeEditor();
}

async function requestCloseEditor() {
  if (!els.dialog?.open || closePromptPending) return;
  if (!isDirty()) {
    closeEditor();
    return;
  }
  closePromptPending = true;
  let discard = false;
  try {
    discard = await confirmAction({
      title: 'Buang perubahan?',
      message: 'Perubahan pada kegiatan ini belum disimpan.',
      confirmLabel: 'Buang perubahan',
      cancelLabel: 'Lanjut mengedit',
      danger: true,
    });
  } finally {
    closePromptPending = false;
  }
  if (discard && els.dialog?.open) closeEditor();
}

export function openEventEditor(eventId) {
  const data = getData();
  const event = data.events.find((entry) => entry.id === eventId);
  if (!event || !els.dialog) return;

  editingId = event.id;
  els.form.reset();
  els.error.hidden = true;
  els.title.value = event.title;
  els.note.value = event.note || '';
  els.time.textContent = `${event.start.slice(11, 16)} – ${event.end.slice(11, 16)}`;
  renderProfileOptions(data.profiles, event.profileIds);
  const state = captureFormState();
  state.profileIds = [...event.profileIds].sort();
  baseline = state;

  els.dialog.showModal();
  // Focus the dialog itself, never the title input: opening the editor on a
  // phone must not pop the soft keyboard before the user taps a field.
  els.dialog.focus({ preventScroll: true });
  startViewportTracking();
}

function handleSubmit(event) {
  event.preventDefault();
  if (!editingId) return;

  const title = els.title.value.trim();
  if (!title) {
    els.error.textContent = 'Nama kegiatan tidak boleh kosong.';
    els.error.hidden = false;
    els.title.focus();
    return;
  }

  const profileIds = checkedProfileIds();
  const note = els.note.value.trim();
  const targetId = editingId;
  const saved = update((draft) => {
    const target = draft.events.find((entry) => entry.id === targetId);
    if (!target) return;
    target.title = title.slice(0, 80);
    target.profileIds = profileIds;
    target.note = note.slice(0, 500);
    target.updatedAt = new Date().toISOString();
  });

  if (!saved) {
    showToast('Data gagal disimpan. Penyimpanan browser mungkin penuh.');
    return;
  }

  closeEditor();
  showToast('Kegiatan disimpan.');
}

async function handleDelete() {
  if (!editingId) return;
  const targetId = editingId;
  const event = getData().events.find((entry) => entry.id === targetId);
  if (!event) {
    closeEditor();
    return;
  }

  const confirmed = await confirmAction({
    title: `Hapus kegiatan "${event.title}"?`,
    message: `${event.start.slice(11, 16)} – ${event.end.slice(11, 16)} akan dihapus dari kalender keluarga.`,
    confirmLabel: 'Hapus kegiatan',
  });
  if (!confirmed) return;

  const before = JSON.parse(JSON.stringify(event));
  closeEditor();
  const saved = update((draft) => {
    draft.events = draft.events.filter((entry) => entry.id !== targetId);
  });
  if (!saved) {
    showToast('Data gagal disimpan. Penyimpanan browser mungkin penuh.');
    return;
  }
  showUndoToast('Kegiatan dihapus.', () => {
    let restored = false;
    const undone = update((draft) => {
      if (draft.events.some((entry) => entry.id === before.id)) return;
      draft.events.push({ ...before, updatedAt: new Date().toISOString() });
      restored = true;
    });
    if (undone && restored) showToast('Kegiatan dikembalikan.');
    else showToast('Tidak bisa mengurungkan penghapusan.');
  });
}

export function initEventEditor() {
  const dialog = document.getElementById('eventDialog');
  if (!dialog) return;

  els.dialog = dialog;
  els.form = dialog.querySelector('#eventForm');
  els.title = dialog.querySelector('#eventTitle');
  els.time = dialog.querySelector('#eventDialogTime');
  els.profiles = dialog.querySelector('#eventProfiles');
  els.note = dialog.querySelector('#eventNote');
  els.error = dialog.querySelector('#eventFormError');
  els.delete = dialog.querySelector('#eventDelete');
  els.cancel = dialog.querySelector('#eventCancel');

  els.form.addEventListener('submit', handleSubmit);
  els.delete.addEventListener('click', () => {
    handleDelete().catch((error) => {
      console.error('[event-editor] Hapus gagal.', error);
      showToast('Terjadi kesalahan. Coba lagi.');
    });
  });
  const requestClose = () => {
    requestCloseEditor().catch((error) => {
      console.error('[event-editor] Tutup editor gagal.', error);
      showToast('Terjadi kesalahan. Coba lagi.');
    });
  };

  els.cancel.addEventListener('click', requestClose);

  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    requestClose();
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) requestClose();
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    stopViewportTracking();
    editingId = null;
    baseline = null;
    closePromptPending = false;
    els.error.hidden = true;
  });
}
