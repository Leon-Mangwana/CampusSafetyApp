import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, SafeAreaView, ScrollView,
} from 'react-native';
import * as Location from 'expo-location';
import { DEFAULT_CAMPUS, LIGHT_COLORS } from '../constants/theme';
import { useThemedStyles } from '../context/ThemeContext';
import { getHeatmapData } from '../services/api';
import LeafletMap from '../components/LeafletMap';
import ErrorState from '../components/ErrorState';
import { usePolling } from '../hooks/usePolling';
import { useAuth } from '../context/AuthContext';
import {
  DEFAULT_FILTERS, PERIOD_OPTIONS, SEVERITY_OPTIONS, TYPE_OPTIONS,
  hasActiveFilters, describeFilters, summariseResult, toQuery,
} from '../utils/heatmapFilters';

/** A horizontally scrolling row of single-choice chips. */
const ChipRow = ({ label, options, value, onChange }) => {
  const { styles } = useThemedStyles(createStyles);
  return (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={styles.chipRow}
    accessibilityRole="radiogroup"
    accessibilityLabel={label}
  >
    {options.map((option) => {
      const selected = option.value === value;
      return (
        <TouchableOpacity
          key={String(option.value)}
          style={[styles.filterChip, selected && styles.filterChipActive]}
          onPress={() => onChange(option.value)}
          accessibilityRole="radio"
          accessibilityState={{ selected }}
          accessibilityLabel={option.label}
        >
          <Text style={[styles.filterChipText, selected && styles.filterChipTextActive]}>{option.label}</Text>
        </TouchableOpacity>
      );
    })}
  </ScrollView>
  );
};

// Aggregated server data changes slowly; 30 s keeps the view fresh without
// hammering the API from every open tab. Polling pauses when the tab is not
// focused or the app is in the background (see usePolling).
const REFRESH_INTERVAL_MS = 30000;

// Midlands State University Main Campus (Senga, Gweru) building labels.
// Labels only — they carry no risk weighting. Heat comes from real reports.
const MSU_LANDMARKS = [
  { name: 'Library',        latitude: -19.5168, longitude: 29.8322 },
  { name: 'Student Hall',   latitude: -19.5172, longitude: 29.8333 },
  { name: 'Student Centre', latitude: -19.5179, longitude: 29.8340 },
  { name: 'Dining Hall',    latitude: -19.5188, longitude: 29.8328 },
  { name: 'Gymnasium',      latitude: -19.5188, longitude: 29.8344 },
];

const HeatmapScreen = ({ route, navigation }) => {
  const { styles, colors } = useThemedStyles(createStyles);
  const { user } = useAuth();
  // Staff see every report as its own point; students see aggregated areas.
  const staff = user?.role === 'security' || user?.role === 'admin';
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const setFilter = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }));
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState('');
  const [pointCount, setPointCount] = useState(null);
  const [fetchError, setFetchError] = useState('');
  const [locationError, setLocationError] = useState('');
  const mapRef = useRef(null);
  const queryRef = useRef(null);
  queryRef.current = toQuery(filters, { staff });

  const fetchData = useCallback(async ({ silent = true } = {}) => {
    if (!silent) setLoading(true);
    try {
      const result = await getHeatmapData(queryRef.current);
      const points = result.dataPoints || [];
      mapRef.current?.post({ type: 'points', points });
      setPointCount(points.length);
      setLastUpdated(new Date().toLocaleTimeString());
      setFetchError('');
    } catch (error) {
      // Keep whatever is on the map; tell the user it may be stale.
      setFetchError(error?.message || 'Could not refresh the heatmap.');
    } finally {
      setLoading(false);
    }
  }, []);

  const { refresh } = usePolling(fetchData, REFRESH_INTERVAL_MS);

  // Refetch immediately when a filter changes.
  useEffect(() => {
    fetchData({ silent: false });
  }, [filters, staff, fetchData]);

  // Hotspot focus from the Safety Stats screen. Cleared from route params so
  // navigating back and forth doesn't re-focus stale coords.
  const params = route?.params;
  useEffect(() => {
    const { focusLat, focusLng, focusCount } = params || {};
    if (focusLat == null || focusLng == null) return;
    mapRef.current?.post({ type: 'focus', latitude: focusLat, longitude: focusLng, count: focusCount });
    navigation?.setParams?.({ focusLat: undefined, focusLng: undefined, focusCount: undefined });
  }, [params, navigation]);

  const getUserLocation = useCallback(async ({ pan = false } = {}) => {
    setLocationError('');
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setLocationError('Location permission denied — tap “Locate Me” after granting it in Settings.');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      mapRef.current?.post({
        type: 'userLocation',
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        pan,
      });
    } catch {
      setLocationError('Unable to get location — check GPS is on, then tap “Locate Me”.');
    }
  }, []);

  useEffect(() => {
    getUserLocation();
  }, [getUserLocation]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Campus Heatmap</Text>
      </View>

      <View style={styles.mapContainer}>
        <LeafletMap
          ref={mapRef}
          latitude={DEFAULT_CAMPUS.latitude}
          longitude={DEFAULT_CAMPUS.longitude}
          zoom={17}
          landmarks={MSU_LANDMARKS}
        />

        {loading && (
          <View style={styles.loadingOverlay} pointerEvents="none">
            <ActivityIndicator size="large" color={colors.link} />
          </View>
        )}

        {!!fetchError && (
          <View style={styles.bannerWrap} pointerEvents="box-none">
            <ErrorState
              compact
              title="Heatmap may be out of date"
              message={fetchError}
              onRetry={() => fetchData({ silent: false })}
            />
          </View>
        )}

        {!fetchError && !!locationError && (
          <View style={styles.locationBanner}>
            <Text style={styles.locationBannerText}>{locationError}</Text>
          </View>
        )}

        {!loading && !fetchError && pointCount === 0 && (
          <View style={styles.emptyBanner} pointerEvents="none">
            <Text style={styles.emptyBannerText}>
              {staff ? 'No reports' : 'No hotspots'} for: {describeFilters(filters)}.
            </Text>
          </View>
        )}

        <TouchableOpacity
          style={styles.locateButton}
          onPress={() => getUserLocation({ pan: true })}
          accessibilityRole="button"
          accessibilityLabel="Locate me on the map"
        >
          <Text style={styles.locateButtonText}>Locate Me</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.legendRow} accessibilityLabel="Legend: red high risk, orange medium risk, green low risk">
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.severityHigh }]} />
          <Text style={styles.legendText}>High</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.severityMedium }]} />
          <Text style={styles.legendText}>Medium</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: colors.severityLow }]} />
          <Text style={styles.legendText}>Low</Text>
        </View>
      </View>

      <View style={styles.filters}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryText} accessibilityLiveRegion="polite">
            {summariseResult({ count: loading ? null : pointCount, staff, filters })}
          </Text>
          {hasActiveFilters(filters) && (
            <TouchableOpacity
              onPress={() => setFilters(DEFAULT_FILTERS)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityRole="button"
              accessibilityLabel="Reset filters"
            >
              <Text style={styles.resetText}>Reset</Text>
            </TouchableOpacity>
          )}
        </View>
        <ChipRow label="Period" options={PERIOD_OPTIONS} value={filters.days} onChange={(v) => setFilter('days', v)} />
        <ChipRow label="Incident type" options={TYPE_OPTIONS} value={filters.type} onChange={(v) => setFilter('type', v)} />
        <ChipRow label="Severity" options={SEVERITY_OPTIONS} value={filters.severity} onChange={(v) => setFilter('severity', v)} />
      </View>

      <TouchableOpacity onPress={refresh} accessibilityRole="button" accessibilityLabel="Refresh heatmap now">
        <Text style={[styles.lastUpdated, fetchError && { color: colors.warningText }]}>
          {lastUpdated ? `Updated ${lastUpdated}` : 'Loading…'} · tap to refresh
        </Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
};

const createStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  header: { backgroundColor: colors.primary, padding: 16, alignItems: 'center' },
  headerTitle: { color: colors.white, fontSize: 18, fontWeight: '700' },
  mapContainer: { flex: 1, position: 'relative' },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bannerWrap: { position: 'absolute', top: 4, left: 8, right: 8 },
  locationBanner: {
    position: 'absolute',
    top: 8,
    left: 8,
    right: 8,
    backgroundColor: 'rgba(211,47,47,0.9)',
    borderRadius: 8,
    padding: 10,
  },
  locationBannerText: { color: colors.white, fontSize: 12, textAlign: 'center', fontWeight: '500' },
  emptyBanner: {
    position: 'absolute', bottom: 12, left: 12, right: 110,
    backgroundColor: 'rgba(255,255,255,0.92)', borderRadius: 8, padding: 10,
    borderLeftWidth: 4, borderLeftColor: colors.success,
  },
  // Sits on a white label over the map, which is light in both themes.
  emptyBannerText: { color: LIGHT_COLORS.text, fontSize: 12, fontWeight: '600' },
  locateButton: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    backgroundColor: colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 24,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  locateButtonText: { color: colors.white, fontSize: 13, fontWeight: '700' },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', marginHorizontal: 12 },
  legendDot: { width: 12, height: 12, borderRadius: 6, marginRight: 4 },
  legendText: { fontSize: 12, color: colors.textSecondary },
  filters: { paddingTop: 8, borderTopWidth: 1, borderTopColor: colors.border },
  summaryRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, marginBottom: 4,
  },
  summaryText: { flex: 1, fontSize: 12, fontWeight: '600', color: colors.text, marginRight: 12 },
  resetText: { fontSize: 13, fontWeight: '700', color: colors.link },
  chipRow: { paddingHorizontal: 16, paddingVertical: 4 },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    marginRight: 6,
  },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterChipText: { fontSize: 12, color: colors.text },
  filterChipTextActive: { color: colors.white },
  lastUpdated: {
    fontSize: 11,
    color: colors.successText,
    textAlign: 'center',
    paddingTop: 4,
    paddingBottom: 8,
  },
});

export default HeatmapScreen;
