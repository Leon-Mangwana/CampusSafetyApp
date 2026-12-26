import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LIGHT_COLORS, DARK_COLORS } from '../constants/theme';

// The appearance setting: 'light', 'dark' or 'system' (follow the phone).
// Stored on the device; it is a property of the phone, not of the account.

export const THEME_PREFERENCES = ['system', 'light', 'dark'];

// What a phone uses until its owner chooses. Light, because that is how the
// app has always looked; change to 'system' to follow the phone by default.
export const DEFAULT_THEME_PREFERENCE = 'light';

const STORAGE_KEY = 'themePreference';

const PALETTES = { light: LIGHT_COLORS, dark: DARK_COLORS };

const ThemeContext = createContext({
  colors: LIGHT_COLORS,
  scheme: 'light',
  preference: DEFAULT_THEME_PREFERENCE,
  setPreference: async () => {},
});

/** 'light' or 'dark' for a preference and the phone's own setting. */
export const resolveScheme = (preference, systemScheme) => {
  if (preference === 'dark') return 'dark';
  if (preference === 'system') return systemScheme === 'dark' ? 'dark' : 'light';
  return 'light';
};

/**
 * `initialPreference` sets the starting choice before the saved one has been
 * read; tests use it to render a theme directly.
 */
export const ThemeProvider = ({ children, initialPreference = DEFAULT_THEME_PREFERENCE }) => {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState(initialPreference);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (!cancelled && THEME_PREFERENCES.includes(stored)) setPreferenceState(stored);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  const setPreference = useCallback(async (next) => {
    if (!THEME_PREFERENCES.includes(next)) return;
    setPreferenceState(next);
    try {
      await AsyncStorage.setItem(STORAGE_KEY, next);
    } catch {
      // The choice still applies until the app is closed.
    }
  }, []);

  const scheme = resolveScheme(preference, systemScheme);
  const value = useMemo(
    () => ({ colors: PALETTES[scheme], scheme, preference, setPreference }),
    [scheme, preference, setPreference],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

/** { colors, scheme, preference, setPreference } */
export const useTheme = () => useContext(ThemeContext);

// createStyles function -> { light: styles, dark: styles }. Each style sheet
// is built once per theme and shared by every component that uses it.
const styleCache = new WeakMap();

/**
 * Styles for the current theme.
 *
 *   const createStyles = (colors) => StyleSheet.create({ ... });
 *   const { styles, colors } = useThemedStyles(createStyles);
 *
 * `createStyles` must be defined once at module level, not inside a
 * component, or the cache cannot recognise it.
 */
export const useThemedStyles = (createStyles) => {
  const { colors, scheme } = useTheme();
  let entry = styleCache.get(createStyles);
  if (!entry) {
    entry = {};
    styleCache.set(createStyles, entry);
  }
  if (!entry[scheme]) entry[scheme] = createStyles(colors);
  return { styles: entry[scheme], colors };
};
