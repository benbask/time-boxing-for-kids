/**
 * Small pure helpers shared by the UI modules.
 *
 * Calendar values are LOCAL wall-clock strings ("YYYY-MM-DD", "YYYY-MM-DDTHH:mm").
 * They are never parsed with Date.parse(), so a stored calendar value cannot be
 * shifted by a device timezone.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export function pad2(value) {
  return String(value).padStart(2, '0');
}

export function dateKeyFromDate(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function todayKey() {
  return dateKeyFromDate(new Date());
}

/** @returns {Date} local midnight for a "YYYY-MM-DD" key */
export function parseDateKey(key) {
  const [year, month, day] = String(key).split('-').map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

export function isDateKey(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = parseDateKey(value);
  return !Number.isNaN(date.getTime()) && dateKeyFromDate(date) === value;
}

export function addDays(key, amount) {
  const date = parseDateKey(key);
  date.setDate(date.getDate() + amount);
  return dateKeyFromDate(date);
}

export function diffInDays(fromKey, toKey) {
  return Math.round((parseDateKey(toKey) - parseDateKey(fromKey)) / DAY_MS);
}

export function formatLongDate(key) {
  return parseDateKey(key).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function relativeDayLabel(key) {
  const delta = diffInDays(todayKey(), key);
  if (delta === 0) return 'Hari ini';
  if (delta === 1) return 'Besok';
  if (delta === -1) return 'Kemarin';
  return '';
}

/* ------------------------------------------------------------------ time --- */

export function isTimeOfDay(value) {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function timeToMinutes(time) {
  if (!isTimeOfDay(time)) return 0;
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
}

/** Minutes of the day (0–1439) from a local datetime string. */
export function eventStartMinutes(event) {
  return timeToMinutes(String(event.start).slice(11, 16));
}

/** Minutes of the day for the end; "00:00" means end of day. */
export function eventEndMinutes(event) {
  const end = String(event.end).slice(11, 16);
  return end === '00:00' ? 1440 : timeToMinutes(end);
}

export function eventDateKey(event) {
  return String(event.start).slice(0, 10);
}

export function formatEventRange(event) {
  const start = String(event.start).slice(11, 16);
  const end = String(event.end).slice(11, 16);
  return `${start} – ${end}`;
}

/** Human duration for a block: "30 mnt", "1 j", "1 j 30 mnt". */
export function formatDurationLabel(minutes) {
  const total = Math.max(0, Math.round(Number(minutes) || 0));
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  if (hours === 0) return `${rest} mnt`;
  if (rest === 0) return `${hours} j`;
  return `${hours} j ${rest} mnt`;
}

export function nowMinutes() {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

/** Minutes of the day → "HH:mm". Values are clamped to 00:00–23:59. */
export function minutesToTime(minutes) {
  const clamped = Math.max(0, Math.min(1439, Math.round(minutes)));
  return `${pad2(Math.floor(clamped / 60))}:${pad2(clamped % 60)}`;
}

/** Round to the nearest snap interval (default 10 minutes). */
export function snapMinutes(minutes, interval = 10) {
  const step = Number(interval) > 0 ? Number(interval) : 10;
  return Math.round(minutes / step) * step;
}

/* ----------------------------------------------------------------- colour --- */

export function hexToRgba(hex, alpha) {
  const normalized = String(hex || '').replace('#', '');
  const full = normalized.length === 3
    ? normalized.split('').map((char) => char + char).join('')
    : normalized;
  const value = Number.parseInt(full, 16);
  if (Number.isNaN(value) || full.length !== 6) return `rgba(90, 120, 131, ${alpha})`;
  const red = (value >> 16) & 255;
  const green = (value >> 8) & 255;
  const blue = value & 255;
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

/* ------------------------------------------------------------------- misc --- */

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function uid(prefix = 'id') {
  const random = globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID().replaceAll('-', '').slice(0, 12)
    : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now().toString(36)}${random}`;
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 1024) return `${Math.max(0, Math.round(bytes || 0))} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/* ------------------------------------------------------------------ icons --- */

const ICON_PATHS = {
  pencil: '<path d="M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17z"/><path d="M13.5 6.5l3 3"/>',
  trash: '<path d="M4 7h16"/><path d="M9.5 7V4.5h5V7"/><path d="M6.5 7l.9 12.5h9.2l.9-12.5"/><path d="M10 11v5M14 11v5"/>',
  note: '<path d="M5.5 4h13v10.5L14 19H5.5z"/><path d="M14 19v-4.5h4.5"/><path d="M8.5 8.5h7M8.5 11.5h4"/>',
  alert: '<path d="M12 4.2l9 15.3H3z"/><path d="M12 10v4.3"/><path d="M12 17.1h.01"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  chevronRight: '<path d="M9.5 5.5l6.5 6.5-6.5 6.5"/>',
  eyeOff: '<path d="M3.5 3.5l17 17"/><path d="M10.4 5.4A10.8 10.8 0 0 1 12 5.2c5.2 0 8.8 4.8 9.6 6.8a12.4 12.4 0 0 1-2.7 3.9M6.6 7.2A12.2 12.2 0 0 0 2.4 12c.8 2 4.4 6.8 9.6 6.8 1.4 0 2.7-.3 3.8-.8"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  plus: '<path d="M12 5.5v13M5.5 12h13"/>',
  pin: '<path d="M12 21s6.3-5.6 6.3-10.8a6.3 6.3 0 0 0-12.6 0C5.7 15.4 12 21 12 21z"/><circle cx="12" cy="10.2" r="2.3"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  flag: '<path d="M6 21V4"/><path d="M6 5h11l-2.2 3.6L17 12H6"/>',
  briefcase: '<rect x="3.5" y="7.5" width="17" height="12" rx="2.5"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 12.5h17"/>',
  mosque: '<path d="M4.5 20v-6.5l7.5-5.5 7.5 5.5V20"/><path d="M3.5 20h17"/><path d="M10 20v-3.5a2 2 0 0 1 4 0V20"/><path d="M12 2.8v2.4"/>',
  school: '<path d="M3 9.6L12 5l9 4.6-9 4.6z"/><path d="M7 11.8v4.1c1.4 1.3 3.1 2 5 2s3.6-.7 5-2v-4.1"/><path d="M21 9.6v5.2"/>',
  cake: '<path d="M4.5 20h15"/><path d="M5.5 20v-6.2a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2V20"/><path d="M8.5 11.8V9M12 11.8V9M15.5 11.8V9"/><path d="M8.5 6.8c0-1 .9-1.3.9-2.6M12 6.8c0-1 .9-1.3.9-2.6M15.5 6.8c0-1 .9-1.3.9-2.6"/>',
  star: '<path d="M12 4.3l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.6l-4.8 2.6.9-5.4-3.9-3.8 5.4-.8z"/>',
};

/** Inline stroke icon; color follows currentColor. */
export function icon(name, className = '') {
  const body = ICON_PATHS[name] || '';
  const classes = className ? `icon ${className}` : 'icon';
  return `<svg class="${classes}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" data-icon="${name}">${body}</svg>`;
}
