import React, { useCallback, useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, SafeAreaView, ActivityIndicator, Alert,
} from 'react-native';
import { useThemedStyles } from '../context/ThemeContext';
import ScreenHeader from '../components/ScreenHeader';
import ErrorState from '../components/ErrorState';
import LeafletMap from '../components/LeafletMap';
import PlaceLabel from '../components/PlaceLabel';
import { SeverityBadge, StatusBadge } from '../components/Badge';
import { getIncidentById, updateIncidentStatus, deleteIncident } from '../services/api';
import { usePolling } from '../hooks/usePolling';
import { hasCoords, openInMaps } from '../utils/maps';
import { formatType } from './dashboard/IncidentCard';

const REFRESH_INTERVAL_MS = 15000;

const formatWhen = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString();
};

/** Staff only: everything about one incident, with its history and actions. */
const IncidentDetailScreen = ({ route, navigation }) => {
  const { styles, colors } = useThemedStyles(createStyles);
  const incidentId = route?.params?.incidentId;
  const [incident, setIncident] = useState(route?.params?.initialIncident || null);
  const [error, setError] = useState('');
  const [gone, setGone] = useState(false);
  const [busy, setBusy] = useState(false);
  const mapRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const data = await getIncidentById(incidentId);
      setIncident(data);
      setError('');
    } catch (err) {
      if (err?.status === 404) setGone(true);
      else setError(err?.message || 'Could not load this incident.');
    }
  }, [incidentId]);

  usePolling(load, REFRESH_INTERVAL_MS, { enabled: !gone });

  const handleMapReady = useCallback(() => {
    if (hasCoords(incident)) {
      mapRef.current?.post({ type: 'focus', latitude: incident.latitude, longitude: incident.longitude });
    }
  }, [incident]);

  const setStatus = async (status) => {
    setBusy(true);
    try {
      await updateIncidentStatus(incidentId, status);
      await load();
    } catch (err) {
      Alert.alert('Update Failed', err?.message || 'Could not update the incident status.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Incident',
      'Permanently remove this incident? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            setBusy(true);
            try {
              await deleteIncident(incidentId);
              navigation.goBack();
            } catch (err) {
              setBusy(false);
              Alert.alert('Delete Failed', err?.message || 'Could not delete the incident.');
            }
          },
        },
      ],
    );
  };

  const header = <ScreenHeader title="Incident" color={colors.primaryDark} onBack={() => navigation.goBack()} />;

  if (gone) {
    return (
      <SafeAreaView style={styles.container}>
        {header}
        <View style={styles.centre}>
          <Text style={styles.goneTitle}>This incident no longer exists</Text>
          <Text style={styles.goneText}>It was deleted by a member of staff.</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!incident) {
    return (
      <SafeAreaView style={styles.container}>
        {header}
        <View style={styles.centre}>
          {error
            ? <ErrorState title="Could not load this incident" message={error} onRetry={load} />
            : <ActivityIndicator size="large" color={colors.link} />}
        </View>
      </SafeAreaView>
    );
  }

  const located = hasCoords(incident);
  const history = incident.history || [];

  return (
    <SafeAreaView style={styles.container}>
      {header}
      <ScrollView contentContainerStyle={styles.content}>
        {!!error && <ErrorState compact title="Could not refresh — this may be out of date" message={error} onRetry={load} />}

        <View style={styles.card}>
          <Text style={styles.type}>{formatType(incident.type)}</Text>
          <View style={styles.badgeRow}>
            <SeverityBadge severity={incident.severity} />
            <StatusBadge status={incident.status} />
          </View>
          <Text style={styles.when}>Reported {formatWhen(incident.timestamp)}</Text>
          {incident.severitySource === 'type' && (
            <Text style={styles.note}>
              Not written in English — severity was set from the incident type. Read the description.
            </Text>
          )}
        </View>

        <Text style={styles.sectionTitle}>Description</Text>
        <View style={styles.card}>
          <Text style={styles.description} selectable>{incident.description}</Text>
        </View>

        <Text style={styles.sectionTitle}>Location</Text>
        <View style={styles.card}>
          {located ? (
            <>
              <View style={styles.mapBox}>
                <LeafletMap
                  ref={mapRef}
                  latitude={incident.latitude}
                  longitude={incident.longitude}
                  zoom={18}
                  onReady={handleMapReady}
                />
              </View>
              <PlaceLabel latitude={incident.latitude} longitude={incident.longitude} />
              <Text style={styles.coords} selectable>
                {incident.latitude.toFixed(5)}, {incident.longitude.toFixed(5)}
              </Text>
              {incident.locationSource === 'manual' && (
                <Text style={styles.note}>Chosen on a map by the reporter, not taken from GPS.</Text>
              )}
              <TouchableOpacity
                style={styles.outlineButton}
                onPress={() => openInMaps(incident.latitude, incident.longitude, formatType(incident.type))}
                accessibilityRole="button"
              >
                <Text style={styles.outlineButtonText}>Open in Maps</Text>
              </TouchableOpacity>
            </>
          ) : (
            <Text style={styles.description}>No location was recorded for this incident.</Text>
          )}
        </View>

        <Text style={styles.sectionTitle}>History</Text>
        <View style={styles.card}>
          <Text style={styles.historyLine}>Reported anonymously — {formatWhen(incident.timestamp)}</Text>
          {history.map((h) => (
            <Text key={h.responseId} style={styles.historyLine}>
              {h.action} by {h.officerName} — {formatWhen(h.timestamp)}
            </Text>
          ))}
          {history.length === 0 && <Text style={styles.historyEmpty}>No one has acted on this report yet.</Text>}
        </View>

        <View style={styles.actions}>
          {incident.status === 'pending' && (
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: colors.primary }, busy && styles.disabled]}
              onPress={() => setStatus('active')}
              disabled={busy}
              accessibilityRole="button"
            >
              <Text style={styles.actionText}>Accept</Text>
            </TouchableOpacity>
          )}
          {incident.status !== 'resolved' && (
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: colors.success }, busy && styles.disabled]}
              onPress={() => setStatus('resolved')}
              disabled={busy}
              accessibilityRole="button"
            >
              <Text style={styles.actionText}>Mark Resolved</Text>
            </TouchableOpacity>
          )}
          {incident.status === 'resolved' && (
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: colors.warning }, busy && styles.disabled]}
              onPress={() => setStatus('active')}
              disabled={busy}
              accessibilityRole="button"
            >
              <Text style={styles.actionText}>Reopen</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.danger }, busy && styles.disabled]}
            onPress={handleDelete}
            disabled={busy}
            accessibilityRole="button"
          >
            <Text style={styles.actionText}>Delete</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const createStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  goneTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  goneText: { fontSize: 14, color: colors.textSecondary, marginTop: 6 },
  content: { padding: 12, paddingBottom: 40 },
  card: {
    backgroundColor: colors.surface, borderRadius: 12, padding: 14,
    borderWidth: 1, borderColor: colors.border,
  },
  sectionTitle: {
    fontSize: 13, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase',
    letterSpacing: 0.8, marginTop: 18, marginBottom: 8, marginLeft: 4,
  },
  type: { fontSize: 20, fontWeight: '700', color: colors.text },
  badgeRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  when: { fontSize: 13, color: colors.textSecondary, marginTop: 10 },
  note: { fontSize: 12, color: colors.warningText, fontWeight: '600', marginTop: 8 },
  description: { fontSize: 15, color: colors.text, lineHeight: 22 },
  mapBox: { height: 220, borderRadius: 8, overflow: 'hidden', marginBottom: 10 },
  coords: { fontSize: 12, color: colors.textSecondary, marginTop: 4 },
  outlineButton: {
    borderWidth: 1.5, borderColor: colors.primary, borderRadius: 8,
    paddingVertical: 10, alignItems: 'center', marginTop: 12,
  },
  outlineButtonText: { color: colors.link, fontSize: 14, fontWeight: '600' },
  historyLine: { fontSize: 13, color: colors.text, lineHeight: 20, marginBottom: 4 },
  historyEmpty: { fontSize: 13, color: colors.textSecondary, marginTop: 4 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 20 },
  actionButton: { flexGrow: 1, borderRadius: 8, paddingVertical: 14, paddingHorizontal: 16, alignItems: 'center' },
  actionText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  disabled: { opacity: 0.5 },
});

export default IncidentDetailScreen;
