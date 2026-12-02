// Where a notification should take the user when they tap it. One function
// serves both push notifications (tapped in the system tray) and the rows on
// the Alerts tab, so the two can never disagree.

const STAFF_ROLES = ['security', 'admin'];

export const isStaffRole = (role) => STAFF_ROLES.includes(role);

/**
 * @param {{ type?: string, referenceId?: string|null }} notification
 *   `type` is 'sos' | 'incident' | 'nearby' | anything else.
 *   `referenceId` is the SOS alert ID or incident ID it is about.
 * @param {string} role the signed-in user's role
 * @returns {{ name: string, params?: object } | null} a route for
 *   navigation.navigate(name, params), or null when there is nowhere more
 *   useful to go than the Alerts list itself.
 */
export const routeForNotification = ({ type, referenceId } = {}, role) => {
  const staff = isStaffRole(role);

  if (type === 'sos') {
    // Staff: the live tracker for that alert. Student: their own SOS screen,
    // which shows whether security has responded.
    if (staff) {
      return referenceId
        ? { name: 'SOSTracker', params: { alertId: referenceId } }
        : { name: 'MainTabs', params: { screen: 'Dashboard' } };
    }
    return { name: 'SOS' };
  }

  if (type === 'incident' && staff) {
    return { name: 'MainTabs', params: { screen: 'Dashboard' } };
  }

  // "An incident was reported near you": show the area on the map.
  if (type === 'nearby') {
    return { name: 'MainTabs', params: { screen: 'Heatmap' } };
  }

  return null;
};

/** Route for a tapped push notification; falls back to the Alerts tab. */
export const routeForPush = (data, role) =>
  routeForNotification({ type: data?.type, referenceId: data?.alertId || data?.incidentId }, role)
  || { name: 'MainTabs', params: { screen: 'Notifications' } };
