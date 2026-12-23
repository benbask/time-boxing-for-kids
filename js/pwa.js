/**
 * PWA: registrasi service worker untuk mode offline dan UI "Pasang aplikasi".
 *
 * Pemasangan memakai mekanisme browser (beforeinstallprompt di Chromium).
 * Bila browser tidak menyediakan prompt, kartu menampilkan langkah manual
 * (mis. Safari iOS: Bagikan → Tambahkan ke Layar Utama).
 *
 * Pembaruan versi berjalan otomatis: service worker baru mengambil alih,
 * halaman dimuat ulang sendiri, dan versi halaman dicocokkan dengan server
 * saat aplikasi dibuka kembali/difokuskan.
 */

import { showToast } from './ui.js';

const INSTALLED_TOAST = 'Aplikasi dipasang. Buka dari layar utama.';
const UPDATE_STATUS = 'Versi baru tersedia. Ketuk "Muat ulang" untuk memakai versi terbaru.';
const AUTO_UPDATE_STATUS = 'Versi baru ditemukan. Memuat ulang otomatis…';
const DEFAULT_STATUS = 'Pasang aplikasi agar bisa dibuka dari layar utama dan tetap jalan saat offline.';
const DISMISSED_STATUS = 'Pemasangan dibatalkan. Kamu bisa memasangnya lewat menu browser kapan saja.';
const AUTO_RELOAD_KEY = 'timeboxing-kids:auto-reload-at';
const AUTO_RELOAD_COOLDOWN_MS = 6000;
const CONTROLLER_RELOAD_FALLBACK_MS = 700;
const MISMATCH_RELOAD_DELAY_MS = 150;
const VERSION_CHECK_INTERVAL_MS = 5 * 60 * 1000;
const VERSION_FETCH_TIMEOUT_MS = 2500;
const UPDATE_CHECK_THROTTLE_MS = 10000;
const APP_VERSION = document.querySelector('meta[name="app-version"]')?.content?.trim() || '';

const els = {};
let deferredPrompt = null;
let installedThisSession = false;
let dismissedThisSession = false;
let installBusy = false;
let updateAvailable = false;
let autoReloading = false;
let pendingReloadTimer = null;
let swReady = false;
let swFailed = false;
let hadController = false;
let swRegistration = null;
let versionCheckInFlight = false;
let lastUpdateCheckAt = 0;

function cacheEls() {
  els.card = document.getElementById('pwaCard');
  els.actions = document.getElementById('pwaActions');
  els.install = document.getElementById('pwaInstall');
  els.reload = document.getElementById('pwaReload');
  els.status = document.getElementById('pwaStatus');
  els.hint = document.getElementById('pwaHint');
}

function isStandalone() {
  return Boolean(
    window.matchMedia?.('(display-mode: standalone)').matches
    || window.matchMedia?.('(display-mode: minimal-ui)').matches
    || window.navigator.standalone === true,
  );
}

function isIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function isAndroid() {
  return /android/i.test(navigator.userAgent);
}

function platformHint() {
  if (isIOS()) {
    return 'Di iPhone/iPad: buka tombol Bagikan di Safari, lalu pilih "Tambahkan ke Layar Utama".';
  }
  if (isAndroid()) {
    return 'Di Chrome Android: buka menu (⋮) lalu pilih "Instal aplikasi" atau "Tambahkan ke layar utama".';
  }
  return 'Di Chrome atau Edge desktop: klik ikon pasang di bilah alamat, atau buka menu browser lalu pilih "Instal Time Boxing for Kids".';
}

function pwaCapable() {
  return 'serviceWorker' in navigator && window.isSecureContext;
}

function setSwReady() {
  swReady = true;
  if (els.card) els.card.dataset.offline = 'ready';
  renderInstall();
}

function markInstalled() {
  const firstTime = !installedThisSession;
  installedThisSession = true;
  deferredPrompt = null;
  dismissedThisSession = false;
  renderInstall();
  if (firstTime) showToast(INSTALLED_TOAST);
}

function renderInstall() {
  if (!els.card || !els.status) return;
  const standalone = isStandalone();
  const capable = pwaCapable();
  const showInstall = Boolean(deferredPrompt) && !standalone && !installedThisSession && !installBusy && !updateAvailable && !autoReloading;
  const showReload = updateAvailable && !autoReloading;
  const showActions = showInstall || showReload;

  let status = DEFAULT_STATUS;
  let hint = '';

  if (autoReloading) {
    status = AUTO_UPDATE_STATUS;
  } else if (updateAvailable) {
    status = UPDATE_STATUS;
  } else if (standalone) {
    status = 'Aplikasi sudah terpasang dan sedang dibuka dalam mode aplikasi.';
  } else if (showInstall) {
    status = 'Siap dipasang di perangkat ini. Ketuk "Pasang aplikasi".';
  } else if (installBusy) {
    status = 'Membuka dialog pemasangan…';
  } else if (installedThisSession) {
    status = 'Aplikasi sudah terpasang. Buka lewat ikon di layar utama.';
    hint = 'Tab browser ini tetap bisa dipakai berdampingan dengan aplikasi yang terpasang.';
  } else if (!capable) {
    if (!window.isSecureContext) {
      status = 'Pemasangan dan mode offline memerlukan koneksi HTTPS.';
    } else if (swFailed) {
      status = 'Mode offline belum tersedia di browser ini. Aplikasi tetap bisa dipakai lewat browser.';
    } else {
      status = 'Browser ini belum mendukung pemasangan aplikasi (PWA). Aplikasi tetap bisa dipakai lewat browser.';
    }
  } else if (dismissedThisSession) {
    status = DISMISSED_STATUS;
    hint = platformHint();
  } else {
    hint = platformHint();
  }

  els.status.textContent = status;
  els.hint.textContent = hint;
  els.hint.hidden = !hint;
  if (els.actions) els.actions.hidden = !showActions;
  if (els.install) {
    els.install.hidden = !showInstall;
    els.install.disabled = installBusy;
  }
  if (els.reload) els.reload.hidden = !showReload;

  els.card.dataset.standalone = standalone ? 'true' : 'false';
  els.card.dataset.installable = deferredPrompt ? 'true' : 'false';
  els.card.dataset.installed = installedThisSession || standalone ? 'true' : 'false';
  els.card.dataset.update = updateAvailable || autoReloading ? 'true' : 'false';
  if (!swReady) {
    els.card.dataset.offline = !capable || swFailed ? 'unavailable' : 'pending';
  }
}

async function handleInstallClick() {
  if (!deferredPrompt || installBusy) return;
  const promptEvent = deferredPrompt;
  deferredPrompt = null;
  installBusy = true;
  renderInstall();
  try {
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    installBusy = false;
    if (choice?.outcome === 'accepted') {
      markInstalled();
      return;
    }
    dismissedThisSession = true;
    renderInstall();
  } catch (error) {
    installBusy = false;
    dismissedThisSession = false;
    renderInstall();
    showToast('Dialog pemasangan tidak dapat dibuka. Gunakan menu browser.', { duration: 3600 });
  }
}

function readAutoReloadStamp() {
  try {
    return Number(window.sessionStorage.getItem(AUTO_RELOAD_KEY) || 0);
  } catch (error) {
    return 0;
  }
}

function writeAutoReloadStamp() {
  try {
    window.sessionStorage.setItem(AUTO_RELOAD_KEY, String(Date.now()));
  } catch (error) {
    /* sessionStorage tidak tersedia: tetap lanjut muat ulang. */
  }
}

function parseAppVersion(html) {
  const match = /<meta\s+name=["']app-version["']\s+content=["']([^"']+)["']/i.exec(html);
  return match ? match[1].trim() : '';
}

async function fetchLatestVersion() {
  try {
    const url = new URL('../index.html', import.meta.url);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), VERSION_FETCH_TIMEOUT_MS);
    try {
      const response = await fetch(url, { cache: 'no-store', signal: controller.signal });
      if (!response.ok) return '';
      return parseAppVersion(await response.text());
    } finally {
      window.clearTimeout(timer);
    }
  } catch (error) {
    return '';
  }
}

function reloadToVersion(version) {
  if (version) {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('v', version);
      window.location.replace(url.href);
      return;
    } catch (error) {
      /* URL tidak bisa diubah: pakai reload biasa. */
    }
  }
  window.location.reload();
}

async function performAutoReload() {
  const latest = await fetchLatestVersion();
  reloadToVersion(latest);
}

function requestAutoReload(targetVersion = '', delayMs = CONTROLLER_RELOAD_FALLBACK_MS) {
  if (autoReloading) return;
  if (Date.now() - readAutoReloadStamp() < AUTO_RELOAD_COOLDOWN_MS) {
    // Jangan muat ulang berulang-ulang bila versi masih tidak cocok setelah reload.
    updateAvailable = true;
    renderInstall();
    return;
  }
  autoReloading = true;
  updateAvailable = false;
  renderInstall();
  writeAutoReloadStamp();
  window.clearTimeout(pendingReloadTimer);
  // Service worker baru biasanya sudah menavigasi klien lebih dulu; timer ini
  // cadangan agar halaman tetap otomatis memuat ulang bila itu tidak terjadi.
  pendingReloadTimer = window.setTimeout(() => {
    if (targetVersion) reloadToVersion(targetVersion);
    else performAutoReload();
  }, delayMs);
}

function handleReloadClick() {
  performAutoReload();
}

async function checkForNewerVersion(force = false) {
  if (!APP_VERSION || versionCheckInFlight || autoReloading) return;
  if (navigator.onLine === false) return;
  const now = Date.now();
  if (!force && now - lastUpdateCheckAt < UPDATE_CHECK_THROTTLE_MS) return;
  lastUpdateCheckAt = now;
  versionCheckInFlight = true;
  try {
    const latest = await fetchLatestVersion();
    if (latest && latest !== APP_VERSION) {
      requestAutoReload(latest, MISMATCH_RELOAD_DELAY_MS);
    }
  } finally {
    versionCheckInFlight = false;
  }
}

function startVersionWatch() {
  const runChecks = () => {
    if (document.visibilityState === 'hidden' || navigator.onLine === false) return;
    const now = Date.now();
    if (now - lastUpdateCheckAt < UPDATE_CHECK_THROTTLE_MS) return;
    lastUpdateCheckAt = now;
    swRegistration?.update().catch(() => {});
    checkForNewerVersion(true);
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') runChecks();
  });
  window.addEventListener('focus', runChecks);
  window.addEventListener('online', runChecks);
  window.setInterval(runChecks, VERSION_CHECK_INTERVAL_MS);
  window.setTimeout(() => checkForNewerVersion(true), 800);
}

function bindInstallUi() {
  els.install?.addEventListener('click', handleInstallClick);
  els.reload?.addEventListener('click', handleReloadClick);

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event;
    dismissedThisSession = false;
    renderInstall();
  });

  window.addEventListener('appinstalled', () => {
    markInstalled();
  });

  const standaloneQuery = window.matchMedia?.('(display-mode: standalone)');
  if (standaloneQuery?.addEventListener) {
    standaloneQuery.addEventListener('change', renderInstall);
  } else if (standaloneQuery?.addListener) {
    standaloneQuery.addListener(renderInstall);
  }
}

async function registerServiceWorker() {
  if (!pwaCapable()) {
    renderInstall();
    return;
  }
  hadController = Boolean(navigator.serviceWorker.controller);
  try {
    const swUrl = new URL('../sw.js', import.meta.url);
    const scopeUrl = new URL('../', import.meta.url);
    const registration = await navigator.serviceWorker.register(swUrl, {
      scope: scopeUrl.href,
      updateViaCache: 'none',
    });
    swRegistration = registration;

    if (registration.active || navigator.serviceWorker.controller) setSwReady();

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      const firstController = !hadController;
      hadController = true;
      if (firstController) {
        setSwReady();
        return;
      }
      requestAutoReload();
    });

    const applyWaiting = (worker) => {
      if (worker) worker.postMessage({ type: 'SKIP_WAITING' });
    };
    applyWaiting(registration.waiting);
    registration.addEventListener('updatefound', () => {
      const installing = registration.installing;
      if (!installing) return;
      installing.addEventListener('statechange', () => {
        if (installing.state === 'installed') applyWaiting(registration.waiting || installing);
      });
    });

    startVersionWatch();
  } catch (error) {
    swFailed = true;
    renderInstall();
  }
}

export function initPwa() {
  cacheEls();
  renderInstall();
  if (!els.card) return;
  bindInstallUi();
  registerServiceWorker();
}
