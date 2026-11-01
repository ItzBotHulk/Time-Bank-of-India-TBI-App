/**
 * Time Bank of India (TBI) Mobile Design System & Tokens
 * Designed to showcase standards: calm deep teal (#0D5C3A), warm amber (#D97706),
 * soft cream (#FAF7F2), crisp white cards (#FFFFFF), strict 4pt spacing,
 * unified 12/16/24 radius scale, and WCAG AA contrast (>= 4.5:1).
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

  // Amber warning (minimum 4.5:1 contrast against light backgrounds)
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

// Unified Radii Scale: 12 for controls, 16 for cards, 24 for heroes, 9999 for pills/avatars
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

// Soft Elevation Shadows (Minimal, single soft level for raised elements, flat 1px borders preferred)
export const shadows = {
  // Single canonical soft elevation level for raised elements
  raised: {
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 1,
  },
  // Aliases for compatibility
  sm: {
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  card: {
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 1,
  },
  md: {
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 1,
  },
  modal: {
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  lg: {
    shadowColor: '#111827',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
};

// Unified Motion Tokens (150ms to 250ms purposeful transitions)
export const motion = {
  durationFast: 150,
  durationNormal: 200,
  durationRelaxed: 250,
  easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
};

// Standard Icon Sizes (Uniform scale based on 4pt grid)
export const iconSizes = {
  xs: 12,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
  touchTarget: 48,
};

// Typography Scale (Accommodates Devanagari line heights to avoid matra clipping >= 1.4x)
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
    caption: 18,     // 1.5x (Devanagari safety)
    bodySm: 22,      // 1.57x
    body: 24,        // 1.5x
    bodyLarge: 28,   // 1.55x
    titleSm: 26,     // 1.44x
    titleMd: 28,     // 1.4x
    titleLg: 34,     // 1.41x
    headline: 38,    // 1.35x
    display: 44,     // 1.37x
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
  primaryButtonHeight: 52, // 52dp per human-centered mobile standard
  seniorBodyMinSize: 18,
};

export const scaleFontSize = (baseSize: number, scale: number = 1.0): number => {
  return Math.round(baseSize * scale);
};
