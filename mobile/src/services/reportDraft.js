import AsyncStorage from '@react-native-async-storage/async-storage';

// An unsent incident report is kept on the phone so it is not lost when the
// connection drops or the app is closed before it could be sent. It holds
// only the incident type and the description, per account, and is removed as
// soon as the report is sent or the text is cleared.

const keyFor = (uid) => `reportDraft:${uid}`;

/** The saved draft ({ type, description }) or null. Never throws. */
export const getReportDraft = async (uid) => {
  if (!uid) return null;
  try {
    const raw = await AsyncStorage.getItem(keyFor(uid));
    const draft = raw ? JSON.parse(raw) : null;
    if (!draft || typeof draft.description !== 'string') return null;
    return { type: typeof draft.type === 'string' ? draft.type : '', description: draft.description };
  } catch {
    return null;
  }
};

/** Save the draft, or remove it when there is nothing worth keeping. Never throws. */
export const saveReportDraft = async (uid, { type, description }) => {
  if (!uid) return;
  try {
    if (!description || !description.trim()) {
      await AsyncStorage.removeItem(keyFor(uid));
      return;
    }
    await AsyncStorage.setItem(keyFor(uid), JSON.stringify({ type: type || '', description }));
  } catch {
    // Losing a draft is not worth interrupting the reporter for.
  }
};

/** Remove the draft (report sent, or account deleted). Never throws. */
export const clearReportDraft = async (uid) => {
  if (!uid) return;
  try {
    await AsyncStorage.removeItem(keyFor(uid));
  } catch {
    // best effort
  }
};
