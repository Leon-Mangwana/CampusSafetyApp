import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationsContext';
import { useOnboarding } from '../context/OnboardingContext';
import { useTheme } from '../context/ThemeContext';
import OfflineBanner from '../components/OfflineBanner';
import AppLogo from '../components/AppLogo';
import { APP_NAME } from '../constants/branding';

// Auth Screens
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import ForgotPasswordScreen from '../screens/ForgotPasswordScreen';

// Main Screens
import HomeScreen from '../screens/HomeScreen';
import ReportIncidentScreen from '../screens/ReportIncidentScreen';
import MyReportsScreen from '../screens/MyReportsScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import SOSScreen from '../screens/SOSScreen';
import HeatmapScreen from '../screens/HeatmapScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import SafetyStatsScreen from '../screens/SafetyStatsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import SecurityDashboardScreen from '../screens/SecurityDashboardScreen';
import MonthlyReportScreen from '../screens/MonthlyReportScreen';
import EmergencyContactsScreen from '../screens/EmergencyContactsScreen';
import SOSTrackerScreen from '../screens/SOSTrackerScreen';
import IncidentDetailScreen from '../screens/IncidentDetailScreen';
import BroadcastScreen from '../screens/BroadcastScreen';
import ManageUsersScreen from '../screens/ManageUsersScreen';
import ChangePasswordScreen from '../screens/ChangePasswordScreen';
import EditProfileScreen from '../screens/EditProfileScreen';
import DeleteAccountScreen from '../screens/DeleteAccountScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// Ionicons name per tab label. The selected tab uses the filled glyph and the
// others the "-outline" one, so the active tab reads without relying on colour.
const TAB_ICONS = {
  Home: 'home',
  Dashboard: 'shield-checkmark',
  Reports: 'bar-chart',
  Map: 'map',
  Alerts: 'notifications',
  Settings: 'settings',
};

const tabOptions = (label) => ({
  tabBarLabel: label,
  tabBarAccessibilityLabel: `${label} tab`,
  tabBarIcon: ({ color, focused }) => (
    <Ionicons name={focused ? TAB_ICONS[label] : `${TAB_ICONS[label]}-outline`} size={22} color={color} />
  ),
});

function MainTabs() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const isAdmin = user?.role === 'security' || user?.role === 'admin';
  const insets = useSafeAreaInsets();
  const { unread } = useNotifications();

  // edgeToEdgeEnabled: true in app.json lets the app draw under the system
  // gesture area. We add the OS-reported bottom inset so labels don't collide
  // with the gesture pill / nav bar. A 4px floor gives breathing room on
  // devices that report 0 (e.g. older 3-button-nav phones).
  const tabBarBottomPadding = Math.max(insets.bottom, 4);

  return (
    <Tab.Navigator
      initialRouteName={isAdmin ? 'Dashboard' : 'Home'}
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.link,
        tabBarInactiveTintColor: colors.grey,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          paddingBottom: tabBarBottomPadding,
          paddingTop: 4,
          height: 56 + tabBarBottomPadding,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      {isAdmin && (
        <Tab.Screen name="Dashboard" component={SecurityDashboardScreen} options={tabOptions('Dashboard')} />
      )}
      {isAdmin && (
        <Tab.Screen name="Reports" component={MonthlyReportScreen} options={tabOptions('Reports')} />
      )}
      {!isAdmin && (
        <Tab.Screen name="Home" component={HomeScreen} options={tabOptions('Home')} />
      )}
      <Tab.Screen name="Heatmap" component={HeatmapScreen} options={tabOptions('Map')} />
      <Tab.Screen
        name="Notifications"
        component={NotificationsScreen}
        options={{
          ...tabOptions('Alerts'),
          tabBarBadge: unread > 0 ? (unread > 99 ? '99+' : unread) : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.danger, color: colors.white, fontSize: 11 },
          tabBarAccessibilityLabel: unread > 0 ? `Alerts tab, ${unread} unread` : 'Alerts tab',
        }}
      />
      <Tab.Screen name="Settings" component={SettingsScreen} options={tabOptions('Settings')} />
    </Tab.Navigator>
  );
}

function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
    </Stack.Navigator>
  );
}

function AppStack() {
  const { user } = useAuth();
  const { status: onboardingStatus } = useOnboarding();
  const isSecurityOrAdmin = user?.role === 'security' || user?.role === 'admin';

  // First use of this account on this phone: the introduction is the only
  // screen until it is finished or skipped.
  if (onboardingStatus === 'needed') {
    return (
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      </Stack.Navigator>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="ReportIncident" component={ReportIncidentScreen} />
      <Stack.Screen name="MyReports" component={MyReportsScreen} />
      <Stack.Screen name="SOS" component={SOSScreen} />
      <Stack.Screen name="EmergencyContacts" component={EmergencyContactsScreen} />
      <Stack.Screen name="SafetyStats" component={SafetyStatsScreen} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} />
      <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      <Stack.Screen name="DeleteAccount" component={DeleteAccountScreen} />
      {isSecurityOrAdmin && (
        <Stack.Screen name="SecurityDashboard" component={SecurityDashboardScreen} />
      )}
      {isSecurityOrAdmin && (
        <Stack.Screen name="SOSTracker" component={SOSTrackerScreen} />
      )}
      {isSecurityOrAdmin && (
        <Stack.Screen name="IncidentDetail" component={IncidentDetailScreen} />
      )}
      {isSecurityOrAdmin && (
        <Stack.Screen name="Broadcast" component={BroadcastScreen} />
      )}
      {user?.role === 'admin' && (
        <Stack.Screen name="ManageUsers" component={ManageUsersScreen} />
      )}
    </Stack.Navigator>
  );
}

export default function AppNavigator() {
  const { colors } = useTheme();
  const { user, loading } = useAuth();
  const { status: onboardingStatus } = useOnboarding();

  // Also wait until we know whether the introduction is needed, so the app
  // never flashes the Home screen before it.
  if (loading || (user && onboardingStatus === 'loading')) {
    return (
      // Same blue as the splash screen, so the hand-over from it is seamless.
      <View
        style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.primary }}
        accessibilityRole="progressbar"
        accessibilityLabel={`Loading ${APP_NAME}`}
      >
        <AppLogo variant="onBrand" size={88} />
        <ActivityIndicator size="small" color={colors.white} style={{ marginTop: 28 }} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      {user ? <AppStack /> : <AuthStack />}
      <OfflineBanner />
    </View>
  );
}
