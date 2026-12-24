/**
 * Neutral colors until the main color and visual character are chosen
 * (ARCHITECTURE.md, section 7). Choosing them later changes only this file.
 */
const light = {
  background: '#FFFFFF',
  surface: '#F4F4F5',
  border: '#D4D4D8',
  text: '#18181B',
  textMuted: '#52525B',
  accent: '#27272A',
  onAccent: '#FFFFFF',
};

export type ThemeColors = typeof light;

const dark: ThemeColors = {
  background: '#101012',
  surface: '#1C1C1F',
  border: '#3F3F46',
  text: '#FAFAFA',
  textMuted: '#A1A1AA',
  accent: '#E4E4E7',
  onAccent: '#18181B',
};

export const colors = { light, dark };

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };

export const fontSizes = { caption: 11, body: 16, title: 28 };

export const radii = { md: 12, full: 999 };
