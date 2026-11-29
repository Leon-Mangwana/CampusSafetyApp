import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, SafeAreaView,
  KeyboardAvoidingView, Platform, Alert, ActivityIndicator,
} from 'react-native';
import { COLORS } from '../constants/theme';
import PasswordInput from '../components/PasswordInput';
import { useAuth } from '../context/AuthContext';
import { deleteMyAccount } from '../services/account';
import { friendlyAuthError } from '../utils/authErrors';

const REMOVED = [
  'Your name, email address and phone number',
  'Your emergency contacts',
  'Your notifications and shared location',
  'Your name and phone number on past SOS alerts',
];

const DeleteAccountScreen = ({ navigation }) => {
  const { user, clearSession } = useAuth();
  const isStaff = user?.role === 'security' || user?.role === 'admin';
  const [password, setPassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [formError, setFormError] = useState('');

  const runDelete = async () => {
    setDeleting(true);
    setFormError('');
    try {
      await deleteMyAccount(password);
    } catch (error) {
      const wrong = ['auth/wrong-password', 'auth/invalid-credential', 'auth/invalid-login-credentials'].includes(error?.code);
      setFormError(wrong
        ? 'That password is incorrect.'
        : friendlyAuthError(error, 'Could not delete your account. Please try again.'));
      setDeleting(false);
      return;
    }
    // The account no longer exists on the server; drop the local session
    // without calling the API again. This returns the app to the sign-in screen.
    await clearSession();
    Alert.alert('Account Deleted', 'Your account and personal data have been deleted.');
  };

  const handleDelete = () => {
    if (!password) {
      setFormError('Enter your password to confirm.');
      return;
    }
    Alert.alert(
      'Delete Account',
      'This permanently deletes your account. It cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: runDelete },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Delete Account</Text>
        <View style={styles.backButton} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {isStaff ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Staff accounts are managed by an administrator</Text>
              <Text style={styles.body}>
                Security and admin accounts cannot be deleted from the app. Ask a campus safety
                administrator to remove this account.
              </Text>
            </View>
          ) : (
            <>
              <View style={styles.card}>
                <Text style={styles.cardTitle}>What will be deleted</Text>
                {REMOVED.map((line) => (
                  <Text key={line} style={styles.bullet}>• {line}</Text>
                ))}
                <Text style={[styles.cardTitle, { marginTop: 16 }]}>What is kept</Text>
                <Text style={styles.body}>
                  Incident reports you submitted stay in the campus statistics. They were anonymous
                  from the start and are not linked to your account.
                </Text>
                <Text style={[styles.body, { marginTop: 8 }]}>
                  If you have an SOS alert open, it will be closed.
                </Text>
              </View>

              <Text style={styles.label}>Enter your password to confirm</Text>
              <PasswordInput
                placeholder="Your password"
                placeholderTextColor={COLORS.grey}
                value={password}
                onChangeText={(v) => { setPassword(v); setFormError(''); }}
              />

              {!!formError && (
                <View style={styles.formError} accessibilityLiveRegion="polite">
                  <Text style={styles.formErrorText}>{formError}</Text>
                </View>
              )}

              <TouchableOpacity
                style={[styles.deleteButton, deleting && styles.buttonDisabled]}
                onPress={handleDelete}
                disabled={deleting}
                accessibilityRole="button"
              >
                {deleting
                  ? <ActivityIndicator color={COLORS.white} />
                  : <Text style={styles.deleteButtonText}>Delete My Account</Text>}
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    backgroundColor: COLORS.danger, padding: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  backButton: { width: 60 },
  backText: { color: COLORS.white, fontSize: 15, fontWeight: '600' },
  headerTitle: { color: COLORS.white, fontSize: 18, fontWeight: '700' },
  content: { padding: 20, paddingBottom: 40 },
  card: {
    backgroundColor: COLORS.white, borderRadius: 12, padding: 16,
    borderWidth: 1, borderColor: COLORS.border,
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 8 },
  bullet: { fontSize: 14, color: COLORS.text, lineHeight: 22 },
  body: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 19 },
  label: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginTop: 24, marginBottom: 8 },
  formError: {
    backgroundColor: '#FFEBEE', borderRadius: 8, padding: 12, marginTop: 16,
    borderLeftWidth: 4, borderLeftColor: COLORS.danger,
  },
  formErrorText: { color: COLORS.dangerDark, fontSize: 13, fontWeight: '500' },
  deleteButton: {
    backgroundColor: COLORS.danger, borderRadius: 8, padding: 16, alignItems: 'center', marginTop: 24,
  },
  buttonDisabled: { opacity: 0.7 },
  deleteButtonText: { color: COLORS.white, fontSize: 16, fontWeight: '600' },
});

export default DeleteAccountScreen;
