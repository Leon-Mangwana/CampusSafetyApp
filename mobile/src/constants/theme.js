// Colour palettes.
//
// LIGHT_COLORS and DARK_COLORS have exactly the same keys. Screens do not
// import a palette directly: they call useThemedStyles(createStyles) from
// context/ThemeContext, which hands them the palette for the current theme.
//
// Naming: the brand and status colours (primary, danger, success, warning,
// severity*, grey) are the same in both themes. What changes is everything
// that is a surface or sits on one:
//   background / surface   page and card backgrounds
//   text / textSecondary   text on those
//   link                   brand-coloured text and icons on a surface
//   dangerText/successText/warningText   red, green or orange text on a surface
//   *Bg / on*Bg            tinted notice boxes and the text inside them
//   white                  always white: text and icons on a coloured fill
export const LIGHT_COLORS = {
  primary: '#1565C0',
  primaryDark: '#0D47A1',
  primaryLight: '#42A5F5',
  secondary: '#FF6F00',
  danger: '#D32F2F',
  dangerLight: '#EF5350',
  dangerDark: '#B71C1C',
  success: '#388E3C',
  warning: '#F57C00',
  white: '#FFFFFF',
  black: '#000000',
  grey: '#9E9E9E',
  greyLight: '#F5F5F5',
  greyMedium: '#E0E0E0',
  greyDark: '#616161',
  background: '#FAFAFA',
  card: '#FFFFFF',
  surface: '#FFFFFF',
  text: '#212121',
  textSecondary: '#757575',
  border: '#E0E0E0',
  link: '#1565C0',
  dangerText: '#D32F2F',
  successText: '#388E3C',
  warningText: '#B45309',
  dangerBg: '#FFEBEE',
  onDangerBg: '#B71C1C',
  warningBg: '#FFF3CD',
  onWarningBg: '#856404',
  infoBg: '#E3F2FD',
  successBg: '#E8F5E9',
  severityLow: '#4CAF50',
  severityMedium: '#FF9800',
  severityHigh: '#F44336',
};

export const DARK_COLORS = {
  ...LIGHT_COLORS,
  grey: '#9E9E9E',
  greyLight: '#2A2A2A',
  greyMedium: '#3A3A3A',
  background: '#121212',
  card: '#1E1E1E',
  surface: '#1E1E1E',
  text: '#ECECEC',
  textSecondary: '#B0B0B0',
  border: '#383838',
  link: '#64B5F6',
  dangerText: '#EF9A9A',
  successText: '#81C784',
  warningText: '#FFB74D',
  dangerBg: '#4A1C1C',
  onDangerBg: '#FFCDD2',
  warningBg: '#4A3A10',
  onWarningBg: '#FFE082',
  infoBg: '#17324D',
  successBg: '#1B3A1E',
};

// The light palette under its old name, for code that runs outside React
// (constants, the map's HTML, the PDF report). Only the brand and status
// colours should be read from here; anything on screen that must follow the
// theme goes through useThemedStyles.
export const COLORS = LIGHT_COLORS;

/**
 * A brand or status colour, adjusted so it stays readable as text or as an
 * icon on the current theme's surface. Colours that already work on both
 * (grey, the severity colours) are returned unchanged.
 */
export const readableOnSurface = (colors, color) => {
  switch (color) {
    case LIGHT_COLORS.primary:
    case LIGHT_COLORS.primaryDark:
      return colors.link;
    case LIGHT_COLORS.danger:
      return colors.dangerText;
    case LIGHT_COLORS.success:
      return colors.successText;
    case LIGHT_COLORS.warning:
      return colors.warningText;
    default:
      return color;
  }
};

export const FONTS = {
  regular: { fontSize: 14, color: COLORS.text },
  medium: { fontSize: 16, fontWeight: '500', color: COLORS.text },
  bold: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.text },
  subtitle: { fontSize: 18, fontWeight: '600', color: COLORS.text },
  small: { fontSize: 12, color: COLORS.textSecondary },
};

export const INCIDENT_TYPES = [
  { label: 'Theft', value: 'theft', icon: 'lock-open' },
  { label: 'Assault', value: 'assault', icon: 'alert' },
  { label: 'Harassment', value: 'harassment', icon: 'account-alert' },
  { label: 'Vandalism', value: 'vandalism', icon: 'hammer' },
  { label: 'Unauthorized Access', value: 'unauthorized_access', icon: 'door-open' },
  { label: 'Fire', value: 'fire', icon: 'fire' },
  { label: 'Medical', value: 'medical', icon: 'medical-bag' },
  { label: 'Suspicious Activity', value: 'suspicious_activity', icon: 'eye' },
  { label: 'Other', value: 'other', icon: 'dots-horizontal' },
];

export const SEVERITY_LEVELS = [
  { label: 'Low', value: 'low', color: COLORS.severityLow },
  { label: 'Medium', value: 'medium', color: COLORS.severityMedium },
  { label: 'High', value: 'high', color: COLORS.severityHigh },
];

// Default campus center coordinates — Midlands State University Main Campus,
// Senga, Gweru. Used as the fallback region before the device's GPS fix
// arrives. Never leave this at (0, 0) or the map renders over the Atlantic
// Ocean and looks blank.
export const DEFAULT_CAMPUS = {
  latitude: -19.5176,
  longitude: 29.8331,
  latitudeDelta: 0.01,
  longitudeDelta: 0.01,
};
