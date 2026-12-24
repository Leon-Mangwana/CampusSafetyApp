import React, { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSOSContext } from '../context/SOSContext';
import { useOnline } from '../services/connectivity';
import SOSIdleView from './sos/SOSIdleView';
import SOSActiveView from './sos/SOSActiveView';

const SOSScreen = ({ navigation }) => {
  const { user } = useAuth();
  const sos = useSOSContext();
  const online = useOnline();
  const { refreshLocation } = sos;

  // Get a GPS fix ready as soon as the screen opens so the alert can carry it.
  useEffect(() => {
    refreshLocation();
  }, [refreshLocation]);

  const locationLine = sos.location
    ? `${sos.location.latitude.toFixed(4)}, ${sos.location.longitude.toFixed(4)}` +
      (sos.locationSource === 'last_known' ? ' (last known)' : '')
    : (sos.isActive ? 'Location unavailable — security will call you' : 'Detecting...');

  if (sos.isActive) {
    return (
      <SOSActiveView
        user={user}
        onBack={() => navigation.goBack()}
        backendStatus={sos.backendStatus}
        serverStatus={sos.serverStatus}
        locationLine={locationLine}
        onRetry={sos.retry}
        onCancel={sos.cancel}
        onTextContacts={sos.textContacts}
      />
    );
  }

  return (
    <SOSIdleView
      user={user}
      onBack={() => navigation.goBack()}
      offline={!online}
      holdProgress={sos.holdProgress}
      gpsSignal={sos.gpsSignal}
      locationLine={locationLine}
      onPressIn={sos.startHold}
      onPressOut={sos.endHold}
      onLongPress={sos.fireOnce}
    />
  );
};

export default SOSScreen;
