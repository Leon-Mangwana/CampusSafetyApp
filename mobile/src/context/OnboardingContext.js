import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { hasCompletedOnboarding, markOnboardingComplete, resetOnboarding } from '../services/onboarding';

// status: 'loading' (not known yet) | 'needed' | 'done'
const OnboardingContext = createContext({ status: 'done', complete: async () => {}, restart: async () => {} });

/**
 * Decides whether the signed-in account still has to see the introduction on
 * this phone. Sits above DevicePrefsProvider so that the notification
 * permission prompt can wait until the introduction has explained it.
 */
export const OnboardingProvider = ({ children }) => {
  const { user } = useAuth();
  const uid = user?.uid || null;
  const [state, setState] = useState({ uid: null, status: 'loading' });

  useEffect(() => {
    if (!uid) {
      setState({ uid: null, status: 'loading' });
      return undefined;
    }
    let cancelled = false;
    hasCompletedOnboarding(uid).then((done) => {
      if (!cancelled) setState({ uid, status: done ? 'done' : 'needed' });
    });
    return () => { cancelled = true; };
  }, [uid]);

  const complete = useCallback(async () => {
    setState({ uid, status: 'done' });
    await markOnboardingComplete(uid);
  }, [uid]);

  const restart = useCallback(async () => {
    await resetOnboarding(uid);
    setState({ uid, status: 'needed' });
  }, [uid]);

  // A status loaded for a previous account never applies to the next one.
  const status = state.uid === uid ? state.status : 'loading';
  const value = useMemo(() => ({ status, complete, restart }), [status, complete, restart]);
  return <OnboardingContext.Provider value={value}>{children}</OnboardingContext.Provider>;
};

export const useOnboarding = () => useContext(OnboardingContext);
