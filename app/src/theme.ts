/**
 * Identidad visual de Coders Free (lienzo "Identidad visual", sección 05 · En la app).
 * Las pantallas usan solo estos valores; nunca colores, tamaños ni espacios sueltos.
 */

export const colors = {
  night: '#0B1A23',
  black: '#000000',
  cyan: '#22D3EE',
  cyanLight: '#67E8F9',
  orange: '#FF8A3D',
  snow: '#F2F7F8',
  green: '#3DDC84',
  red: '#FF4D6D',
  surface: '#0F222D',
  surfaceRaised: '#11242F',
  border: '#1E3644',
  borderStrong: '#2A4656',
  grid: 'rgba(26, 48, 60, 0.4)',
  textSecondary: '#B8C7CF',
  textMuted: '#9FB3BE',
  label: '#D5E0E5',
  overlay: 'rgba(4, 10, 14, 0.72)',
} as const;

export const fonts = {
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemiBold: 'Inter_600SemiBold',
  heading: 'PlusJakartaSans_800ExtraBold',
  headingBold: 'PlusJakartaSans_700Bold',
  mono: 'JetBrainsMono_500Medium',
  monoBold: 'JetBrainsMono_700Bold',
} as const;

export const fontSizes = {
  tiny: 10,
  label: 12,
  chip: 14,
  small: 13,
  body: 15,
  paragraph: 16,
  card: 18,
  subtitle: 20,
  title: 28,
  avatar: 40,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  screen: 16,
} as const;

export const radii = {
  chip: 8,
  control: 12,
  card: 16,
  sheet: 24,
  round: 999,
} as const;

export const sizes = {
  control: 52,
  touch: 48,
  header: 64,
  tabBar: 72,
  avatar: 120,
  avatarBadge: 40,
  avatarSmall: 36,
  preview: 280,
  icon: 24,
  coverThumbWidth: 104,
  coverThumbHeight: 78,
  coverHero: 220,
  robotSmall: 28,
  robotTiny: 22,
  textarea: 104,
  chip: 40,
  bottomBar: 88,
  chart: 96,
  barTrack: 6,
} as const;

/** Versión clara de la identidad (lienzo "Identidad visual", fondo Claro), para documentos que se imprimen como el PDF del reporte. */
export const printColors = {
  paper: '#FFFFFF',
  ink: '#0B1A23',
  inkMuted: '#4A5D68',
  link: '#0E7490',
  label: '#C2410C',
  border: '#DCE6EA',
  rule: '#EEF3F5',
} as const;

export const letterSpacing = {
  tight: 1,
  label: 1.7,
} as const;
