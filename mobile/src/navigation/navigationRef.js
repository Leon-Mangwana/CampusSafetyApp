import { createNavigationContainerRef } from '@react-navigation/native';

// Lets non-screen code (push notification taps) navigate.
export const navigationRef = createNavigationContainerRef();

// A tap on a push notification can arrive before the navigator can act on
// it: on a cold start the container is not ready yet, and until the saved
// session has been restored only the sign-in screens exist. The request is
// kept here and retried each time the navigator changes.
let pending = null;

const canNavigateTo = (name) =>
  navigationRef.isReady() && (navigationRef.getRootState()?.routeNames || []).includes(name);

/** Run the held navigation if its screen now exists. Safe to call any time. */
export const flushPendingNavigation = () => {
  if (!pending || !canNavigateTo(pending.name)) return false;
  const { name, params } = pending;
  pending = null;
  navigationRef.navigate(name, params);
  return true;
};

/** Forget a held navigation (the user signed out before it could run). */
export const clearPendingNavigation = () => {
  pending = null;
};

/**
 * Navigate now if possible, otherwise as soon as the screen exists.
 * Returns true when the navigation happened immediately.
 */
export const navigateWhenReady = (name, params) => {
  pending = { name, params };
  return flushPendingNavigation();
};
