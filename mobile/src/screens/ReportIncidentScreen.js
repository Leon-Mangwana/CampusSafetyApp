import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, ActivityIndicator, SafeAreaView,
} from 'react-native';
import * as Location from 'expo-location';
import { INCIDENT_TYPES, SEVERITY_LEVELS } from '../constants/theme';
import { useThemedStyles } from '../context/ThemeContext';
import ScreenHeader from '../components/ScreenHeader';
import LocationPickerModal from '../components/LocationPickerModal';
import { useAuth } from '../context/AuthContext';
import { submitIncidentReport } from '../services/api';
import { addMyReport } from '../services/myReports';
import { getReportDraft, saveReportDraft, clearReportDraft } from '../services/reportDraft';
import { severityForReport, isLikelyEnglish, seemsLikeIncidentDescription } from '../utils/severityClassifier';

// Short rationale shown next to the auto-detected severity so the reporter
// understands what the system inferred.
const SEVERITY_HINTS = {
  low: 'No immediate danger',
  medium: 'Concerning, not life-threatening',
  high: 'Active threat / injury — security alerted',
};

const SEVERITY_LABEL = { low: 'Low', medium: 'Medium', high: 'High' };

const ReportIncidentScreen = ({ navigation }) => {
  const { styles, colors } = useThemedStyles(createStyles);
  const { user } = useAuth();
  const [incidentType, setIncidentType] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState(null);
  // 'gps' = from the phone, 'manual' = chosen on the map, null = none yet.
  const [locationSource, setLocationSource] = useState(null);
  const [locationText, setLocationText] = useState('Detecting location...');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  // A slow GPS fix must not overwrite a spot the reporter has since chosen.
  const manualRef = useRef(false);

  // Unsent text is kept on the phone (services/reportDraft.js) so it survives
  // a lost connection or the app being closed.
  const uid = user?.uid;
  const [draftRestored, setDraftRestored] = useState(false);
  const draftReadyRef = useRef(false);
  const sentRef = useRef(false);
  const typedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    getReportDraft(uid).then((draft) => {
      if (cancelled) return;
      // Don't overwrite anything typed while the draft was loading.
      if (draft && !typedRef.current) {
        setIncidentType(draft.type);
        setDescription(draft.description);
        setDraftRestored(true);
      }
      draftReadyRef.current = true;
    });
    return () => { cancelled = true; };
  }, [uid]);

  useEffect(() => {
    if (!draftReadyRef.current || sentRef.current) return undefined;
    const timer = setTimeout(() => {
      if (!sentRef.current) saveReportDraft(uid, { type: incidentType, description });
    }, 400);
    return () => clearTimeout(timer);
  }, [uid, incidentType, description]);

  const discardDraft = () => {
    setIncidentType('');
    setDescription('');
    setDraftRestored(false);
    clearReportDraft(uid);
  };

  // Severity is derived, never picked by the student. It updates live as the
  // user types or changes incident type. We still show it so the reporter
  // can see how the system read their report.
  const { severity, source: severitySource } = useMemo(
    () => severityForReport(description, incidentType),
    [description, incidentType]
  );
  const severityColor = useMemo(() => {
    const entry = SEVERITY_LEVELS.find((s) => s.value === severity);
    return entry?.color || colors.grey;
  }, [severity, colors.grey]);
  const hasEnoughText = description.trim().length >= 10;
  const isEnglish = useMemo(() => isLikelyEnglish(description), [description]);
  const looksLikeIncident = useMemo(
    () => seemsLikeIncidentDescription(description),
    [description]
  );
  // Other languages are accepted (people report in the language they think
  // in when frightened); the reporter is just told what that changes.
  const showLanguageNote = hasEnoughText && !isEnglish;
  // The off-topic check only understands English.
  const showOffTopicWarning = hasEnoughText && isEnglish && !looksLikeIncident;
  const severityIsValid = hasEnoughText && (isEnglish || !!incidentType);

  useEffect(() => {
    getLocation(false);
  }, []);

  // `userAsked` is true when the reporter pressed "Use my location", which
  // replaces a spot chosen on the map; the automatic attempt on open does not.
  const getLocation = async (userAsked) => {
    if (userAsked) {
      manualRef.current = false;
      setLocation(null);
      setLocationSource(null);
      setLocationText('Detecting location...');
    }
    const fail = (message) => { if (!manualRef.current) setLocationText(message); };
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        fail('Location permission is off. Choose the place on the map instead.');
        return;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      if (manualRef.current) return;
      setLocation({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
      setLocationSource('gps');
      const acc = Number.isFinite(loc.coords.accuracy) ? ` (accurate to ±${Math.round(loc.coords.accuracy)} m)` : '';
      setLocationText(`Using your current location${acc}`);
    } catch (error) {
      fail('Could not get your location. Choose the place on the map instead.');
    }
  };

  const handlePicked = (coords) => {
    manualRef.current = true;
    setLocation(coords);
    setLocationSource('manual');
    setLocationText('Using the place you chose on the map');
    setPickerOpen(false);
  };

  const handleSubmit = async () => {
    if (!incidentType) {
      Alert.alert('Error', 'Please select an incident type.');
      return;
    }
    if (!description.trim() || description.trim().length < 10) {
      Alert.alert('Error', 'Please provide a description (at least 10 characters).');
      return;
    }
    if (!location) {
      Alert.alert(
        'Where Did It Happen?',
        'Your location is not available. Choose the place on the map so security knows where to go.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Choose on Map', onPress: () => setPickerOpen(true) },
        ]
      );
      return;
    }

    setLoading(true);
    try {
      // Severity is recomputed on the server from the same classifier; the
      // on-screen badge is a preview only.
      const result = await submitIncidentReport({
        type: incidentType,
        description: description.trim(),
        latitude: location.latitude,
        longitude: location.longitude,
        locationSource: locationSource || 'gps',
      });

      sentRef.current = true;
      await clearReportDraft(uid);

      // Remember the ID on this phone only, so the status can be shown under
      // "My Reports" without the server knowing who sent the report.
      await addMyReport(user?.uid, {
        incidentId: result?.incidentId,
        type: incidentType,
        timestamp: new Date().toISOString(),
      });

      Alert.alert(
        'Report Submitted',
        'Your incident report has been submitted anonymously. You can follow its progress under My Reports.',
        [
          { text: 'View My Reports', onPress: () => navigation.replace('MyReports') },
          { text: 'Done', style: 'cancel', onPress: () => navigation.goBack() },
        ]
      );
    } catch (error) {
      if (error?.code === 'network' || error?.code === 'timeout') {
        await saveReportDraft(uid, { type: incidentType, description });
        Alert.alert(
          'Not Sent — No Connection',
          'Your report could not be sent. It is saved on this phone: come back to this screen when you are online and send it again. If someone is in danger now, call campus security.',
        );
      } else {
        Alert.alert('Error', error.message || 'Failed to submit report. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScreenHeader title="Report Incident" onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.sectionTitle}>Report an Incident</Text>
        <Text style={styles.anonymousNote}>Your identity will remain anonymous</Text>

        {draftRestored && (
          <View style={styles.draftBanner}>
            <Text style={styles.draftText}>We kept the report you had not sent yet.</Text>
            <TouchableOpacity onPress={discardDraft} accessibilityRole="button" accessibilityLabel="Discard the saved report">
              <Text style={styles.draftDiscard}>Discard</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Incident Type */}
        <Text style={styles.label}>Incident Type *</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.typeScroll}>
          {INCIDENT_TYPES.map((type) => (
            <TouchableOpacity
              key={type.value}
              style={[
                styles.typeChip,
                incidentType === type.value && styles.typeChipSelected,
              ]}
              onPress={() => { typedRef.current = true; setIncidentType(type.value); }}
            >
              <Text
                style={[
                  styles.typeChipText,
                  incidentType === type.value && styles.typeChipTextSelected,
                ]}
              >
                {type.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Description (drives auto-classification, so show it before the
            detected severity) */}
        <Text style={styles.label}>Description *</Text>
        <Text style={styles.severityHelp}>
          Describe what happened. English is best — the app uses it to work out the severity for you.
        </Text>
        <TextInput
          style={styles.textArea}
          placeholder="e.g. I saw someone breaking a window at the library entrance..."
          placeholderTextColor={colors.grey}
          value={description}
          onChangeText={(v) => { typedRef.current = true; setDescription(v); }}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />
        {showLanguageNote && (
          <View style={styles.offTopicBanner} accessibilityLiveRegion="polite">
            <Text style={styles.offTopicText}>
              This doesn't look like English. You can still send it and security will read it, but
              the app can't work out the severity from the text, so it is set from the incident
              type you picked.
            </Text>
          </View>
        )}

        {/* Auto-detected severity (read-only) */}
        <Text style={styles.label}>Detected Severity</Text>
        <View
          style={[
            styles.severityBadge,
            {
              borderColor: severityIsValid ? severityColor : colors.border,
              backgroundColor: severityIsValid ? severityColor + '15' : colors.greyLight,
            },
          ]}
        >
          <View style={[styles.severityDot, { backgroundColor: severityIsValid ? severityColor : colors.grey }]} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.severityBadgeText, { color: severityIsValid ? severityColor : colors.textSecondary }]}>
              {!hasEnoughText
                ? 'Awaiting description...'
                : !severityIsValid
                  ? 'Pick an incident type...'
                  : SEVERITY_LABEL[severity]}
            </Text>
            <Text style={styles.severityBadgeHint}>
              {!severityIsValid
                ? 'Severity is worked out once you have described what happened.'
                : severitySource === 'type'
                  ? 'Set from the incident type — security will read your description'
                  : SEVERITY_HINTS[severity]}
            </Text>
          </View>
        </View>

        {showOffTopicWarning && (
          <View style={styles.offTopicBanner}>
            <Text style={styles.offTopicText}>
              ⚠ Your description doesn't appear to describe a specific incident.
              Please mention what happened (e.g. "I saw someone breaking a window
              at the library"). Off-topic descriptions are classified as Low.
            </Text>
          </View>
        )}

        {/* Location */}
        <Text style={styles.label}>Location *</Text>
        <View style={styles.locationBox}>
          <Text style={styles.locationText} accessibilityLiveRegion="polite">{locationText}</Text>
          <View style={styles.locationActions}>
            <TouchableOpacity
              style={styles.locationButton}
              onPress={() => getLocation(true)}
              accessibilityRole="button"
            >
              <Text style={styles.locationButtonText}>Use My Location</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.locationButton}
              onPress={() => setPickerOpen(true)}
              accessibilityRole="button"
            >
              <Text style={styles.locationButtonText}>
                {locationSource === 'manual' ? 'Change on Map' : 'Choose on Map'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
        <Text style={styles.privacyNote}>
          Somewhere else now? Choose the place where it happened on the map.
        </Text>
        <Text style={styles.privacyNote}>
          Your exact position is only visible to campus security. Students see hotspots aggregated to roughly 55 m.
        </Text>

        {/* Submit */}
        <TouchableOpacity
          style={[styles.submitButton, loading && styles.buttonDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.submitButtonText}>Submit Report Anonymously</Text>
          )}
        </TouchableOpacity>
      </ScrollView>

      <LocationPickerModal
        visible={pickerOpen}
        initial={location}
        initialIsPick={locationSource === 'manual'}
        onCancel={() => setPickerOpen(false)}
        onConfirm={handlePicked}
      />
    </SafeAreaView>
  );
};

const createStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  content: { padding: 20, paddingBottom: 40 },
  sectionTitle: { fontSize: 20, fontWeight: '700', color: colors.text },
  anonymousNote: { fontSize: 13, color: colors.textSecondary, marginTop: 4, marginBottom: 20 },
  draftBanner: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: colors.infoBg, borderRadius: 8, padding: 12, marginBottom: 4,
    borderLeftWidth: 4, borderLeftColor: colors.primary,
  },
  draftText: { flex: 1, fontSize: 13, color: colors.text, marginRight: 12 },
  draftDiscard: { fontSize: 13, fontWeight: '700', color: colors.link },
  label: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 8, marginTop: 16 },
  typeScroll: { marginBottom: 8 },
  typeChip: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 8,
  },
  typeChipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  typeChipText: { fontSize: 13, color: colors.text, fontWeight: '500' },
  typeChipTextSelected: { color: colors.white },
  severityHelp: { fontSize: 12, color: colors.textSecondary, marginBottom: 10, marginTop: -2 },
  severityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  severityDot: {
    width: 12, height: 12, borderRadius: 6, marginRight: 12,
  },
  severityBadgeText: { fontSize: 15, fontWeight: '700' },
  severityBadgeHint: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  offTopicBanner: {
    backgroundColor: colors.warningBg, borderRadius: 8, padding: 12,
    borderLeftWidth: 4, borderLeftColor: colors.warning, marginTop: 10,
  },
  offTopicText: { color: colors.onWarningBg, fontSize: 12, lineHeight: 17, fontWeight: '500' },
  textArea: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 14,
    fontSize: 15,
    minHeight: 100,
    backgroundColor: colors.greyLight,
    color: colors.text,
  },
  locationBox: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    padding: 14,
    backgroundColor: colors.greyLight,
  },
  locationText: { fontSize: 13, color: colors.text },
  locationActions: { flexDirection: 'row', gap: 10, marginTop: 12 },
  locationButton: {
    flex: 1, borderWidth: 1.5, borderColor: colors.primary, borderRadius: 8,
    paddingVertical: 10, alignItems: 'center', backgroundColor: colors.surface,
  },
  locationButtonText: { fontSize: 13, color: colors.link, fontWeight: '600' },
  privacyNote: { fontSize: 11, color: colors.textSecondary, marginTop: 6, lineHeight: 15 },
  submitButton: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 28,
  },
  buttonDisabled: { opacity: 0.7 },
  submitButtonText: { color: colors.white, fontSize: 16, fontWeight: '600' },
});

export default ReportIncidentScreen;
