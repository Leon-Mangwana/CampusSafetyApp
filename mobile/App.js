import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import './src/utils/alertPolyfill';
import { AuthProvider } from './src/context/AuthContext';
import { OnboardingProvider } from './src/context/OnboardingContext';
import { DevicePrefsProvider } from './src/context/DevicePrefsContext';
import { SOSProvider } from './src/context/SOSContext';
import { NotificationsProvider } from './src/context/NotificationsContext';
import AppNavigator from './src/navigation/AppNavigator';
import { navigationRef, flushPendingNavigation } from './src/navigation/navigationRef';
import ErrorBoundary from './src/components/ErrorBoundary';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <OnboardingProvider>
        <DevicePrefsProvider>
          <SOSProvider>
            <NotificationsProvider>
              {/* A tapped push notification may be waiting for its screen to exist. */}
              <NavigationContainer
                ref={navigationRef}
                onReady={flushPendingNavigation}
                onStateChange={flushPendingNavigation}
              >
                <StatusBar style="light" />
                <AppNavigator />
              </NavigationContainer>
            </NotificationsProvider>
          </SOSProvider>
        </DevicePrefsProvider>
        </OnboardingProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
