import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useThemedStyles } from '../../context/ThemeContext';

/**
 * Who an SOS reaches, and how. The two channels are shown separately because
 * they are not equivalent: the control room gets the alert and live location
 * automatically, while emergency contacts only get a text message that the
 * student has to send from their own messaging app.
 */
const ContactList = ({ user, variant = 'light' }) => {
  const { styles, colors } = useThemedStyles(createStyles);
  const dark = variant === 'dark';
  const contacts = Array.isArray(user?.emergencyContacts) ? user.emergencyContacts : [];
  const row = [styles.row, dark && styles.rowDark];
  const text = [styles.text, dark && styles.textDark];
  const label = [styles.label, dark && styles.labelDark];
  return (
    <View>
      <Text style={label}>Alerted automatically, with your live location</Text>
      <View style={row}><Text style={text}>Campus Security Control Room</Text></View>

      <Text style={[label, styles.labelSpaced]}>Texted from your phone — you press Send</Text>
      {contacts.map((c, i) => (
        <View key={`${c.phone}-${i}`} style={row}>
          <Text style={text}>{c.name} — {c.phone}</Text>
        </View>
      ))}
      {contacts.length === 0 && (
        <View style={row}>
          <Text style={[text, !dark && { color: colors.dangerText }]}>
            {dark ? 'No emergency contacts configured' : 'No emergency contacts — add them in Settings'}
          </Text>
        </View>
      )}
    </View>
  );
};

const createStyles = (colors) => StyleSheet.create({
  label: {
    fontSize: 11, fontWeight: '700', color: colors.textSecondary,
    textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 6,
  },
  labelDark: { color: 'rgba(255,255,255,0.8)' },
  labelSpaced: { marginTop: 6 },
  row: {
    borderWidth: 1, borderColor: colors.border, borderRadius: 8,
    padding: 12, width: '100%', marginBottom: 8, backgroundColor: colors.greyLight,
  },
  rowDark: { borderWidth: 0, backgroundColor: 'rgba(255,255,255,0.1)' },
  text: { fontSize: 13, color: colors.text, textAlign: 'center' },
  textDark: { color: colors.white },
});

export default ContactList;
