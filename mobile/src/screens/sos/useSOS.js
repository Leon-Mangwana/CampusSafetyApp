import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Linking, Platform, Vibration } from 'react-native';
import * as Location from 'expo-location';
import { triggerSOS, cancelSOSAlert, updateSOSLocation, getMySOSAlert } from '../../services/api';
import { getSecurityNumber, getSecurityLabel } from '../../constants/emergencyNumbers';
import { subscribe as subscribeToConnectivity } from '../../services/connectivity';

export const HOLD_MS = 3000;
const HOLD_TICK_MS = 50;
const GPS_FIX_TIMEOUT_MS = 8000;
const TRACK_INTERVAL_MS = 3000;
const STATUS_POLL_MS = 5000;

const withTimeout = (promise, ms) =>
  Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), ms)),
  ]);

/**
 * Best-effort location fix for an SOS. Returns
 *   { coords, source: 'gps' | 'last_known' | 'none' }
 * and never throws — a student without GPS still needs help.
 */
export const acquireLocation = async () => {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return { coords: null, source: 'none' };
  } catch {
    return { coords: null, source: 'none' };
  }
  try {
    const loc = await withTimeout(
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      GPS_FIX_TIMEOUT_MS,
    );
    return { coords: loc.coords, source: 'gps' };
  } catch { /* fall through */ }
  try {
    const last = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60 * 1000 });
    if (last?.coords) return { coords: last.coords, source: 'last_known' };
  } catch { /* fall through */ }
  return { coords: null, source: 'none' };
};

const buildPayload = (coords, source) => {
  if (!coords) return { locationSource: 'none' };
  return {
    latitude: coords.latitude,
    longitude: coords.longitude,
    accuracy: coords.accuracy,
    locationSource: source,
  };
};

/**
 * Retries the backend trigger with exponential backoff so a transient network
 * blip during an SOS doesn't lose the alert. 4xx responses other than 408
 * (timeout) and 429 (rate limit — the server decided) are not retried.
 */
export const triggerWithRetry = async (payload, attempts = 3, send = triggerSOS, wait = (ms) => new Promise((r) => setTimeout(r, ms))) => {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      return await send(payload);
    } catch (err) {
      lastErr = err;
      const status = err?.status || 0;
      if (status === 429) break;
      if (status >= 400 && status < 500 && status !== 408) break;
      if (i < attempts - 1) await wait(1000 * Math.pow(2, i));
    }
  }
  throw lastErr;
};

/**
 * All SOS behaviour: press-and-hold, location acquisition, backend trigger
 * with retry, SMS deep link, live tracking, status polling, cancel.
 *
 * Mounted once for the whole app by SOSProvider, so an active alert keeps
 * streaming location and stays reachable when the student leaves the SOS
 * screen, and is recovered from the server after the app restarts.
 */
export const useSOS = (user) => {
  const uid = user?.uid || null;
  const [isActive, setIsActive] = useState(false);
  const [alertId, setAlertId] = useState(null);
  const [location, setLocation] = useState(null);
  const [locationSource, setLocationSource] = useState('none');
  const [holdProgress, setHoldProgress] = useState(0);
  const [gpsSignal, setGpsSignal] = useState('Detecting...');
  // 'pending' | 'notified' | 'failed' — security only counts as notified
  // once the backend returns an alertId.
  const [backendStatus, setBackendStatus] = useState('pending');
  // What the control room has done with the alert: 'active' until an officer
  // marks it 'responded'. Comes from the server, never assumed.
  const [serverStatus, setServerStatus] = useState('active');
  const [lastError, setLastError] = useState('');

  const holdTimer = useRef(null);
  const holdStart = useRef(0);
  const firedRef = useRef(false);
  const trackInterval = useRef(null);
  const locationRef = useRef(null);
  const sourceRef = useRef('none');
  const activeRef = useRef(false);
  activeRef.current = isActive;
  const alertIdRef = useRef(null);
  alertIdRef.current = alertId;
  const userRef = useRef(user);
  userRef.current = user;

  const setFix = useCallback((coords, source) => {
    locationRef.current = coords;
    sourceRef.current = source;
    setLocation(coords);
    setLocationSource(source);
  }, []);

  const reset = useCallback(() => {
    clearInterval(trackInterval.current);
    clearInterval(holdTimer.current);
    setIsActive(false);
    setAlertId(null);
    setBackendStatus('pending');
    setServerStatus('active');
    setHoldProgress(0);
    setLastError('');
    firedRef.current = false;
  }, []);

  // Called by the SOS screen when it opens. Not run at app start, so the
  // location permission prompt appears in context.
  const refreshLocation = useCallback(async () => {
    const { coords, source } = await acquireLocation();
    if (coords || !locationRef.current) setFix(coords, source);
    if (!coords) setGpsSignal('Unavailable');
    else if (source === 'last_known') setGpsSignal('Last known position');
    else setGpsSignal(coords.accuracy != null && coords.accuracy < 20 ? 'Strong' : 'Moderate');
    return { coords, source };
  }, [setFix]);

  useEffect(() => () => {
    clearInterval(trackInterval.current);
    clearInterval(holdTimer.current);
  }, []);

  /**
   * If the server holds an open alert for this user that the app is not
   * tracking (app restarted, or a send that timed out locally but arrived),
   * take it over. Returns true when an alert was adopted.
   */
  const adoptOpenAlert = useCallback(async () => {
    if (alertIdRef.current) return false;
    try {
      const { alert } = await getMySOSAlert();
      if (!alert || alert.status === 'closed' || alertIdRef.current) return false;
      firedRef.current = true;
      setHoldProgress(1);
      setAlertId(alert.alertId);
      setServerStatus(alert.status);
      setBackendStatus('notified');
      setLastError('');
      setIsActive(true);
      return true;
    } catch {
      return false; // offline: nothing to recover right now
    }
  }, []);

  // Recover an open alert on sign-in / cold start and whenever the app comes
  // back to the foreground; drop all SOS state on sign-out.
  useEffect(() => {
    if (!uid) {
      reset();
      return undefined;
    }
    if (!activeRef.current) adoptOpenAlert();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && !activeRef.current) adoptOpenAlert();
    });
    return () => sub.remove();
  }, [uid, reset, adoptOpenAlert]);

  // Stream location to the dashboard while the alert is live.
  useEffect(() => {
    if (!isActive || !alertId) return undefined;
    trackInterval.current = setInterval(async () => {
      try {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        await updateSOSLocation(alertId, loc.coords.latitude, loc.coords.longitude, loc.coords.accuracy);
        setFix(loc.coords, 'gps');
      } catch { /* keep trying */ }
    }, TRACK_INTERVAL_MS);
    return () => clearInterval(trackInterval.current);
  }, [isActive, alertId, setFix]);

  // Follow what the control room does with the alert so the student sees
  // "Security is responding" and the screen ends when security closes it.
  useEffect(() => {
    if (!isActive || !alertId) return undefined;
    let stopped = false;
    const check = async () => {
      try {
        const { alert } = await getMySOSAlert();
        if (stopped || !alert || alert.alertId !== alertId) return;
        if (alert.status === 'closed') {
          reset();
          if (alert.closedBy !== 'user') {
            Alert.alert(
              'SOS Closed',
              'Campus security has closed your SOS alert. If you still need help, send a new SOS or call security.',
            );
          }
        } else {
          setServerStatus(alert.status);
        }
      } catch { /* offline: keep the last known status */ }
    };
    check();
    const id = setInterval(check, STATUS_POLL_MS);
    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, [isActive, alertId, reset]);

  // Opens the phone's SMS app with a pre-filled message. The student still
  // has to press Send — the app cannot send texts on its own.
  const openSmsToContacts = useCallback(async (coords) => {
    const who = userRef.current;
    const contacts = Array.isArray(who?.emergencyContacts) ? who.emergencyContacts : [];
    const phones = contacts.map((c) => c.phone).filter(Boolean);
    if (phones.length === 0) return false;
    const where = coords
      ? `My location when I sent this: https://maps.google.com/?q=${coords.latitude},${coords.longitude}`
      : 'Location unavailable — please call me.';
    const body = encodeURIComponent(`EMERGENCY SOS from ${who?.fullName || 'a Campus Safety user'}. ${where}`);
    const separator = Platform.OS === 'ios' ? '&' : ',';
    const url = `sms:${phones.join(separator)}${Platform.OS === 'ios' ? '&' : '?'}body=${body}`;
    try {
      await Linking.openURL(url);
      return true;
    } catch {
      return false; // the backend alert is the primary channel
    }
  }, []);

  const textContacts = useCallback(async () => {
    const opened = await openSmsToContacts(locationRef.current);
    if (!opened) {
      Alert.alert(
        'Could Not Open Messages',
        'Your messaging app could not be opened from here. Please call your emergency contacts directly.',
      );
    }
  }, [openSmsToContacts]);

  const sendAlert = useCallback(async (coords, source) => {
    setBackendStatus('pending');
    setLastError('');
    try {
      const result = await triggerWithRetry(buildPayload(coords, source));
      setAlertId(result.alertId);
      setServerStatus('active');
      setBackendStatus('notified');
      return true;
    } catch (error) {
      setBackendStatus('failed');
      setLastError(error?.message || 'Connection failed');
      return false;
    }
  }, []);

  const activate = useCallback(async () => {
    Vibration.vibrate([200, 100, 200]);
    setIsActive(true);
    setBackendStatus('pending');
    setServerStatus('active');

    // Always take a fresh fix at activation; state may be stale or null. If
    // no fix is possible the alert still goes out, flagged as such.
    let coords = locationRef.current;
    let source = sourceRef.current;
    if (!coords || source !== 'gps') {
      const fix = await acquireLocation();
      if (fix.coords) {
        coords = fix.coords;
        source = fix.source;
        setFix(coords, source);
      }
    }

    openSmsToContacts(coords).catch(() => {});

    const ok = await sendAlert(coords, source);
    if (!ok) {
      Alert.alert(
        'Security Could Not Be Reached',
        'Your SOS has not reached campus security yet. Tap Retry, or call ' +
        `${getSecurityLabel()} directly: ${getSecurityNumber()}.`
      );
    }
  }, [openSmsToContacts, sendAlert, setFix]);

  // Fires exactly once per hold, whether the interval or the accessibility
  // long-press path reaches the threshold first.
  const fireOnce = useCallback(() => {
    if (firedRef.current) return;
    firedRef.current = true;
    clearInterval(holdTimer.current);
    setHoldProgress(1);
    activate();
  }, [activate]);

  // Wall-clock based so the 3 s hold is accurate even when ticks are late.
  const startHold = useCallback(() => {
    firedRef.current = false;
    holdStart.current = Date.now();
    clearInterval(holdTimer.current);
    holdTimer.current = setInterval(() => {
      const progress = Math.min((Date.now() - holdStart.current) / HOLD_MS, 1);
      setHoldProgress(progress);
      if (progress >= 1) fireOnce();
    }, HOLD_TICK_MS);
  }, [fireOnce]);

  const endHold = useCallback(() => {
    clearInterval(holdTimer.current);
    if (!firedRef.current) setHoldProgress(0);
  }, []);

  // Retry first checks whether the earlier attempt actually arrived (a
  // timeout on our side does not mean the server missed it), so security
  // never gets a duplicate alert. Otherwise it re-attempts the GPS fix and
  // resends, whether or not we have a location.
  const retry = useCallback(async () => {
    setBackendStatus('pending');
    if (await adoptOpenAlert()) return;
    const fix = await acquireLocation();
    if (fix.coords) setFix(fix.coords, fix.source);
    await sendAlert(fix.coords || locationRef.current, fix.coords ? fix.source : sourceRef.current);
  }, [adoptOpenAlert, sendAlert, setFix]);

  // An SOS that could not be sent is retried by itself the moment the
  // connection returns; the student should not have to notice and tap Retry.
  const autoRetryRef = useRef({ should: false, retry });
  autoRetryRef.current = { should: isActive && backendStatus === 'failed', retry };
  useEffect(() => subscribeToConnectivity((online) => {
    if (online && autoRetryRef.current.should) autoRetryRef.current.retry();
  }), []);

  const cancel = useCallback(() => {
    Alert.alert('Cancel SOS', 'Are you sure you want to cancel the SOS alert?', [
      { text: 'No', style: 'cancel' },
      {
        text: 'Yes, Cancel',
        style: 'destructive',
        onPress: async () => {
          const id = alertIdRef.current;
          if (id) {
            try {
              await cancelSOSAlert(id);
            } catch (err) {
              // 404/409: the alert is already gone or closed on the server.
              if (err?.status !== 404 && err?.status !== 409) {
                Alert.alert(
                  'Could Not Cancel',
                  'Campus security still sees your SOS as active. Check your connection and try again.',
                );
                return;
              }
            }
          }
          reset();
        },
      },
    ]);
  }, [reset]);

  return {
    isActive, alertId, location, locationSource, holdProgress, gpsSignal, backendStatus, serverStatus, lastError,
    startHold, endHold, fireOnce, retry, cancel, refreshLocation, textContacts,
  };
};

export default useSOS;
