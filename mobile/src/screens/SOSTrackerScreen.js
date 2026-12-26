import React, { useCallback, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, SafeAreaView, Alert } from 'react-native';
import { DEFAULT_CAMPUS, LIGHT_COLORS } from '../constants/theme';
import { useThemedStyles } from '../context/ThemeContext';
import { getSOSAlerts, resolveSOSAlert } from '../services/api';
import { dial } from '../utils/dial';
import { hasCoords, openInMaps } from '../utils/maps';
import LeafletMap from '../components/LeafletMap';
import ScreenHeader from '../components/ScreenHeader';
import { usePolling } from '../hooks/usePolling';
import { useNow, formatRelativeTime } from '../hooks/useRelativeTime';

const POLL_INTERVAL_MS = 3000;

const SOSTrackerScreen = ({ route, navigation }) => {
  const { styles, colors } = useThemedStyles(createStyles);
  const alertId = route?.params?.alertId;
  const initial = route?.params?.initialAlert || null;
  const [alert, setAlert] = useState(initial);
  const [fetchError, setFetchError] = useState('');
  const [lastFetchedAt, setLastFetchedAt] = useState(null);
  const mapRef = useRef(null);
  const now = useNow(1000);

  const pushPosition = useCallback((a) => {
    if (!hasCoords(a)) return;
    mapRef.current?.post({ type: 'sos', latitude: a.latitude, longitude: a.longitude, accuracy: a.accuracy });
  }, []);

  const fetchLatest = useCallback(async () => {
    try {
      // Fetch all alerts so a just-resolved alert is still found and the
      // officer sees its final status instead of a stale "LIVE" label.
      const { alerts = [] } = await getSOSAlerts();
      const match = alerts.find((a) => a.alertId === alertId);
      if (match) {
        setAlert(match);
        setLastFetchedAt(Date.now());
        pushPosition(match);
      }
      setFetchError('');
    } catch (err) {
      setFetchError(err?.message || 'Could not refresh');
    }
  }, [alertId, pushPosition]);

  usePolling(fetchLatest, POLL_INTERVAL_MS);

  const handleMapReady = useCallback(() => {
    if (alert) pushPosition(alert);
  }, [alert, pushPosition]);

  const handleRespond = async () => {
    try {
      await resolveSOSAlert(alertId, 'responded');
      Alert.alert('Marked Responded', 'The SOS alert has been marked as responded.');
      navigation.goBack();
    } catch (err) {
      Alert.alert('Error', err?.message || 'Could not update the alert. Please try again.');
    }
  };

  const located = hasCoords(alert);
  const isLive = alert?.status === 'active';
  const relTime = formatRelativeTime(alert?.lastUpdated || alert?.timestamp || lastFetchedAt, now);

  let locationText = 'Awaiting first GPS fix...';
  if (alert && !located) locationText = 'Location unavailable — phone the student';
  else if (located) {
    locationText = `${alert.latitude.toFixed(5)}, ${alert.longitude.toFixed(5)}`;
    if (alert.locationStatus === 'last_known') locationText += ' (last known position)';
    if (Number.isFinite(alert.accuracy)) locationText += ` ±${alert.accuracy}m`;
  }

  const centre = hasCoords(initial) ? initial : DEFAULT_CAMPUS;

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title="Live SOS Tracker" color={colors.danger} onBack={() => navigation.goBack()} />

      <View style={[styles.infoBar, !isLive && styles.infoBarResolved]} accessibilityLiveRegion="polite">
        <View style={styles.liveRow}>
          <View style={[styles.liveDot, !isLive && { backgroundColor: colors.grey }]} />
          <Text style={[styles.liveText, !isLive && { color: colors.grey }]}>
            {isLive ? 'LIVE' : (alert?.status || 'UNKNOWN').toUpperCase()}
          </Text>
          <Text style={styles.relTime}>Updated {relTime}</Text>
        </View>
        <Text style={styles.userName}>{alert?.userName || 'Unknown'}</Text>
        {!!alert?.userPhone && <Text style={styles.phone}>{alert.userPhone}</Text>}
        <Text style={[styles.coords, alert && !located && styles.coordsWarning]}>{locationText}</Text>
        {!!fetchError && <Text style={styles.fetchError}>⚠ {fetchError}</Text>}
      </View>

      <View style={styles.mapContainer}>
        <LeafletMap
          ref={mapRef}
          latitude={centre.latitude}
          longitude={centre.longitude}
          zoom={17}
          onReady={handleMapReady}
        />
        {alert && !located && (
          <View style={styles.noLocationOverlay} pointerEvents="none">
            <Text style={styles.noLocationText}>No GPS fix from the student's phone yet</Text>
          </View>
        )}
      </View>

      <View style={styles.actions}>
        {!!alert?.userPhone && (
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.danger }]}
            onPress={() => dial(alert.userPhone, alert.userName || 'the student')}
            accessibilityRole="button"
          >
            <Text style={styles.actionText}>Call Student</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: located ? colors.primary : colors.grey }]}
          onPress={() => openInMaps(alert?.latitude, alert?.longitude, `SOS ${alert?.userName || ''}`)}
          disabled={!located}
          accessibilityRole="button"
          accessibilityState={{ disabled: !located }}
        >
          <Text style={styles.actionText}>Open in Maps</Text>
        </TouchableOpacity>
        {isLive && (
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: colors.success }]} onPress={handleRespond} accessibilityRole="button">
            <Text style={styles.actionText}>Mark Responded</Text>
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
};

const createStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  infoBar: {
    padding: 14,
    backgroundColor: colors.dangerBg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoBarResolved: { backgroundColor: colors.greyLight },
  liveRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  liveDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.danger, marginRight: 6 },
  liveText: { color: colors.dangerText, fontWeight: '800', fontSize: 13, letterSpacing: 1 },
  relTime: { marginLeft: 'auto', color: colors.textSecondary, fontSize: 12 },
  userName: { fontSize: 15, fontWeight: '700', color: colors.text },
  phone: { fontSize: 13, color: colors.text, marginTop: 2 },
  coords: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  coordsWarning: { color: colors.warningText, fontWeight: '600' },
  fetchError: { fontSize: 11, color: colors.warningText, marginTop: 4 },
  mapContainer: { flex: 1, position: 'relative' },
  noLocationOverlay: {
    position: 'absolute', top: 12, left: 12, right: 12,
    backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 8, padding: 10,
    borderLeftWidth: 4, borderLeftColor: colors.warning,
  },
  // Sits on a white label over the map, which is light in both themes.
  noLocationText: { color: LIGHT_COLORS.text, fontSize: 13, fontWeight: '600', textAlign: 'center' },
  actions: { flexDirection: 'row', padding: 10, gap: 8, borderTopWidth: 1, borderTopColor: colors.border },
  actionBtn: { flex: 1, padding: 14, borderRadius: 8, alignItems: 'center' },
  actionText: { color: colors.white, fontWeight: '700', fontSize: 14 },
});

export default SOSTrackerScreen;
