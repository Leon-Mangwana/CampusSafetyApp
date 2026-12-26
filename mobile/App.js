import React from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import './src/utils/alertPolyfill';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import { AuthProvider } from './src/context/AuthContext';
import { OnboardingProvider } from './src/context/OnboardingContext';
import { DevicePrefsProvider } from './src/context/DevicePrefsContext';
import { SOSProvider } from './src/context/SOSContext';
import { NotificationsProvider } from './src/context/NotificationsContext';
import AppNavigator from './src/navigation/AppNavigator';
import { navigationRef, flushPendingNavigation } from './src/navigation/navigationRef';
import ErrorBoundary from './src/components/ErrorBoundary';

// The navigator paints its own background between screens; give it the
// theme's colours so a dark screen never flashes white while changing.
function ThemedNavigation({ children }) {
  const { colors, scheme } = useTheme();
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.link,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
    },
  };
  return (
    <NavigationContainer
      ref={navigationRef}
      theme={theme}
      // A tapped push notification may be waiting for its screen to exist.
      onReady={flushPendingNavigation}
      onStateChange={flushPendingNavigation}
    >
      {children}
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
      <AuthProvider>
        <OnboardingProvider>
        <DevicePrefsProvider>
          <SOSProvider>
            <NotificationsProvider>
              <ThemedNavigation>
                {/* Every screen has a coloured header, so light icons suit both themes. */}
                <StatusBar style="light" />
                <AppNavigator />
              </ThemedNavigation>
            </NotificationsProvider>
          </SOSProvider>
        </DevicePrefsProvider>
        </OnboardingProvider>
      </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
