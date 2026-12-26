import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ScrollView, SafeAreaView, useWindowDimensions, Platform,
} from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { readableOnSurface } from '../constants/theme';
import { useThemedStyles } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useOnboarding } from '../context/OnboardingContext';
import { getPushPermissionStatus, requestPushPermission } from '../services/push';
import { slidesForRole, permissionCopyForRole } from './onboarding/slides';

const PERMISSION_LABEL = {
  granted: 'Allowed',
  denied: 'Not allowed — you can change this in your phone settings',
};

/** One permission: what it is for, and a button that triggers the system prompt. */
const PermissionCard = ({ icon, title, reason, status, onAllow, busy }) => {
  const { styles, colors } = useThemedStyles(createStyles);
  const granted = status === 'granted';
  const denied = status === 'denied';
  const unavailable = status === 'unavailable';
  return (
    <View style={styles.permissionCard}>
      <View style={styles.permissionHeader}>
        <Ionicons name={icon} size={22} color={colors.link} />
        <Text style={styles.permissionTitle}>{title}</Text>
        {granted && <Ionicons name="checkmark-circle" size={22} color={colors.successText} />}
      </View>
      <Text style={styles.permissionReason}>{reason}</Text>
      {granted || denied ? (
        <Text style={[styles.permissionStatus, denied && { color: colors.textSecondary }]}>
          {PERMISSION_LABEL[status]}
        </Text>
      ) : unavailable ? (
        <Text style={[styles.permissionStatus, { color: colors.textSecondary }]}>Not available on this device</Text>
      ) : (
        <TouchableOpacity
          style={[styles.allowButton, busy && styles.disabled]}
          onPress={onAllow}
          disabled={busy}
          accessibilityRole="button"
          accessibilityLabel={`Allow ${title.toLowerCase()}`}
        >
          <Text style={styles.allowButtonText}>Allow</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

/**
 * First-run introduction: a few pages on what the app does, then a page that
 * explains the two permissions before the system asks for them. Everything
 * can be skipped; nothing here is required to use the app.
 */
const OnboardingScreen = () => {
  const { styles, colors } = useThemedStyles(createStyles);
  const { user } = useAuth();
  const { complete } = useOnboarding();
  const { width } = useWindowDimensions();
  const scrollRef = useRef(null);
  const [page, setPage] = useState(0);
  const [notificationStatus, setNotificationStatus] = useState(null);
  const [locationStatus, setLocationStatus] = useState(null);
  const [busy, setBusy] = useState(false);

  const slides = slidesForRole(user?.role);
  const copy = permissionCopyForRole(user?.role);
  const pageCount = slides.length + 1; // + permissions
  const isLast = page === pageCount - 1;

  // Show what is already allowed (a returning user on a re-install, say).
  useEffect(() => {
    let cancelled = false;
    getPushPermissionStatus().then((status) => {
      if (!cancelled) setNotificationStatus(status || 'unavailable');
    });
    Location.getForegroundPermissionsAsync()
      .then(({ status }) => { if (!cancelled) setLocationStatus(status); })
      .catch(() => { if (!cancelled) setLocationStatus('unavailable'); });
    return () => { cancelled = true; };
  }, []);

  const goTo = (index) => {
    const next = Math.max(0, Math.min(index, pageCount - 1));
    scrollRef.current?.scrollTo({ x: next * width, animated: true });
    setPage(next);
  };

  const onScrollEnd = (e) => {
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    if (next !== page) setPage(next);
  };

  const allowNotifications = async () => {
    setBusy(true);
    setNotificationStatus((await requestPushPermission()) || 'unavailable');
    setBusy(false);
  };

  const allowLocation = async () => {
    setBusy(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setLocationStatus(status);
    } catch {
      setLocationStatus('unavailable');
    }
    setBusy(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.topBar}>
        {!isLast ? (
          <TouchableOpacity
            onPress={complete}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityRole="button"
            accessibilityLabel="Skip introduction"
          >
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        ) : <View />}
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        // Web has no momentum events; keep the page in step while dragging.
        onScroll={Platform.OS === 'web' ? onScrollEnd : undefined}
        scrollEventThrottle={64}
        style={styles.pager}
      >
        {slides.map((slide) => (
          <ScrollView key={slide.key} style={{ width }} contentContainerStyle={styles.page}>
            <View style={[styles.iconCircle, { backgroundColor: `${readableOnSurface(colors, slide.color)}26` }]}>
              <Ionicons name={slide.icon} size={72} color={readableOnSurface(colors, slide.color)} />
            </View>
            <Text style={styles.title} accessibilityRole="header">{slide.title}</Text>
            {slide.body.map((paragraph) => (
              <Text key={paragraph} style={styles.body}>{paragraph}</Text>
            ))}
          </ScrollView>
        ))}

        <ScrollView style={{ width }} contentContainerStyle={styles.page}>
          <Text style={styles.title} accessibilityRole="header">Two permissions</Text>
          <Text style={styles.body}>
            The app works better with these. Your phone will ask you to confirm each one. You can
            say no and change your mind later in your phone settings.
          </Text>
          <PermissionCard
            icon="notifications"
            title="Notifications"
            reason={copy.notifications}
            status={notificationStatus}
            onAllow={allowNotifications}
            busy={busy}
          />
          <PermissionCard
            icon="location"
            title="Location"
            reason={copy.location}
            status={locationStatus}
            onAllow={allowLocation}
            busy={busy}
          />
        </ScrollView>
      </ScrollView>

      <View style={styles.footer}>
        <View style={styles.dots} accessibilityLabel={`Page ${page + 1} of ${pageCount}`} accessible>
          {Array.from({ length: pageCount }, (_, i) => (
            <View key={i} style={[styles.dot, i === page && styles.dotActive]} />
          ))}
        </View>
        <View style={styles.buttons}>
          {page > 0 && (
            <TouchableOpacity style={styles.backButton} onPress={() => goTo(page - 1)} accessibilityRole="button">
              <Text style={styles.backButtonText}>Back</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.nextButton}
            onPress={() => (isLast ? complete() : goTo(page + 1))}
            accessibilityRole="button"
          >
            <Text style={styles.nextButtonText}>{isLast ? 'Get Started' : 'Next'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
};

const createStyles = (colors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  topBar: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 20, paddingTop: 16, minHeight: 44 },
  skipText: { fontSize: 15, fontWeight: '600', color: colors.textSecondary },
  pager: { flex: 1 },
  page: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 28, paddingVertical: 24 },
  iconCircle: {
    width: 148, height: 148, borderRadius: 74, alignItems: 'center', justifyContent: 'center', marginBottom: 32,
  },
  title: { fontSize: 24, fontWeight: '700', color: colors.text, textAlign: 'center', marginBottom: 14 },
  body: { fontSize: 16, color: colors.textSecondary, textAlign: 'center', lineHeight: 24, marginBottom: 12 },
  permissionCard: {
    alignSelf: 'stretch', borderWidth: 1, borderColor: colors.border, borderRadius: 12,
    padding: 16, marginTop: 14, backgroundColor: colors.surface,
  },
  permissionHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  permissionTitle: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.text },
  permissionReason: { fontSize: 14, color: colors.textSecondary, lineHeight: 20, marginTop: 8 },
  permissionStatus: { fontSize: 13, fontWeight: '600', color: colors.successText, marginTop: 12 },
  allowButton: {
    marginTop: 12, borderWidth: 1.5, borderColor: colors.primary, borderRadius: 8,
    paddingVertical: 10, alignItems: 'center',
  },
  allowButtonText: { color: colors.link, fontSize: 15, fontWeight: '600' },
  disabled: { opacity: 0.5 },
  footer: { paddingHorizontal: 20, paddingBottom: 24, paddingTop: 8 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 20 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.greyMedium },
  dotActive: { width: 22, backgroundColor: colors.primary },
  buttons: { flexDirection: 'row', gap: 12 },
  backButton: {
    flex: 1, borderWidth: 1.5, borderColor: colors.border, borderRadius: 8, padding: 16, alignItems: 'center',
  },
  backButtonText: { color: colors.text, fontSize: 16, fontWeight: '600' },
  nextButton: { flex: 2, backgroundColor: colors.primary, borderRadius: 8, padding: 16, alignItems: 'center' },
  nextButtonText: { color: colors.white, fontSize: 16, fontWeight: '600' },
});

export default OnboardingScreen;
