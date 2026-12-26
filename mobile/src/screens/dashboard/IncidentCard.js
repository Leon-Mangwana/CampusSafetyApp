import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useThemedStyles } from '../../context/ThemeContext';
import { SeverityBadge, StatusBadge } from '../../components/Badge';
import PlaceLabel from '../../components/PlaceLabel';
import { openInMaps } from '../../utils/maps';

export const formatType = (type) =>
  type ? type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : 'Other';

const IncidentCard = ({ incident, onStatus, onDelete, onOpen }) => {
  const { styles, colors } = useThemedStyles(createStyles);
  return (
  <View style={styles.card}>
    <TouchableOpacity
      onPress={() => onOpen?.(incident)}
      disabled={!onOpen}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={`${formatType(incident.type)} incident, ${incident.severity} severity, ${incident.status}`}
      accessibilityHint="Opens the full report"
    >
    <View style={styles.headerRow}>
      <Text style={styles.type}>{formatType(incident.type)}</Text>
      <SeverityBadge severity={incident.severity} />
    </View>
    <Text style={styles.desc} numberOfLines={3}>{incident.description}</Text>
    <PlaceLabel latitude={incident.latitude} longitude={incident.longitude} />
    {incident.severitySource === 'type' && (
      <Text style={styles.note}>
        Not written in English — severity was set from the incident type. Read the description.
      </Text>
    )}
    {incident.locationSource === 'manual' && (
      <Text style={styles.note}>Location was chosen on a map by the reporter, not taken from GPS.</Text>
    )}
    <View style={styles.footer}>
      <Text style={styles.time}>{new Date(incident.timestamp).toLocaleString()}</Text>
      <StatusBadge status={incident.status} />
    </View>
    </TouchableOpacity>
    <View style={styles.actionRow}>
      {onOpen && (
        <TouchableOpacity
          style={[styles.actionButton, styles.detailsButton]}
          onPress={() => onOpen(incident)}
          accessibilityRole="button"
        >
          <Text style={[styles.actionText, { color: colors.link }]}>Details</Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity
        style={[styles.actionButton, { backgroundColor: colors.primaryDark }]}
        onPress={() => openInMaps(incident.latitude, incident.longitude, formatType(incident.type))}
        accessibilityRole="button"
      >
        <Text style={styles.actionText}>Map</Text>
      </TouchableOpacity>
      {incident.status === 'pending' && (
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: colors.primary }]}
          onPress={() => onStatus(incident.incidentId, 'active')}
          accessibilityRole="button"
        >
          <Text style={styles.actionText}>Accept</Text>
        </TouchableOpacity>
      )}
      {incident.status !== 'resolved' && (
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: colors.success }]}
          onPress={() => onStatus(incident.incidentId, 'resolved')}
          accessibilityRole="button"
        >
          <Text style={styles.actionText}>Resolve</Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity
        style={[styles.actionButton, { backgroundColor: colors.danger }]}
        onPress={() => onDelete(incident.incidentId)}
        accessibilityRole="button"
      >
        <Text style={styles.actionText}>Delete</Text>
      </TouchableOpacity>
    </View>
  </View>
  );
};

const createStyles = (colors) => StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: 12, padding: 14, marginBottom: 8, elevation: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  type: { fontSize: 15, fontWeight: '600', color: colors.text },
  desc: { fontSize: 13, color: colors.textSecondary, marginTop: 6 },
  note: { fontSize: 12, color: colors.warningText, fontWeight: '600', marginTop: 6 },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  time: { fontSize: 12, color: colors.grey },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', marginTop: 10, gap: 8 },
  detailsButton: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.primary, paddingVertical: 7 },
  actionButton: { borderRadius: 6, paddingVertical: 8, paddingHorizontal: 14 },
  actionText: { color: colors.white, fontWeight: '600', fontSize: 13 },
});

export default React.memo(IncidentCard);
