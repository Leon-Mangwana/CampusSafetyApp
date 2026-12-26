import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { signInWithEmailAndPassword, signOut as fbSignOut } from 'firebase/auth';
import { auth } from '../services/firebase';
import { useThemedStyles } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { getProfile } from '../services/api';

import { isValidEmail } from '../utils/validators';
import { friendlyAuthError } from '../utils/authErrors';
import PasswordInput from '../components/PasswordInput';
import AppLogo from '../components/AppLogo';

const ADMIN_ROLES = ['admin', 'security'];

const LoginScreen = ({ navigation }) => {
  const { styles, colors } = useThemedStyles(createStyles);
  const [loginAs, setLoginAs] = useState('student'); // 'student' | 'admin'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();

  // Returns the error message for an email, or '' if it's valid / empty.
  // Empty is treated as "not yet entered" — we only flag it on submit so the
  // user isn't yelled at the moment they tap the field.
  const checkEmail = (value) => {
    const v = (value || '').trim();
    if (!v) return '';
    if (!isValidEmail(v)) {
      return 'Please enter a valid email (e.g. yourname@university.ac.zw).';
    }
    return '';
  };

  const onEmailChange = (value) => {
    setEmail(value);
    // Clear the inline error as soon as the user starts fixing it, but only
    // re-validate live once a previous error exists — avoids nagging on the
    // first keystroke.
    if (emailError) setEmailError(checkEmail(value));
  };

  const onEmailBlur = () => {
    setEmailError(checkEmail(email));
  };

  const handleLogin = async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password.trim()) {
      Alert.alert('Error', 'Please enter both email and password.');
      return;
    }
    const emailMsg = checkEmail(trimmedEmail);
    if (emailMsg) {
      setEmailError(emailMsg);
      // Inline message is now visible — skip the modal so the user can fix
      // the field directly without dismissing an alert first.
      return;
    }

    setLoading(true);
    try {
      // Sign in with Firebase Auth
      const userCredential = await signInWithEmailAndPassword(auth, trimmedEmail, password);
      const idToken = await userCredential.user.getIdToken();

      // Fetch the user profile from the backend using the real token
      // Store token first so apiRequest can use it
      const { default: AsyncStorage } = await import('@react-native-async-storage/async-storage');
      await AsyncStorage.setItem('userToken', idToken);

      // The profile carries the account role. If we cannot load it we must
      // not guess — abort the login rather than silently treating the user
      // as a student (or hiding an officer's dashboard).
      let profile;
      try {
        profile = await getProfile();
      } catch (profileError) {
        await fbSignOut(auth);
        await AsyncStorage.removeItem('userToken');
        Alert.alert(
          'Could Not Load Profile',
          `${profileError?.message || 'The server did not respond.'} Please check your connection and try again.`
        );
        return;
      }

      const accountRole = profile?.role || 'student';
      const isAdminAccount = ADMIN_ROLES.includes(accountRole);

      // Enforce that the selected login type matches the account's actual role.
      if (loginAs === 'admin' && !isAdminAccount) {
        await fbSignOut(auth);
        await AsyncStorage.removeItem('userToken');
        Alert.alert(
          'Not an Admin Account',
          'This account does not have admin access. Switch to the Student tab to sign in.'
        );
        return;
      }
      if (loginAs === 'student' && isAdminAccount) {
        await fbSignOut(auth);
        await AsyncStorage.removeItem('userToken');
        Alert.alert(
          'Use Admin Login',
          'This is an admin account — switch to the Admin tab to sign in.'
        );
        return;
      }

      const userData = {
        uid: userCredential.user.uid,
        email: userCredential.user.email,
        fullName: profile?.fullName || userCredential.user.displayName || email.split('@')[0],
        role: accountRole,
        phone: profile?.phone || '',
        emergencyContacts: Array.isArray(profile?.emergencyContacts) ? profile.emergencyContacts : [],
      };

      await signIn(idToken, userData);
    } catch (error) {
      Alert.alert('Login Failed', friendlyAuthError(error, 'Could not sign in. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const isAdminTab = loginAs === 'admin';

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <AppLogo tileColor={isAdminTab ? colors.primaryDark : colors.primary} style={styles.logo} />
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>
            {isAdminTab ? 'Admin / Security portal' : 'Sign in with your university email'}
          </Text>
        </View>

        <View style={styles.roleToggle}>
          <TouchableOpacity
            style={[styles.roleTab, !isAdminTab && styles.roleTabActive]}
            onPress={() => setLoginAs('student')}
          >
            <Text style={[styles.roleTabText, !isAdminTab && styles.roleTabTextActive]}>
              Login as Student
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.roleTab,
              isAdminTab && { ...styles.roleTabActive, backgroundColor: colors.primaryDark },
            ]}
            onPress={() => setLoginAs('admin')}
          >
            <Text style={[styles.roleTabText, isAdminTab && styles.roleTabTextActive]}>
              Login as Admin
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>
            {isAdminTab ? 'Admin Email' : 'University Email'}
          </Text>
          <TextInput
            style={[styles.input, emailError && styles.inputError]}
            placeholder="e.g. student@university.ac.zw"
            placeholderTextColor={colors.grey}
            value={email}
            onChangeText={onEmailChange}
            onBlur={onEmailBlur}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {!!emailError && <Text style={styles.errorText}>{emailError}</Text>}

          <Text style={styles.label}>Password</Text>
          <PasswordInput
            placeholder="Enter your password"
            placeholderTextColor={colors.grey}
            value={password}
            onChangeText={setPassword}
          />

          <TouchableOpacity
            style={[
              styles.signInButton,
              isAdminTab && { backgroundColor: colors.primaryDark },
              loading && styles.buttonDisabled,
            ]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text style={styles.signInButtonText}>
                {isAdminTab ? 'Sign In as Admin' : 'Sign In as Student'}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity style={styles.forgotPassword} onPress={() => navigation.navigate('ForgotPassword')}>
            <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
          </TouchableOpacity>

          {isAdminTab ? (
            <Text style={styles.adminNote}>
              Admin accounts are issued by campus IT. They cannot be self-registered.
            </Text>
          ) : (
            <>
              <View style={styles.divider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerText}>OR</Text>
                <View style={styles.dividerLine} />
              </View>

              <TouchableOpacity
                style={styles.createAccountButton}
                onPress={() => navigation.navigate('Register')}
              >
                <Text style={styles.createAccountText}>Create New Student Account</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const createStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  header: { alignItems: 'center', marginBottom: 32 },
  logo: { marginBottom: 20 },
  title: { fontSize: 24, fontWeight: '700', color: colors.text, marginBottom: 4 },
  subtitle: { fontSize: 14, color: colors.textSecondary },
  form: { width: '100%' },
  label: { fontSize: 14, fontWeight: '500', color: colors.text, marginBottom: 6, marginTop: 12 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 14,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.greyLight,
  },
  inputError: {
    borderColor: colors.danger,
    borderWidth: 1.5,
  },
  errorText: {
    color: colors.dangerText,
    fontSize: 12,
    marginTop: 6,
  },
  signInButton: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 24,
  },
  buttonDisabled: { opacity: 0.7 },
  signInButtonText: { color: colors.white, fontSize: 16, fontWeight: '600' },
  forgotPassword: { alignItems: 'center', marginTop: 16 },
  forgotPasswordText: { color: colors.link, fontSize: 14 },
  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: 24 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.border },
  dividerText: { marginHorizontal: 12, color: colors.grey, fontSize: 14 },
  createAccountButton: {
    borderWidth: 1.5,
    borderColor: colors.primary,
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  createAccountText: { color: colors.link, fontSize: 16, fontWeight: '600' },
  roleToggle: {
    flexDirection: 'row',
    backgroundColor: colors.greyLight,
    borderRadius: 10,
    padding: 4,
    marginBottom: 16,
  },
  roleTab: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  roleTabActive: {
    backgroundColor: colors.primary,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
  },
  roleTabText: { fontSize: 14, fontWeight: '600', color: colors.textSecondary },
  roleTabTextActive: { color: colors.white },
  adminNote: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 20,
    fontStyle: 'italic',
  },
});

export default LoginScreen;
