import React, { useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, Animated, SafeAreaView, ActivityIndicator, ScrollView,
} from 'react-native';
import { useThemedStyles } from '../../context/ThemeContext';
import { getSecurityNumber, getSecurityLabel, POLICE_NUMBER } from '../../constants/emergencyNumbers';
import { dial } from '../../utils/dial';
import ContactList from './ContactList';
import ScreenHeader from '../../components/ScreenHeader';

// The headline only ever claims what the server has confirmed.
const headlineFor = (backendStatus, responded) => {
  if (backendStatus === 'failed') return 'Not sent yet — retry or call security';
  if (backendStatus === 'pending') return 'Contacting campus security…';
  return responded ? 'Security is responding' : 'Security has been alerted';
};

const SOSActiveView = ({
  user, onBack, backendStatus, serverStatus, locationLine, onRetry, onCancel, onTextContacts,
}) => {
  const { styles, colors } = useThemedStyles(createStyles);
  const responded = backendStatus === 'notified' && serverStatus === 'responded';
  const hasContacts = Array.isArray(user?.emergencyContacts) && user.emergencyContacts.length > 0;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.15, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [pulseAnim]);

  return (
    <SafeAreaView style={styles.container}>
      {/* Going back does not cancel the alert; it stays active until cancelled below. */}
      <ScreenHeader title="Emergency SOS" color={colors.dangerDark} onBack={onBack} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
      <Text style={styles.title}>SOS ACTIVE</Text>
      <Text style={styles.subtitle} accessibilityLiveRegion="polite">{headlineFor(backendStatus, responded)}</Text>

      <Animated.View style={[styles.circle, { transform: [{ scale: pulseAnim }] }]}>
        <Text style={styles.circleText}>SOS</Text>
        <Text style={styles.circleSubtext}>ACTIVE</Text>
      </Animated.View>

      <View
        style={[
          styles.status,
          backendStatus === 'notified' && { backgroundColor: 'rgba(76, 175, 80, 0.25)' },
          responded && { backgroundColor: 'rgba(76, 175, 80, 0.5)' },
          backendStatus === 'failed' && { backgroundColor: 'rgba(255, 235, 59, 0.25)' },
        ]}
        accessibilityLiveRegion="polite"
      >
        {backendStatus === 'pending' && (
          <>
            <ActivityIndicator color={colors.white} size="small" style={{ marginRight: 8 }} />
            <Text style={styles.statusText}>Notifying campus security…</Text>
          </>
        )}
        {backendStatus === 'notified' && (
          <Text style={[styles.statusText, { flex: 1 }]}>
            {responded
              ? '✓ An officer has accepted your alert and is responding'
              : '✓ Security notified — waiting for an officer to respond'}
          </Text>
        )}
        {backendStatus === 'failed' && (
          <>
            <Text style={[styles.statusText, { flex: 1 }]}>⚠ Could not reach security</Text>
            <TouchableOpacity onPress={onRetry} style={styles.retryButton} accessibilityRole="button" accessibilityLabel="Retry sending SOS">
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </>
        )}
      </View>

      <View style={styles.infoBox}>
        <ContactList user={user} variant="dark" />
        {hasContacts && (
          <TouchableOpacity
            style={styles.textContactsButton}
            onPress={onTextContacts}
            accessibilityRole="button"
            accessibilityLabel="Open a text message to my emergency contacts"
          >
            <Text style={styles.textContactsText}>Text my contacts</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.callRow}>
        <TouchableOpacity style={styles.callBtn} onPress={() => dial(getSecurityNumber(), getSecurityLabel())} accessibilityRole="button" accessibilityLabel={`Call ${getSecurityLabel()}`}>
          <Text style={styles.callText}>Call Security</Text>
          <Text style={styles.callNumber}>{getSecurityNumber()}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.callBtn} onPress={() => dial(POLICE_NUMBER, 'Police')} accessibilityRole="button" accessibilityLabel="Call police">
          <Text style={styles.callText}>Call Police</Text>
          <Text style={styles.callNumber}>{POLICE_NUMBER}</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.coords}>Location: {locationLine}</Text>

      <TouchableOpacity style={styles.cancelButton} onPress={onCancel} accessibilityRole="button">
        <Text style={styles.cancelText}>Cancel SOS</Text>
      </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const createStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.dangerDark },
  scroll: { paddingBottom: 32 },
  title: { fontSize: 28, fontWeight: '800', color: colors.white, textAlign: 'center', marginTop: 16 },
  subtitle: { fontSize: 16, color: 'rgba(255,255,255,0.8)', textAlign: 'center', marginTop: 4 },
  circle: {
    width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginVertical: 32,
    borderWidth: 3, borderColor: 'rgba(255,255,255,0.4)',
  },
  circleText: { color: colors.white, fontSize: 36, fontWeight: '800' },
  circleSubtext: { color: 'rgba(255,255,255,0.8)', fontSize: 14, fontWeight: '600' },
  status: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 8, marginHorizontal: 24, marginBottom: 16, paddingVertical: 10, paddingHorizontal: 14,
  },
  statusText: { color: colors.white, fontSize: 13, fontWeight: '600' },
  // White buttons on the red screen: the same in both themes.
  retryButton: { backgroundColor: colors.white, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 6 },
  retryText: { color: colors.danger, fontSize: 13, fontWeight: '700' },
  infoBox: { backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 12, padding: 16, marginHorizontal: 24 },
  textContactsButton: {
    backgroundColor: colors.white, borderRadius: 8, paddingVertical: 10, alignItems: 'center', marginTop: 4,
  },
  textContactsText: { color: colors.dangerDark, fontSize: 14, fontWeight: '700' },
  callRow: { flexDirection: 'row', marginHorizontal: 24, marginTop: 16, gap: 12 },
  callBtn: {
    flex: 1, backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: 10, padding: 14,
    alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)',
  },
  callText: { color: colors.white, fontSize: 14, fontWeight: '700' },
  callNumber: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 2 },
  coords: { color: 'rgba(255,255,255,0.7)', fontSize: 12, textAlign: 'center', marginTop: 16 },
  cancelButton: {
    borderWidth: 2, borderColor: colors.white, borderRadius: 8, padding: 14,
    marginHorizontal: 40, marginTop: 24, alignItems: 'center',
  },
  cancelText: { color: colors.white, fontSize: 16, fontWeight: '600' },
});

export default SOSActiveView;
