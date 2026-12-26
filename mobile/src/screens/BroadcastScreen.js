import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, SafeAreaView,
  KeyboardAvoidingView, Platform, Alert, ActivityIndicator,
} from 'react-native';
import { useThemedStyles } from '../context/ThemeContext';
import ScreenHeader from '../components/ScreenHeader';
import { sendBroadcast } from '../services/api';

const MAX_TITLE = 60;
const MIN_MESSAGE = 5;
const MAX_MESSAGE = 300;

const AUDIENCES = [
  { value: 'everyone', label: 'Everyone', describe: 'every student and staff member' },
  { value: 'students', label: 'Students', describe: 'every student' },
  { value: 'staff', label: 'Staff', describe: 'security and admin staff only' },
];

/** Staff only: send an announcement to every phone in the chosen audience. */
const BroadcastScreen = ({ navigation }) => {
  const { styles, colors } = useThemedStyles(createStyles);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [audience, setAudience] = useState('everyone');
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState('');

  const audienceInfo = AUDIENCES.find((a) => a.value === audience);

  const send = async () => {
    setSending(true);
    setFormError('');
    try {
      const result = await sendBroadcast({ title: title.trim(), message: message.trim(), audience });
      const reached = result?.push?.sent ?? 0;
      Alert.alert(
        'Announcement Sent',
        `Delivered to ${result?.recipients ?? 0} accounts. ${reached} phone${reached === 1 ? '' : 's'} received a push notification; everyone else will see it on their Alerts tab.`,
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
    } catch (error) {
      setFormError(error?.message || 'Could not send the announcement. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const handleSend = () => {
    const trimmedTitle = title.trim();
    const trimmedMessage = message.trim();
    if (trimmedMessage.length < MIN_MESSAGE) {
      setFormError(`Write a message of at least ${MIN_MESSAGE} characters.`);
      return;
    }
    if (trimmedTitle && trimmedTitle.length < 3) {
      setFormError('The title must be at least 3 characters, or leave it empty.');
      return;
    }
    Alert.alert(
      'Send Announcement?',
      `This goes to ${audienceInfo.describe} straight away and cannot be recalled.\n\n"${trimmedMessage}"`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Send', onPress: send },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title="Send Announcement" onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.intro}>
            Use this for things people need to know now: a closed gate, an area to avoid, an all-clear.
            For an emergency involving one person, respond to their SOS instead.
          </Text>

          <Text style={styles.label}>Send to</Text>
          <View style={styles.chipRow} accessibilityRole="radiogroup">
            {AUDIENCES.map((a) => {
              const selected = a.value === audience;
              return (
                <TouchableOpacity
                  key={a.value}
                  style={[styles.chip, selected && styles.chipSelected]}
                  onPress={() => setAudience(a.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{a.label}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.label}>Title (optional)</Text>
          <TextInput
            style={styles.input}
            placeholder="Campus Safety Announcement"
            placeholderTextColor={colors.grey}
            value={title}
            onChangeText={(v) => { setTitle(v); setFormError(''); }}
            maxLength={MAX_TITLE}
          />

          <Text style={styles.label}>Message *</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="e.g. The main gate is closed until 6pm. Use the east gate."
            placeholderTextColor={colors.grey}
            value={message}
            onChangeText={(v) => { setMessage(v); setFormError(''); }}
            maxLength={MAX_MESSAGE}
            multiline
            textAlignVertical="top"
          />
          <Text style={styles.counter}>{message.length}/{MAX_MESSAGE}</Text>

          {!!formError && (
            <View style={styles.formError} accessibilityLiveRegion="polite">
              <Text style={styles.formErrorText}>{formError}</Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.button, sending && styles.buttonDisabled]}
            onPress={handleSend}
            disabled={sending}
            accessibilityRole="button"
          >
            {sending
              ? <ActivityIndicator color={colors.white} />
              : <Text style={styles.buttonText}>Send to {audienceInfo.label}</Text>}
          </TouchableOpacity>
          <Text style={styles.footnote}>You can send up to 5 announcements an hour.</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const createStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  content: { padding: 20, paddingBottom: 40 },
  intro: { fontSize: 13, color: colors.textSecondary, lineHeight: 19 },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginTop: 20, marginBottom: 8 },
  chipRow: { flexDirection: 'row', gap: 8 },
  chip: {
    flex: 1, borderWidth: 1.5, borderColor: colors.border, borderRadius: 20,
    paddingVertical: 10, alignItems: 'center',
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, color: colors.text, fontWeight: '600' },
  chipTextSelected: { color: colors.white },
  input: {
    borderWidth: 1, borderColor: colors.border, borderRadius: 8, padding: 14,
    fontSize: 15, backgroundColor: colors.greyLight, color: colors.text,
  },
  textArea: { minHeight: 120 },
  counter: { fontSize: 12, color: colors.textSecondary, textAlign: 'right', marginTop: 4 },
  formError: {
    backgroundColor: colors.dangerBg, borderRadius: 8, padding: 12, marginTop: 16,
    borderLeftWidth: 4, borderLeftColor: colors.danger,
  },
  formErrorText: { color: colors.onDangerBg, fontSize: 13, fontWeight: '500' },
  button: { backgroundColor: colors.primary, borderRadius: 8, padding: 16, alignItems: 'center', marginTop: 24 },
  buttonDisabled: { opacity: 0.7 },
  buttonText: { color: colors.white, fontSize: 16, fontWeight: '600' },
  footnote: { fontSize: 12, color: colors.textSecondary, textAlign: 'center', marginTop: 10 },
});

export default BroadcastScreen;
