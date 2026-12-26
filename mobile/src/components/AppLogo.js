import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemedStyles } from '../context/ThemeContext';
import { APP_NAME } from '../constants/branding';

/**
 * The app mark: a shield with a tick, matching the launcher icon
 * (mobile/assets/icon.png), with the app name underneath.
 *
 * `variant="onBrand"` is for blue backgrounds (white tile, blue shield);
 * the default is for light backgrounds (blue tile, white shield).
 */
const AppLogo = ({ size = 72, showName = true, variant = 'default', tileColor, style }) => {
  const { styles, colors } = useThemedStyles(createStyles);
  const onBrand = variant === 'onBrand';
  const tile = tileColor || (onBrand ? colors.white : colors.primary);
  const glyph = onBrand ? colors.primary : colors.white;
  return (
    <View style={[styles.wrap, style]} accessible accessibilityRole="image" accessibilityLabel={APP_NAME}>
      <View
        style={[styles.tile, { width: size, height: size, borderRadius: size * 0.24, backgroundColor: tile }]}
      >
        <Ionicons name="shield-checkmark" size={size * 0.6} color={glyph} />
      </View>
      {showName && (
        <Text style={[styles.name, { color: onBrand ? colors.white : colors.text }]}>{APP_NAME}</Text>
      )}
    </View>
  );
};

const createStyles = () => StyleSheet.create({
  wrap: { alignItems: 'center' },
  tile: {
    alignItems: 'center', justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4,
  },
  name: { fontSize: 20, fontWeight: '700', marginTop: 12, letterSpacing: 0.2 },
});

export default AppLogo;
