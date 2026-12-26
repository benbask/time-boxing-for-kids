/**
 * Tiny UI helpers: transient toast and a promise-based confirmation dialog.
 * Kept separate so feature modules never manipulate each other's DOM.
 */

let toastTimer = null;
let toastLeaveTimer = null;
let toastSwapTimer = null;
const TOAST_LEAVE_MS = 200;
const TOAST_SWAP_MS = 160;

function toastElements() {
  const toast = document.getElementById('toast');
  if (!toast) return null;
  let message = toast.querySelector('.toast-message');
  let action = toast.querySelector('.toast-action');
  if (!message) {
    toast.textContent = '';
    message = document.createElement('span');
    message.className = 'toast-message';
    toast.append(message);
    action = document.createElement('button');
    action.type = 'button';
    action.className = 'toast-action';
    action.hidden = true;
    toast.append(action);
  }
  return { toast, message, action };
}

function clearToastTimers() {
  clearTimeout(toastTimer);
  clearTimeout(toastLeaveTimer);
  clearTimeout(toastSwapTimer);
  toastTimer = null;
  toastLeaveTimer = null;
  toastSwapTimer = null;
}

function resetToast({ toast, action }) {
  toast.hidden = true;
  toast.classList.remove('is-showing', 'is-leaving', 'is-updating');
  action.hidden = true;
  action.onclick = null;
  action.textContent = '';
}

function prefersReducedMotion() {
  return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

/** Hide immediately, without the exit animation (reset / forced cleanup). */
export function hideToast() {
  clearToastTimers();
  const parts = toastElements();
  if (!parts) return;
  resetToast(parts);
}

/** Toast timed out: leaves like a dismissed toast, in place on transition.dismiss. */
function leaveToast() {
  clearTimeout(toastTimer);
  toastTimer = null;
  const parts = toastElements();
  if (!parts) return;
  const { toast, action } = parts;
  action.onclick = null;
  if (prefersReducedMotion()) {
    hideToast();
    return;
  }
  toast.classList.remove('is-showing', 'is-updating', 'is-leaving');
  void toast.offsetWidth;
  toast.classList.add('is-leaving');
  clearTimeout(toastLeaveTimer);
  toastLeaveTimer = window.setTimeout(() => {
    if (toast.classList.contains('is-leaving')) resetToast(parts);
  }, TOAST_LEAVE_MS);
}

export function showToast(message, { duration = 2800, actionLabel = '', onAction = null } = {}) {
  const parts = toastElements();
  if (!parts) return;
  const { toast, message: messageEl, action } = parts;
  clearToastTimers();
  const wasVisible = !toast.hidden;
  const wasLeaving = toast.classList.contains('is-leaving');
  toast.classList.remove('is-leaving');
  messageEl.textContent = message;

  const hasAction = Boolean(actionLabel) && typeof onAction === 'function';
  action.hidden = !hasAction;
  action.textContent = hasAction ? actionLabel : '';
  action.onclick = null;
  if (hasAction) {
    action.onclick = (event) => {
      event.preventDefault();
      event.stopPropagation();
      hideToast();
      onAction();
    };
  }

  toast.hidden = false;
  if (!wasVisible || wasLeaving) {
    // Entrance: rises its own height from the bottom edge on spring.toast while
    // the glass un-blurs. Hidden -> shown always plays it.
    toast.classList.remove('is-showing', 'is-updating');
    void toast.offsetWidth;
    toast.classList.add('is-showing');
  } else {
    // Retarget: a toast already at rest swaps its content in place with a light
    // blur; the entrance is not replayed and the box does not jump.
    toast.classList.remove('is-updating');
    void toast.offsetWidth;
    toast.classList.add('is-updating');
    toastSwapTimer = window.setTimeout(() => toast.classList.remove('is-updating'), TOAST_SWAP_MS);
  }

  const dismiss = () => {
    // Keep an undo toast readable while the pointer or keyboard is on it.
    if (toast.matches(':hover') || toast.contains(document.activeElement)) {
      toastTimer = window.setTimeout(dismiss, 1600);
      return;
    }
    leaveToast();
  };
  toastTimer = window.setTimeout(dismiss, Math.max(800, duration));
}

/** Toast with an "Urungkan" action; used for move, resize, create and delete. */
export function showUndoToast(message, onUndo, { duration = 6000 } = {}) {
  showToast(message, { duration, actionLabel: 'Urungkan', onAction: onUndo });
}

let confirmResolver = null;
let confirmElements = null;

export function initConfirmDialog() {
  const dialog = document.getElementById('confirmDialog');
  if (!dialog) return;

  confirmElements = {
    dialog,
    title: dialog.querySelector('#confirmTitle'),
    message: dialog.querySelector('#confirmMessage'),
    accept: dialog.querySelector('[data-action="accept-confirm"]'),
    cancel: dialog.querySelector('[data-action="cancel-confirm"]'),
  };

  const settle = (result) => {
    if (!confirmResolver) return;
    const resolve = confirmResolver;
    confirmResolver = null;
    if (dialog.open) dialog.close();
    resolve(result);
  };

  confirmElements.accept.addEventListener('click', () => settle(true));
  confirmElements.cancel.addEventListener('click', () => settle(false));
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    settle(false);
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) settle(false);
  });
}

/**
 * @returns {Promise<boolean>} true when the user confirms
 */
export function confirmAction({
  title = 'Konfirmasi',
  message = '',
  confirmLabel = 'Hapus',
  cancelLabel = 'Batal',
  danger = true,
} = {}) {
  if (!confirmElements) return Promise.resolve(window.confirm(message || title));

  const { dialog } = confirmElements;
  if (confirmResolver) {
    confirmResolver(false);
    confirmResolver = null;
  }

  confirmElements.title.textContent = title;
  confirmElements.message.textContent = message;
  confirmElements.accept.textContent = confirmLabel;
  confirmElements.cancel.textContent = cancelLabel;
  confirmElements.accept.classList.toggle('btn-danger', danger);
  confirmElements.accept.classList.toggle('btn-primary', !danger);

  return new Promise((resolve) => {
    confirmResolver = resolve;
    dialog.showModal();
    confirmElements.cancel.focus();
  });
}
