import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, SafeAreaView,
  KeyboardAvoidingView, Platform, Alert, ActivityIndicator,
} from 'react-native';
import { useThemedStyles } from '../context/ThemeContext';
import ScreenHeader from '../components/ScreenHeader';
import { useAuth } from '../context/AuthContext';
import { updateProfile } from '../services/api';
import {
  validateProfile, minContactsForRole, contactRowsFor, MAX_CONTACTS,
} from '../utils/profileForm';

const EditProfileScreen = ({ navigation }) => {
  const { styles, colors } = useThemedStyles(createStyles);
  const { user, updateUser } = useAuth();
  const minContacts = minContactsForRole(user?.role);

  // The form always starts from the saved profile, never from an earlier
  // abandoned edit.
  const initial = useMemo(() => ({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    contacts: contactRowsFor(user?.emergencyContacts, minContacts),
  }), []); // eslint-disable-line react-hooks/exhaustive-deps -- snapshot taken once on open

  const [fullName, setFullName] = useState(initial.fullName);
  const [phone, setPhone] = useState(initial.phone);
  const [contacts, setContacts] = useState(initial.contacts);
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const savedRef = useRef(false);

  const { valid, errors, cleaned } = useMemo(
    () => validateProfile({ fullName, phone, contacts }, { minContacts }),
    [fullName, phone, contacts, minContacts],
  );

  const dirty = fullName !== initial.fullName
    || phone !== initial.phone
    || JSON.stringify(contacts) !== JSON.stringify(initial.contacts);

  // Ask before throwing away edits, however the user tries to leave.
  useEffect(() => {
    navigation.setOptions({ gestureEnabled: !dirty });
    return navigation.addListener('beforeRemove', (e) => {
      if (!dirty || savedRef.current) return;
      e.preventDefault();
      Alert.alert('Discard Changes?', 'Your changes have not been saved.', [
        { text: 'Keep Editing', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: () => navigation.dispatch(e.data.action) },
      ]);
    });
  }, [navigation, dirty]);

  const updateContact = (index, field, value) => {
    setContacts((prev) => prev.map((c, i) => (i === index ? { ...c, [field]: value } : c)));
  };

  const removeContact = (index) => {
    setContacts((prev) => {
      const next = prev.filter((_, i) => i !== index);
      return next.length ? next : [{ name: '', phone: '' }];
    });
  };

  const handleSave = async () => {
    setSubmitted(true);
    setFormError('');
    if (!valid) {
      setFormError('Some details need fixing. Check the messages in red above.');
      return;
    }
    setSaving(true);
    try {
      // Staff with no phone number on file: leave the field out, since the
      // server rejects an empty phone.
      const payload = cleaned.phone ? cleaned : { fullName: cleaned.fullName, emergencyContacts: cleaned.emergencyContacts };
      await updateProfile(payload);
      await updateUser(payload);
      savedRef.current = true;
      navigation.goBack();
    } catch (error) {
      setFormError(error?.message || 'Could not save your profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const show = (message) => (submitted && !!message ? <Text style={styles.errorText}>{message}</Text> : null);
  const errorStyle = (message) => (submitted && message ? styles.inputError : null);

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title="Edit Profile" onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.label}>Full name</Text>
          <TextInput
            style={[styles.input, errorStyle(errors.fullName)]}
            placeholder="e.g. Tariro Moyo"
            placeholderTextColor={colors.grey}
            value={fullName}
            onChangeText={setFullName}
            autoCapitalize="words"
            accessibilityLabel="Full name"
          />
          {show(errors.fullName)}

          <Text style={styles.label}>Phone number</Text>
          <TextInput
            style={[styles.input, errorStyle(errors.phone)]}
            placeholder="+263 77 123 4567"
            placeholderTextColor={colors.grey}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            accessibilityLabel="Phone number"
          />
          {show(errors.phone)}

          <Text style={styles.sectionTitle}>Emergency contacts</Text>
          <Text style={styles.sectionHint}>
            {minContacts > 0
              ? `People the app helps you text when you send an SOS. At least ${minContacts}, up to ${MAX_CONTACTS}.`
              : `Optional for staff accounts. Up to ${MAX_CONTACTS}.`}
          </Text>

          {contacts.map((c, index) => (
            <View key={index} style={styles.contactCard}>
              <View style={styles.contactHeader}>
                <Text style={styles.contactTitle}>Contact {index + 1}</Text>
                {(contacts.length > Math.max(minContacts, 1) || c.name || c.phone) && (
                  <TouchableOpacity
                    onPress={() => removeContact(index)}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove contact ${index + 1}`}
                  >
                    <Text style={styles.removeText}>Remove</Text>
                  </TouchableOpacity>
                )}
              </View>
              <TextInput
                style={[styles.input, errorStyle(errors.contacts[index]?.name)]}
                placeholder="Name (e.g. Mum, Roommate)"
                placeholderTextColor={colors.grey}
                value={c.name}
                onChangeText={(v) => updateContact(index, 'name', v)}
                accessibilityLabel={`Contact ${index + 1} name`}
              />
              {show(errors.contacts[index]?.name)}
              <TextInput
                style={[styles.input, { marginTop: 8 }, errorStyle(errors.contacts[index]?.phone)]}
                placeholder="+263 77 123 4567"
                placeholderTextColor={colors.grey}
                value={c.phone}
                onChangeText={(v) => updateContact(index, 'phone', v)}
                keyboardType="phone-pad"
                accessibilityLabel={`Contact ${index + 1} phone number`}
              />
              {show(errors.contacts[index]?.phone)}
            </View>
          ))}
          {show(errors.contactsGeneral)}

          {contacts.length < MAX_CONTACTS && (
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => setContacts((prev) => [...prev, { name: '', phone: '' }])}
              accessibilityRole="button"
            >
              <Text style={styles.addButtonText}>+ Add Another Contact</Text>
            </TouchableOpacity>
          )}

          {!!formError && (
            <View style={styles.formError} accessibilityLiveRegion="polite">
              <Text style={styles.formErrorText}>{formError}</Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.saveButton, (saving || !dirty) && styles.buttonDisabled]}
            onPress={handleSave}
            disabled={saving || !dirty}
            accessibilityRole="button"
            accessibilityState={{ disabled: saving || !dirty }}
          >
            {saving
              ? <ActivityIndicator color={colors.white} />
              : <Text style={styles.saveButtonText}>{dirty ? 'Save Changes' : 'No Changes to Save'}</Text>}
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
  input: {
    borderWidth: 1, borderColor: colors.border, borderRadius: 8,
    padding: 12, fontSize: 15, backgroundColor: colors.surface, color: colors.text,
  },
  inputError: { borderColor: colors.danger, borderWidth: 1.5 },
  errorText: { color: colors.dangerText, fontSize: 12, marginTop: 4 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 28 },
  sectionHint: { fontSize: 13, color: colors.textSecondary, marginTop: 4, marginBottom: 4, lineHeight: 18 },
  contactCard: {
    borderWidth: 1, borderColor: colors.border, borderRadius: 10,
    padding: 12, marginTop: 10, backgroundColor: colors.surface,
  },
  contactHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  contactTitle: { fontSize: 13, fontWeight: '700', color: colors.link },
  removeText: { fontSize: 13, color: colors.dangerText, fontWeight: '600' },
  addButton: {
    borderWidth: 1, borderColor: colors.primary, borderStyle: 'dashed',
    borderRadius: 8, padding: 12, alignItems: 'center', marginTop: 12,
  },
  addButtonText: { color: colors.link, fontSize: 14, fontWeight: '600' },
  formError: {
    backgroundColor: colors.dangerBg, borderRadius: 8, padding: 12, marginTop: 20,
    borderLeftWidth: 4, borderLeftColor: colors.danger,
  },
  formErrorText: { color: colors.onDangerBg, fontSize: 13, fontWeight: '500' },
  saveButton: {
    backgroundColor: colors.primary, borderRadius: 8, padding: 16, alignItems: 'center', marginTop: 24,
  },
  buttonDisabled: { opacity: 0.6 },
  saveButtonText: { color: colors.white, fontSize: 16, fontWeight: '600' },
});

export default EditProfileScreen;
