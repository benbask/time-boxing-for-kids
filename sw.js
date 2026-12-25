/**
 * Service worker — app shell untuk PWA Time Boxing for Kids.
 *
 * - Semua berkas inti di-precache saat install agar aplikasi bisa dibuka dan
 *   dipakai tanpa internet setelah sekali dibuka.
 * - Strategi network-first untuk GET same-origin: saat online data selalu segar
 *   (update tidak tertahan cache lama), saat offline otomatis memakai cache.
 * - Request lintas-origin (mis. sinkron Supabase) dan non-GET tidak disentuh.
 *
 * Naikkan CACHE_VERSION setiap rilis yang mengubah berkas di APP_SHELL.
 */

const CACHE_PREFIX = 'tbk-shell-';
const CACHE_VERSION = 'v0.9.0-1';
const CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;

const APP_SHELL = [
  './index.html',
  './manifest.webmanifest',
  './css/themes.css',
  './css/main.css',
  './css/calendar.css',
  './css/responsive.css',
  './js/app.js',
  './js/calendar.js',
  './js/city-data.js',
  './js/conflicts.js',
  './js/data-transfer.js',
  './js/event-editor.js',
  './js/event-interactions.js',
  './js/layout-engine.js',
  './js/navigation.js',
  './js/periods.js',
  './js/prayer-times.js',
  './js/profiles.js',
  './js/pwa.js',
  './js/special-days.js',
  './js/state.js',
  './js/storage.js',
  './js/supabase-sync.js',
  './js/swipe-navigation.js',
  './js/sync-config.js',
  './js/sync-realtime.js',
  './js/themes.js',
  './js/ui.js',
  './js/utils.js',
  './js/week-drag.js',
  './js/zoom-gesture.js',
  './js/vendor/qrcode-generator/qrcode.mjs',
  './js/vendor/qr-scanner/qr-scanner.min.js',
  './js/vendor/qr-scanner/qr-scanner-worker.min.js',
  './data/cities.json',
  './assets/favicon.svg',
  './assets/icons/icon-192.png',
  './assets/icons/icon-512.png',
  './assets/icons/icon-maskable-192.png',
  './assets/icons/icon-maskable-512.png',
  './assets/icons/apple-touch-icon.png',
];

const SCOPE_URL = new URL('./', self.location.href).href;
const INDEX_URL = new URL('index.html', SCOPE_URL).href;

/** Kunci cache seragam: URL absolut tanpa query/hash (versi ?v= tidak menggandakan entri). */
function cacheKey(url) {
  const parsed = new URL(url, SCOPE_URL);
  parsed.search = '';
  parsed.hash = '';
  return parsed.href;
}

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(APP_SHELL.map(async (path) => {
      const requestUrl = new URL(path, SCOPE_URL).href;
      const response = await fetch(new Request(requestUrl, { cache: 'reload' }));
      if (!response.ok) throw new Error(`Precache gagal: ${path} (${response.status})`);
      await cache.put(cacheKey(requestUrl), response);
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  let clientsToReload = [];
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const oldCaches = keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME);
    await Promise.all(oldCaches.map((key) => caches.delete(key)));
    await self.clients.claim();
    // Saat ini pembaruan (bukan pemasangan pertama), kumpulkan jendela aplikasi
    // agar bisa dimuat ulang otomatis setelah aktivasi selesai.
    if (oldCaches.length > 0) {
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      clientsToReload = clients.filter((client) => client.url.startsWith(SCOPE_URL));
    }
  })().then(() => {
    if (!clientsToReload.length) return;
    // Navigasi harus dijadwalkan setelah service worker benar-benar aktif;
    // memanggil client.navigate() di dalam waitUntil aktivasi bisa menunggu
    // fetch yang dilayani service worker yang sama (membuat aktivasi tertahan).
    setTimeout(() => {
      clientsToReload.forEach((client) => {
        try {
          client.navigate(client.url).catch(() => {});
        } catch (error) {
          /* biarkan halaman memakai fallback controllerchange */
        }
      });
    }, 50);
  }));
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

function offlineDocument() {
  return new Response(
    '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8">'
    + '<meta name="viewport" content="width=device-width, initial-scale=1">'
    + '<title>Time Boxing for Kids — Offline</title></head><body>'
    + '<h1>Belum tersimpan untuk offline</h1>'
    + '<p>Sambungkan internet lalu buka aplikasi sekali; setelah itu aplikasi bisa dipakai tanpa internet.</p>'
    + '</body></html>',
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
  );
}

async function networkFirst(request, url) {
  const cache = await caches.open(CACHE_NAME);
  const isNavigate = request.mode === 'navigate';
  const key = isNavigate ? INDEX_URL : cacheKey(url.href);
  try {
    // Selalu minta konfirmasi ke server saat online agar cache HTTP lama tidak
    // menahan aset versi sebelumnya (?v= lama tetap mendapat berkas terbaru).
    const response = await fetch(request, { cache: 'no-cache' });
    if (response && response.ok && response.type === 'basic') {
      cache.put(key, response.clone()).catch(() => {});
    }
    if (response && response.status >= 500) {
      const fallback = await cache.match(key);
      if (fallback) return fallback;
    }
    return response;
  } catch (error) {
    const cached = await cache.match(key);
    if (cached) return cached;
    if (isNavigate) return offlineDocument();
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === new URL('./sw.js', SCOPE_URL).pathname) return;
  if (request.headers.has('range')) return;
  event.respondWith(networkFirst(request, url));
});
