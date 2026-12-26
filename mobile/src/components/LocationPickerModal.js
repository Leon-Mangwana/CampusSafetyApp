import React, { useEffect, useRef, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, SafeAreaView } from 'react-native';
import { DEFAULT_CAMPUS } from '../constants/theme';
import { useThemedStyles } from '../context/ThemeContext';
import ScreenHeader from './ScreenHeader';
import LeafletMap from './LeafletMap';

/**
 * Full-screen map for choosing where an incident happened, for when GPS is
 * off, denied or wrong (the reporter has since moved away).
 *
 * `initial` centres the map and, when `initialIsPick` is set, shows the
 * previously chosen spot. `onConfirm` receives { latitude, longitude }.
 */
const LocationPickerModal = ({ visible, initial, initialIsPick, onCancel, onConfirm }) => {
  const { styles } = useThemedStyles(createStyles);
  const mapRef = useRef(null);
  const [picked, setPicked] = useState(null);

  useEffect(() => {
    if (visible) setPicked(initialIsPick && initial ? initial : null);
  }, [visible, initial, initialIsPick]);

  const centre = initial || DEFAULT_CAMPUS;

  const handleReady = () => {
    if (!initial) return;
    mapRef.current?.post(initialIsPick
      ? { type: 'pick', latitude: initial.latitude, longitude: initial.longitude }
      : { type: 'userLocation', latitude: initial.latitude, longitude: initial.longitude });
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onCancel}>
      <SafeAreaView style={styles.container}>
        <ScreenHeader title="Choose Location" onBack={onCancel} />
        {visible && (
          <LeafletMap
            ref={mapRef}
            latitude={centre.latitude}
            longitude={centre.longitude}
            zoom={17}
            pickable
            onPick={setPicked}
            onReady={handleReady}
          />
        )}
        <View style={styles.footer}>
          <Text style={styles.hint} accessibilityLiveRegion="polite">
            {picked
              ? 'Tap somewhere else to move the marker.'
              : 'Tap the map where the incident happened. Pinch to zoom.'}
          </Text>
          <TouchableOpacity
            style={[styles.button, !picked && styles.buttonDisabled]}
            onPress={() => picked && onConfirm(picked)}
            disabled={!picked}
            accessibilityRole="button"
          >
            <Text style={styles.buttonText}>Use This Location</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const createStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  footer: { padding: 16, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.surface },
  hint: { fontSize: 13, color: colors.textSecondary, textAlign: 'center', marginBottom: 12 },
  button: { backgroundColor: colors.primary, borderRadius: 8, padding: 16, alignItems: 'center' },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: colors.white, fontSize: 16, fontWeight: '600' },
});

export default LocationPickerModal;
