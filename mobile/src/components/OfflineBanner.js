import React, { useState } from 'react';
import { Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useThemedStyles } from '../context/ThemeContext';
import { useOnline, checkConnection } from '../services/connectivity';

// Roughly the height of a screen header, so the pill sits just under it.
const HEADER_HEIGHT = 56;

/**
 * Floating "No connection" pill shown on every screen while the server is
 * unreachable. It floats over the content instead of pushing it down, so
 * nothing jumps when the connection drops in the middle of an emergency.
 * Tapping it checks again straight away.
 */
const OfflineBanner = () => {
  const { styles, colors } = useThemedStyles(createStyles);
  const online = useOnline();
  const insets = useSafeAreaInsets();
  const [checking, setChecking] = useState(false);

  if (online) return null;

  const retry = async () => {
    setChecking(true);
    await checkConnection();
    setChecking(false);
  };

  return (
    <TouchableOpacity
      style={[styles.pill, { top: insets.top + HEADER_HEIGHT + 8 }]}
      onPress={retry}
      disabled={checking}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel="No connection. Tap to try again."
      accessibilityLiveRegion="assertive"
    >
      {checking
        ? <ActivityIndicator size="small" color={colors.white} />
        : <Ionicons name="cloud-offline" size={16} color={colors.white} />}
      <Text style={styles.text}>{checking ? 'Checking…' : 'No connection · Tap to retry'}</Text>
    </TouchableOpacity>
  );
};

const createStyles = (colors) => StyleSheet.create({
  pill: {
    position: 'absolute', alignSelf: 'center', zIndex: 10,
    flexDirection: 'row', alignItems: 'center', gap: 8,
    backgroundColor: colors.greyDark, borderRadius: 20,
    paddingVertical: 8, paddingHorizontal: 16,
    elevation: 6,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4,
  },
  text: { color: colors.white, fontSize: 13, fontWeight: '600' },
});

export default OfflineBanner;
