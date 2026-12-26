import React, { useCallback, useState } from 'react';
import {
  View, Text, FlatList, StyleSheet, SafeAreaView, ActivityIndicator, RefreshControl, TouchableOpacity,
} from 'react-native';
import { COLORS } from '../constants/theme';
import { useThemedStyles } from '../context/ThemeContext';
import ScreenHeader from '../components/ScreenHeader';
import Badge from '../components/Badge';
import { useAuth } from '../context/AuthContext';
import { usePolling } from '../hooks/usePolling';
import { lookupMyReports } from '../services/api';
import { getMyReports } from '../services/myReports';

const REFRESH_INTERVAL_MS = 60000;

// What each server status means to the person who sent the report.
const STATUS_VIEW = {
  pending: { label: 'Received', color: COLORS.warning, hint: 'Waiting for campus security to pick it up.' },
  active: { label: 'Being handled', color: COLORS.primary, hint: 'A security officer has accepted this report.' },
  resolved: { label: 'Resolved', color: COLORS.success, hint: 'Campus security marked this report as resolved.' },
  removed: { label: 'Closed', color: COLORS.grey, hint: 'Campus security closed and removed this report.' },
  unknown: { label: 'Status unavailable', color: COLORS.grey, hint: 'Could not check the status just now.' },
};

const formatType = (type) =>
  type ? type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : 'Incident';

const formatWhen = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString();
};

const MyReportsScreen = ({ navigation }) => {
  const { styles, colors } = useThemedStyles(createStyles);
  const { user } = useAuth();
  const uid = user?.uid;
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const saved = await getMyReports(uid);
    if (saved.length === 0) {
      setReports([]);
      setError('');
      setLoading(false);
      return;
    }
    try {
      const { reports: found = [] } = await lookupMyReports(saved.map((r) => r.incidentId));
      const byId = new Map(found.map((r) => [r.incidentId, r]));
      // Anything the server no longer has was deleted by staff.
      setReports(saved.map((r) => ({ ...r, ...(byId.get(r.incidentId) || { status: 'removed' }) })));
      setError('');
    } catch (err) {
      setReports(saved.map((r) => ({ ...r, status: 'unknown' })));
      setError(err?.message || 'Could not check the status of your reports.');
    } finally {
      setLoading(false);
    }
  }, [uid]);

  usePolling(load, REFRESH_INTERVAL_MS);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const renderItem = ({ item }) => {
    const view = STATUS_VIEW[item.status] || STATUS_VIEW.unknown;
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.type}>{formatType(item.type)}</Text>
          <Badge label={view.label} color={view.color} accessibilityLabel={`Status: ${view.label}`} />
        </View>
        <Text style={styles.when}>Sent {formatWhen(item.timestamp)}</Text>
        <Text style={styles.hint}>{view.hint}</Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title="My Reports" onBack={() => navigation.goBack()} />
      {loading ? (
        <View style={styles.centre}>
          <ActivityIndicator size="large" color={colors.link} />
        </View>
      ) : (
        <FlatList
          data={reports}
          keyExtractor={(item) => item.incidentId}
          renderItem={renderItem}
          contentContainerStyle={styles.content}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[colors.primary]} />}
          ListHeaderComponent={error ? (
            <View style={styles.errorBanner} accessibilityLiveRegion="polite">
              <Text style={styles.errorText}>{error} Pull down to try again.</Text>
            </View>
          ) : null}
          ListEmptyComponent={(
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>No reports yet</Text>
              <Text style={styles.emptyText}>
                Reports you send from this phone will appear here so you can see what happened to them.
              </Text>
              <TouchableOpacity
                style={styles.button}
                onPress={() => navigation.replace('ReportIncident')}
                accessibilityRole="button"
              >
                <Text style={styles.buttonText}>Report an Incident</Text>
              </TouchableOpacity>
            </View>
          )}
          ListFooterComponent={(
            <Text style={styles.footnote}>
              Your reports stay anonymous. This list is kept only on this phone, so it will be empty
              on another phone or after reinstalling the app.
            </Text>
          )}
        />
      )}
    </SafeAreaView>
  );
};

const createStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16, paddingBottom: 40, flexGrow: 1 },
  card: {
    backgroundColor: colors.surface, borderRadius: 12, padding: 14, marginBottom: 10,
    borderWidth: 1, borderColor: colors.border,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  type: { fontSize: 15, fontWeight: '700', color: colors.text, flex: 1, marginRight: 8 },
  when: { fontSize: 12, color: colors.textSecondary, marginTop: 6 },
  hint: { fontSize: 13, color: colors.text, marginTop: 6, lineHeight: 18 },
  errorBanner: {
    backgroundColor: colors.warningBg, borderRadius: 8, padding: 12, marginBottom: 12,
    borderLeftWidth: 4, borderLeftColor: colors.warning,
  },
  errorText: { color: colors.onWarningBg, fontSize: 13 },
  empty: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 16 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  emptyText: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginTop: 8, lineHeight: 20 },
  button: {
    backgroundColor: colors.primary, borderRadius: 8, paddingVertical: 14, paddingHorizontal: 24, marginTop: 20,
  },
  buttonText: { color: colors.white, fontSize: 15, fontWeight: '600' },
  footnote: { fontSize: 12, color: colors.textSecondary, textAlign: 'center', marginTop: 12, lineHeight: 17 },
});

export default MyReportsScreen;
