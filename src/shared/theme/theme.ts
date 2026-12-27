/** The Midnight palette: plain grays, with a very dark blue as the main color. */
const light = {
  background: '#FFFFFF',
  surface: '#F5F5F6',
  border: '#D4D4D8',
  text: '#18181B',
  textMuted: '#55555E',
  accent: '#172554',
  onAccent: '#FFFFFF',
  /** Something already logged. Never used as decoration. */
  success: '#15803D',
  error: '#B42318',
  /** The single entries behind a curve. */
  faint: '#A1A1AA',
  /** The band of a goal, behind a chart. */
  goal: '#DCE3F3',
};

export type ThemeColors = typeof light;

const dark: ThemeColors = {
  background: '#101012',
  surface: '#1C1C1F',
  border: '#3F3F46',
  text: '#FAFAFA',
  textMuted: '#A9A9B2',
  accent: '#A9C1F5',
  onAccent: '#111C3D',
  success: '#4ADE80',
  error: '#FF9A8F',
  faint: '#8A8A94',
  goal: '#26304A',
};

export const colors = { light, dark };

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };

export const fontSizes = { caption: 11, small: 14, body: 16, heading: 20, title: 28 };

export const radii = { md: 12, full: 999 };
