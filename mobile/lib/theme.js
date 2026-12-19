export const fonts = {
  regular: 'Onest_400Regular',
  medium: 'Onest_500Medium',
  semibold: 'Onest_600SemiBold',
  bold: 'Onest_700Bold',
  black: 'Onest_800ExtraBold',
  display: 'Unbounded_800ExtraBold',
}

const theme = {
  navy: '#2a2466',
  yellow: '#ffc24b',
  white: '#fff',

  brandBg: '#2a2466',
  link: '#e3e2ec',
  muted: '#cfcde0',
  glass: 'rgba(255, 255, 255, 0.12)',

  sky: '#a9d2f7',
  onSkySoft: '#3b3a4e',
  sunGlow: 'rgba(255, 194, 75, 0.35)',
  snow: '#8fbdea',
  wall: '#2a2466',
  roof: '#4a4488',
  windowOff: '#4a4488',
  windowLit: '#d9b56a',
  mine: '#3ddc97',
  ground: '#9a9da3',
  groundEdge: '#bfc2c7',

  callBg: '#08111f',
  callTile: '#0e2a47',
  callButton: '#1d3d63',
  callText: '#fff',
  hangup: '#d93a2e',
  live: '#ff4d4f',
  ok: '#12a15e',
  backdrop: 'rgba(4, 10, 20, 0.65)',
  shadow: '#2a2466',

  pageBg: '#e6f0fb',
  surface: '#fff',
  text: '#1c1b29',
  textSoft: '#3b3a4e',
  mutedText: '#5a5969',
  line: '#d5e2f0',
  lineSoft: '#e1eaf4',
  fieldBorder: '#b9cbde',

  accent: '#2a2466',
  onAccent: '#fff',

  tintRed: '#fde7e5',
  onRed: '#b3261e',
  tintGreen: '#ddf3ee',
  onGreen: '#0e7c72',
  tintYellow: '#ffe7b0',
  onYellow: '#3a2600',
  tintOrange: '#ffe9c2',
  onOrange: '#7a4300',
  tintNavy: '#e6e8f7',
}

export function useTheme() {
  return theme
}
