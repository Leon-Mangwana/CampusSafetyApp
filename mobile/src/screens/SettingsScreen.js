import React, { useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, Alert, SafeAreaView, Switch, Linking, Platform,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Constants from 'expo-constants';
import { useTheme, useThemedStyles } from '../context/ThemeContext';
import { PRIVACY_POLICY_URL } from '../constants/config';
import { useAuth } from '../context/AuthContext';
import { useDevicePrefs } from '../context/DevicePrefsContext';
import { useOnboarding } from '../context/OnboardingContext';
import { auth } from '../services/firebase';
import { checkEmailVerified, sendVerificationEmail } from '../services/account';
import { getPushPermissionStatus } from '../services/push';
import { friendlyAuthError } from '../utils/authErrors';
import { minContactsForRole } from '../utils/profileForm';
import { APP_NAME, APP_TAGLINE } from '../constants/branding';
import AppLogo from '../components/AppLogo';

const APP_VERSION = Constants.expoConfig?.version || '';

const THEME_OPTIONS = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'Match phone' },
];

/** One tappable row inside a card: label, optional hint, chevron. */
const NavRow = ({ label, hint, onPress, danger, last }) => {
  const { styles, colors } = useThemedStyles(createStyles);
  return (
  <TouchableOpacity
    style={[styles.navRow, !last && styles.rowDivider]}
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={hint ? `${label}. ${hint}` : label}
  >
    <View style={styles.rowText}>
      <Text style={[styles.rowLabel, danger && { color: colors.dangerText }]}>{label}</Text>
      {!!hint && <Text style={styles.rowHint}>{hint}</Text>}
    </View>
    <Text style={[styles.chevron, danger && { color: colors.dangerText }]}>›</Text>
  </TouchableOpacity>
  );
};

const SettingsScreen = ({ navigation }) => {
  const { styles, colors } = useThemedStyles(createStyles);
  const { user, signOut } = useAuth();
  const { prefs, setPref } = useDevicePrefs();
  const { restart: restartOnboarding } = useOnboarding();
  const { preference: themePreference, setPreference: setThemePreference } = useTheme();
  const isStaff = user?.role === 'security' || user?.role === 'admin';
  const isAdmin = user?.role === 'admin';

  const contacts = Array.isArray(user?.emergencyContacts) ? user.emergencyContacts : [];
  const minContacts = minContactsForRole(user?.role);
  const needsContacts = contacts.length < minContacts;

  // null = not known yet (offline or still checking); the row is hidden.
  const [emailVerified, setEmailVerified] = useState(auth.currentUser?.emailVerified ?? null);
  const [sendingLink, setSendingLink] = useState(false);
  // 'granted' | 'denied' | 'undetermined' | null (unknown / not applicable)
  const [pushPermission, setPushPermission] = useState(null);
  const [signingOut, setSigningOut] = useState(false);

  // Re-check whenever Settings is opened: the user verifies their email in a
  // mail app, or changes notification permission in the phone's settings,
  // and then comes back here.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      checkEmailVerified().then((verified) => {
        if (!cancelled && verified !== null) setEmailVerified(verified);
      });
      getPushPermissionStatus().then((status) => {
        if (!cancelled) setPushPermission(status);
      });
      return () => { cancelled = true; };
    }, []),
  );

  const handleSendVerification = async () => {
    setSendingLink(true);
    try {
      await sendVerificationEmail();
      Alert.alert(
        'Verification Email Sent',
        `We sent a link to ${user?.email || 'your email address'}. Open it, then come back to this screen.`,
      );
    } catch (error) {
      Alert.alert('Could Not Send Email', friendlyAuthError(error, 'Please try again in a few minutes.'));
    } finally {
      setSendingLink(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'You will stop receiving safety alerts on this phone until you sign in again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            setSigningOut(true);
            try {
              await signOut();
            } finally {
              setSigningOut(false);
            }
          },
        },
      ],
    );
  };

  const openPrivacy = () => {
    Linking.openURL(PRIVACY_POLICY_URL).catch(() => {
      Alert.alert('Could Not Open Link', 'Please try again later.');
    });
  };

  const alertsBlocked = prefs.safetyAlerts && pushPermission === 'denied';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle} accessibilityRole="header">Settings</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Profile */}
        <View style={styles.card}>
          <View style={styles.avatarRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{(user?.fullName || 'U').charAt(0).toUpperCase()}</Text>
            </View>
            <View style={styles.avatarInfo}>
              <Text style={styles.userName} numberOfLines={1}>{user?.fullName || 'User'}</Text>
              <Text style={styles.userDetail} numberOfLines={1}>{user?.email || ''}</Text>
              {!!user?.phone && <Text style={styles.userDetail}>{user.phone}</Text>}
              <Text style={styles.userRole}>{user?.role || 'student'}</Text>
            </View>
          </View>
          <View style={styles.rowDivider} />
          <NavRow
            label="Edit profile"
            hint="Name, phone number and emergency contacts"
            onPress={() => navigation.navigate('EditProfile')}
            last
          />
        </View>

        {/* Emergency contacts */}
        <Text style={styles.sectionTitle}>Emergency Contacts</Text>
        <View style={styles.card}>
          {contacts.length === 0 ? (
            <Text style={styles.emptyText}>
              {minContacts > 0 ? 'No emergency contacts yet.' : 'None added. Optional for staff accounts.'}
            </Text>
          ) : (
            contacts.map((c, i) => (
              <View key={`${c.name}-${i}`} style={[styles.contactRow, i > 0 && styles.contactRowBorder]}>
                <Text style={styles.contactName} numberOfLines={1}>{c.name}</Text>
                <Text style={styles.contactPhone}>{c.phone}</Text>
              </View>
            ))
          )}
          {needsContacts && (
            <TouchableOpacity
              style={styles.warningBox}
              onPress={() => navigation.navigate('EditProfile')}
              accessibilityRole="button"
            >
              <Text style={styles.warningText}>
                Add at least {minContacts} contacts so the app can help you text them during an SOS. Tap to add.
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Staff tools */}
        {isStaff && (
          <>
            <Text style={styles.sectionTitle}>Staff Tools</Text>
            <View style={styles.card}>
              <NavRow
                label="Send announcement"
                hint="Notify everyone, students or staff."
                onPress={() => navigation.navigate('Broadcast')}
                last={!isAdmin}
              />
              {isAdmin && (
                <NavRow
                  label="Manage users"
                  hint="Make someone security or admin, or remove access."
                  onPress={() => navigation.navigate('ManageUsers')}
                  last
                />
              )}
            </View>
          </>
        )}

        {/* Privacy & alerts */}
        <Text style={styles.sectionTitle}>Privacy & Alerts</Text>
        <View style={styles.card}>
          <View style={styles.prefRow}>
            <View style={styles.rowText}>
              <Text style={styles.rowLabel}>Safety alerts</Text>
              <Text style={styles.rowHint}>Push notifications about SOS responses and incidents.</Text>
            </View>
            <Switch
              value={prefs.safetyAlerts}
              onValueChange={(v) => setPref('safetyAlerts', v)}
              trackColor={{ true: colors.primary }}
              accessibilityLabel="Safety alerts"
            />
          </View>
          {alertsBlocked && (
            <View style={styles.warningBox}>
              <Text style={styles.warningText}>
                Notifications are turned off for this app in your phone&apos;s settings, so alerts cannot reach you.
              </Text>
              {Platform.OS !== 'web' && (
                <TouchableOpacity
                  onPress={() => Linking.openSettings().catch(() => {})}
                  accessibilityRole="button"
                >
                  <Text style={styles.warningLink}>Open phone settings</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
          <View style={[styles.prefRow, styles.prefRowBorder]}>
            <View style={styles.rowText}>
              <Text style={styles.rowLabel}>Share approximate location</Text>
              <Text style={styles.rowHint}>
                While the app is open, share your position (rounded to about 10 m) every 5 minutes so you can be warned about serious incidents nearby. Off by default. Never shared with other students.
              </Text>
            </View>
            <Switch
              value={prefs.shareLocation}
              onValueChange={(v) => setPref('shareLocation', v)}
              trackColor={{ true: colors.primary }}
              accessibilityLabel="Share approximate location"
            />
          </View>
        </View>

        {/* Appearance */}
        <Text style={styles.sectionTitle}>Appearance</Text>
        <View style={styles.card}>
          <View style={styles.themeRow} accessibilityRole="radiogroup" accessibilityLabel="Appearance">
            {THEME_OPTIONS.map((option) => {
              const selected = themePreference === option.value;
              return (
                <TouchableOpacity
                  key={option.value}
                  style={[styles.themeChip, selected && styles.themeChipSelected]}
                  onPress={() => setThemePreference(option.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={option.label}
                >
                  <Text style={[styles.themeChipText, selected && styles.themeChipTextSelected]}>{option.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <Text style={[styles.rowHint, { marginBottom: 10 }]}>
            {themePreference === 'system'
              ? "Follows your phone's light or dark setting."
              : 'Maps and exported reports are always light.'}
          </Text>
        </View>

        {/* Account */}
        <Text style={styles.sectionTitle}>Account</Text>
        <View style={styles.card}>
          {emailVerified !== null && (
            <View style={[styles.navRow, styles.rowDivider]}>
              <View style={styles.rowText}>
                <Text style={styles.rowLabel}>{emailVerified ? 'Email verified' : 'Email not verified'}</Text>
                <Text style={styles.rowHint}>
                  {emailVerified
                    ? user?.email
                    : 'Confirm your address so you can reset your password if you forget it.'}
                </Text>
              </View>
              {!emailVerified && (
                <TouchableOpacity
                  onPress={handleSendVerification}
                  disabled={sendingLink}
                  accessibilityRole="button"
                  accessibilityLabel="Send verification email"
                >
                  <Text style={styles.linkText}>{sendingLink ? 'Sending…' : 'Send link'}</Text>
                </TouchableOpacity>
              )}
            </View>
          )}
          <NavRow label="Change password" onPress={() => navigation.navigate('ChangePassword')} />
          <NavRow label="Delete account" onPress={() => navigation.navigate('DeleteAccount')} danger last />
        </View>

        {/* About */}
        <Text style={styles.sectionTitle}>About</Text>
        <View style={styles.card}>
          <View style={[styles.navRow, styles.rowDivider]}>
            <AppLogo size={40} showName={false} style={{ marginRight: 12 }} />
            <View style={styles.rowText}>
              <Text style={styles.rowLabel}>{APP_NAME}</Text>
              <Text style={styles.rowHint}>
                {APP_TAGLINE}{APP_VERSION ? ` · Version ${APP_VERSION}` : ''}
              </Text>
            </View>
          </View>
          {!!PRIVACY_POLICY_URL && (
            <NavRow label="Privacy notice" hint="What the app collects and who can see it." onPress={openPrivacy} />
          )}
          <NavRow
            label="Show the introduction again"
            hint="A short tour of what the app does."
            onPress={restartOnboarding}
            last
          />
        </View>

        <TouchableOpacity
          style={[styles.logoutButton, signingOut && styles.disabled]}
          onPress={handleLogout}
          disabled={signingOut}
          accessibilityRole="button"
        >
          <Text style={styles.logoutButtonText}>{signingOut ? 'Signing Out…' : 'Sign Out'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const createStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: colors.primary, padding: 16, alignItems: 'center' },
  headerTitle: { color: colors.white, fontSize: 18, fontWeight: '700' },
  content: { padding: 16, paddingBottom: 40 },
  sectionTitle: {
    fontSize: 13, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase',
    letterSpacing: 0.8, marginTop: 24, marginBottom: 8, marginLeft: 4,
  },
  card: {
    backgroundColor: colors.surface, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 6,
    borderWidth: 1, borderColor: colors.border,
  },
  avatarRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  avatar: {
    width: 56, height: 56, borderRadius: 28, backgroundColor: colors.primary,
    alignItems: 'center', justifyContent: 'center', marginRight: 14,
  },
  avatarText: { color: colors.white, fontSize: 24, fontWeight: '700' },
  avatarInfo: { flex: 1 },
  userName: { fontSize: 18, fontWeight: '600', color: colors.text },
  userDetail: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  userRole: {
    fontSize: 12, color: colors.link, fontWeight: '600', marginTop: 4, textTransform: 'capitalize',
  },
  navRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 12, minHeight: 48,
  },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowText: { flex: 1, marginRight: 12 },
  rowLabel: { fontSize: 15, color: colors.text },
  rowHint: { fontSize: 12, color: colors.textSecondary, marginTop: 2, lineHeight: 16 },
  chevron: { fontSize: 22, color: colors.grey },
  linkText: { color: colors.link, fontSize: 14, fontWeight: '600' },
  prefRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12 },
  prefRowBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  contactRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12,
  },
  contactRowBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  contactName: { flex: 1, fontSize: 15, color: colors.text, marginRight: 12 },
  contactPhone: { fontSize: 14, color: colors.textSecondary },
  emptyText: { fontSize: 14, color: colors.textSecondary, paddingVertical: 12 },
  warningBox: {
    backgroundColor: colors.warningBg, borderRadius: 8, padding: 12, marginBottom: 10, marginTop: 2,
    borderLeftWidth: 4, borderLeftColor: colors.warning,
  },
  warningText: { color: colors.onWarningBg, fontSize: 13, lineHeight: 18 },
  warningLink: { color: colors.onWarningBg, fontSize: 13, fontWeight: '700', marginTop: 8, textDecorationLine: 'underline' },
  logoutButton: {
    borderWidth: 1.5, borderColor: colors.danger, borderRadius: 8,
    padding: 14, alignItems: 'center', marginTop: 28, backgroundColor: colors.surface,
  },
  logoutButtonText: { color: colors.dangerText, fontSize: 16, fontWeight: '600' },
  disabled: { opacity: 0.6 },
  themeRow: { flexDirection: 'row', gap: 8, paddingTop: 12, paddingBottom: 8 },
  themeChip: {
    flex: 1, borderWidth: 1.5, borderColor: colors.border, borderRadius: 20,
    paddingVertical: 10, alignItems: 'center',
  },
  themeChipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  themeChipText: { fontSize: 13, fontWeight: '600', color: colors.text },
  themeChipTextSelected: { color: colors.white },
});

export default SettingsScreen;
