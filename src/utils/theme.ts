// Strive App Theme - Design System Colors from Stitch mockups

export const colors = {
  // Background colors
  background: '#0D1F1A',
  cardBackground: '#1A3B32',

  // Primary accent (mint/turquoise)
  primary: '#3DFFA2',

  // Text colors
  textPrimary: '#FFFFFF',
  textSecondary: '#3DFFA2',
  textMuted: 'rgba(255, 255, 255, 0.6)',

  // UI elements
  cardBorder: 'rgba(61, 255, 162, 0.2)',
  tabBarBackground: '#1A3B32',
  inputBackground: '#1A3B32',
  inputPlaceholder: 'rgba(61, 255, 162, 0.6)',
  buttonText: '#0D1F1A',

  // Status colors
  success: '#3DFFA2',
  error: '#FF6B6B',
  warning: '#FFB74D',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 9999,
};

export const fontSize = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 24,
  xxl: 32,
};

export const fontWeight = {
  normal: '400' as const,
  medium: '500' as const,
  semibold: '600' as const,
  bold: '700' as const,
};
