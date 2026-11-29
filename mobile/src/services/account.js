import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  sendEmailVerification,
} from 'firebase/auth';
import { auth } from './firebase';
import { deleteAccount as deleteAccountRequest } from './api';

const requireUser = () => {
  const user = auth.currentUser;
  if (!user) {
    throw Object.assign(new Error('Please sign in again to continue.'), { code: 'auth/requires-recent-login' });
  }
  return user;
};

/** Confirm the signed-in user's password. Throws a Firebase auth error if wrong. */
export const reauthenticate = async (password) => {
  const user = requireUser();
  const credential = EmailAuthProvider.credential(user.email, password);
  await reauthenticateWithCredential(user, credential);
  return user;
};

export const changePassword = async (currentPassword, newPassword) => {
  const user = await reauthenticate(currentPassword);
  await updatePassword(user, newPassword);
};

export const sendVerificationEmail = async () => {
  await sendEmailVerification(requireUser());
};

/**
 * Ask Firebase whether the email has been verified since the app last
 * checked (the user taps the link in another app). Returns null when offline
 * or signed out so callers can leave the previous state on screen.
 */
export const checkEmailVerified = async () => {
  const user = auth.currentUser;
  if (!user) return null;
  try {
    await user.reload();
  } catch {
    return null;
  }
  return !!auth.currentUser?.emailVerified;
};

/**
 * Delete the account on the server. The server only accepts a token from a
 * sign-in in the last few minutes, so the password is confirmed first and the
 * token refreshed to carry the new sign-in time.
 */
export const deleteMyAccount = async (password) => {
  const user = await reauthenticate(password);
  await user.getIdToken(true);
  await deleteAccountRequest();
};
