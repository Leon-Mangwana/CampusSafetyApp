import { COLORS } from '../../constants/theme';
import { APP_NAME } from '../../constants/branding';

// The introduction shown the first time an account is used on a phone.
// Each slide: an Ionicons name, a tint, a title and one or two short
// paragraphs. Every claim here must match what the app really does.

const STUDENT_SLIDES = [
  {
    key: 'welcome',
    icon: 'shield-checkmark',
    color: COLORS.primary,
    title: `Welcome to ${APP_NAME}`,
    body: [
      'Report what you see on campus and get help quickly in an emergency.',
      'This takes less than a minute.',
    ],
  },
  {
    key: 'sos',
    icon: 'alert-circle',
    color: COLORS.danger,
    title: 'Emergency SOS',
    body: [
      'Hold the SOS button for 3 seconds. Campus security is alerted with your location, and the app opens a text to your emergency contacts for you to send.',
      'SOS needs an internet connection. If you cannot connect, call security — the number is always on the SOS screen.',
    ],
  },
  {
    key: 'report',
    icon: 'document-text',
    color: COLORS.primary,
    title: 'Report anonymously',
    body: [
      'Tell security about theft, harassment or anything that worries you. The app does not record who sent a report.',
      'You can follow what happened to your reports under My Reports.',
    ],
  },
  {
    key: 'informed',
    icon: 'map',
    color: COLORS.success,
    title: 'Know what is happening',
    body: [
      'The map shows areas where incidents have been reported recently, and the Alerts tab shows messages from campus security.',
    ],
  },
];

const STAFF_SLIDES = [
  {
    key: 'welcome',
    icon: 'shield-checkmark',
    color: COLORS.primaryDark,
    title: `${APP_NAME} for staff`,
    body: [
      'You are signed in to a security account. Students rely on you seeing their alerts.',
      'This takes less than a minute.',
    ],
  },
  {
    key: 'sos',
    icon: 'alert-circle',
    color: COLORS.danger,
    title: 'SOS alerts come first',
    body: [
      'When a student sends an SOS it appears at the top of the Dashboard. Tap Mark Responded so they know help is coming, and Track Live to follow their location.',
    ],
  },
  {
    key: 'incidents',
    icon: 'document-text',
    color: COLORS.primary,
    title: 'Incident reports',
    body: [
      'Reports are anonymous. Open one to read it in full and see it on the map, then Accept it and mark it Resolved when it is dealt with.',
      'Students see that progress, so keep the status up to date.',
    ],
  },
  {
    key: 'announce',
    icon: 'megaphone',
    color: COLORS.secondary,
    title: 'Tell the whole campus',
    body: [
      'Send an announcement from Settings when everyone needs to know something now, such as a closed gate or an area to avoid.',
    ],
  },
];

export const isStaffRole = (role) => role === 'security' || role === 'admin';

/** Information slides for a role. The permissions page is added by the screen. */
export const slidesForRole = (role) => (isStaffRole(role) ? STAFF_SLIDES : STUDENT_SLIDES);

/** Why each permission is asked for, worded for the role. */
export const permissionCopyForRole = (role) => (isStaffRole(role)
  ? {
    notifications: 'So an SOS or a new report reaches you the moment it is sent, even when the app is closed.',
    location: 'So the map can show where you are in relation to an incident.',
  }
  : {
    notifications: 'So you hear when security responds to your SOS, and about serious incidents and announcements.',
    location: 'So an SOS or a report can tell security where you are. Only used while you are using the app.',
  });
