/**
 * Time Bank of India (TBI) Mobile Design System & Tokens
 * Designed to showcase standards: calm deep teal, warm amber, cream background,
 * strict 4pt spacing, unified 12/16/24 radius scale, and WCAG AA contrast (>= 4.5:1).
 */

export const colors = {
  // Primary Palette: Calm Deep Teal
  primary: '#0D5C3A',
  primaryDark: '#08432A',
  primaryLight: '#E8F5EF',
  primarySubtle: 'rgba(13, 92, 58, 0.08)',
  primarySurface: '#F0F8F4',

  // Accent Palette: Warm Amber
  accent: '#D97706',
  accentDark: '#B45309',
  accentLight: '#FEF3C7',
  accentSubtle: 'rgba(217, 119, 6, 0.08)',

  // Surfaces & Backgrounds
  background: '#FAF7F2', // Soft warm cream
  surface: '#FFFFFF',    // Crisp white for raised cards
  surfaceWarm: '#F5EFE6', // Light tonal cream for grouped areas
  surfaceSubtle: '#F0EAE1',

  // Borders (1px borders favored over heavy drop shadows)
  border: '#E8E2D8',
  borderLight: '#F3EFE9',
  borderDark: '#D5CDBF',
  borderFocus: '#0D5C3A',
  cardBorder: '#E8E2D8',
  cardBorderHover: '#D5CDBF',
  divider: '#EDE8E0',

  // Typography (Strict >= 4.5:1 contrast for all text)
  textPrimary: '#111827',   // Ink black (~13:1 contrast on cream/white)
  textSecondary: '#4B5563', // Slate neutral (>= 5.5:1 contrast)
  textMuted: '#6B7280',     // Muted caption (>= 4.5:1 contrast)
  textLight: '#9CA3AF',     // Secondary placeholder
  textInverse: '#FFFFFF',

  // Semantic Status Colors (Always paired with text labels, never color alone)
  success: '#15803D',
  successLight: '#DCFCE7',
  successBorder: '#86EFAC',

  warning: '#B45309',
  warningLight: '#FEF3C7',
  warningBorder: '#FDE68A',

  danger: '#B91C1C',
  dangerLight: '#FEE2E2',
  dangerBorder: '#FCA5A5',

  info: '#1D4ED8',
  infoLight: '#DBEAFE',
  infoBorder: '#93C5FD',

  overlay: 'rgba(17, 24, 39, 0.55)',
};

// Strict 4pt Spacing Scale
export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  huge: 48,
  massive: 56,
};

// Unified Radii Scale: 12 for controls, 16 for cards, 24 for heroes, 999 for pills/avatars
export const radii = {
  xs: 6,
  sm: 8,
  md: 10,
  control: 12,
  lg: 12,
  card: 16,
  xl: 16,
  hero: 24,
  xxl: 24,
  round: 32,
  pill: 9999,
  full: 9999,
};

// Soft Elevation Shadows (Minimal, one level for cards, one for modals)
export const shadows = {
  sm: {
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  card: {
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  md: {
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  modal: {
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 8,
  },
  lg: {
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 8,
  },
};

export const typography = {
  fontFamily: 'System',
  fontFamilyDevanagari: 'System',
  sizes: {
    caption: 12,
    captionBold: 12,
    bodySm: 14,
    body: 16,
    bodyLarge: 18,
    titleSm: 18,
    titleMd: 20,
    titleLg: 24,
    headline: 28,
    display: 32,
    timerDisplay: 44,
  },
  lineHeights: {
    caption: 16,
    bodySm: 20,
    body: 24,
    bodyLarge: 26,
    titleSm: 24,
    titleMd: 28,
    titleLg: 32,
    headline: 36,
    display: 40,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semiBold: '600' as const,
    bold: '700' as const,
    extraBold: '800' as const,
  },
};

export const accessibility = {
  minTapTargetSize: 48,
  primaryButtonHeight: 54, // 52 to 56dp per specification
  seniorBodyMinSize: 18,
};

export const scaleFontSize = (baseSize: number, scale: number = 1.0): number => {
  return Math.round(baseSize * scale);
};
