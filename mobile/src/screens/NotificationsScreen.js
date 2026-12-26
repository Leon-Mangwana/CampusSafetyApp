import React, { useState, useCallback, useEffect } from 'react';
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet, RefreshControl, SafeAreaView, Alert,
} from 'react-native';
import { useThemedStyles } from '../context/ThemeContext';
import { getNotifications, markNotificationRead, markAllNotificationsRead } from '../services/api';
import { usePolling } from '../hooks/usePolling';
import ErrorState from '../components/ErrorState';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationsContext';
import { routeForNotification } from '../utils/notificationRoute';

const REFRESH_INTERVAL_MS = 30000;

const getNotificationIcon = (type, colors) => {
  switch (type) {
    case 'sos': return { emoji: '\u{1F6A8}', color: colors.dangerText, label: 'SOS' };
    case 'incident': return { emoji: '\u{26A0}', color: colors.warningText, label: 'Incident' };
    case 'announcement': return { emoji: '\u{1F4E2}', color: colors.secondary, label: 'Announcement' };
    default: return { emoji: '\u{1F514}', color: colors.link, label: 'System' };
  }
};

const timeAgo = (timestamp) => {
  const diff = Date.now() - new Date(timestamp).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
};

// The list endpoint returns at most this many rows; when it is full the tab
// badge is taken from the server's count instead of from the list.
const LIST_CAP = 100;

const NotificationsScreen = ({ navigation }) => {
  const { styles, colors } = useThemedStyles(createStyles);
  const { user } = useAuth();
  const { setUnread, refreshUnread } = useNotifications();
  const [notifications, setNotifications] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchNotifications = useCallback(async () => {
    try {
      const result = await getNotifications();
      setNotifications(result.notifications || []);
      setError('');
    } catch (err) {
      setError(err?.message || 'Could not load notifications.');
    } finally {
      setLoaded(true);
    }
  }, []);

  const { refresh } = usePolling(fetchNotifications, REFRESH_INTERVAL_MS);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchNotifications();
    setRefreshing(false);
  }, [fetchNotifications]);

  // Keep the tab badge in step with what this screen shows.
  useEffect(() => {
    if (!loaded) return;
    if (notifications.length >= LIST_CAP) refreshUnread();
    else setUnread(notifications.filter((n) => !n.isRead).length);
  }, [notifications, loaded, setUnread, refreshUnread]);

  // Tapping a row marks it read and opens whatever it is about.
  const handleOpen = (item) => {
    if (!item.isRead) handleMarkRead(item.notificationId);
    const route = routeForNotification({ type: item.type, referenceId: item.incidentId }, user?.role);
    if (route) navigation.navigate(route.name, route.params);
  };

  const handleMarkRead = async (id) => {
    const previous = notifications;
    setNotifications((prev) => prev.map((n) => (n.notificationId === id ? { ...n, isRead: true } : n)));
    try {
      await markNotificationRead(id);
    } catch (err) {
      setNotifications(previous);
      Alert.alert('Could not update', err?.message || 'Please try again.');
    }
  };

  const handleMarkAllRead = async () => {
    const previous = notifications;
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    try {
      await markAllNotificationsRead();
    } catch (err) {
      setNotifications(previous);
      Alert.alert('Could not update', err?.message || 'Please try again.');
    }
  };

  const renderNotification = ({ item }) => {
    const icon = getNotificationIcon(item.type, colors);
    const opens = !!routeForNotification({ type: item.type, referenceId: item.incidentId }, user?.role);
    return (
      <TouchableOpacity
        style={[styles.notifCard, !item.isRead && styles.unreadCard]}
        onPress={() => handleOpen(item)}
        accessibilityRole="button"
        accessibilityLabel={`${icon.label} notification${item.isRead ? '' : ', unread'}: ${item.title ? `${item.title}. ` : ''}${item.message}`}
        accessibilityHint={opens ? 'Opens the related screen' : undefined}
      >
        <View style={[styles.iconCircle, { backgroundColor: icon.color + '20' }]}>
          <Text style={styles.iconEmoji}>{icon.emoji}</Text>
        </View>
        <View style={styles.notifContent}>
          {!!item.title && <Text style={styles.notifTitle}>{item.title}</Text>}
          <Text style={[styles.notifMessage, !item.isRead && styles.unreadText]}>{item.message}</Text>
          <Text style={styles.notifTime}>{timeAgo(item.timestamp)}</Text>
        </View>
        {!item.isRead && <View style={styles.unreadDot} />}
        {opens && <Text style={styles.chevron}>›</Text>}
      </TouchableOpacity>
    );
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Notifications</Text>
        {unreadCount > 0 && (
          <TouchableOpacity onPress={handleMarkAllRead} accessibilityRole="button">
            <Text style={styles.markAllText}>Mark all read</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={notifications}
        keyExtractor={(item) => item.notificationId}
        renderItem={renderNotification}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListHeaderComponent={error ? (
          <ErrorState compact title="Could not refresh notifications" message={error} onRetry={refresh} />
        ) : null}
        ListEmptyComponent={loaded && !error ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>{'\u{1F514}'}</Text>
            <Text style={styles.emptyText}>No notifications yet</Text>
          </View>
        ) : null}
      />
    </SafeAreaView>
  );
};

const createStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    backgroundColor: colors.primary,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: { color: colors.white, fontSize: 18, fontWeight: '700' },
  markAllText: { color: 'rgba(255,255,255,0.8)', fontSize: 13 },
  listContent: { padding: 12 },
  notifCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 8,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
  },
  unreadCard: { backgroundColor: colors.infoBg },
  iconCircle: {
    width: 42, height: 42, borderRadius: 21,
    alignItems: 'center', justifyContent: 'center', marginRight: 12,
  },
  iconEmoji: { fontSize: 20 },
  notifContent: { flex: 1 },
  notifTitle: { fontSize: 14, fontWeight: '700', color: colors.text, marginBottom: 2 },
  notifMessage: { fontSize: 14, color: colors.text, lineHeight: 20 },
  unreadText: { fontWeight: '600' },
  notifTime: { fontSize: 12, color: colors.textSecondary, marginTop: 4 },
  unreadDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary, marginLeft: 8 },
  chevron: { fontSize: 24, color: colors.grey, marginLeft: 8 },
  emptyContainer: { alignItems: 'center', paddingTop: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyText: { fontSize: 16, color: colors.textSecondary },
});

export default NotificationsScreen;
