import AsyncStorage from '@react-native-async-storage/async-storage';

// Incident reports are anonymous: the server stores no link between a report
// and the person who sent it. So that a student can still see what happened
// to their reports, the app remembers the IDs of the reports sent from this
// phone, per account. The list never leaves the device except as a bare list
// of IDs when asking the server for their status.
//
// Only the ID, type and time are kept — never the description.

export const MAX_SAVED_REPORTS = 50;

const keyFor = (uid) => `myReports:${uid}`;

/** Saved reports for this account, newest first. Never throws. */
export const getMyReports = async (uid) => {
  if (!uid) return [];
  try {
    const raw = await AsyncStorage.getItem(keyFor(uid));
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((r) => r && typeof r.incidentId === 'string') : [];
  } catch {
    return [];
  }
};

/** Remember a report that was just submitted. Never throws. */
export const addMyReport = async (uid, { incidentId, type, timestamp }) => {
  if (!uid || !incidentId) return;
  try {
    const existing = (await getMyReports(uid)).filter((r) => r.incidentId !== incidentId);
    const next = [{ incidentId, type, timestamp }, ...existing].slice(0, MAX_SAVED_REPORTS);
    await AsyncStorage.setItem(keyFor(uid), JSON.stringify(next));
  } catch {
    // Losing the local list only costs the status view, never the report.
  }
};

/** Forget the saved list (used when the account is deleted). Never throws. */
export const clearMyReports = async (uid) => {
  if (!uid) return;
  try {
    await AsyncStorage.removeItem(keyFor(uid));
  } catch {
    // best effort
  }
};
