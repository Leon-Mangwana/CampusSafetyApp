import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView,
  SafeAreaView, ActivityIndicator, Alert, Linking, RefreshControl,
} from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { useThemedStyles } from '../context/ThemeContext';
import { getMonthlyReport } from '../services/api';
import { usePolling } from '../hooks/usePolling';
import ErrorState from '../components/ErrorState';

// Monthly totals move slowly. Refresh on focus and every minute while the
// screen is visible; polling pauses when the tab is hidden (usePolling).
const REFRESH_INTERVAL_MS = 60000;

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const formatType = (type) =>
  type ? type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : 'Other';

const trendLabel = (trend) => {
  if (!trend || trend.direction === 'flat') return '— (no change)';
  const arrow = trend.direction === 'improvement' ? '↓' : '↑';
  const word = trend.direction === 'improvement' ? 'improvement' : 'increase';
  return `${arrow} ${trend.percent}% (${word})`;
};

const buildReportHtml = (report) => {
  const rows = (report.categories || [])
    .map(
      (c) =>
        `<tr><td style="padding:8px;border-bottom:1px solid #eee">${formatType(c.type)}</td><td style="padding:8px;text-align:right;border-bottom:1px solid #eee">${c.count}</td></tr>`,
    )
    .join('');

  const hotspot = report.topHotspot
    ? `${report.topHotspot.latitude.toFixed(4)}, ${report.topHotspot.longitude.toFixed(4)} (${report.topHotspot.count} reports)`
    : 'No hotspot data';

  return `
    <html>
      <head>
        <meta charset="utf-8" />
        <style>
          body { font-family: -apple-system, Roboto, sans-serif; padding: 24px; color: #212121; }
          h1 { color: #1565C0; font-size: 22px; margin: 0 0 4px 0; }
          .period { color: #757575; margin-bottom: 24px; }
          .stats { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 24px; }
          .stat { flex: 1 1 45%; border: 1px solid #E0E0E0; border-radius: 10px; padding: 16px; text-align: center; }
          .stat .value { font-size: 28px; font-weight: 700; }
          .stat .label { font-size: 12px; color: #757575; margin-top: 4px; }
          h2 { font-size: 15px; color: #212121; margin: 16px 0 8px; }
          table { width: 100%; border-collapse: collapse; }
          .meta p { margin: 4px 0; }
          .meta strong { color: #1565C0; }
        </style>
      </head>
      <body>
        <h1>Monthly Safety Report</h1>
        <div class="period">Period: ${report.periodLabel}</div>

        <div class="stats">
          <div class="stat"><div class="value">${report.total}</div><div class="label">Total Reports</div></div>
          <div class="stat"><div class="value">${report.approved}</div><div class="label">Resolved</div></div>
          <div class="stat"><div class="value">${report.sosAlerts}</div><div class="label">SOS Alerts</div></div>
          <div class="stat"><div class="value">${report.resolutionRate}%</div><div class="label">Resolution Rate</div></div>
        </div>

        <h2>Reports by Category</h2>
        <table>${rows || '<tr><td>No incidents this period</td></tr>'}</table>

        <div class="meta" style="margin-top: 24px">
          <p><strong>Top Hotspot:</strong> ${hotspot}</p>
          <p><strong>Trend vs Last Month:</strong> ${trendLabel(report.trend)}</p>
        </div>
      </body>
    </html>
  `;
};

const MonthlyReportScreen = ({ navigation }) => {
  const { styles, colors } = useThemedStyles(createStyles);
  const today = new Date();
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year, setYear] = useState(today.getFullYear());
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  // Tracks the time of the most recent successful fetch so the user can see
  // the data is live, not stale.
  const [lastUpdated, setLastUpdated] = useState(null);
  // Avoid clobbering newer state with the result of a slow in-flight request
  // that started before the user changed month/year.
  const requestIdRef = useRef(0);

  const fetchReport = useCallback(async ({ silent = false } = {}) => {
    const requestId = ++requestIdRef.current;
    if (!silent) setLoading(true);
    try {
      const data = await getMonthlyReport({ month, year });
      if (requestId !== requestIdRef.current) return; // stale response
      setReport(data);
      setLastUpdated(new Date());
      setError('');
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      // Never show invented numbers: keep the last real report (if any) and
      // tell the user it could not be refreshed.
      setError(err?.message || 'Could not load the report.');
    } finally {
      // Always clear the spinner on whichever request is the latest, even
      // if it ran silently — otherwise a silent fetch that supersedes a
      // non-silent one (e.g. focus+mount racing) leaves loading stuck true.
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, [month, year]);

  // Refetch (with spinner) when the user navigates months.
  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  // Silent refresh on focus and periodically while visible.
  const silentFetch = useCallback(() => fetchReport({ silent: true }), [fetchReport]);
  usePolling(silentFetch, REFRESH_INTERVAL_MS, { immediate: false });

  const onPullRefresh = async () => {
    setRefreshing(true);
    await fetchReport({ silent: true });
    setRefreshing(false);
  };

  const goPrevMonth = () => {
    if (month === 1) {
      setMonth(12);
      setYear(year - 1);
    } else {
      setMonth(month - 1);
    }
  };

  const goNextMonth = () => {
    if (month === 12) {
      setMonth(1);
      setYear(year + 1);
    } else {
      setMonth(month + 1);
    }
  };

  const exportPdf = async () => {
    if (!report) return;
    try {
      const { uri } = await Print.printToFileAsync({ html: buildReportHtml(report) });
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: 'Share Monthly Report' });
      } else {
        Alert.alert('PDF Saved', `Report written to:\n${uri}`);
      }
    } catch (err) {
      Alert.alert('Export Failed', err.message || 'Unable to generate PDF.');
    }
  };

  const emailStakeholders = () => {
    if (!report) return;
    const subject = encodeURIComponent(`Campus Safety — Monthly Report (${report.monthLabel})`);
    const lines = [
      `Monthly Safety Report — ${report.periodLabel}`,
      '',
      `Total Reports: ${report.total}`,
      `Resolved: ${report.approved}`,
      `SOS Alerts: ${report.sosAlerts}`,
      `Resolution Rate: ${report.resolutionRate}%`,
      '',
      'Reports by Category:',
      ...(report.categories || []).map((c) => `  - ${formatType(c.type)}: ${c.count}`),
      '',
      `Trend vs Last Month: ${trendLabel(report.trend)}`,
    ];
    const body = encodeURIComponent(lines.join('\n'));
    Linking.openURL(`mailto:?subject=${subject}&body=${body}`).catch(() => {
      Alert.alert('Email Unavailable', 'No email client is configured on this device.');
    });
  };

  const maxCount = Math.max(1, ...(report?.categories || []).map((c) => c.count));

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        {navigation?.canGoBack?.() ? (
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.backButton} />
        )}
        <Text style={styles.headerTitle}>Monthly Safety Report</Text>
        <View style={styles.backButton} />
      </View>

      <View style={styles.periodRow}>
        <TouchableOpacity onPress={goPrevMonth} style={styles.periodNav}>
          <Text style={styles.periodNavText}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.periodLabel}>
          {MONTH_NAMES[month - 1]} {year}
        </Text>
        <TouchableOpacity onPress={goNextMonth} style={styles.periodNav}>
          <Text style={styles.periodNavText}>›</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={colors.link} />
        </View>
      ) : !report ? (
        <View style={styles.content}>
          <ErrorState title="Could not load the monthly report" message={error} onRetry={() => fetchReport()} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onPullRefresh}
              colors={[colors.primary]}
              tintColor={colors.primary}
            />
          }
        >
          {!!error && (
            <ErrorState compact title="Showing last loaded figures" message={error} onRetry={() => fetchReport()} />
          )}
          <Text style={styles.periodSub}>Period: {report.periodLabel}</Text>
          <View style={styles.liveRow}>
            {lastUpdated && (
              <Text style={styles.lastUpdated}>
                Updated {lastUpdated.toLocaleTimeString()} · auto-refresh every minute
              </Text>
            )}
            <TouchableOpacity
              onPress={() => fetchReport({ silent: true })}
              style={styles.refreshNowButton}
            >
              <Text style={styles.refreshNowText}>↻ Refresh now</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.statsGrid}>
            <View style={[styles.statCard, { borderTopColor: colors.primary }]}>
              <Text style={styles.statValue}>{report.total}</Text>
              <Text style={styles.statLabel}>Total Reports</Text>
            </View>
            <View style={[styles.statCard, { borderTopColor: colors.success }]}>
              <Text style={styles.statValue}>{report.approved}</Text>
              <Text style={styles.statLabel}>Resolved</Text>
            </View>
            <View style={[styles.statCard, { borderTopColor: colors.danger }]}>
              <Text style={styles.statValue}>{report.sosAlerts}</Text>
              <Text style={styles.statLabel}>SOS Alerts</Text>
            </View>
            <View style={[styles.statCard, { borderTopColor: colors.warning }]}>
              <Text style={styles.statValue}>{report.resolutionRate}%</Text>
              <Text style={styles.statLabel}>Resolution Rate</Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Reports by Category</Text>
          {report.categories.length === 0 ? (
            <Text style={styles.emptyText}>No incidents reported this month.</Text>
          ) : (
            report.categories.map((c) => (
              <View key={c.type} style={styles.barRow}>
                <Text style={styles.barLabel}>{formatType(c.type)}</Text>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      { width: `${(c.count / maxCount) * 100}%` },
                    ]}
                  />
                </View>
                <Text style={styles.barValue}>{c.count}</Text>
              </View>
            ))
          )}

          <View style={styles.metaCard}>
            <Text style={styles.metaRow}>
              <Text style={styles.metaLabel}>Top Hotspot: </Text>
              {report.topHotspot
                ? `${report.topHotspot.latitude.toFixed(4)}, ${report.topHotspot.longitude.toFixed(4)} (${report.topHotspot.count} reports)`
                : 'No hotspot data'}
            </Text>
            <Text style={styles.metaRow}>
              <Text style={styles.metaLabel}>Trend vs Last Month: </Text>
              {trendLabel(report.trend)}
            </Text>
          </View>

          <TouchableOpacity style={styles.primaryButton} onPress={exportPdf}>
            <Text style={styles.primaryButtonText}>Export PDF</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.secondaryButton} onPress={emailStakeholders}>
            <Text style={styles.secondaryButtonText}>Email to Stakeholders</Text>
          </TouchableOpacity>
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const createStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    backgroundColor: colors.primaryDark, padding: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  headerTitle: { color: colors.white, fontSize: 18, fontWeight: '700' },
  backButton: { width: 60 },
  backText: { color: colors.white, fontSize: 15, fontWeight: '600' },
  periodRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.surface, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  periodNav: { paddingHorizontal: 20 },
  periodNavText: { fontSize: 26, color: colors.link, fontWeight: '700' },
  periodLabel: { fontSize: 16, fontWeight: '700', color: colors.text, minWidth: 160, textAlign: 'center' },
  loadingWrap: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { padding: 16, paddingBottom: 40 },
  periodSub: { fontSize: 12, color: colors.textSecondary, marginBottom: 4 },
  liveRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  lastUpdated: { fontSize: 11, color: colors.successText, fontStyle: 'italic', flex: 1 },
  refreshNowButton: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  refreshNowText: { fontSize: 11, color: colors.link, fontWeight: '700' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  statCard: {
    width: '48%', backgroundColor: colors.surface, borderRadius: 10,
    padding: 16, marginBottom: 10, alignItems: 'center',
    borderTopWidth: 3, elevation: 2,
  },
  statValue: { fontSize: 28, fontWeight: '700', color: colors.text },
  statLabel: { fontSize: 12, color: colors.textSecondary, marginTop: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 16, marginBottom: 12 },
  barRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  barLabel: { width: 90, fontSize: 13, color: colors.text },
  barTrack: {
    flex: 1, height: 18, backgroundColor: colors.greyLight,
    borderRadius: 4, marginHorizontal: 8, overflow: 'hidden',
  },
  barFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 4 },
  barValue: { width: 40, textAlign: 'right', fontSize: 13, fontWeight: '600', color: colors.text },
  emptyText: { fontSize: 13, color: colors.textSecondary, fontStyle: 'italic', marginBottom: 8 },
  metaCard: {
    backgroundColor: colors.surface, borderRadius: 10,
    padding: 14, marginTop: 16, elevation: 1,
  },
  metaRow: { fontSize: 13, color: colors.text, marginVertical: 4 },
  metaLabel: { fontWeight: '700', color: colors.link },
  primaryButton: {
    backgroundColor: colors.primary, borderRadius: 10,
    padding: 16, alignItems: 'center', marginTop: 24,
  },
  primaryButtonText: { color: colors.white, fontSize: 16, fontWeight: '700' },
  secondaryButton: {
    backgroundColor: colors.surface, borderRadius: 10,
    padding: 16, alignItems: 'center', marginTop: 10,
    borderWidth: 1.5, borderColor: colors.primary,
  },
  secondaryButtonText: { color: colors.link, fontSize: 16, fontWeight: '700' },
});

export default MonthlyReportScreen;
