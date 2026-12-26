/**
 * Sinkron opsional antarperangkat lewat Supabase (project quran-poems).
 *
 * - Tanpa akun: perangkat pertama membuat Kode Sinkron 10 karakter, lalu
 *   perangkat lain memindai QR, membuka link undangan, atau mengetik kode.
 * - Kode adalah satu-satunya rahasia; server hanya menyimpan hash-nya.
 * - Hanya tiga RPC yang dipanggil; tabel tertutup dari klien.
 * - localStorage tetap sumber data utama saat offline.
 * - Dokumen sinkron memuat profil, kegiatan, hari penting, pengaturan bersama,
 *   dan penanda hapus. Tanggal terpilih & tampilan aktif tidak disinkronkan.
 */

import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './sync-config.js';
import { getData, replaceData, subscribe } from './state.js';
import { normalizeData, SCHEMA_VERSION, stripUntouchedSeed } from './storage.js';
import { createSyncRealtime, isValidRealtimeTopic } from './sync-realtime.js';
import { confirmAction, showToast } from './ui.js';

export const SYNC_META_KEY = 'timeboxing-kids:supabase-sync';

const RPC_TIMEOUT_MS = 15000;
const POLL_INTERVAL_MS = 30000;
const LOCAL_PUSH_DELAY_MS = 600;
const MAX_SYNC_ATTEMPTS = 4;
const ENTITY_KINDS = ['events', 'profiles', 'specialDays'];
const SHARED_SETTING_KEYS = [
  'activeTheme',
  'visibleTimeRange',
  'snapInterval',
  'location',
  'prayerSettings',
];
const CODE_BODY_RE = /^[0-9A-HJKMNP-TV-Z]{10}$/;
const SHARE_INTRO = 'Ayo gabung jadwal keluarga di Time Boxing for Kids. Buka link ini lalu pilih Gabungkan.';

const els = {};
let meta = emptyMeta();
let syncStatus = { state: 'idle', message: '' };
let syncing = false;
let pendingSync = false;
let pendingManual = false;
let manualSync = false;
let applyingRemote = false;
let localSnapshotJson = null;
let lastStatusSignature = '';
let createBusy = false;
let joinBusy = false;
let localTimer = null;
let pendingChoice = null;
let initialJoin = null;
let qrRenderToken = 0;
let qrScanner = null;
let scanStarting = false;
let lastBadScan = { data: '', at: 0 };
let initialized = false;
let realtimeStatus = 'disconnected';

const realtime = createSyncRealtime({
  url: SUPABASE_URL,
  apiKey: SUPABASE_PUBLISHABLE_KEY,
  onRevision: onRealtimeRevision,
  onStatus: onRealtimeStatus,
});

class SyncError extends Error {}
class CodeMissingError extends Error {}

/* ------------------------------------------------------------ pure helpers --- */

function nowIso() {
  return new Date().toISOString();
}

function emptyTombstones() {
  return { events: {}, profiles: {}, specialDays: {} };
}

function emptyMeta() {
  return {
    code: '',
    revision: 0,
    lastSyncedAt: null,
    tombstones: emptyTombstones(),
    shadow: null,
    settingsUpdatedAt: null,
    realtimeTopic: null,
  };
}

function realtimeTopicOf(source) {
  return isValidRealtimeTopic(source?.realtime_topic) ? source.realtime_topic : null;
}

function isConnected() {
  return Boolean(meta.code);
}

/**
 * Normalisasi kode: buang pemisah, huruf besar, samakan karakter mirip
 * (O->0, I/L->1), lalu wajib 10 karakter alfabet Crockford base32.
 * Mengembalikan format tampilan XXXXX-XXXXX atau string kosong.
 */
export function normalizeSyncCode(input) {
  if (typeof input !== 'string') return '';
  let raw = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  raw = raw.replace(/O/g, '0').replace(/[IL]/g, '1');
  if (!CODE_BODY_RE.test(raw)) return '';
  return `${raw.slice(0, 5)}-${raw.slice(5)}`;
}

/** Ambil kode dari kode mentah atau dari link undangan (?join=...). */
export function extractJoinCode(payload) {
  if (typeof payload !== 'string') return '';
  const trimmed = payload.trim();
  if (!trimmed) return '';
  const direct = normalizeSyncCode(trimmed);
  if (direct) return direct;
  try {
    const url = new URL(trimmed, 'https://benbask.github.io/time-boxing-for-kids/');
    const candidate = url.searchParams.get('join');
    return candidate ? normalizeSyncCode(candidate) : '';
  } catch (error) {
    return '';
  }
}

/** Bangun link undangan yang membuka app lalu otomatis menyiapkan kode. */
export function buildJoinLink(code) {
  const normalized = normalizeSyncCode(code);
  let base = 'https://benbask.github.io/time-boxing-for-kids/';
  if (typeof window !== 'undefined' && window.location) {
    base = `${window.location.origin}${window.location.pathname}`;
  }
  return `${base}?join=${encodeURIComponent(normalized)}`;
}

function recordTimestamp(record) {
  const raw = record?.updatedAt || record?.createdAt;
  const parsed = Date.parse(raw || '');
  return Number.isFinite(parsed) ? parsed : 0;
}

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    const out = {};
    Object.keys(value).sort().forEach((key) => {
      if (value[key] !== undefined) out[key] = canonicalize(value[key]);
    });
    return out;
  }
  return value;
}

export function canonicalJson(value) {
  return JSON.stringify(canonicalize(value));
}

export function pickSharedSettings(settings) {
  const out = {};
  if (!settings || typeof settings !== 'object') return out;
  SHARED_SETTING_KEYS.forEach((key) => {
    if (settings[key] !== undefined) out[key] = settings[key];
  });
  return out;
}

function compareEvents(a, b) {
  return String(a.start || '').localeCompare(String(b.start || ''))
    || String(a.id).localeCompare(String(b.id));
}

function compareProfiles(a, b) {
  return String(a.createdAt || '').localeCompare(String(b.createdAt || ''))
    || String(a.id).localeCompare(String(b.id));
}

function compareSpecialDays(a, b) {
  return String(a.startDate || a.date || '').localeCompare(String(b.startDate || b.date || ''))
    || String(a.id).localeCompare(String(b.id));
}

function comparatorFor(kind) {
  if (kind === 'events') return compareEvents;
  if (kind === 'profiles') return compareProfiles;
  return compareSpecialDays;
}

function normalizeTombstones(raw) {
  const out = emptyTombstones();
  if (!raw || typeof raw !== 'object') return out;
  ENTITY_KINDS.forEach((kind) => {
    const source = raw[kind];
    if (!source || typeof source !== 'object') return;
    Object.entries(source).forEach(([id, at]) => {
      if (typeof id === 'string' && id && typeof at === 'string' && Number.isFinite(Date.parse(at))) {
        out[kind][id] = at;
      }
    });
  });
  return out;
}

function mergeTombstones(a, b) {
  const left = normalizeTombstones(a);
  const right = normalizeTombstones(b);
  const out = emptyTombstones();
  ENTITY_KINDS.forEach((kind) => {
    const ids = new Set([...Object.keys(left[kind]), ...Object.keys(right[kind])]);
    ids.forEach((id) => {
      const leftAt = left[kind][id];
      const rightAt = right[kind][id];
      if (!leftAt) out[kind][id] = rightAt;
      else if (!rightAt) out[kind][id] = leftAt;
      else out[kind][id] = Date.parse(rightAt) > Date.parse(leftAt) ? rightAt : leftAt;
    });
  });
  return out;
}

function shadowFromDoc(doc) {
  const shadow = {
    events: {},
    profiles: {},
    specialDays: {},
    settings: doc.settings ? pickSharedSettings(doc.settings) : null,
  };
  ENTITY_KINDS.forEach((kind) => {
    (doc[kind] || []).forEach((entry) => {
      if (entry && typeof entry.id === 'string') {
        shadow[kind][entry.id] = entry.updatedAt || entry.createdAt || '';
      }
    });
  });
  return shadow;
}

/**
 * Susun dokumen lokal dari data aktif + penanda hapus. Entitas yang ada di
 * bayangan sinkron terakhir tetapi sudah hilang dari data menjadi tombstone.
 */
export function buildLocalDoc(data, baseMeta) {
  const now = nowIso();
  const tombstones = normalizeTombstones(baseMeta?.tombstones);
  const shadow = baseMeta?.shadow || null;

  ENTITY_KINDS.forEach((kind) => {
    const present = new Set((data[kind] || []).map((entry) => entry.id));
    Object.keys(shadow?.[kind] || {}).forEach((id) => {
      if (!present.has(id) && !tombstones[kind][id]) tombstones[kind][id] = now;
    });
  });

  const shared = pickSharedSettings(data.settings);
  const shadowSettings = shadow?.settings || null;
  const settingsChanged = !shadowSettings
    || canonicalJson(shared) !== canonicalJson(shadowSettings);
  const settingsUpdatedAt = settingsChanged
    ? now
    : (baseMeta?.settingsUpdatedAt || now);

  const withStamp = (entry) => ({
    ...entry,
    updatedAt: entry.updatedAt || entry.createdAt || now,
  });

  return {
    tombstones,
    settingsChanged,
    doc: {
      version: 1,
      events: [...(data.events || [])].sort(compareEvents).map((entry) => ({ ...entry })),
      profiles: [...(data.profiles || [])].sort(compareProfiles).map(withStamp),
      specialDays: [...(data.specialDays || [])].sort(compareSpecialDays).map(withStamp),
      settings: { ...shared, updatedAt: settingsUpdatedAt },
      tombstones,
    },
  };
}

export function normalizeRemoteDoc(raw) {
  const source = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const settingsRaw = source.settings && typeof source.settings === 'object'
    && !Array.isArray(source.settings)
    ? source.settings
    : null;
  const settings = settingsRaw
    ? {
      ...pickSharedSettings(settingsRaw),
      updatedAt: typeof settingsRaw.updatedAt === 'string'
        && Number.isFinite(Date.parse(settingsRaw.updatedAt))
        ? settingsRaw.updatedAt
        : null,
    }
    : null;
  const records = (list) => (Array.isArray(list)
    ? list.filter((entry) => entry && typeof entry === 'object' && typeof entry.id === 'string')
    : []);

  return {
    version: 1,
    events: records(source.events).sort(compareEvents),
    profiles: records(source.profiles).sort(compareProfiles),
    specialDays: records(source.specialDays).sort(compareSpecialDays),
    settings,
    tombstones: normalizeTombstones(source.tombstones),
  };
}

function mergeEntityKind(kind, localList, remoteList, tombstones) {
  const byId = new Map();
  const consider = (entry) => {
    if (!entry || typeof entry !== 'object' || typeof entry.id !== 'string') return;
    const existing = byId.get(entry.id);
    if (!existing || recordTimestamp(entry) > recordTimestamp(existing)) {
      byId.set(entry.id, entry);
    }
  };
  localList.forEach(consider);
  remoteList.forEach(consider);

  const active = [];
  byId.forEach((entry, id) => {
    const deletedAt = Date.parse(tombstones[kind]?.[id] || '');
    if (Number.isFinite(deletedAt) && recordTimestamp(entry) <= deletedAt) return;
    active.push(entry);
  });
  return active.sort(comparatorFor(kind));
}

function byId(list) {
  return [...(list || [])].sort((a, b) => String(a.id).localeCompare(String(b.id)));
}

export function sameLocalData(a, b) {
  // Array order is a presentation detail: local pushes append new records while
  // merged remote docs are sorted. Compare by id so a sync echo of our own edit
  // does not trigger a pointless full rerender (which would reset transient UI
  // such as the quick-duration pill).
  const comparable = (data) => ({
    profiles: byId(data.profiles),
    events: byId(data.events),
    specialDays: byId(data.specialDays),
    settings: pickSharedSettings(data.settings),
  });
  return canonicalJson(comparable(a)) === canonicalJson(comparable(b));
}

/**
 * Ringkasan data yang ikut disinkronkan (tanpa preferensi tampilan/tanggal).
 * Dipakai untuk melewati sinkron saat pengguna hanya berpindah tampilan.
 */
function sharedSnapshot(data) {
  return canonicalJson({
    profiles: byId(data.profiles),
    events: byId(data.events),
    specialDays: byId(data.specialDays),
    settings: pickSharedSettings(data.settings),
  });
}

/**
 * Gabungkan dokumen lokal dan remote. Per entitas, updatedAt terbaru menang;
 * tombstone yang lebih baru menghapus entitas. Pengaturan bersama memakai
 * updatedAt terbaru. Preferensi UI perangkat (tanggal & tampilan) dipertahankan.
 */
export function mergeDocs(localDoc, remoteDoc, currentData) {
  const tombstones = mergeTombstones(localDoc.tombstones, remoteDoc.tombstones);
  const profiles = mergeEntityKind('profiles', localDoc.profiles, remoteDoc.profiles, tombstones);
  const events = mergeEntityKind('events', localDoc.events, remoteDoc.events, tombstones);
  const specialDays = mergeEntityKind('specialDays', localDoc.specialDays, remoteDoc.specialDays, tombstones);

  const localSettings = localDoc.settings;
  const remoteSettings = remoteDoc.settings;
  let sharedSettings;
  let settingsUpdatedAt;
  if (localSettings && remoteSettings) {
    const localTs = Date.parse(localSettings.updatedAt || '') || 0;
    const remoteTs = Date.parse(remoteSettings.updatedAt || '') || 0;
    if (localTs > remoteTs) {
      sharedSettings = pickSharedSettings(localSettings);
      settingsUpdatedAt = localSettings.updatedAt;
    } else {
      sharedSettings = pickSharedSettings(remoteSettings);
      settingsUpdatedAt = remoteSettings.updatedAt;
    }
  } else if (remoteSettings) {
    sharedSettings = pickSharedSettings(remoteSettings);
    settingsUpdatedAt = remoteSettings.updatedAt;
  } else if (localSettings) {
    sharedSettings = pickSharedSettings(localSettings);
    settingsUpdatedAt = localSettings.updatedAt;
  } else {
    sharedSettings = pickSharedSettings(currentData.settings);
    settingsUpdatedAt = nowIso();
  }

  const normalized = normalizeData({
    schemaVersion: SCHEMA_VERSION,
    profiles,
    events,
    specialDays,
    settings: {
      ...sharedSettings,
      currentView: currentData.settings.currentView,
      selectedDate: currentData.settings.selectedDate,
    },
  });
  normalized.settings.currentView = currentData.settings.currentView;
  normalized.settings.selectedDate = currentData.settings.selectedDate;

  const finalTombstones = normalizeTombstones(tombstones);
  const doc = {
    version: 1,
    events: [...normalized.events].sort(compareEvents),
    profiles: [...normalized.profiles].sort(compareProfiles),
    specialDays: [...normalized.specialDays].sort(compareSpecialDays),
    settings: {
      ...pickSharedSettings(normalized.settings),
      updatedAt: settingsUpdatedAt || nowIso(),
    },
    tombstones: finalTombstones,
  };

  return { data: normalized, doc, tombstones: finalTombstones };
}

function dataFromRemoteDoc(doc, currentData) {
  const active = (kind, list) => list.filter((entry) => {
    const deletedAt = Date.parse(doc.tombstones[kind]?.[entry.id] || '');
    return !Number.isFinite(deletedAt) || recordTimestamp(entry) > deletedAt;
  });
  const shared = doc.settings
    ? pickSharedSettings(doc.settings)
    : pickSharedSettings(currentData.settings);
  const normalized = normalizeData({
    schemaVersion: SCHEMA_VERSION,
    profiles: active('profiles', doc.profiles),
    events: active('events', doc.events),
    specialDays: active('specialDays', doc.specialDays),
    settings: {
      ...shared,
      currentView: currentData.settings.currentView,
      selectedDate: currentData.settings.selectedDate,
    },
  });
  normalized.settings.currentView = currentData.settings.currentView;
  normalized.settings.selectedDate = currentData.settings.selectedDate;
  return normalized;
}

function hasDocData(doc) {
  return (doc.profiles.length + doc.events.length + doc.specialDays.length) > 0;
}

function hasLocalData(data) {
  return (data.profiles.length + data.events.length + data.specialDays.length) > 0;
}

function applyMergedData(nextData) {
  if (sameLocalData(getData(), nextData)) return false;
  applyingRemote = true;
  try {
    replaceData(nextData);
  } finally {
    applyingRemote = false;
  }
  return true;
}

/* -------------------------------------------------------- meta persistence --- */

function loadMeta() {
  try {
    const raw = window.localStorage.getItem(SYNC_META_KEY);
    if (!raw) return emptyMeta();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return emptyMeta();
    const code = normalizeSyncCode(parsed.code);
    if (!code) return emptyMeta();
    const revision = Number(parsed.revision);
    return {
      code,
      revision: Number.isFinite(revision) && revision > 0 ? Math.floor(revision) : 0,
      lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
      tombstones: normalizeTombstones(parsed.tombstones),
      shadow: parsed.shadow && typeof parsed.shadow === 'object' ? parsed.shadow : null,
      settingsUpdatedAt: typeof parsed.settingsUpdatedAt === 'string'
        ? parsed.settingsUpdatedAt
        : null,
      realtimeTopic: isValidRealtimeTopic(parsed.realtimeTopic) ? parsed.realtimeTopic : null,
    };
  } catch (error) {
    console.warn('[sync] Metadata sinkron tidak dapat dibaca.', error);
    return emptyMeta();
  }
}

function saveMeta() {
  try {
    if (!meta.code) {
      window.localStorage.removeItem(SYNC_META_KEY);
      return;
    }
    window.localStorage.setItem(SYNC_META_KEY, JSON.stringify(meta));
  } catch (error) {
    console.warn('[sync] Gagal menyimpan metadata sinkron.', error);
  }
}

function metaForDoc(code, revision, doc, previous = emptyMeta()) {
  return {
    ...emptyMeta(),
    code,
    revision: Number.isFinite(Number(revision)) ? Number(revision) : 0,
    tombstones: normalizeTombstones(doc.tombstones || previous.tombstones),
    shadow: shadowFromDoc(doc),
    settingsUpdatedAt: doc.settings?.updatedAt || previous.settingsUpdatedAt || null,
  };
}

function finishSync(revision, doc) {
  meta.revision = Number.isFinite(Number(revision)) ? Number(revision) : meta.revision;
  meta.tombstones = normalizeTombstones(doc.tombstones);
  meta.shadow = shadowFromDoc(doc);
  meta.settingsUpdatedAt = doc.settings?.updatedAt || meta.settingsUpdatedAt || null;
  meta.lastSyncedAt = nowIso();
  saveMeta();
  syncRealtime();
  localSnapshotJson = sharedSnapshot(getData());
}

function syncRealtime() {
  if (!isConnected() || !meta.realtimeTopic) {
    realtime.stop();
    realtimeStatus = 'disconnected';
    return;
  }
  realtime.start(meta.realtimeTopic);
}

function onRealtimeRevision(revision) {
  if (!isConnected()) return;
  if (revision <= meta.revision) return;
  if (syncing) {
    pendingSync = true;
    return;
  }
  scheduleSync(0);
}

function onRealtimeStatus(status) {
  realtimeStatus = status;
  renderStatus();
}

/* ------------------------------------------------------------------- rpc --- */

async function fetchJson(url, options, timeoutMs = RPC_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  let response;
  try {
    response = await fetch(url, { ...options, signal: controller.signal });
  } catch (error) {
    throw new SyncError(error?.name === 'AbortError'
      ? 'Koneksi ke server sinkron terlalu lama.'
      : 'Tidak dapat terhubung ke server sinkron.');
  } finally {
    window.clearTimeout(timer);
  }
  const text = await response.text();
  let payload = null;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch (error) {
      payload = null;
    }
  }
  return { response, payload };
}

async function rpc(name, body) {
  const { response, payload } = await fetchJson(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body ?? {}),
  });
  if (!response.ok) {
    const message = payload?.message || payload?.msg || payload?.error_description;
    if (message) throw new SyncError(String(message).slice(0, 180));
    if (response.status >= 500) throw new SyncError('Server sinkron sedang bermasalah. Coba lagi.');
    throw new SyncError(`Server sinkron menolak permintaan (${response.status}).`);
  }
  return payload || {};
}

/* ------------------------------------------------------------- sync engine --- */

function scheduleSync(delay = LOCAL_PUSH_DELAY_MS) {
  if (!isConnected()) return;
  if (delay <= 0) {
    syncNow().catch((error) => console.warn('[sync] Sinkron gagal.', error));
    return;
  }
  window.clearTimeout(localTimer);
  localTimer = window.setTimeout(() => {
    localTimer = null;
    syncNow().catch((error) => console.warn('[sync] Sinkron gagal.', error));
  }, delay);
}

async function mergeRemoteAndPush(pulled, code) {
  if (meta.code !== code) return true;
  if (!pulled?.found) throw new CodeMissingError('Kode sinkron tidak ditemukan di server.');
  const topic = realtimeTopicOf(pulled);
  if (topic && meta.realtimeTopic !== topic) {
    meta.realtimeTopic = topic;
    saveMeta();
  }
  const remoteDoc = normalizeRemoteDoc(pulled.doc);
  const revision = Number.isFinite(Number(pulled.revision)) ? Number(pulled.revision) : 0;

  const dataBeforeMerge = getData();
  const localBuild = buildLocalDoc(dataBeforeMerge, meta);
  const merged = mergeDocs(localBuild.doc, remoteDoc, dataBeforeMerge);
  applyMergedData(merged.data);

  if (canonicalJson(merged.doc) === canonicalJson(remoteDoc)) {
    finishSync(revision, merged.doc);
    setStatus('ok');
    return false;
  }

  const pushed = await rpc('tbk_sync_push', {
    p_code: code,
    p_doc: merged.doc,
    p_revision: revision,
  });
  if (meta.code !== code) return true;

  if (pushed?.ok) {
    finishSync(pushed.revision, merged.doc);
    setStatus('ok');
    return false;
  }
  if (pushed?.reason === 'conflict') return true; // perangkat lain menang; ulangi gabung
  if (pushed?.reason === 'not_found') throw new CodeMissingError('Kode sinkron tidak ditemukan di server.');
  throw new SyncError('Server tidak dapat menyimpan data sinkron.');
}

async function syncNow({ manual = false } = {}) {
  if (!isConnected()) return;
  if (syncing) {
    pendingSync = true;
    if (manual) {
      // Ketukan "Sinkronkan sekarang" saat sinkron latar berjalan: tampilkan
      // progres lalu jalankan sinkron manual begitu yang sekarang selesai.
      pendingManual = true;
      setStatus('syncing');
      renderControls();
    }
    return;
  }
  if (!meta.shadow) return;
  if (navigator.onLine === false) {
    setStatus('offline');
    renderControls();
    return;
  }

  const code = meta.code;
  syncing = true;
  manualSync = manual;
  pendingSync = false;
  // Hanya sinkron manual yang menampilkan "Menyinkronkan…"; sinkron latar
  // (poll 30 dtk, fokus, realtime, setelah menyunting) berjalan senyap agar
  // teks status di footer dan kartu tidak berkedip.
  if (manual) {
    setStatus('syncing');
    renderControls();
  }

  try {
    for (let attempt = 0; attempt < MAX_SYNC_ATTEMPTS; attempt += 1) {
      if (meta.code !== code) return;
      // Ambil dulu, baru susun dokumen dari data lokal terbaru supaya suntingan
      // yang terjadi selama menunggu jaringan tidak hilang.
      const pulled = await rpc('tbk_sync_pull', { p_code: code });
      if (meta.code !== code) return;
      const done = await mergeRemoteAndPush(pulled, code);
      if (done === false) return;
    }
    throw new SyncError('Data terus berubah saat sinkron. Coba lagi.');
  } catch (error) {
    if (meta.code !== code) return;
    if (error instanceof CodeMissingError) {
      dropSync('Kode sinkron tidak ditemukan di server. Sinkron diputus; data di perangkat tetap tersimpan.');
      return;
    }
    const offline = navigator.onLine === false || /terhubung/i.test(error?.message || '');
    setStatus(offline ? 'offline' : 'error', offline ? '' : (error?.message || 'Gagal sinkron. Coba lagi.'));
  } finally {
    syncing = false;
    manualSync = false;
    const runManualNext = pendingSync && pendingManual && isConnected();
    if (runManualNext) {
      // Tetap tampilkan "Menyinkronkan…" tanpa sempat kembali ke "tersimpan"
      // di antara sinkron latar dan sinkron manual yang sedang mengantre.
      syncStatus = { state: 'syncing', message: '' };
    } else {
      pendingManual = false;
    }
    renderControls();
    renderStatus();
    if (pendingSync && isConnected()) {
      pendingSync = false;
      if (runManualNext) {
        pendingManual = false;
        syncNow({ manual: true }).catch((error) => console.warn('[sync] Sinkron gagal.', error));
      } else {
        scheduleSync(350);
      }
    }
  }
}

/* ------------------------------------------------------------------- copy --- */

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch (error) {
    /* coba cara lama di bawah */
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  } catch (error) {
    return false;
  }
}

/* ------------------------------------------------------------------ flows --- */

function dropSync(message = '') {
  meta = emptyMeta();
  pendingChoice = null;
  pendingSync = false;
  pendingManual = false;
  localSnapshotJson = null;
  window.clearTimeout(localTimer);
  localTimer = null;
  saveMeta();
  syncRealtime();
  realtimeStatus = 'disconnected';
  closeJoinDialog();
  closeShareDialog();
  closeScanDialog();
  setStatus('idle');
  renderSyncCard();
  setMessage(message, Boolean(message));
}

function setBusyState() {
  renderControls();
  renderStatus();
}

async function handleCreate() {
  if (createBusy || joinBusy || isConnected()) return;
  setMessage('');
  if (navigator.onLine === false) {
    setMessage('Tidak ada koneksi internet. Sambungkan lalu coba lagi.', true);
    return;
  }
  createBusy = true;
  setBusyState();
  try {
    const created = await rpc('tbk_sync_create', {});
    const code = normalizeSyncCode(created?.code);
    if (!code) throw new SyncError('Server tidak mengirim kode sinkron yang valid.');
    const base = { ...emptyMeta(), code };
    const build = buildLocalDoc(getData(), base);
    const pushed = await rpc('tbk_sync_push', {
      p_code: code,
      p_doc: build.doc,
      p_revision: 0,
    });
    if (!pushed?.ok) throw new SyncError('Gagal mengunggah data awal ke server sinkron.');

    meta = {
      ...metaForDoc(code, pushed.revision, build.doc, base),
      realtimeTopic: realtimeTopicOf(created),
      lastSyncedAt: nowIso(),
    };
    saveMeta();
    syncRealtime();
    localSnapshotJson = sharedSnapshot(getData());
    setMessage('');
    setStatus('ok');
    renderSyncCard();
    openShareDialog();
    showToast('Kode sinkron dibuat. Scan QR atau bagikan linknya.');
  } catch (error) {
    setMessage(error?.message || 'Gagal membuat kode sinkron. Coba lagi.', true);
  } finally {
    createBusy = false;
    setBusyState();
  }
}

async function handleJoinCode(rawInput) {
  if (joinBusy || createBusy) return;
  const code = extractJoinCode(rawInput);
  if (!code) {
    setMessage('Kode sinkron tidak valid. Contoh: K7M2Q-X9PRT, atau tempel link undangannya.', true);
    return;
  }
  if (isConnected()) {
    if (meta.code === code) {
      setMessage('Perangkat ini sudah tersambung ke kode sinkron tersebut.');
    } else {
      setMessage('Perangkat ini sudah tersambung ke kode sinkron lain. Pilih Putuskan dulu sebelum bergabung dengan kode baru.', true);
    }
    return;
  }
  setMessage('');
  if (navigator.onLine === false) {
    setMessage('Tidak ada koneksi internet. Sambungkan lalu coba lagi.', true);
    return;
  }

  joinBusy = true;
  setBusyState();
  try {
    const pulled = await rpc('tbk_sync_pull', { p_code: code });
    if (!pulled?.found) {
      setMessage('Kode sinkron tidak ditemukan. Periksa kembali kode atau link undangannya.', true);
      return;
    }
    const remoteDoc = normalizeRemoteDoc(pulled.doc);
    const revision = Number.isFinite(Number(pulled.revision)) ? Number(pulled.revision) : 0;
    const remoteHasData = hasDocData(remoteDoc);
    // Data contoh bawaan yang masih utuh bukan data pengguna: perangkat baru
    // harus mengambil data dari kode sinkron, bukan mengirim contohnya.
    const localJoinData = stripUntouchedSeed(getData());
    const localHasData = hasLocalData(localJoinData);

    if (remoteHasData && localHasData) {
      pendingChoice = {
        code,
        revision,
        doc: remoteDoc,
        realtimeTopic: realtimeTopicOf(pulled),
      };
      setStatus('idle');
      openJoinDialog(remoteDoc, localJoinData);
      return;
    }

    if (remoteHasData) {
      meta = {
        ...metaForDoc(code, revision, remoteDoc),
        realtimeTopic: realtimeTopicOf(pulled),
        lastSyncedAt: nowIso(),
      };
      saveMeta();
      syncRealtime();
      applyingRemote = true;
      try {
        replaceData(dataFromRemoteDoc(remoteDoc, getData()));
      } finally {
        applyingRemote = false;
      }
      localSnapshotJson = sharedSnapshot(getData());
      setMessage('');
      setStatus('ok');
      renderSyncCard();
      showToast('Data keluarga diambil dari kode sinkron.');
      scheduleSync(0);
      return;
    }

    // Remote masih kosong (mis. data awal belum sempat terunggah): perangkat
    // ini menjadi pengisi pertama, lalu sinkron biasa akan mendorong datanya.
    meta = {
      ...metaForDoc(code, revision, remoteDoc),
      realtimeTopic: realtimeTopicOf(pulled),
    };
    saveMeta();
    syncRealtime();
    localSnapshotJson = sharedSnapshot(getData());
    setMessage('');
    setStatus('idle');
    renderSyncCard();
    await syncNow();
    if (isConnected() && syncStatus.state === 'ok') {
      showToast('Perangkat tersambung ke kode sinkron.');
    }
  } catch (error) {
    setMessage(error?.message || 'Gagal bergabung dengan kode sinkron. Coba lagi.', true);
  } finally {
    joinBusy = false;
    setBusyState();
  }
}

function submitManualJoin() {
  const raw = (els.joinInput?.value || '').trim();
  const code = extractJoinCode(raw);
  if (code) els.joinInput.value = code;
  handleJoinCode(raw);
}

async function handleJoinChoice(mode) {
  if (!pendingChoice || joinBusy) return;
  const choice = pendingChoice;
  pendingChoice = null;
  if (els.joinDialog?.open) els.joinDialog.close();
  if (mode === 'cancel') {
    setMessage('');
    setStatus('idle');
    renderControls();
    return;
  }

  joinBusy = true;
  setBusyState();
  try {
    const current = getData();
    const baseMeta = {
      ...metaForDoc(choice.code, choice.revision, choice.doc),
      realtimeTopic: isValidRealtimeTopic(choice.realtimeTopic) ? choice.realtimeTopic : null,
    };

    if (mode === 'replace') {
      meta = { ...baseMeta, lastSyncedAt: nowIso() };
      saveMeta();
      syncRealtime();
      applyingRemote = true;
      try {
        replaceData(dataFromRemoteDoc(choice.doc, current));
      } finally {
        applyingRemote = false;
      }
      localSnapshotJson = sharedSnapshot(getData());
      setMessage('');
      setStatus('ok');
      renderSyncCard();
      showToast('Data dari kode sinkron diambil. Perangkat ini tersinkron.');
      scheduleSync(0);
      return;
    }

    // mode === 'merge': pertahankan data lokal nyata dan data sinkron, tetapi
    // jangan pernah menggabungkan data contoh bawaan yang belum diubah.
    const localJoinData = stripUntouchedSeed(current);
    const localDoc = buildLocalDoc(localJoinData, emptyMeta()).doc;
    if (choice.doc.settings) {
      // Jangan biarkan stempel waktu lokal yang baru dibuat saat penggabungan
      // mengalahkan setelan sinkron hanya karena waktu.
      localDoc.settings = {
        ...pickSharedSettings(current.settings),
        updatedAt: choice.doc.settings.updatedAt || nowIso(),
      };
    }
    const merged = mergeDocs(localDoc, choice.doc, current);
    meta = baseMeta;
    saveMeta();
    syncRealtime();
    applyingRemote = true;
    try {
      if (!sameLocalData(getData(), merged.data)) replaceData(merged.data);
    } finally {
      applyingRemote = false;
    }
    localSnapshotJson = sharedSnapshot(getData());
    setMessage('');
    setStatus('idle');
    renderSyncCard();
    showToast('Data digabung dan tersambung ke sinkron.');
    scheduleSync(0);
  } catch (error) {
    setMessage(error?.message || 'Gagal menyimpan data sinkron. Coba lagi.', true);
  } finally {
    joinBusy = false;
    setBusyState();
  }
}

async function handleDisconnect() {
  if (!isConnected() || joinBusy || createBusy) return;
  const confirmed = await confirmAction({
    title: 'Putuskan sinkron?',
    message: 'Perangkat ini akan berhenti menyinkronkan data. Data di perangkat tetap tersimpan, dan kode sinkron tetap bisa dipakai lagi kapan saja.',
    confirmLabel: 'Putuskan',
    danger: true,
  });
  if (!confirmed) return;
  dropSync('');
  if (els.joinInput) els.joinInput.value = '';
  showToast('Sinkron diputus. Data di perangkat tetap tersimpan.');
}

/* ------------------------------------------------------------ join dialog --- */

function closeJoinDialog() {
  if (els.joinDialog?.open) els.joinDialog.close();
}

function openJoinDialog(remoteDoc, localJoinData = stripUntouchedSeed(getData())) {
  if (!els.joinDialog) return;
  if (els.joinSummary) {
    const current = getData();
    const remoteCount = (kind) => {
      const deleted = remoteDoc.tombstones[kind] || {};
      return remoteDoc[kind].filter((entry) => {
        const deletedAt = Date.parse(deleted[entry.id] || '');
        return !Number.isFinite(deletedAt) || recordTimestamp(entry) > deletedAt;
      }).length;
    };
    const rProfiles = remoteCount('profiles');
    const rEvents = remoteCount('events');
    const lProfiles = localJoinData.profiles.length;
    const lEvents = localJoinData.events.length;
    const skippedSeed = ((current.profiles.length - lProfiles) + (current.events.length - lEvents)) > 0;
    els.joinSummary.textContent = `Kode sinkron ini sudah berisi data: ${rProfiles} profil dan ${rEvents} kegiatan. Perangkat ini punya ${lProfiles} profil dan ${lEvents} kegiatan yang akan digabung.${skippedSeed ? ' Data contoh bawaan yang belum diubah tidak dihitung dan tidak akan menimpa data kode sinkron.' : ''}`;
  }
  if (els.joinNote) {
    els.joinNote.textContent = 'Pilih "Gabungkan" untuk menyatukan data kedua sisi (data yang lebih baru menang), atau "Ganti dengan data kode" bila perangkat ini harus mengikuti data dari kode sinkron.';
  }
  setMessage('');
  if (!els.joinDialog.open) els.joinDialog.showModal();
}

/* ----------------------------------------------------------- share dialog --- */

function setShareMessage(text = '', isError = false) {
  if (!els.shareMessage) return;
  els.shareMessage.textContent = text;
  els.shareMessage.hidden = !text;
  els.shareMessage.classList.toggle('is-error', Boolean(isError));
}

function openShareDialog() {
  if (!isConnected() || !els.shareDialog) return;
  const code = meta.code;
  const link = buildJoinLink(code);
  if (els.shareCode) els.shareCode.textContent = code;
  if (els.shareLink) els.shareLink.textContent = link;
  if (els.shareWhatsApp) {
    els.shareWhatsApp.href = `https://wa.me/?text=${encodeURIComponent(`${SHARE_INTRO} ${link}`)}`;
  }
  setShareMessage('');
  renderQr(link);
  if (!els.shareDialog.open) els.shareDialog.showModal();
}

function closeShareDialog() {
  qrRenderToken += 1;
  if (els.shareDialog?.open) els.shareDialog.close();
}

async function renderQr(link) {
  if (!els.qrHost) return;
  const token = ++qrRenderToken;
  els.qrHost.dataset.state = 'loading';
  try {
    const { default: qrcode } = await import('./vendor/qrcode-generator/qrcode.mjs');
    if (token !== qrRenderToken) return;
    const qr = qrcode(0, 'M');
    qr.addData(link, 'Byte');
    qr.make();
    const count = qr.getModuleCount();
    let path = '';
    for (let row = 0; row < count; row += 1) {
      for (let col = 0; col < count; col += 1) {
        if (qr.isDark(row, col)) path += `M${col},${row}h1v1h-1z`;
      }
    }
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `-4 -4 ${count + 8} ${count + 8}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `QR untuk bergabung dengan kode sinkron ${meta.code}`);
    svg.setAttribute('shape-rendering', 'crispEdges');
    const bg = document.createElementNS(ns, 'rect');
    bg.setAttribute('x', '-4');
    bg.setAttribute('y', '-4');
    bg.setAttribute('width', String(count + 8));
    bg.setAttribute('height', String(count + 8));
    bg.setAttribute('fill', '#ffffff');
    const shape = document.createElementNS(ns, 'path');
    shape.setAttribute('d', path);
    shape.setAttribute('fill', '#111827');
    svg.append(bg, shape);
    if (token !== qrRenderToken) return;
    els.qrHost.replaceChildren(svg);
    els.qrHost.dataset.state = 'ready';
  } catch (error) {
    if (token !== qrRenderToken) return;
    els.qrHost.replaceChildren();
    els.qrHost.dataset.state = 'error';
    setShareMessage('QR gagal dibuat. Gunakan tombol Bagikan atau Salin link.', true);
  }
}

async function handleShareNative() {
  if (!isConnected()) return;
  const link = buildJoinLink(meta.code);
  setShareMessage('');
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: 'Time Boxing for Kids',
        text: SHARE_INTRO,
        url: link,
      });
      return;
    } catch (error) {
      if (error?.name === 'AbortError') return;
      // lanjut ke salin teks di bawah
    }
  }
  const ok = await copyText(`${SHARE_INTRO} ${link}`);
  if (ok) {
    setShareMessage('Link undangan disalin. Tempel di WhatsApp atau aplikasi lain.');
    showToast('Link undangan disalin.');
  } else {
    setShareMessage('Tidak dapat menyalin otomatis. Salin link secara manual.', true);
  }
}

async function handleCopyLink() {
  if (!isConnected()) return;
  const ok = await copyText(buildJoinLink(meta.code));
  setShareMessage(ok ? 'Link disalin.' : 'Tidak dapat menyalin otomatis. Salin link secara manual.', !ok);
}

async function handleCopyCode() {
  if (!isConnected()) return;
  const ok = await copyText(meta.code);
  showToast(ok ? 'Kode sinkron disalin.' : 'Tidak dapat menyalin kode. Salin manual.');
}

/* ------------------------------------------------------------ scan dialog --- */

function setScanStatus(text = '', isError = false) {
  if (!els.scanStatus) return;
  els.scanStatus.textContent = text;
  els.scanStatus.classList.toggle('is-error', Boolean(isError));
}

function stopScanner() {
  if (!qrScanner) return;
  try {
    qrScanner.stop();
  } catch (error) {
    /* abaikan */
  }
}

function closeScanDialog() {
  if (els.scanDialog?.open) els.scanDialog.close();
  else stopScanner();
}

function handleScanResult(data) {
  if (!els.scanDialog?.open || joinBusy || createBusy || isConnected()) return;
  const payload = typeof data === 'string' ? data : '';
  const code = extractJoinCode(payload);
  if (!code) {
    const now = Date.now();
    if (lastBadScan.data === payload && now - lastBadScan.at < 1500) return;
    lastBadScan = { data: payload, at: now };
    setScanStatus('QR bukan kode sinkron Time Boxing for Kids. Coba QR lain.', true);
    if (navigator.vibrate) navigator.vibrate(30);
    return;
  }
  lastBadScan = { data: '', at: 0 };
  if (navigator.vibrate) navigator.vibrate(60);
  closeScanDialog();
  if (els.joinInput) els.joinInput.value = code;
  handleJoinCode(code);
}

async function startScan() {
  if (!els.scanDialog || scanStarting || qrScanner) return;
  if (isConnected() || joinBusy || createBusy) return;
  setMessage('');
  setScanStatus('Arahkan kamera ke QR kode sinkron di perangkat lain.');
  if (!els.scanDialog.open) els.scanDialog.showModal();
  scanStarting = true;
  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      if (window.isSecureContext === false) {
        setScanStatus('Kamera memerlukan koneksi aman (HTTPS). Kamu masih bisa mengetik kode manual.', true);
      } else {
        setScanStatus('Browser ini tidak dapat membuka kamera. Ketik kode secara manual.', true);
      }
      return;
    }
    const module = await import('./vendor/qr-scanner/qr-scanner.min.js');
    const QrScanner = module.default || module;
    if (!els.scanDialog.open) return;
    if (!qrScanner) {
      qrScanner = new QrScanner(
        els.scanVideo,
        (result) => {
          handleScanResult(result?.data ?? result);
        },
        {
          preferredCamera: 'environment',
          maxScansPerSecond: 8,
          returnDetailedScanResult: true,
          onDecodeError: () => {},
        },
      );
    }
    await qrScanner.start();
    if (!els.scanDialog.open) stopScanner();
  } catch (error) {
    stopScanner();
    if (!els.scanDialog.open) return;
    // qr-scanner melempar string "Camera not found." saat izin ditolak maupun
    // kamera tidak tersedia, jadi nama error asli diperiksa bila ada dan status
    // izin kamera dicek sebagai pembeda.
    const name = typeof error === 'string' ? '' : (error?.name || '');
    let text = 'Kamera tidak dapat dibuka. Ketik kode secara manual.';
    if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
      text = 'Izin kamera ditolak. Aktifkan izin kamera untuk situs ini, atau ketik kode manual.';
    } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError' || name === 'OverconstrainedError') {
      text = 'Kamera tidak ditemukan di perangkat ini. Ketik kode manual.';
    } else if (name === 'NotReadableError' || name === 'TrackStartError') {
      text = 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu lalu coba lagi, atau ketik kode manual.';
    } else {
      try {
        const status = await navigator.permissions?.query({ name: 'camera' });
        if (status?.state === 'denied') {
          text = 'Izin kamera ditolak. Aktifkan izin kamera untuk situs ini, atau ketik kode manual.';
        }
      } catch (permError) {
        /* Permissions API tidak tersedia untuk kamera. */
      }
    }
    setScanStatus(text, true);
  } finally {
    scanStarting = false;
  }
}

/* --------------------------------------------------------------------- UI --- */

function setStatus(state, message = '') {
  syncStatus = { state, message };
  renderStatus();
}

function setMessage(text = '', isError = false) {
  if (!els.message) return;
  els.message.textContent = text;
  els.message.hidden = !text;
  els.message.classList.toggle('is-error', Boolean(isError));
}

function formatClock(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

function formatLastSynced(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  if (diffMs >= 0 && diffMs < 60000) return 'baru saja';
  if (diffMs >= 0 && diffMs < 3600000) {
    return `${Math.max(1, Math.round(diffMs / 60000))} menit lalu`;
  }
  const today = new Date();
  const sameDay = date.toDateString() === today.toDateString();
  if (sameDay) return formatClock(iso);
  return date.toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function notifySyncStatus() {
  try {
    window.dispatchEvent(new CustomEvent('tbk:sync-status', {
      detail: {
        connected: isConnected(),
        state: syncStatus.state,
        realtime: realtimeStatus,
        online: navigator.onLine !== false,
      },
    }));
  } catch {
    /* the footer status indicator is best-effort */
  }
}

function renderStatus() {
  const connected = isConnected();
  const online = navigator.onLine !== false;
  let text;
  switch (syncStatus.state) {
    case 'syncing':
      text = 'Menyinkronkan…';
      break;
    case 'ok':
      text = meta.lastSyncedAt
        ? (realtimeStatus === 'connected'
          ? `Tersinkron real-time · ${formatLastSynced(meta.lastSyncedAt)}`
          : `Tersinkron · ${formatLastSynced(meta.lastSyncedAt)}`)
        : (realtimeStatus === 'connected' ? 'Tersinkron real-time.' : 'Tersinkron.');
      break;
    case 'offline':
      text = 'Offline — perubahan akan dikirim saat internet tersedia.';
      break;
    case 'error':
      text = syncStatus.message || 'Gagal sinkron. Coba lagi.';
      break;
    default:
      text = !meta.shadow
        ? 'Menyiapkan sinkron pertama…'
        : (meta.lastSyncedAt
          ? `Tersambung · terakhir sinkron ${formatLastSynced(meta.lastSyncedAt)}`
          : 'Tersambung · menunggu sinkron pertama…');
  }
  // Hanya kabari footer saat ada yang benar-benar berubah, supaya render
  // berulang (mis. selesai poll tanpa perubahan) tidak menulis ulang teks.
  const signature = `${connected}|${online}|${syncStatus.state}|${realtimeStatus}|${text}`;
  if (signature !== lastStatusSignature) {
    lastStatusSignature = signature;
    notifySyncStatus();
  }
  if (!els.statusLine) return;
  if (els.statusLine.textContent !== text) els.statusLine.textContent = text;
  if (els.statusLine.dataset.state !== syncStatus.state) els.statusLine.dataset.state = syncStatus.state;
  if (els.statusLine.dataset.realtime !== realtimeStatus) els.statusLine.dataset.realtime = realtimeStatus;
}

function setNodeText(node, text) {
  if (node && node.textContent !== text) node.textContent = text;
}

function renderControls() {
  const connected = isConnected();
  const busy = createBusy || joinBusy;
  const showProgress = (syncing && manualSync) || pendingManual;
  if (els.createBtn) {
    els.createBtn.disabled = busy;
    setNodeText(els.createBtn, createBusy ? 'Membuat kode…' : 'Buat kode sinkron');
  }
  if (els.scanBtn) els.scanBtn.disabled = busy;
  if (els.joinBtn) {
    els.joinBtn.disabled = busy;
    setNodeText(els.joinBtn, joinBusy ? 'Mencari…' : 'Gabung');
  }
  if (els.joinInput) els.joinInput.disabled = busy;
  if (els.nowBtn) {
    els.nowBtn.disabled = showProgress || busy;
    setNodeText(els.nowBtn, showProgress ? 'Menyinkronkan…' : 'Sinkronkan sekarang');
  }
  if (els.disconnectBtn) els.disconnectBtn.disabled = syncing || busy;
  if (els.showQrBtn) els.showQrBtn.disabled = syncing || busy;
  if (els.shareBtn) els.shareBtn.disabled = syncing || busy;
  if (els.signedOut) els.signedOut.hidden = connected;
  if (els.signedIn) els.signedIn.hidden = !connected;
}

function renderSyncCard() {
  if (isConnected()) {
    if (els.codeValue) els.codeValue.textContent = meta.code;
  }
  renderControls();
  renderStatus();
}

/* -------------------------------------------------------------------- init --- */

function onLocalStateChange() {
  if (!isConnected() || applyingRemote) return;
  if (!meta.shadow) return;
  const snapshot = sharedSnapshot(getData());
  if (snapshot === localSnapshotJson) return; // hanya tampilan/tanggal berpindah
  localSnapshotJson = snapshot;
  scheduleSync(LOCAL_PUSH_DELAY_MS);
}

function readInitialJoinParam() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has('join')) return null;
  const raw = url.searchParams.get('join') || '';
  url.searchParams.delete('join');
  window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  return raw;
}

function wireEvents() {
  els.createBtn?.addEventListener('click', () => {
    handleCreate().catch((error) => {
      console.error('[sync] Gagal membuat kode sinkron.', error);
      createBusy = false;
      setBusyState();
      setMessage('Terjadi kesalahan. Coba lagi.', true);
    });
  });
  els.scanBtn?.addEventListener('click', () => {
    startScan().catch((error) => {
      console.error('[sync] Gagal membuka pemindai QR.', error);
      scanStarting = false;
      setScanStatus('Kamera tidak dapat dibuka. Ketik kode secara manual.', true);
    });
  });
  els.joinBtn?.addEventListener('click', submitManualJoin);
  els.joinInput?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      submitManualJoin();
    }
  });
  els.joinInput?.addEventListener('blur', () => {
    const code = normalizeSyncCode(els.joinInput.value);
    if (code) els.joinInput.value = code;
  });

  els.nowBtn?.addEventListener('click', () => {
    setMessage('');
    syncNow({ manual: true }).catch((error) => console.warn('[sync] Sinkron gagal.', error));
  });
  els.disconnectBtn?.addEventListener('click', () => {
    handleDisconnect().catch((error) => {
      console.error('[sync] Gagal memutus sinkron.', error);
      showToast('Terjadi kesalahan. Coba lagi.');
    });
  });
  els.showQrBtn?.addEventListener('click', openShareDialog);
  els.shareBtn?.addEventListener('click', openShareDialog);
  els.copyCodeBtn?.addEventListener('click', () => {
    handleCopyCode().catch((error) => console.warn('[sync] Gagal menyalin kode.', error));
  });

  els.shareNative?.addEventListener('click', () => {
    handleShareNative().catch((error) => console.warn('[sync] Gagal membagikan link.', error));
  });
  els.shareCopy?.addEventListener('click', () => {
    handleCopyLink().catch((error) => console.warn('[sync] Gagal menyalin link.', error));
  });
  els.shareClose?.addEventListener('click', closeShareDialog);
  els.shareDialog?.addEventListener('close', () => {
    qrRenderToken += 1;
  });
  els.shareDialog?.addEventListener('click', (event) => {
    if (event.target === els.shareDialog) closeShareDialog();
  });

  els.joinMerge?.addEventListener('click', () => {
    handleJoinChoice('merge').catch((error) => {
      console.error('[sync] Gagal menggabungkan data.', error);
      joinBusy = false;
      setBusyState();
      setMessage('Terjadi kesalahan saat menyinkronkan. Coba lagi.', true);
    });
  });
  els.joinReplace?.addEventListener('click', () => {
    handleJoinChoice('replace').catch((error) => {
      console.error('[sync] Gagal mengambil data sinkron.', error);
      joinBusy = false;
      setBusyState();
      setMessage('Terjadi kesalahan saat menyinkronkan. Coba lagi.', true);
    });
  });
  els.joinCancel?.addEventListener('click', () => {
    handleJoinChoice('cancel');
  });
  els.joinDialog?.addEventListener('close', () => {
    if (pendingChoice && !joinBusy) {
      pendingChoice = null;
      setMessage('');
      setStatus('idle');
      renderControls();
    }
  });

  els.scanClose?.addEventListener('click', closeScanDialog);
  els.scanManual?.addEventListener('click', () => {
    closeScanDialog();
    if (els.joinInput) {
      els.joinInput.focus();
      els.joinInput.scrollIntoView({ block: 'center' });
    }
  });
  els.scanDialog?.addEventListener('close', stopScanner);
  els.scanDialog?.addEventListener('cancel', () => {
    stopScanner();
  });
  els.scanDialog?.addEventListener('click', (event) => {
    if (event.target === els.scanDialog) closeScanDialog();
  });
}

export function initSupabaseSync() {
  if (initialized) return;
  initialized = true;

  els.signedOut = document.getElementById('syncSignedOut');
  els.signedIn = document.getElementById('syncSignedIn');
  els.createBtn = document.getElementById('syncCreate');
  els.scanBtn = document.getElementById('syncScanStart');
  els.joinInput = document.getElementById('syncCodeInput');
  els.joinBtn = document.getElementById('syncJoin');
  els.codeValue = document.getElementById('syncCodeValue');
  els.copyCodeBtn = document.getElementById('syncCopyCode');
  els.showQrBtn = document.getElementById('syncShowQr');
  els.shareBtn = document.getElementById('syncShare');
  els.statusLine = document.getElementById('syncStatus');
  els.nowBtn = document.getElementById('syncNow');
  els.disconnectBtn = document.getElementById('syncDisconnect');
  els.message = document.getElementById('syncMessage');
  els.joinDialog = document.getElementById('syncJoinDialog');
  els.joinSummary = document.getElementById('syncJoinSummary');
  els.joinNote = document.getElementById('syncJoinNote');
  els.joinMerge = document.getElementById('syncJoinMerge');
  els.joinReplace = document.getElementById('syncJoinReplace');
  els.joinCancel = document.getElementById('syncJoinCancel');
  els.shareDialog = document.getElementById('syncShareDialog');
  els.qrHost = document.getElementById('syncQrHost');
  els.shareCode = document.getElementById('syncShareCode');
  els.shareLink = document.getElementById('syncShareLink');
  els.shareNative = document.getElementById('syncShareNative');
  els.shareWhatsApp = document.getElementById('syncShareWhatsApp');
  els.shareCopy = document.getElementById('syncShareCopy');
  els.shareClose = document.getElementById('syncShareClose');
  els.shareMessage = document.getElementById('syncShareMessage');
  els.scanDialog = document.getElementById('syncScanDialog');
  els.scanVideo = document.getElementById('syncScanVideo');
  els.scanStatus = document.getElementById('syncScanStatus');
  els.scanClose = document.getElementById('syncScanClose');
  els.scanManual = document.getElementById('syncScanManual');

  if (!els.createBtn || !els.signedOut) return;

  initialJoin = readInitialJoinParam();
  meta = loadMeta();
  localSnapshotJson = sharedSnapshot(getData());
  wireEvents();
  subscribe(onLocalStateChange);
  if (isConnected()) {
    syncRealtime();
    if (navigator.onLine !== false && initialJoin === null) scheduleSync(0);
  }

  window.addEventListener('online', () => {
    if (!isConnected()) return;
    scheduleSync(0);
  });
  window.addEventListener('offline', () => {
    if (isConnected()) setStatus('offline');
  });
  window.addEventListener('focus', () => {
    if (isConnected() && !document.hidden && navigator.onLine !== false && !syncing) scheduleSync(0);
  });
  document.addEventListener('visibilitychange', () => {
    if (isConnected() && document.visibilityState === 'visible' && navigator.onLine !== false && !syncing) {
      scheduleSync(0);
    }
  });
  window.setInterval(() => {
    if (isConnected() && document.visibilityState === 'visible'
      && navigator.onLine !== false && !syncing) {
      scheduleSync(0);
    }
  }, POLL_INTERVAL_MS);

  window.setTimeout(() => {
    renderSyncCard();
    if (initialJoin === null) return;
    const raw = initialJoin;
    initialJoin = null;
    const code = normalizeSyncCode(raw);
    if (!code) {
      setMessage('Link undangan sinkron tidak valid atau tidak lengkap.', true);
      return;
    }
    if (els.joinInput) els.joinInput.value = code;
    if (isConnected()) {
      if (meta.code === code) {
        setMessage('Perangkat ini sudah tersambung ke kode sinkron ini.');
        openShareDialog();
      } else {
        setMessage('Perangkat ini sudah tersambung ke kode sinkron lain. Pilih Putuskan dulu sebelum bergabung dengan kode baru.', true);
      }
      return;
    }
    handleJoinCode(code);
  }, 0);
}
