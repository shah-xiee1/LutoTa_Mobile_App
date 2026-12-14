import { Platform } from 'react-native';

export const LIGHT_COLORS = {
  mode: 'light',
  bg: '#FAF6F0',          // Warm cream canvas
  surface: '#FFFFFF',     // Crisp card surface
  surfaceAlt: '#F4EDE2',  // Soft beige card
  pill: '#EDE3D4',        // Warm sand pill
  primary: '#D96B27',     // Warm appetizing terracotta-orange
  primaryBright: '#E57A35',
  primarySoft: '#FFF0E5',
  olive: '#556B2F',       // Olive green accent
  oliveSoft: '#EEF2E6',
  text: '#2C1E16',        // Deep espresso warm brown
  textSecondary: '#6B584C',
  textMuted: '#9A887B',
  border: '#E6DDD0',
  borderStrong: '#D5C7B4',
  success: '#4A7C59',
  successSoft: '#EBF4EE',
  warning: '#C87D20',
  warningSoft: '#FDF3E3',
  danger: '#C44536',
  dangerSoft: '#FCECE9',
  gold: '#D49A2A',
  shadow: '#3D2719',
  overlay: 'rgba(44, 30, 22, 0.55)',
  white: '#FFFFFF',
};

export const DARK_COLORS = {
  mode: 'dark',
  bg: '#18120E',          // Deep roasted espresso canvas
  surface: '#231B16',     // Warm dark surface
  surfaceAlt: '#2C221C',  // Elevated warm dark card
  pill: '#382C25',
  primary: '#EE823E',     // Soft glowing terracotta
  primaryBright: '#F49456',
  primarySoft: '#3B2518',
  olive: '#8BA85B',
  oliveSoft: '#252E1A',
  text: '#F7F1E8',        // Warm ivory
  textSecondary: '#C8B9AC',
  textMuted: '#8F7E71',
  border: '#3A2E27',
  borderStrong: '#4D3D34',
  success: '#6CA67B',
  successSoft: '#1E2D22',
  warning: '#E5A143',
  warningSoft: '#332717',
  danger: '#E06B5E',
  dangerSoft: '#361D1A',
  gold: '#E8B647',
  shadow: '#000000',
  overlay: 'rgba(10, 7, 5, 0.72)',
  white: '#FFFFFF',
};

export const FONTS = {
  serif: Platform.select({
    ios: 'Georgia',
    android: 'serif',
    web: 'Georgia, "Times New Roman", serif',
    default: 'serif',
  }),
  sans: Platform.select({
    ios: 'System',
    android: 'sans-serif',
    web: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    default: 'System',
  }),
};

export function cardShadow(colors, elevation = 3) {
  return Platform.select({
    ios: {
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: elevation },
      shadowOpacity: colors.mode === 'dark' ? 0.35 : 0.08,
      shadowRadius: elevation * 2.5,
    },
    android: {
      elevation,
    },
    web: {
      boxShadow:
        colors.mode === 'dark'
          ? '0 6px 20px rgba(0, 0, 0, 0.35)'
          : '0 4px 18px rgba(61, 39, 25, 0.07)',
    },
    default: {},
  });
}

