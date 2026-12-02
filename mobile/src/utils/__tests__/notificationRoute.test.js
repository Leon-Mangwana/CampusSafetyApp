import { routeForNotification, routeForPush } from '../notificationRoute';

describe('notificationRoute', () => {
  it('sends staff to the live tracker for an SOS and students to their SOS screen', () => {
    expect(routeForNotification({ type: 'sos', referenceId: 'a1' }, 'security'))
      .toEqual({ name: 'SOSTracker', params: { alertId: 'a1' } });
    expect(routeForNotification({ type: 'sos', referenceId: 'a1' }, 'admin'))
      .toEqual({ name: 'SOSTracker', params: { alertId: 'a1' } });
    expect(routeForNotification({ type: 'sos' }, 'security'))
      .toEqual({ name: 'MainTabs', params: { screen: 'Dashboard' } });
    expect(routeForNotification({ type: 'sos', referenceId: 'a1' }, 'student')).toEqual({ name: 'SOS' });
  });

  it('sends staff to the dashboard for incidents and nobody else', () => {
    expect(routeForNotification({ type: 'incident', referenceId: 'i1' }, 'security'))
      .toEqual({ name: 'MainTabs', params: { screen: 'Dashboard' } });
    expect(routeForNotification({ type: 'incident', referenceId: 'i1' }, 'student')).toBeNull();
  });

  it('opens the map for nearby alerts and has no route for anything else', () => {
    expect(routeForNotification({ type: 'nearby' }, 'student'))
      .toEqual({ name: 'MainTabs', params: { screen: 'Heatmap' } });
    expect(routeForNotification({ type: 'system' }, 'student')).toBeNull();
    expect(routeForNotification(undefined, undefined)).toBeNull();
  });

  it('maps push payloads and falls back to the Alerts tab', () => {
    expect(routeForPush({ type: 'sos', alertId: 'a1' }, 'security'))
      .toEqual({ name: 'SOSTracker', params: { alertId: 'a1' } });
    expect(routeForPush({ type: 'nearby', incidentId: 'i1' }, 'student'))
      .toEqual({ name: 'MainTabs', params: { screen: 'Heatmap' } });
    expect(routeForPush({}, 'student')).toEqual({ name: 'MainTabs', params: { screen: 'Notifications' } });
    expect(routeForPush(null, 'student')).toEqual({ name: 'MainTabs', params: { screen: 'Notifications' } });
  });
});
