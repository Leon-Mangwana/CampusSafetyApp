import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../constants/theme';
import { useThemedStyles } from '../context/ThemeContext';

/**
 * Coloured title bar for screens pushed on top of the tabs.
 * Pass `onBack` to show a back button; leave it out for top-level screens.
 */
const ScreenHeader = ({ title, onBack, color = COLORS.primary }) => {
  const { styles, colors } = useThemedStyles(createStyles);
  return (
  <View style={[styles.header, { backgroundColor: color }]}>
    {onBack ? (
      <TouchableOpacity
        onPress={onBack}
        style={styles.side}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        accessibilityRole="button"
        accessibilityLabel="Back"
      >
        <Ionicons name="chevron-back" size={22} color={colors.white} />
        <Text style={styles.backText}>Back</Text>
      </TouchableOpacity>
    ) : (
      <View style={styles.side} />
    )}
    <Text style={styles.title} numberOfLines={1} accessibilityRole="header">{title}</Text>
    <View style={styles.side} />
  </View>
  );
};

const createStyles = (colors) => StyleSheet.create({
  header: {
    paddingHorizontal: 12, paddingVertical: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  side: { width: 72, flexDirection: 'row', alignItems: 'center' },
  backText: { color: colors.white, fontSize: 15, fontWeight: '600' },
  title: { flex: 1, textAlign: 'center', color: colors.white, fontSize: 18, fontWeight: '700' },
});

export default ScreenHeader;
