import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { useAuth } from './AuthContext';
import { getUnreadNotificationCount } from '../services/api';
import { addNotificationReceivedListener } from '../services/push';

const NotificationsContext = createContext({ unread: 0, refreshUnread: async () => {}, setUnread: () => {} });

const POLL_MS = 60000;

/**
 * Tracks how many unread notifications the signed-in user has, for the badge
 * on the Alerts tab. Refreshes once a minute while the app is open, when the
 * app returns to the foreground and the moment a push notification arrives.
 */
export const NotificationsProvider = ({ children }) => {
  const { user, loading } = useAuth();
  // Wait for the session to be restored before calling the API (a request
  // with a stale cached token would be rejected and sign the user out).
  const uid = loading ? null : user?.uid || null;
  const [unread, setUnread] = useState(0);

  const refreshUnread = useCallback(async () => {
    if (!uid) return;
    try {
      const result = await getUnreadNotificationCount();
      if (Number.isFinite(result?.unread)) setUnread(result.unread);
    } catch {
      // Keep the last known count; the next tick will try again.
    }
  }, [uid]);

  useEffect(() => {
    if (!uid) {
      setUnread(0);
      return undefined;
    }

    let timer = null;
    const start = () => {
      if (timer) return;
      refreshUnread();
      timer = setInterval(refreshUnread, POLL_MS);
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };

    if (AppState.currentState === 'active') start();
    const appSub = AppState.addEventListener('change', (state) => (state === 'active' ? start() : stop()));
    const removePushListener = addNotificationReceivedListener(refreshUnread);

    return () => {
      stop();
      appSub.remove();
      removePushListener();
    };
  }, [uid, refreshUnread]);

  const value = useMemo(() => ({ unread, refreshUnread, setUnread }), [unread, refreshUnread]);
  return <NotificationsContext.Provider value={value}>{children}</NotificationsContext.Provider>;
};

export const useNotifications = () => useContext(NotificationsContext);
