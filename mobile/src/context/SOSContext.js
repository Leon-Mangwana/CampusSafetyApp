import React, { createContext, useContext } from 'react';
import { useAuth } from './AuthContext';
import { useSOS } from '../screens/sos/useSOS';

const SOSContext = createContext(null);

/**
 * Holds the SOS state for the whole app. Keeping it above the navigator means
 * an active alert keeps sending location and stays visible on Home when the
 * student leaves the SOS screen, instead of being silently dropped.
 */
export const SOSProvider = ({ children }) => {
  const { user, loading } = useAuth();
  // Wait until the session has been restored: asking the server for an open
  // alert with a stale cached token would be rejected and sign the user out.
  const sos = useSOS(loading ? null : user);
  return <SOSContext.Provider value={sos}>{children}</SOSContext.Provider>;
};

export const useSOSContext = () => {
  const context = useContext(SOSContext);
  if (!context) {
    throw new Error('useSOSContext must be used within an SOSProvider');
  }
  return context;
};
