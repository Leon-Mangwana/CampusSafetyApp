import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useThemedStyles } from '../../context/ThemeContext';

export const SEGMENTS = [
  { key: 'sos', label: 'SOS' },
  { key: 'incidents', label: 'Incidents' },
  { key: 'history', label: 'History' },
];

const StatCard = ({ value, label, color }) => {
  const { styles } = useThemedStyles(createStyles);
  return (
  <View style={[styles.statCard, { borderTopColor: color }]} accessibilityLabel={`${label}: ${value}`}>
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
  </View>
  );
};

/**
 * Pinned header: stat cards plus the segment switcher. Only the list below
 * scrolls, so the officer never loses the counts or the controls.
 */
const StatsHeader = ({ stats, activeSosCount, counts, segment, onSelect }) => {
  const { styles, colors } = useThemedStyles(createStyles);
  return (
  <View style={styles.pinnedHeader}>
    <View style={styles.statsRow}>
      <StatCard value={stats.total ?? '–'} label="Total" color={colors.link} />
      <StatCard value={stats.pending ?? '–'} label="Pending" color={colors.warning} />
      <StatCard value={activeSosCount} label="Active SOS" color={colors.danger} />
      <StatCard value={stats.resolved ?? '–'} label="Resolved" color={colors.success} />
    </View>

    <View style={styles.segmentBar} accessibilityRole="tablist">
      {SEGMENTS.map(({ key, label }) => {
        const count = counts[key] || 0;
        const selected = segment === key;
        const urgent = key === 'sos' && count > 0;
        return (
          <TouchableOpacity
            key={key}
            style={[styles.segment, selected && styles.segmentSelected]}
            onPress={() => onSelect(key)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={`${label}${count ? `, ${count}` : ''}`}
          >
            <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>{label}</Text>
            {count > 0 && (
              <View style={[styles.segmentCount, urgent && styles.segmentCountUrgent]}>
                <Text style={styles.segmentCountText}>{count}</Text>
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  </View>
  );
};

const createStyles = (colors) => StyleSheet.create({
  pinnedHeader: {
    paddingHorizontal: 12, paddingTop: 12, paddingBottom: 10,
    backgroundColor: colors.background,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  statCard: {
    flex: 1, backgroundColor: colors.surface, borderRadius: 10,
    padding: 12, marginHorizontal: 3, alignItems: 'center',
    borderTopWidth: 3, elevation: 2,
  },
  statValue: { fontSize: 22, fontWeight: '700', color: colors.text },
  statLabel: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  segmentBar: { flexDirection: 'row', backgroundColor: colors.border, borderRadius: 8, padding: 3 },
  segment: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: 8, borderRadius: 6, gap: 6,
  },
  segmentSelected: { backgroundColor: colors.surface, elevation: 2 },
  segmentText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  segmentTextSelected: { color: colors.link },
  segmentCount: {
    minWidth: 18, paddingHorizontal: 5, paddingVertical: 1, borderRadius: 9,
    backgroundColor: colors.grey, alignItems: 'center',
  },
  segmentCountUrgent: { backgroundColor: colors.danger },
  segmentCountText: { fontSize: 11, fontWeight: '700', color: colors.white },
});

export default StatsHeader;
