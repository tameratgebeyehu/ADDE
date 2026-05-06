/**
 * ADDE Design Tokens
 * Based on "The Verdant Sanctuary" design system
 * Primary palette: Deep forest green | Dark mode | Manrope + Inter
 */

// ─────────────────────────────────────────────
// COLOR PALETTE
// ─────────────────────────────────────────────
export const colors = {
  // Brand — Forest Green
  primary:            '#012d1d', // Deepest Forest — high-level brand
  primaryContainer:   '#1b4332', // Core brand color for major UI blocks
  primaryFixed:       '#c1ecd4',
  primaryFixedDim:    '#a5d0b9',
  onPrimary:          '#ffffff',
  onPrimaryContainer: '#86af99',

  // Secondary — Action Green
  secondary:            '#006c48',
  secondaryContainer:   '#92f7c3',
  secondaryFixed:       '#92f7c3',
  secondaryFixedDim:    '#75daa8',
  onSecondary:          '#ffffff',
  onSecondaryContainer: '#00734d',

  // Tertiary
  tertiary:            '#002d1c',
  tertiaryContainer:   '#00452e',
  onTertiary:          '#ffffff',
  onTertiaryContainer: '#75b393',

  // Surface — Canvas layers
  surface:                  '#0d1f18', // Dark mode surface
  surfaceBright:            '#1a2e22',
  surfaceContainer:         '#122019',
  surfaceContainerHigh:     '#1a2e22',
  surfaceContainerHighest:  '#223628',
  surfaceContainerLow:      '#0d1f18',
  surfaceContainerLowest:   '#081510',
  surfaceDim:               '#080f0c',
  surfaceVariant:           '#354a3e',
  onSurface:                '#e8f0eb',
  onSurfaceVariant:         '#b0c4b8',
  inverseSurface:           '#e8f0eb',
  inverseOnSurface:         '#1a2e22',
  inversePrimary:           '#a5d0b9',
  surfaceTint:              '#3f6653',

  // Background
  background:   '#0a1a13',
  onBackground: '#e8f0eb',

  // Error
  error:            '#ba1a1a',
  errorContainer:   '#ffdad6',
  onError:          '#ffffff',
  onErrorContainer: '#93000a',

  // Utility
  outline:        '#4d6b5c',
  outlineVariant: '#2d4437',

  // Semantic shortcuts
  success:  '#52B788',
  warning:  '#f4a261',
  info:     '#4cc9f0',

  // Transparent
  transparent: 'transparent',
  white:       '#ffffff',
  black:       '#000000',

  // Glass overlay
  glassBackground: 'rgba(13, 31, 24, 0.80)',
  glassBorder:     'rgba(176, 196, 184, 0.12)',
} as const

// ─────────────────────────────────────────────
// TYPOGRAPHY
// ─────────────────────────────────────────────
export const fonts = {
  headline: 'Manrope-Bold',  // Default to Bold for headlines
  body:     'Inter-Regular', // Default to Regular for body
} as const

export const fontSizes = {
  // Display (Manrope)
  displayLg: 56,
  displayMd: 44,
  displaySm: 36,

  // Headline (Manrope)
  headlineLg: 32,
  headlineMd: 28,
  headlineSm: 24,

  // Title (Manrope)
  titleLg: 22,
  titleMd: 18,
  titleSm: 14,

  // Body (Inter)
  bodyLg: 16,
  bodyMd: 14,
  bodySm: 12,

  // Label (Inter)
  labelLg: 14,
  labelMd: 12,
  labelSm: 11,
} as const

export const fontWeights = {
  regular:   '400',
  medium:    '500',
  semibold:  '600',
  bold:      '700',
  extrabold: '800',
} as const

export const lineHeights = {
  tight:   1.1,
  snug:    1.25,
  normal:  1.5,
  relaxed: 1.75,
} as const

export const letterSpacings = {
  tight:  -0.5,
  normal:  0,
  wide:    0.5,
  wider:   1.0,
  widest:  2.0,
} as const

// ─────────────────────────────────────────────
// SPACING
// ─────────────────────────────────────────────
export const spacing = {
  0:   0,
  1:   4,
  2:   8,
  3:   12,
  4:   16,
  5:   20,
  6:   24,
  7:   28,
  8:   32,
  9:   36,
  10:  40,
  12:  48,
  14:  56,
  16:  64,
  20:  80,
  24:  96,
  32: 128,
} as const

// ─────────────────────────────────────────────
// BORDER RADIUS (ROUND_FULL system)
// ─────────────────────────────────────────────
export const radius = {
  none:   0,
  xs:     4,
  sm:     8,
  md:    12,
  lg:    16,
  xl:    24,
  '2xl': 32,
  full:  9999, // Pill shape — primary buttons
} as const

// ─────────────────────────────────────────────
// SHADOWS (Ambient — tinted with primary)
// ─────────────────────────────────────────────
export const shadows = {
  none: 'none',
  sm: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  md: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.10,
    shadowRadius: 16,
    elevation: 4,
  },
  lg: {
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 32,
    elevation: 8,
  },
} as const

// ─────────────────────────────────────────────
// ANIMATION DURATIONS
// ─────────────────────────────────────────────
export const durations = {
  instant:  0,
  fast:   150,
  normal: 250,
  slow:   400,
  slower: 600,
} as const

// ─────────────────────────────────────────────
// Z-INDEX
// ─────────────────────────────────────────────
export const zIndex = {
  base:    0,
  raised:  1,
  overlay: 10,
  modal:   20,
  toast:   30,
  nav:     40,
} as const

// ─────────────────────────────────────────────
// PRODUCT CATEGORIES
// ─────────────────────────────────────────────
export const PRODUCT_CATEGORIES = [
  'Electronics',
  'Fashion',
  'Home & Garden',
  'Vehicles',
  'Food & Beverages',
  'Health & Beauty',
  'Sports & Outdoors',
  'Books & Education',
  'Imported Goods',
  'Other',
] as const

export type ProductCategory = typeof PRODUCT_CATEGORIES[number]

// ─────────────────────────────────────────────
// TRUST LEVELS
// ─────────────────────────────────────────────
export const TRUST_LEVELS = {
  1: { label: 'Phone Verified',    color: colors.outline,     icon: 'phone' },
  2: { label: 'ID Verified',       color: colors.secondary,   icon: 'shield-check' },
  3: { label: 'Business Verified', color: colors.primaryFixed, icon: 'building' },
  4: { label: 'Official ADDE',     color: '#FFD700',          icon: 'star' },
} as const

// ─────────────────────────────────────────────
// ORDER STATUS CONFIG
// ─────────────────────────────────────────────
export const ORDER_STATUS_CONFIG = {
  pending:            { label: 'Pending',           color: colors.warning },
  payment_submitted:  { label: 'Payment Submitted', color: colors.info },
  confirmed:          { label: 'Confirmed',         color: colors.secondary },
  shipped:            { label: 'Shipped',           color: colors.primaryFixed },
  delivered:          { label: 'Delivered',         color: colors.success },
  cancelled:          { label: 'Cancelled',         color: colors.error },
  disputed:           { label: 'Disputed',          color: colors.errorContainer },
} as const
