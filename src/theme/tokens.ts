/**
 * Design tokens (adapted from Lab 03 design-tokens pattern).
 * Light Blue primary palette paired with warm Coral-Orange complementary accents.
 */
export const colors = {
  // Light Blue family (primary)
  primary: '#38BDF8',       // Sky / Light Blue
  primaryDark: '#0284C7',   // Accessible deep sky blue for buttons & headings
  primaryLight: '#E0F2FE',  // Soft sky-blue surface tint
  background: '#F0F9FF',    // Pale light-blue app canvas
  surface: '#FFFFFF',       // Card background
  surfaceAlt: '#E0F2FE',    // Secondary light-blue surface
  border: '#BAE6FD',        // Light-blue border

  // Complementary color: Warm Coral / Sunset Orange (opposite light blue on color wheel)
  accent: '#F97316',        // Complementary warm coral-orange CTA & highlight
  accentDark: '#C2410C',    // High-contrast complementary text
  accentLight: '#FFEDD5',   // Soft peach complementary badge background

  // Typography & semantic colors
  text: '#0C2340',          // Deep aviation navy
  muted: '#5B7A99',         // Slate-blue muted copy
  white: '#FFFFFF',
  success: '#16A34A',
  successLight: '#DCFCE7',
  danger: '#DC2626',
  dangerLight: '#FEE2E2',
  warning: '#D97706',
  warningLight: '#FEF3C7',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 14,
  lg: 20,
  pill: 999,
} as const;
