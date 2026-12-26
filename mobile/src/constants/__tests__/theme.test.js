import { LIGHT_COLORS, DARK_COLORS, COLORS, readableOnSurface } from '../theme';

// WCAG 2 contrast ratio between two #RRGGBB colours.
const luminance = (hex) => {
  const channel = (i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
};
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

describe('colour palettes', () => {
  it('have the same keys and only six-digit hex values', () => {
    expect(Object.keys(DARK_COLORS).sort()).toEqual(Object.keys(LIGHT_COLORS).sort());
    for (const palette of [LIGHT_COLORS, DARK_COLORS]) {
      Object.values(palette).forEach((value) => expect(value).toMatch(/^#[0-9A-Fa-f]{6}$/));
    }
    expect(COLORS).toBe(LIGHT_COLORS);
  });

  it('keep brand and status colours identical, and white always white', () => {
    for (const key of ['primary', 'primaryDark', 'danger', 'dangerDark', 'success', 'warning', 'white',
      'severityLow', 'severityMedium', 'severityHigh']) {
      expect(DARK_COLORS[key]).toBe(LIGHT_COLORS[key]);
    }
    expect(DARK_COLORS.white).toBe('#FFFFFF');
  });

  // [foreground, background, minimum ratio]. 4.5 is WCAG AA for body text,
  // 3 for large or bold text and for icons.
  const PAIRS = [
    ['text', 'background', 7],
    ['text', 'surface', 7],
    ['text', 'greyLight', 7],
    ['text', 'infoBg', 7],
    ['textSecondary', 'surface', 4.5],
    ['textSecondary', 'background', 4],
    ['link', 'surface', 4.5],
    ['link', 'background', 4.5],
    ['dangerText', 'surface', 4.5],
    ['successText', 'surface', 4],
    ['warningText', 'surface', 4.5],
    ['onWarningBg', 'warningBg', 4.5],
    ['onDangerBg', 'dangerBg', 4.5],
    ['white', 'primary', 4.5],
    ['white', 'primaryDark', 4.5],
    ['white', 'danger', 4.5],
    ['white', 'dangerDark', 4.5],
    ['white', 'greyDark', 4.5],
  ];

  describe.each([['light', LIGHT_COLORS], ['dark', DARK_COLORS]])('%s theme contrast', (_name, palette) => {
    it.each(PAIRS)('%s on %s is at least %s:1', (fg, bg, min) => {
      expect(contrast(palette[fg], palette[bg])).toBeGreaterThanOrEqual(min);
    });
  });

  it('maps brand colours to their readable-on-surface variants', () => {
    expect(readableOnSurface(DARK_COLORS, COLORS.primary)).toBe(DARK_COLORS.link);
    expect(readableOnSurface(DARK_COLORS, COLORS.primaryDark)).toBe(DARK_COLORS.link);
    expect(readableOnSurface(DARK_COLORS, COLORS.danger)).toBe(DARK_COLORS.dangerText);
    expect(readableOnSurface(DARK_COLORS, COLORS.success)).toBe(DARK_COLORS.successText);
    expect(readableOnSurface(DARK_COLORS, COLORS.warning)).toBe(DARK_COLORS.warningText);
    expect(readableOnSurface(DARK_COLORS, COLORS.grey)).toBe(COLORS.grey);
    expect(readableOnSurface(LIGHT_COLORS, COLORS.primary)).toBe(COLORS.primary);
  });
});
