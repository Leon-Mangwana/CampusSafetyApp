import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, SafeAreaView,
  KeyboardAvoidingView, Platform, Alert, ActivityIndicator,
} from 'react-native';
import { useThemedStyles } from '../context/ThemeContext';
import PasswordInput from '../components/PasswordInput';
import ScreenHeader from '../components/ScreenHeader';
import { changePassword } from '../services/account';
import { passwordError, MIN_PASSWORD_LENGTH } from '../utils/validators';
import { friendlyAuthError } from '../utils/authErrors';

const ChangePasswordScreen = ({ navigation }) => {
  const { styles, colors } = useThemedStyles(createStyles);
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
      <ScreenHeader title="Change Password" onBack={() => navigation.goBack()} />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.label}>Current password</Text>
          <PasswordInput
            placeholder="Enter your current password"
            placeholderTextColor={colors.grey}
            value={current}
            onChangeText={setCurrent}
            style={submitted && errors.current ? styles.inputError : null}
          />
          {submitted && !!errors.current && <Text style={styles.errorText}>{errors.current}</Text>}

          <Text style={styles.label}>New password</Text>
          <PasswordInput
            placeholder={`Minimum ${MIN_PASSWORD_LENGTH} characters`}
            placeholderTextColor={colors.grey}
            value={next}
            onChangeText={setNext}
            style={submitted && errors.next ? styles.inputError : null}
          />
          {submitted && !!errors.next && <Text style={styles.errorText}>{errors.next}</Text>}

          <Text style={styles.label}>Confirm new password</Text>
          <PasswordInput
            placeholder="Re-enter your new password"
            placeholderTextColor={colors.grey}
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
              ? <ActivityIndicator color={colors.white} />
              : <Text style={styles.primaryButtonText}>Change Password</Text>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const createStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, paddingBottom: 40 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginTop: 16, marginBottom: 8 },
  inputError: { borderColor: colors.danger, borderWidth: 1.5 },
  errorText: { color: colors.dangerText, fontSize: 12, marginTop: 4 },
  formError: {
    backgroundColor: colors.dangerBg, borderRadius: 8, padding: 12, marginTop: 20,
    borderLeftWidth: 4, borderLeftColor: colors.danger,
  },
  formErrorText: { color: colors.onDangerBg, fontSize: 13, fontWeight: '500' },
  primaryButton: {
    backgroundColor: colors.primary, borderRadius: 8, padding: 16, alignItems: 'center', marginTop: 28,
  },
  buttonDisabled: { opacity: 0.7 },
  primaryButtonText: { color: colors.white, fontSize: 16, fontWeight: '600' },
});

export default ChangePasswordScreen;
