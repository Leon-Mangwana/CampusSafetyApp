import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, SafeAreaView,
  KeyboardAvoidingView, Platform, Alert, ActivityIndicator,
} from 'react-native';
import { COLORS } from '../constants/theme';
import PasswordInput from '../components/PasswordInput';
import { changePassword } from '../services/account';
import { passwordError, MIN_PASSWORD_LENGTH } from '../utils/validators';
import { friendlyAuthError } from '../utils/authErrors';

const ChangePasswordScreen = ({ navigation }) => {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const errors = {
    current: current ? '' : 'Enter your current password.',
    next: passwordError(next) || (next && next === current ? 'Choose a password different from your current one.' : ''),
    confirm: !confirm ? 'Please confirm your new password.' : (confirm !== next ? 'Passwords do not match.' : ''),
  };
  const hasError = !!(errors.current || errors.next || errors.confirm);

  const handleSave = async () => {
    setSubmitted(true);
    setFormError('');
    if (hasError) return;
    setSaving(true);
    try {
      await changePassword(current, next);
      Alert.alert('Password Changed', 'Use your new password the next time you sign in.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      const wrong = ['auth/wrong-password', 'auth/invalid-credential', 'auth/invalid-login-credentials'].includes(error?.code);
      setFormError(wrong
        ? 'Your current password is incorrect.'
        : friendlyAuthError(error, 'Could not change your password. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} accessibilityRole="button" accessibilityLabel="Back">
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Change Password</Text>
        <View style={styles.backButton} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.label}>Current password</Text>
          <PasswordInput
            placeholder="Enter your current password"
            placeholderTextColor={COLORS.grey}
            value={current}
            onChangeText={setCurrent}
            style={submitted && errors.current ? styles.inputError : null}
          />
          {submitted && !!errors.current && <Text style={styles.errorText}>{errors.current}</Text>}

          <Text style={styles.label}>New password</Text>
          <PasswordInput
            placeholder={`Minimum ${MIN_PASSWORD_LENGTH} characters`}
            placeholderTextColor={COLORS.grey}
            value={next}
            onChangeText={setNext}
            style={submitted && errors.next ? styles.inputError : null}
          />
          {submitted && !!errors.next && <Text style={styles.errorText}>{errors.next}</Text>}

          <Text style={styles.label}>Confirm new password</Text>
          <PasswordInput
            placeholder="Re-enter your new password"
            placeholderTextColor={COLORS.grey}
            value={confirm}
            onChangeText={setConfirm}
            style={submitted && errors.confirm ? styles.inputError : null}
          />
          {submitted && !!errors.confirm && <Text style={styles.errorText}>{errors.confirm}</Text>}

          {!!formError && (
            <View style={styles.formError} accessibilityLiveRegion="polite">
              <Text style={styles.formErrorText}>{formError}</Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.primaryButton, saving && styles.buttonDisabled]}
            onPress={handleSave}
            disabled={saving}
            accessibilityRole="button"
          >
            {saving
              ? <ActivityIndicator color={COLORS.white} />
              : <Text style={styles.primaryButtonText}>Change Password</Text>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    backgroundColor: COLORS.primary, padding: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  backButton: { width: 60 },
  backText: { color: COLORS.white, fontSize: 15, fontWeight: '600' },
  headerTitle: { color: COLORS.white, fontSize: 18, fontWeight: '700' },
  content: { padding: 20, paddingBottom: 40 },
  label: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginTop: 16, marginBottom: 8 },
  inputError: { borderColor: COLORS.danger, borderWidth: 1.5 },
  errorText: { color: COLORS.danger, fontSize: 12, marginTop: 4 },
  formError: {
    backgroundColor: '#FFEBEE', borderRadius: 8, padding: 12, marginTop: 20,
    borderLeftWidth: 4, borderLeftColor: COLORS.danger,
  },
  formErrorText: { color: COLORS.dangerDark, fontSize: 13, fontWeight: '500' },
  primaryButton: {
    backgroundColor: COLORS.primary, borderRadius: 8, padding: 16, alignItems: 'center', marginTop: 28,
  },
  buttonDisabled: { opacity: 0.7 },
  primaryButtonText: { color: COLORS.white, fontSize: 16, fontWeight: '600' },
});

export default ChangePasswordScreen;
