/**
 * Direct manipulation for the day timeline (SPEC.md §6, Phase 2).
 *
 * - Tap / click an empty area: create a 30-minute activity.
 * - Drag the middle of a block: move it, preserving duration.
 * - Hold the small strip at the top or bottom (or drag it with a mouse):
 *   resize one edge. The rest of the block moves.
 * - Tap a block or its pencil button: open the lightweight editor.
 *
 * All values snap to the 10-minute interval from settings (default 10), with a
 * minimum duration of 10 minutes. Gestures use Pointer Events so mouse, touch,
 * pen and stylus behave the same. The timeline rerenders only when the gesture
 * ends; during the gesture the block is previewed in place.
 *
 * While a move/resize is active and the pointer nears the top or bottom edge of
 * the timeline frame, the frame auto-scrolls in the drag direction so long
 * journeys need no release-and-scroll.
 */

import { hideDurationPill, showDurationPill } from './calendar.js';
import { openEventEditor } from './event-editor.js';
import { getData, update } from './state.js';
import { showToast, showUndoToast } from './ui.js';
import {
  eventEndMinutes,
  eventStartMinutes,
  formatDurationLabel,
  minutesToTime,
  pad2,
  snapMinutes,
  uid,
} from './utils.js';

const DAY_MINUTES = 1440;
const DEFAULT_DURATION = 30;
const MIN_DURATION = 10;
/** Finger travel that proves the user means to drag (after the long press). */
const DRAG_THRESHOLD_PX = 8;
/** Finger travel allowed while waiting for the long press; more means "swipe". */
const LONG_PRESS_TOLERANCE_PX = 10;
const LONG_PRESS_DELAY_MS = 380;
const SWIPE_CLICK_SUPPRESS_MS = 400;
const MAX_END = 1439; // storage sanitizer requires end > start on the same day
/** Auto-scroll while dragging near the top/bottom edge of the timeline frame. */
const AUTOSCROLL_ZONE_MIN_PX = 44;
const AUTOSCROLL_ZONE_MAX_PX = 88;
const AUTOSCROLL_ZONE_RATIO = 0.14;
const AUTOSCROLL_MIN_SPEED = 48; // px/s at the inner edge of the hot zone
const AUTOSCROLL_MAX_SPEED = 240; // px/s at or past the frame edge
const AUTOSCROLL_DIR_FLIP_PX = 3;
/** Contextual gesture hints are shown only for the first few times. */
const HINT_COUNTS_KEY = 'timeboxing-kids:gesture-hint-counts';
const HINT_SHOW_LIMIT = 2;
const HINT_MESSAGES = {
  move: 'Tahan dulu untuk memindah',
  strip: 'Tahan strip kecil untuk mengubah durasi',
};
const LIMIT_FLASH_MS = 340;
const LIMIT_VIBRATE_MS = 12;

let stage = null;
let suppressClickUntil = 0;
let canvasPointerDown = null;
let activeGesture = null;

function snapInterval() {
  const value = Number(getData().settings.snapInterval);
  return Number.isFinite(value) && value > 0 ? value : 10;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function findEvent(eventId) {
  return getData().events.find((entry) => entry.id === eventId) || null;
}

function cloneEvent(event) {
  return JSON.parse(JSON.stringify(event));
}

/** Show a contextual hint only for the first few occurrences of each gesture. */
function maybeContextHint(kind) {
  const message = HINT_MESSAGES[kind];
  if (!message) return;
  let counts = {};
  try {
    counts = JSON.parse(localStorage.getItem(HINT_COUNTS_KEY) || '{}') || {};
  } catch {
    counts = {};
  }
  const seen = Number(counts[kind]) || 0;
  if (seen >= HINT_SHOW_LIMIT) return;
  counts[kind] = seen + 1;
  try {
    localStorage.setItem(HINT_COUNTS_KEY, JSON.stringify(counts));
  } catch {
    /* storage may be unavailable; the hint is still shown */
  }
  showToast(message, { duration: 2400 });
}

/** Restore one event snapshot after an undo, announcing the result. */
function restoreEventAfterUndo(eventId, before, mode) {
  let restored = false;
  const saved = update((draft) => {
    const target = draft.events.find((entry) => entry.id === eventId);
    if (!target) return;
    target.start = before.start;
    target.end = before.end;
    target.updatedAt = new Date().toISOString();
    restored = true;
  });
  if (saved && restored) {
    showToast(mode === 'move' ? 'Perpindahan diurungkan.' : 'Perubahan durasi diurungkan.');
  } else {
    showToast('Tidak bisa mengurungkan perubahan.');
  }
}

/* --------------------------------------------------------------- preview --- */

function applyPreview(block, startMinutes, endMinutes) {
  const duration = Math.max(1, endMinutes - startMinutes);
  block.style.top = `calc(${((startMinutes / DAY_MINUTES) * 100).toFixed(4)}% + 1px)`;
  block.style.height = `calc(${((duration / DAY_MINUTES) * 100).toFixed(4)}% - 2px)`;
  const time = block.querySelector('.event-time-text');
  if (time) {
    time.textContent = `${pad2(Math.floor(startMinutes / 60))}:${pad2(startMinutes % 60)} – ${minutesToTime(endMinutes)}`;
  }
  block.querySelectorAll('.event-duration').forEach((label) => {
    label.textContent = formatDurationLabel(duration);
  });
}

/* --------------------------------------------------------------- gesture --- */

function startGesture(pointerEvent, block, mode) {
  if (pointerEvent.button !== 0) return;
  if (pointerEvent.target.closest('[data-edit-event]')) return;
  hideDurationPill();

  const eventId = block.dataset.eventId;
  const original = findEvent(eventId);
  if (!original) return;

  const canvas = stage.querySelector('.time-canvas');
  if (!canvas) return;

  const canvasHeight = canvas.getBoundingClientRect().height;
  if (canvasHeight <= 0) return;
  const pixelsPerMinute = canvasHeight / DAY_MINUTES;

  const dateKey = String(original.start).slice(0, 10);
  const originalStart = eventStartMinutes(original);
  const originalEnd = eventEndMinutes(original);
  const duration = originalEnd - originalStart;
  const startX = pointerEvent.clientX;
  const startY = pointerEvent.clientY;
  const originalTop = block.style.top;
  const originalHeight = block.style.height;
  const timeEl = block.querySelector('.event-time-text');
  const originalTimeText = timeEl ? timeEl.textContent : '';

  const pointerId = pointerEvent.pointerId;
  const token = {};
  // Touch and pen must hold still before anything moves; a mouse drags at once.
  const touchLike = pointerEvent.pointerType !== 'mouse';
  let previewStart = originalStart;
  let previewEnd = originalEnd;
  let moved = false;
  let gestureStarted = false;
  let anchorY = startY;
  let longPressTimer = null;
  let lastLimitKey = '';
  let limitTimer = 0;

  const step = snapInterval();

  const scroller = block.closest('#timelineScroll');
  let lastPointerY = startY;
  let moveDir = 0;
  let dirTravel = 0;
  let scrollBase = 0;
  let autoScrollRaf = 0;
  let autoScrollTs = 0;

  const stopAutoScroll = () => {
    if (autoScrollRaf) {
      cancelAnimationFrame(autoScrollRaf);
      autoScrollRaf = 0;
    }
  };

  /* Keep the block's time tied to the content under the finger: sliding the
     frame while the finger rests near an edge moves the block too. */
  const applyPointerDelta = () => {
    const scrollDelta = scroller ? scroller.scrollTop - scrollBase : 0;
    updatePreview((lastPointerY - anchorY + scrollDelta) / pixelsPerMinute);
  };

  const autoScrollFrame = (timestamp) => {
    autoScrollRaf = 0;
    if (!moved || !scroller) return;
    const dt = autoScrollTs ? Math.min(50, Math.max(0, timestamp - autoScrollTs)) : 16;
    autoScrollTs = timestamp;
    const rect = scroller.getBoundingClientRect();
    const zone = clamp(
      rect.height * AUTOSCROLL_ZONE_RATIO,
      AUTOSCROLL_ZONE_MIN_PX,
      AUTOSCROLL_ZONE_MAX_PX,
    );
    const fromTop = lastPointerY - rect.top;
    const fromBottom = rect.bottom - lastPointerY;
    let direction = 0;
    let depth = 0;
    if (moveDir < 0 && fromTop < zone) {
      direction = -1;
      depth = 1 - fromTop / zone;
    } else if (moveDir > 0 && fromBottom < zone) {
      direction = 1;
      depth = 1 - fromBottom / zone;
    }
    if (direction !== 0) {
      const near = clamp(depth, 0, 1);
      const speed = AUTOSCROLL_MIN_SPEED
        + (AUTOSCROLL_MAX_SPEED - AUTOSCROLL_MIN_SPEED) * near * near;
      const before = scroller.scrollTop;
      scroller.scrollTop = before + (direction * speed * dt) / 1000;
      if (scroller.scrollTop !== before) applyPointerDelta();
    }
    autoScrollRaf = requestAnimationFrame(autoScrollFrame);
  };

  const startAutoScroll = () => {
    if (!scroller || autoScrollRaf) return;
    autoScrollTs = 0;
    autoScrollRaf = requestAnimationFrame(autoScrollFrame);
  };

  /* Touch scrolling is driven by touchmove, so a non-passive preventDefault is
     the reliable way to keep the page still once the drag owns the finger. */
  const holdPageStill = (event) => {
    if (event.cancelable) event.preventDefault();
  };

  const resetPreview = () => {
    block.style.top = originalTop;
    block.style.height = originalHeight;
    if (timeEl) timeEl.textContent = originalTimeText;
    block.querySelectorAll('.event-duration').forEach((label) => {
      label.textContent = formatDurationLabel(duration);
    });
    clearTimeout(limitTimer);
    limitTimer = 0;
    lastLimitKey = '';
    block.classList.remove('is-limit-hit');
  };

  /* Subtle boundary cue: one small haptic tick and a brief ring the first time
     a drag clamps at a limit; staying at the limit does not repeat it. */
  const flashLimit = (key) => {
    if (!key || key === lastLimitKey) {
      lastLimitKey = key;
      return;
    }
    lastLimitKey = key;
    try {
      navigator.vibrate?.(LIMIT_VIBRATE_MS);
    } catch {
      /* haptics are best-effort */
    }
    block.classList.remove('is-limit-hit');
    void block.offsetWidth;
    block.classList.add('is-limit-hit');
    clearTimeout(limitTimer);
    limitTimer = window.setTimeout(() => {
      limitTimer = 0;
      block.classList.remove('is-limit-hit');
    }, LIMIT_FLASH_MS);
  };

  const armDrag = () => {
    if (gestureStarted) return;
    longPressTimer = null;
    gestureStarted = true;
    block.classList.add('is-gesturing');
    block.classList.toggle('is-resize-start', mode === 'start');
    block.classList.toggle('is-resize-end', mode === 'end');
    block.classList.toggle('is-moving', mode === 'move');
    document.body.classList.add('is-gesturing');
    if (touchLike) {
      window.addEventListener('touchmove', holdPageStill, { passive: false });
      try {
        block.setPointerCapture?.(pointerId);
      } catch {
        /* capture is best-effort */
      }
      try {
        navigator.vibrate?.(10);
      } catch {
        /* haptics are best-effort */
      }
    }
    // Holding the block body (outside the tiny strip) is the moment to explain
    // that the strip resizes. Shown only on the first few long presses.
    if (touchLike && mode === 'move') maybeContextHint('strip');
  };

  const cleanup = () => {
    if (longPressTimer) {
      clearTimeout(longPressTimer);
      longPressTimer = null;
    }
    stopAutoScroll();
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onCancel);
    window.removeEventListener('touchmove', holdPageStill);
    block.classList.remove('is-gesturing', 'is-resize-start', 'is-resize-end', 'is-moving');
    document.body.classList.remove('is-gesturing');
    if (activeGesture?.token === token) activeGesture = null;
    if (block.hasPointerCapture?.(pointerId)) block.releasePointerCapture(pointerId);
  };

  /* The finger travels before the hold completes: this is a scroll, not a drag.
     Hand it back to the browser and make sure the release is not read as a tap. */
  const abandon = (fromSwipe = false) => {
    cleanup();
    resetPreview();
    suppressClickUntil = Date.now() + SWIPE_CLICK_SUPPRESS_MS;
    if (fromSwipe && touchLike) maybeContextHint('move');
  };

  const onMove = (moveEvent) => {
    if (moveEvent.pointerId !== pointerId) return;
    const deltaX = moveEvent.clientX - startX;
    const deltaY = moveEvent.clientY - startY;

    if (!gestureStarted) {
      if (Math.hypot(deltaX, deltaY) > LONG_PRESS_TOLERANCE_PX) abandon(true);
      return;
    }

    if (!moved) {
      if (Math.abs(deltaY) < DRAG_THRESHOLD_PX) return;
      // Anchor at the activation point so the first snapped step cannot jump.
      moved = true;
      anchorY = moveEvent.clientY;
      lastPointerY = moveEvent.clientY;
      moveDir = Math.sign(deltaY) || 1;
      dirTravel = 0;
      scrollBase = scroller ? scroller.scrollTop : 0;
      startAutoScroll();
    } else {
      const stepY = moveEvent.clientY - lastPointerY;
      lastPointerY = moveEvent.clientY;
      if (stepY !== 0) {
        const nextDir = stepY > 0 ? 1 : -1;
        if (nextDir === moveDir) {
          dirTravel = 0;
        } else {
          dirTravel += Math.abs(stepY);
          if (dirTravel >= AUTOSCROLL_DIR_FLIP_PX) {
            moveDir = nextDir;
            dirTravel = 0;
          }
        }
      }
    }

    if (moveEvent.cancelable) moveEvent.preventDefault();
    applyPointerDelta();
  };

  const updatePreview = (deltaMinutes) => {
    let raw;
    let limitKey = '';
    if (mode === 'move') {
      raw = snapMinutes(originalStart + deltaMinutes, step);
      if (raw <= 0) limitKey = 'move-start';
      else if (raw >= MAX_END - duration) limitKey = 'move-end';
      const start = clamp(raw, 0, MAX_END - duration);
      previewStart = start;
      previewEnd = start + duration;
    } else if (mode === 'start') {
      raw = snapMinutes(originalStart + deltaMinutes, step);
      if (raw <= 0) limitKey = 'start-day';
      else if (raw >= originalEnd - MIN_DURATION) limitKey = 'start-min';
      previewStart = clamp(raw, 0, originalEnd - MIN_DURATION);
      previewEnd = originalEnd;
    } else {
      raw = snapMinutes(originalEnd + deltaMinutes, step);
      if (raw >= MAX_END) limitKey = 'end-day';
      else if (raw <= originalStart + MIN_DURATION) limitKey = 'end-min';
      previewStart = originalStart;
      previewEnd = clamp(raw, originalStart + MIN_DURATION, MAX_END);
    }

    if (limitKey) flashLimit(limitKey);
    else lastLimitKey = '';
    applyPreview(block, previewStart, previewEnd);
  };

  const onUp = (upEvent) => {
    if (upEvent.pointerId !== pointerId) return;

    // A fast flick can arrive as one coalesced move followed by pointerup; apply
    // that movement before deciding whether anything changed.
    if (gestureStarted && !moved) {
      const deltaY = upEvent.clientY - startY;
      if (Math.abs(deltaY) >= DRAG_THRESHOLD_PX) {
        moved = true;
        updatePreview((deltaY - Math.sign(deltaY) * DRAG_THRESHOLD_PX) / pixelsPerMinute);
      }
    }

    cleanup();

    // A plain press or tap: let the click handler open the editor.
    if (!gestureStarted) return;

    // Only a real move/resize swallows the follow-up click.
    if (moved) suppressClickUntil = Date.now() + 500;

    if (previewStart === originalStart && previewEnd === originalEnd) {
      resetPreview();
      return;
    }

    const before = cloneEvent(original);
    const saved = update((draft) => {
      const target = draft.events.find((entry) => entry.id === eventId);
      if (!target) return;
      target.start = `${dateKey}T${minutesToTime(previewStart)}`;
      target.end = `${dateKey}T${minutesToTime(previewEnd)}`;
      target.updatedAt = new Date().toISOString();
    });
    if (!saved) {
      resetPreview();
      showToast('Data gagal disimpan. Penyimpanan browser mungkin penuh.');
      return;
    }
    const message = mode === 'move' ? 'Kegiatan dipindah.' : 'Durasi kegiatan diubah.';
    showUndoToast(message, () => restoreEventAfterUndo(eventId, before, mode));
  };

  const onCancel = (cancelEvent) => {
    if (cancelEvent.pointerId !== pointerId) return;
    cleanup();
    resetPreview();
  };

  activeGesture = { token, abandon };

  if (touchLike) {
    longPressTimer = setTimeout(armDrag, LONG_PRESS_DELAY_MS);
  } else {
    armDrag();
  }

  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onCancel);
}

/* ---------------------------------------------------------------- create --- */

function createAtPointer(clientY, canvas) {
  const rect = canvas.getBoundingClientRect();
  if (rect.height <= 0) return;

  const rawMinutes = ((clientY - rect.top) / rect.height) * DAY_MINUTES;
  const step = snapInterval();
  const start = clamp(
    Math.floor(rawMinutes / step) * step,
    0,
    MAX_END - DEFAULT_DURATION,
  );
  const end = start + DEFAULT_DURATION;
  const dateKey = getData().settings.selectedDate;
  const now = new Date().toISOString();

  const newId = uid('evt');
  const saved = update((draft) => {
    draft.events.push({
      id: newId,
      title: 'Kegiatan baru',
      start: `${dateKey}T${minutesToTime(start)}`,
      end: `${dateKey}T${minutesToTime(end)}`,
      profileIds: [],
      note: '',
      createdAt: now,
      updatedAt: now,
    });
  });

  if (saved) {
    showDurationPill(newId);
    showUndoToast('Kegiatan 30 menit dibuat.', () => {
      let removed = false;
      const undone = update((draft) => {
        const count = draft.events.length;
        draft.events = draft.events.filter((entry) => entry.id !== newId);
        removed = draft.events.length < count;
      });
      if (undone && removed) showToast('Pembuatan kegiatan diurungkan.');
      else showToast('Tidak bisa mengurungkan perubahan.');
    });
  } else {
    showToast('Data gagal disimpan. Penyimpanan browser mungkin penuh.');
  }
}

/* ----------------------------------------------------------------- events --- */

function handlePointerDown(event) {
  const block = event.target.closest('.event-block');
  if (block) {
    const resizeHandle = event.target.closest('[data-resize]');
    startGesture(event, block, resizeHandle ? resizeHandle.dataset.resize : 'move');
    return;
  }

  canvasPointerDown = event.target.closest('.time-canvas')
    ? { x: event.clientX, y: event.clientY, at: Date.now() }
    : null;
}

function handleClick(event) {
  if (Date.now() < suppressClickUntil) return;

  const editButton = event.target.closest('[data-edit-event]');
  if (editButton) {
    hideDurationPill();
    openEventEditor(editButton.dataset.editEvent);
    return;
  }

  if (event.target.closest('.event-block')) {
    const block = event.target.closest('.event-block');
    if (block?.dataset.eventId) {
      hideDurationPill();
      openEventEditor(block.dataset.eventId);
    }
    return;
  }

  const canvas = event.target.closest('.time-canvas');
  if (!canvas) return;

  // A click that ended a scroll/drag on empty canvas must not create a block.
  if (canvasPointerDown) {
    const distance = Math.hypot(
      event.clientX - canvasPointerDown.x,
      event.clientY - canvasPointerDown.y,
    );
    const stale = Date.now() - canvasPointerDown.at > 1000;
    canvasPointerDown = null;
    if (!stale && distance > 8) return;
  }

  createAtPointer(event.clientY, canvas);
}

export function initCalendarInteractions(stageElement) {
  stage = stageElement;
  if (!stage) return;

  stage.addEventListener('pointerdown', handlePointerDown);
  stage.addEventListener('click', handleClick);
  const cancelGesture = () => {
    activeGesture?.abandon();
    canvasPointerDown = null;
    suppressClickUntil = Date.now() + SWIPE_CLICK_SUPPRESS_MS;
  };
  window.addEventListener('tbk:pinch-start', cancelGesture);
  window.addEventListener('tbk:cancel-block-gesture', cancelGesture);
  // Any press outside the quick-duration pill dismisses it. Capture phase so
  // the pill is gone before the press turns into a scroll, tap or drag.
  document.addEventListener('pointerdown', (event) => {
    if (!event.target.closest?.('#durationPill')) hideDurationPill();
  }, { capture: true });
}
