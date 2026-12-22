/**
 * Klien Realtime Supabase minimal untuk sinkron antarperangkat.
 *
 * Memakai WebSocket bawaan browser (tanpa library/CDN) dengan protokol
 * Realtime Phoenix:
 * - Bergabung ke kanal broadcast publik `realtime:tbk-sync-<token>`.
 * - Menerima event `broadcast` → `change` berisi nomor revisi saja; isi data
 *   tetap diambil lewat RPC tbk_sync_pull.
 * - Heartbeat berkala, sambung ulang otomatis dengan backoff, dan berhenti
 *   saat perangkat offline (disambung lagi ketika event `online`).
 *
 * Modul ini tidak menyimpan data dan tidak menyentuh localStorage.
 */

const PROTOCOL_VERSION = '1.0.0';
const HEARTBEAT_MS = 25000;
const JOIN_TIMEOUT_MS = 10000;
const RETRY_BASE_MS = 1000;
const RETRY_MAX_MS = 30000;
const TOPIC_RE = /^[a-f0-9]{32}$/;

export function isValidRealtimeTopic(value) {
  return typeof value === 'string' && TOPIC_RE.test(value);
}

export function createSyncRealtime({ url, apiKey, onRevision, onStatus } = {}) {
  let socket = null;
  let topic = null;
  let stopped = true;
  let joined = false;
  let joinedRef = null;
  let status = 'disconnected';
  let refSeq = 0;
  let retryMs = RETRY_BASE_MS;
  let retryTimer = null;
  let heartbeatTimer = null;
  let joinTimer = null;

  function setStatus(next) {
    if (status === next) return;
    status = next;
    try {
      onStatus?.(next);
    } catch (error) {
      console.warn('[sync] Status realtime gagal dirender.', error);
    }
  }

  function clearTimers() {
    window.clearTimeout(joinTimer);
    window.clearInterval(heartbeatTimer);
    joinTimer = null;
    heartbeatTimer = null;
  }

  function detach(sock) {
    if (!sock) return;
    sock.onopen = null;
    sock.onmessage = null;
    sock.onclose = null;
    sock.onerror = null;
    try {
      if (sock.readyState === 0 || sock.readyState === 1) sock.close();
    } catch (error) {
      /* abaikan */
    }
  }

  function endpoint() {
    const target = new URL(url);
    target.protocol = target.protocol === 'https:' ? 'wss:' : 'ws:';
    target.pathname = '/realtime/v1/websocket';
    target.search = `?apikey=${encodeURIComponent(apiKey)}&vsn=${PROTOCOL_VERSION}`;
    target.hash = '';
    return target.href;
  }

  function send(sock, message) {
    if (!sock || sock.readyState !== 1) return false;
    try {
      sock.send(JSON.stringify(message));
      return true;
    } catch (error) {
      return false;
    }
  }

  function nextRef() {
    refSeq += 1;
    return String(refSeq);
  }

  function startHeartbeat(sock) {
    window.clearInterval(heartbeatTimer);
    heartbeatTimer = window.setInterval(() => {
      if (sock !== socket || sock.readyState !== 1) return;
      send(sock, { topic: 'phoenix', event: 'heartbeat', payload: {}, ref: nextRef() });
    }, HEARTBEAT_MS);
  }

  function scheduleRetry() {
    if (stopped || !topic || retryTimer !== null) return;
    if (navigator.onLine === false) {
      setStatus('offline');
      return;
    }
    const delay = retryMs + Math.floor(Math.random() * 400);
    retryMs = Math.min(retryMs * 2, RETRY_MAX_MS);
    retryTimer = window.setTimeout(() => {
      retryTimer = null;
      connect();
    }, delay);
  }

  function handleClosed(sock) {
    if (sock !== socket) return;
    socket = null;
    joined = false;
    joinedRef = null;
    clearTimers();
    if (stopped) {
      setStatus('disconnected');
      return;
    }
    if (navigator.onLine === false) {
      setStatus('offline');
      return;
    }
    setStatus('reconnecting');
    scheduleRetry();
  }

  function abortSocket(sock) {
    if (sock !== socket) return;
    detach(sock);
    handleClosed(sock);
  }

  function connect() {
    if (stopped || !topic) return;
    if (navigator.onLine === false) {
      setStatus('offline');
      return;
    }
    if (typeof WebSocket !== 'function') {
      setStatus('unavailable');
      return;
    }
    window.clearTimeout(retryTimer);
    retryTimer = null;
    clearTimers();
    const previous = socket;
    socket = null;
    joined = false;
    joinedRef = null;
    if (previous) detach(previous);

    let sock;
    try {
      sock = new WebSocket(endpoint());
    } catch (error) {
      setStatus('reconnecting');
      scheduleRetry();
      return;
    }
    socket = sock;
    setStatus('connecting');

    joinTimer = window.setTimeout(() => {
      if (sock !== socket || joined) return;
      abortSocket(sock);
    }, JOIN_TIMEOUT_MS);

    sock.onopen = () => {
      if (sock !== socket) return;
      joinedRef = nextRef();
      send(sock, {
        topic: `realtime:tbk-sync-${topic}`,
        event: 'phx_join',
        payload: {
          config: {
            broadcast: { ack: false, self: false },
            presence: { enabled: false },
            postgres_changes: [],
            private: false,
          },
          access_token: apiKey,
        },
        ref: joinedRef,
      });
    };

    sock.onmessage = (event) => {
      if (sock !== socket) return;
      let message;
      try {
        message = JSON.parse(event.data);
      } catch (error) {
        return;
      }
      if (!message || typeof message !== 'object') return;

      if (message.event === 'phx_reply') {
        if (message.ref !== joinedRef) return;
        window.clearTimeout(joinTimer);
        joinTimer = null;
        if (message.payload?.status !== 'ok') {
          abortSocket(sock);
          return;
        }
        joined = true;
        retryMs = RETRY_BASE_MS;
        setStatus('connected');
        startHeartbeat(sock);
        return;
      }

      if (message.event === 'phx_error' || message.event === 'phx_close') {
        abortSocket(sock);
        return;
      }

      if (message.event === 'broadcast'
        && message.payload?.type === 'broadcast'
        && message.payload?.event === 'change') {
        const revision = Number(message.payload?.payload?.revision);
        if (Number.isFinite(revision) && revision >= 0) {
          try {
            onRevision?.(revision);
          } catch (error) {
            console.warn('[sync] Handler realtime gagal.', error);
          }
        }
      }
    };

    sock.onclose = () => handleClosed(sock);
    sock.onerror = () => { /* event close menyusul */ };
  }

  function start(nextTopic) {
    if (!isValidRealtimeTopic(nextTopic)) return;
    if (!stopped && topic === nextTopic && (socket || retryTimer !== null)) return;
    topic = nextTopic;
    stopped = false;
    retryMs = RETRY_BASE_MS;
    window.clearTimeout(retryTimer);
    retryTimer = null;
    const previous = socket;
    socket = null;
    joined = false;
    joinedRef = null;
    clearTimers();
    if (previous) detach(previous);
    connect();
  }

  function stop() {
    stopped = true;
    topic = null;
    joined = false;
    joinedRef = null;
    window.clearTimeout(retryTimer);
    retryTimer = null;
    clearTimers();
    const previous = socket;
    socket = null;
    if (previous) detach(previous);
    retryMs = RETRY_BASE_MS;
    setStatus('disconnected');
  }

  window.addEventListener('online', () => {
    if (stopped || !topic) return;
    retryMs = RETRY_BASE_MS;
    window.clearTimeout(retryTimer);
    retryTimer = null;
    if (!socket) connect();
  });

  window.addEventListener('offline', () => {
    if (stopped || !topic) return;
    window.clearTimeout(retryTimer);
    retryTimer = null;
    if (socket) {
      abortSocket(socket);
    } else {
      setStatus('offline');
    }
  });

  return {
    start,
    stop,
    getStatus: () => status,
    getTopic: () => topic,
  };
}
