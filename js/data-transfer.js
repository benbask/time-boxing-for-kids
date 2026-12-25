/**
 * Fase 6 — ekspor/impor JSON, validasi, gabung, ganti total, dan pemulihan
 * cadangan sebelum impor. Modul ini tidak bergantung pada Supabase.
 */

import { getData, replaceData } from './state.js';
import {
  SCHEMA_VERSION,
  clearPreImportBackup,
  loadPreImportBackup,
  normalizeData,
  savePreImportBackup,
} from './storage.js';
import { confirmAction, showToast } from './ui.js';
import { escapeHtml, todayKey } from './utils.js';

const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

const els = {};
let pendingImport = null;

function timestampOf(record) {
  const raw = record?.updatedAt || record?.createdAt;
  const parsed = Date.parse(raw || '');
  return Number.isFinite(parsed) ? parsed : 0;
}

/** Payload file yang stabil dan mudah dibaca; tidak menyertakan cadangan internal. */
export function buildExportSnapshot(data) {
  return {
    schemaVersion: data.schemaVersion || SCHEMA_VERSION,
    profiles: data.profiles,
    events: data.events,
    specialDays: data.specialDays,
    settings: data.settings,
  };
}

/** Validasi isi file tanpa menyentuh data aktif. */
export function analyzeImport(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)
    || (!('profiles' in raw) && !('events' in raw) && !('specialDays' in raw))) {
    throw new Error('File JSON tidak berisi data Time Boxing for Kids.');
  }
  const data = normalizeData(raw);
  const invalid = ['profiles', 'events', 'specialDays'].reduce((total, key) => {
    const rawCount = Array.isArray(raw?.[key]) ? raw[key].length : 0;
    return total + Math.max(0, rawCount - data[key].length);
  }, 0);
  return { data, invalid };
}

function mergeById(localList, importedList) {
  const byId = new Map(localList.map((entry) => [entry.id, entry]));
  let added = 0;
  let updated = 0;

  importedList.forEach((entry) => {
    const existing = byId.get(entry.id);
    if (!existing) {
      byId.set(entry.id, entry);
      added += 1;
      return;
    }
    if (timestampOf(entry) > timestampOf(existing)) {
      byId.set(entry.id, entry);
      updated += 1;
    }
  });

  return { list: [...byId.values()], added, updated };
}

/**
 * Gabungkan data impor ke data lokal berdasarkan id; entri dengan updatedAt
 * lebih baru menang. Pengaturan perangkat ini tidak diubah.
 */
export function mergeImportedData(local, imported) {
  const profilesMerged = mergeById(local.profiles, imported.profiles);
  const eventsMerged = mergeById(local.events, imported.events);
  const specialMerged = mergeById(local.specialDays, imported.specialDays);

  const profiles = profilesMerged.list;
  const validProfileIds = new Set(profiles.map((profile) => profile.id));
  const now = new Date().toISOString();
  const events = eventsMerged.list.map((event) => {
    const currentIds = event.profileIds || [];
    const nextIds = currentIds.filter((id) => validProfileIds.has(id));
    if (nextIds.length === currentIds.length) return event;
    return { ...event, profileIds: nextIds, updatedAt: now };
  });

  const data = normalizeData({
    schemaVersion: SCHEMA_VERSION,
    profiles,
    events,
    specialDays: specialMerged.list,
    settings: local.settings,
  });

  return {
    data,
    stats: {
      profilesAdded: profilesMerged.added,
      profilesUpdated: profilesMerged.updated,
      eventsAdded: eventsMerged.added,
      eventsUpdated: eventsMerged.updated,
      specialDaysAdded: specialMerged.added,
      specialDaysUpdated: specialMerged.updated,
    },
  };
}

function mergeSummary(stats) {
  const parts = [];
  const add = (added, updated, label) => {
    if (stats[added] > 0) parts.push(`${stats[added]} ${label} baru`);
    if (stats[updated] > 0) parts.push(`${stats[updated]} ${label} diperbarui`);
  };
  add('profilesAdded', 'profilesUpdated', 'profil');
  add('eventsAdded', 'eventsUpdated', 'kegiatan');
  add('specialDaysAdded', 'specialDaysUpdated', 'hari penting');
  return parts.length ? parts.join(', ') : 'tidak ada data baru';
}

function setMessage(text = '', isError = false) {
  if (!els.status) return;
  els.status.textContent = text;
  els.status.hidden = !text;
  els.status.classList.toggle('is-error', Boolean(isError));
}

function resetFileInput() {
  if (els.file) els.file.value = '';
}

function closeImportDialog() {
  if (els.importDialog?.open) els.importDialog.close();
  pendingImport = null;
  resetFileInput();
}

export function exportJson() {
  const snapshot = buildExportSnapshot(getData());
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `timeboxing-kids-${todayKey()}.json`;
  link.hidden = true;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  setMessage('');
  showToast('File cadangan JSON diunduh.');
}

async function handleFileSelected() {
  const file = els.file?.files?.[0];
  if (!file) return;
  setMessage('');

  if (file.size > MAX_IMPORT_BYTES) {
    resetFileInput();
    const message = 'File terlalu besar (maksimal 2 MB).';
    setMessage(message, true);
    showToast(message, { duration: 4200 });
    return;
  }

  try {
    const text = await file.text();
    let raw;
    try {
      raw = JSON.parse(text);
    } catch (error) {
      throw new Error('File bukan JSON yang valid.');
    }

    const { data, invalid } = analyzeImport(raw);
    pendingImport = { fileName: file.name || 'file JSON', data, invalid };

    if (els.importSummary) {
      els.importSummary.textContent = `"${pendingImport.fileName}" berisi ${data.profiles.length} profil, ${data.events.length} kegiatan, dan ${data.specialDays.length} hari penting.`;
    }
    if (els.importWarning) {
      els.importWarning.hidden = invalid === 0;
      els.importWarning.textContent = invalid
        ? `${invalid} baris tidak valid diabaikan dan tidak akan diimpor.`
        : '';
    }
    if (els.importDialog && !els.importDialog.open) els.importDialog.showModal();
  } catch (error) {
    pendingImport = null;
    resetFileInput();
    const message = error?.message || 'File tidak dapat diimpor.';
    setMessage(message, true);
    showToast(message, { duration: 4200 });
  }
}

function handleMerge() {
  if (!pendingImport) return;
  const imported = pendingImport.data;
  const { data: merged, stats } = mergeImportedData(getData(), imported);
  closeImportDialog();

  const saved = replaceData(merged);
  if (!saved) {
    showToast('Data gagal disimpan. Penyimpanan browser mungkin penuh.');
    return;
  }
  setMessage('');
  showToast(`Data digabung: ${mergeSummary(stats)}.`);
}

async function handleReplace() {
  if (!pendingImport) return;
  const imported = pendingImport.data;

  const confirmed = await confirmAction({
    title: 'Ganti semua data?',
    message: 'Semua profil, kegiatan, dan pengaturan di perangkat ini akan diganti dengan isi file. Data saat ini dicadangkan otomatis dan bisa dipulihkan dari kartu Penyimpanan data.',
    confirmLabel: 'Ganti semua',
    danger: true,
  });
  if (!confirmed) return;

  const backupSaved = savePreImportBackup(getData());
  closeImportDialog();
  const saved = replaceData(imported);
  if (!saved) {
    showToast('Data gagal disimpan. Penyimpanan browser mungkin penuh.');
    renderBackupHost();
    return;
  }
  setMessage('');
  renderBackupHost();
  showToast(backupSaved
    ? 'Data diganti dari file. Cadangan sebelumnya tersimpan.'
    : 'Data diganti dari file.');
}

function formatSavedAt(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function renderBackupHost() {
  if (!els.backupHost) return;
  const backup = loadPreImportBackup();
  els.backupHost.hidden = !backup;
  if (!backup) {
    els.backupHost.innerHTML = '';
    return;
  }
  const when = formatSavedAt(backup.savedAt);
  els.backupHost.innerHTML = `
    <p class="backup-note">Cadangan sebelum impor terakhir${when ? ` (${escapeHtml(when)})` : ''}.</p>
    <button type="button" class="btn btn-ghost btn-sm" data-role="restore-backup">Pulihkan data itu</button>`;
}

async function handleRestoreBackup() {
  const backup = loadPreImportBackup();
  if (!backup) {
    renderBackupHost();
    return;
  }
  const confirmed = await confirmAction({
    title: 'Pulihkan data sebelum impor?',
    message: 'Data yang sekarang ada akan diganti dengan cadangan sebelum impor terakhir.',
    confirmLabel: 'Pulihkan',
    danger: true,
  });
  if (!confirmed) return;

  const saved = replaceData(backup.data);
  if (!saved) {
    showToast('Data gagal disimpan. Penyimpanan browser mungkin penuh.');
    return;
  }
  clearPreImportBackup();
  renderBackupHost();
  setMessage('');
  showToast('Data sebelum impor dipulihkan.');
}

function guard(promise) {
  promise.catch((error) => {
    console.error('[data-transfer] Aksi gagal.', error);
    showToast('Terjadi kesalahan. Coba lagi.');
  });
}

export function initDataTransfer() {
  els.exportBtn = document.getElementById('exportJson');
  els.importBtn = document.getElementById('importJson');
  els.file = document.getElementById('importFile');
  els.status = document.getElementById('dataTransferStatus');
  els.backupHost = document.getElementById('backupRestoreHost');
  els.importDialog = document.getElementById('importDialog');
  els.importSummary = document.getElementById('importSummary');
  els.importWarning = document.getElementById('importWarning');
  els.importMerge = document.getElementById('importMerge');
  els.importReplace = document.getElementById('importReplace');
  els.importCancel = document.getElementById('importCancel');

  if (!els.exportBtn || !els.importBtn || !els.file) return;

  els.exportBtn.addEventListener('click', exportJson);
  els.importBtn.addEventListener('click', () => {
    setMessage('');
    els.file.click();
  });
  els.file.addEventListener('change', () => guard(handleFileSelected()));

  els.importMerge?.addEventListener('click', handleMerge);
  els.importReplace?.addEventListener('click', () => guard(handleReplace()));
  els.importCancel?.addEventListener('click', closeImportDialog);
  els.importDialog?.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeImportDialog();
  });
  els.importDialog?.addEventListener('click', (event) => {
    if (event.target === els.importDialog) closeImportDialog();
  });

  els.backupHost?.addEventListener('click', (event) => {
    if (event.target.closest('[data-role="restore-backup"]')) guard(handleRestoreBackup());
  });

  renderBackupHost();
}
