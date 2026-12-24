import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { API_BASE_URL } from '../constants/config';

// Whether the app can currently reach the Campus Safety server.
//
// This is deliberately about the server, not about Wi-Fi or mobile data: a
// phone can be "connected" to a network that has no internet, and what the
// student needs to know is whether an SOS or a report will get through.
//
// The answer comes from real traffic: every API call reports whether it got
// an answer (services/api.js). While unreachable, a small health request is
// retried every few seconds and whenever the app returns to the foreground,
// so the app notices by itself when the connection comes back.

const PROBE_INTERVAL_MS = 10000;
// A single slow request also counts as unreachable, so check again quickly
// rather than showing "No connection" for a full interval.
const FIRST_PROBE_MS = 2000;
const PROBE_TIMEOUT_MS = 5000;

let online = true;
let probeTimer = null;
let firstProbeTimer = null;
let appStateSub = null;
const listeners = new Set();

export const isOnline = () => online;

/** Subscribe to changes. `listener(online)`; returns an unsubscribe fn. */
export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const stopProbing = () => {
  if (probeTimer) clearInterval(probeTimer);
  if (firstProbeTimer) clearTimeout(firstProbeTimer);
  probeTimer = null;
  firstProbeTimer = null;
  appStateSub?.remove();
  appStateSub = null;
};

/** Ask the server directly. Resolves true when it answered. */
export const checkConnection = async () => {
  if (!API_BASE_URL) return online;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);
  try {
    // Any HTTP answer, even an error page, proves the server is reachable.
    await fetch(`${API_BASE_URL}/health`, { signal: controller.signal });
    setOnline(true);
    return true;
  } catch {
    setOnline(false);
    return false;
  } finally {
    clearTimeout(timer);
  }
};

const startProbing = () => {
  if (probeTimer) return;
  probeTimer = setInterval(checkConnection, PROBE_INTERVAL_MS);
  // Never keep a test runner (or anything else) alive just for the probe.
  probeTimer?.unref?.();
  firstProbeTimer = setTimeout(checkConnection, FIRST_PROBE_MS);
  firstProbeTimer?.unref?.();
  appStateSub = AppState.addEventListener('change', (state) => {
    if (state === 'active') checkConnection();
  });
};

function setOnline(next) {
  if (online === next) return;
  online = next;
  if (next) stopProbing();
  else startProbing();
  listeners.forEach((listener) => {
    try {
      listener(next);
    } catch {
      // one bad listener must not stop the others
    }
  });
}

/** Called by the API client when the server answered (any status). */
export const reportReachable = () => setOnline(true);

/** Called by the API client when a request could not reach the server. */
export const reportUnreachable = () => setOnline(false);

/** React hook: true while the server is reachable. */
export const useOnline = () => useSyncExternalStore(subscribe, isOnline, isOnline);

/** Test helper: back to the initial state with no timers or listeners. */
export const resetConnectivityForTests = () => {
  stopProbing();
  online = true;
  listeners.clear();
};
