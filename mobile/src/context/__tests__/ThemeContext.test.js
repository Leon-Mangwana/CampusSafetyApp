import React from 'react';
import { Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';
import {
  ThemeProvider, useTheme, useThemedStyles, resolveScheme, DEFAULT_THEME_PREFERENCE,
} from '../ThemeContext';
import { LIGHT_COLORS, DARK_COLORS } from '../../constants/theme';

// Real components, rendered in both themes: this is what catches a screen
// that was converted to themed styles incorrectly.
import Badge, { StatusBadge, SeverityBadge } from '../../components/Badge';
import ErrorState from '../../components/ErrorState';
import ScreenHeader from '../../components/ScreenHeader';
import AppLogo from '../../components/AppLogo';
import ContactList from '../../screens/sos/ContactList';
import SOSIdleView from '../../screens/sos/SOSIdleView';
import SOSActiveView from '../../screens/sos/SOSActiveView';
import StatsHeader from '../../screens/dashboard/StatsHeader';
import SOSCard from '../../screens/dashboard/SOSCard';
import IncidentCard from '../../screens/dashboard/IncidentCard';
import EmergencyContactsScreen from '../../screens/EmergencyContactsScreen';
import BroadcastScreen from '../../screens/BroadcastScreen';

jest.mock('expo-location', () => ({
  reverseGeocodeAsync: jest.fn().mockResolvedValue([]),
  getForegroundPermissionsAsync: jest.fn().mockResolvedValue({ status: 'granted' }),
}));

// The first render of a large screen can be slow on a cold cache.
jest.setTimeout(30000);

const createStyles = (colors) => ({ box: { backgroundColor: colors.surface } });

const Probe = () => {
  const { scheme } = useTheme();
  const { styles, colors } = useThemedStyles(createStyles);
  return <Text>{`${scheme}|${styles.box.backgroundColor}|${colors.text}`}</Text>;
};

describe('theme', () => {
  it('resolves the scheme from the preference and the phone setting', () => {
    expect(DEFAULT_THEME_PREFERENCE).toBe('light');
    expect(resolveScheme('light', 'dark')).toBe('light');
    expect(resolveScheme('dark', 'light')).toBe('dark');
    expect(resolveScheme('system', 'dark')).toBe('dark');
    expect(resolveScheme('system', 'light')).toBe('light');
    expect(resolveScheme('system', null)).toBe('light');
    expect(resolveScheme('nonsense', 'dark')).toBe('light');
  });

  it('gives components the palette and styles for the chosen theme', async () => {
    await render(<ThemeProvider initialPreference="light"><Probe /></ThemeProvider>);
    expect(screen.getByText(`light|${LIGHT_COLORS.surface}|${LIGHT_COLORS.text}`)).toBeTruthy();

    await render(<ThemeProvider initialPreference="dark"><Probe /></ThemeProvider>);
    expect(screen.getByText(`dark|${DARK_COLORS.surface}|${DARK_COLORS.text}`)).toBeTruthy();
  });

  it('falls back to the light palette outside a provider', async () => {
    await render(<Probe />);
    expect(screen.getByText(`light|${LIGHT_COLORS.surface}|${LIGHT_COLORS.text}`)).toBeTruthy();
  });
});

const user = { fullName: 'Tariro Moyo', emergencyContacts: [{ name: 'Mum', phone: '0772000000' }] };
const navigation = { goBack: jest.fn(), navigate: jest.fn() };
const noop = () => {};
const incident = {
  incidentId: 'i1', type: 'theft', severity: 'high', status: 'pending', description: 'My bag was stolen.',
  latitude: -19.5, longitude: 29.8, timestamp: new Date().toISOString(),
  severitySource: 'type', locationSource: 'manual',
};
const alert = {
  alertId: 'a1', userName: 'Tariro Moyo', userPhone: '0771234567', status: 'active',
  latitude: -19.5, longitude: 29.8, timestamp: new Date().toISOString(),
};

const CASES = [
  ['Badge', () => <><Badge label="Custom" color={LIGHT_COLORS.primary} /><StatusBadge status="pending" /><SeverityBadge severity="high" /></>],
  ['ErrorState', () => <ErrorState title="Could not load" message="Offline" onRetry={noop} />],
  ['ScreenHeader', () => <ScreenHeader title="Title" onBack={noop} />],
  ['AppLogo', () => <><AppLogo /><AppLogo variant="onBrand" /></>],
  ['ContactList', () => <><ContactList user={user} /><ContactList user={{}} variant="dark" /></>],
  ['SOSIdleView', () => (
    <SOSIdleView user={user} onBack={noop} offline holdProgress={0.5} gpsSignal="Good" locationLine="-19.5, 29.8"
      onPressIn={noop} onPressOut={noop} onLongPress={noop} />
  )],
  ['SOSActiveView', () => (
    <SOSActiveView user={user} onBack={noop} backendStatus="failed" serverStatus="active" locationLine="-19.5, 29.8"
      onRetry={noop} onCancel={noop} onTextContacts={noop} />
  )],
  ['StatsHeader', () => (
    <StatsHeader stats={{ total: 3, pending: 1, resolved: 2 }} activeSosCount={1}
      counts={{ sos: 1, incidents: 3, history: 0 }} segment="sos" onSelect={noop} />
  )],
  ['SOSCard', () => <SOSCard alert={alert} now={Date.now()} onTrack={noop} onRespond={noop} />],
  ['IncidentCard', () => <IncidentCard incident={incident} onStatus={noop} onDelete={noop} onOpen={noop} />],
  ['EmergencyContactsScreen', () => <EmergencyContactsScreen navigation={navigation} />],
  ['BroadcastScreen', () => <BroadcastScreen navigation={navigation} />],
];

describe.each(['light', 'dark'])('components render in the %s theme', (preference) => {
  it.each(CASES)('%s', async (_name, element) => {
    await render(<ThemeProvider initialPreference={preference}>{element()}</ThemeProvider>);
    expect(screen.toJSON()).toBeTruthy();
  });
});
