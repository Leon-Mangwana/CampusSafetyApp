import AsyncStorage from '@react-native-async-storage/async-storage';

// Whether this account has been through the introduction on this phone.
// Kept on the device, per account: a new phone shows it again, which is what
// we want because the permission prompts are per phone.

const keyFor = (uid) => `onboardingDone:${uid}`;

/** True when the introduction has been completed (or skipped). Never throws. */
export const hasCompletedOnboarding = async (uid) => {
  if (!uid) return false;
  try {
    return (await AsyncStorage.getItem(keyFor(uid))) === '1';
  } catch {
    // If storage cannot be read, don't trap the user in the introduction.
    return true;
  }
};

/** Record that the introduction is done. Never throws. */
export const markOnboardingComplete = async (uid) => {
  if (!uid) return;
  try {
    await AsyncStorage.setItem(keyFor(uid), '1');
  } catch {
    // It will simply be shown once more next time.
  }
};

/** Forget it, so the introduction is shown again. Never throws. */
export const resetOnboarding = async (uid) => {
  if (!uid) return;
  try {
    await AsyncStorage.removeItem(keyFor(uid));
  } catch {
    // best effort
  }
};
