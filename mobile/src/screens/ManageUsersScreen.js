import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View, Text, TextInput, FlatList, TouchableOpacity, StyleSheet, SafeAreaView, ActivityIndicator, Alert,
} from 'react-native';
import { COLORS, readableOnSurface } from '../constants/theme';
import { useThemedStyles } from '../context/ThemeContext';
import ScreenHeader from '../components/ScreenHeader';
import ErrorState from '../components/ErrorState';
import Badge from '../components/Badge';
import { useAuth } from '../context/AuthContext';
import { listUsers, updateUserRole } from '../services/api';

const ROLES = [
  { value: 'student', label: 'Student', color: COLORS.grey, can: 'Can report incidents and send SOS alerts.' },
  { value: 'security', label: 'Security', color: COLORS.primary, can: 'Can see and respond to every SOS and incident.' },
  { value: 'admin', label: 'Admin', color: COLORS.danger, can: 'Everything security can do, plus managing users.' },
];
const roleInfo = (role) => ROLES.find((r) => r.value === role) || ROLES[0];

const SEARCH_DELAY_MS = 400;

/** Admin only: find an account and change its role. */
const ManageUsersScreen = ({ navigation }) => {
  const { styles, colors } = useThemedStyles(createStyles);
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState([]);
  const [truncated, setTruncated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [saving, setSaving] = useState(false);
  const requestRef = useRef(0);

  const trimmed = query.trim();
  const searching = trimmed.length >= 2;

  const load = useCallback(async (q) => {
    const requestId = ++requestRef.current;
    setLoading(true);
    try {
      const result = await listUsers(q);
      if (requestId !== requestRef.current) return; // a newer search has started
      setUsers(result.users || []);
      setTruncated(!!result.truncated);
      setError('');
    } catch (err) {
      if (requestId !== requestRef.current) return;
      setError(err?.message || 'Could not load users.');
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }, []);

  // Staff list when the box is empty; search once the admin pauses typing.
  useEffect(() => {
    if (trimmed.length === 1) return undefined;
    const timer = setTimeout(() => load(searching ? trimmed : ''), searching ? SEARCH_DELAY_MS : 0);
    return () => clearTimeout(timer);
  }, [trimmed, searching, load]);

  const applyRole = async (target, role) => {
    setSaving(true);
    try {
      await updateUserRole(target.uid, role);
      setUsers((prev) => prev.map((u) => (u.uid === target.uid ? { ...u, role } : u)));
      setSelected(null);
      Alert.alert(
        'Role Changed',
        `${target.fullName || target.email} is now ${roleInfo(role).label}. They must sign out and sign in again for it to take full effect.`,
      );
    } catch (err) {
      Alert.alert('Could Not Change Role', err?.message || 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const confirmRole = (target, role) => {
    const info = roleInfo(role);
    Alert.alert(
      `Make ${target.fullName || target.email} ${info.label}?`,
      info.can,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: `Make ${info.label}`, style: role === 'student' ? 'destructive' : 'default', onPress: () => applyRole(target, role) },
      ],
    );
  };

  const renderItem = ({ item }) => {
    const info = roleInfo(item.role);
    const isSelf = item.uid === user?.uid;
    const open = selected === item.uid;
    return (
      <View style={styles.card}>
        <TouchableOpacity
          style={styles.cardHeader}
          onPress={() => !isSelf && setSelected(open ? null : item.uid)}
          disabled={isSelf}
          accessibilityRole="button"
          accessibilityLabel={`${item.fullName || 'Unnamed'}, ${item.email}, ${info.label}${isSelf ? ', this is you' : ''}`}
          accessibilityHint={isSelf ? undefined : 'Shows role options'}
        >
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={styles.name} numberOfLines={1}>
              {item.fullName || 'Unnamed'}{isSelf ? ' (you)' : ''}
            </Text>
            <Text style={styles.email} numberOfLines={1}>{item.email}</Text>
          </View>
          <Badge label={info.label} color={info.color} accessibilityLabel={`Role: ${info.label}`} />
        </TouchableOpacity>
        {isSelf && <Text style={styles.selfNote}>You cannot change your own role.</Text>}
        {open && (
          <View style={styles.roleRow}>
            {ROLES.filter((r) => r.value !== item.role).map((r) => (
              <TouchableOpacity
                key={r.value}
                style={[styles.roleButton, { borderColor: readableOnSurface(colors, r.color) }, saving && styles.disabled]}
                onPress={() => confirmRole(item, r.value)}
                disabled={saving}
                accessibilityRole="button"
              >
                <Text style={[styles.roleButtonText, { color: readableOnSurface(colors, r.color) }]}>Make {r.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title="Manage Users" onBack={() => navigation.goBack()} />
      <View style={styles.searchBar}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name or email"
          placeholderTextColor={colors.grey}
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          accessibilityLabel="Search users by name or email"
        />
        <Text style={styles.searchHint}>
          {searching ? `Results for "${trimmed}"` : 'Showing security and admin accounts. Search to find a student.'}
        </Text>
      </View>

      {loading && users.length === 0 ? (
        <View style={styles.centre}><ActivityIndicator size="large" color={colors.link} /></View>
      ) : (
        <FlatList
          data={users}
          keyExtractor={(item) => item.uid}
          renderItem={renderItem}
          extraData={[selected, saving]}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={error ? (
            <ErrorState compact title="Could not load users" message={error} onRetry={() => load(searching ? trimmed : '')} />
          ) : null}
          ListEmptyComponent={!error ? (
            <Text style={styles.empty}>{searching ? 'No accounts match that search.' : 'No staff accounts yet.'}</Text>
          ) : null}
          ListFooterComponent={truncated ? (
            <Text style={styles.empty}>Showing the first 50 matches. Type more to narrow the search.</Text>
          ) : null}
        />
      )}
    </SafeAreaView>
  );
};

const createStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  searchBar: { padding: 12, backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.border },
  searchInput: {
    borderWidth: 1, borderColor: colors.border, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 10,
    fontSize: 15, backgroundColor: colors.greyLight, color: colors.text,
  },
  searchHint: { fontSize: 12, color: colors.textSecondary, marginTop: 6 },
  content: { padding: 12, paddingBottom: 40 },
  card: {
    backgroundColor: colors.surface, borderRadius: 12, padding: 14, marginBottom: 8,
    borderWidth: 1, borderColor: colors.border,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center' },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  email: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  selfNote: { fontSize: 12, color: colors.textSecondary, marginTop: 8 },
  roleRow: { flexDirection: 'row', gap: 10, marginTop: 12 },
  roleButton: { flex: 1, borderWidth: 1.5, borderRadius: 8, paddingVertical: 10, alignItems: 'center' },
  roleButtonText: { fontSize: 13, fontWeight: '700' },
  disabled: { opacity: 0.5 },
  empty: { textAlign: 'center', color: colors.textSecondary, fontSize: 13, paddingVertical: 24 },
});

export default ManageUsersScreen;
