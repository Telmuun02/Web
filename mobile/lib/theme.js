/**
 * Апп-ын өнгөнүүд — вэбийн frontend/src/theme/theme.css-ийн хуулбар (нэр нь camelCase: --page-bg → pageBg).
 * Утасны горимоор (useColorScheme) light эсвэл dark сонгогдоно. Өнгийг шууд (#fff) бичихгүй, эндээс авна.
 *   const c = useTheme()  →  c.surface, c.text, c.yellow ...
 * fonts — Onest (бичиг, жин бүр тусдаа фонт) ба Unbounded (том тоо, мөнгөн дүн); app/_layout.js-д ачаална.
 *   RN-д fontWeight биш fontFamily-аар жинг сонгоно: fonts.bold, fonts.display ...
 */

import { useColorScheme } from 'react-native'

export const fonts = {
  regular: 'Onest_400Regular',
  medium: 'Onest_500Medium',
  semibold: 'Onest_600SemiBold',
  bold: 'Onest_700Bold',
  black: 'Onest_800ExtraBold',
  display: 'Unbounded_800ExtraBold',
}

const brand = {
  navy: '#1a1547',
  yellow: '#ffc24b',
  link: '#c9c4ec',
  muted: '#b3add0',
  callBg: '#0f0c26',
  callTile: '#1a1547',
  callButton: '#2c2560',
  callText: '#fff',
  white: '#fff',
  glass: 'rgba(255, 255, 255, 0.12)',
  backdrop: 'rgba(10, 8, 28, 0.5)',
  live: '#ff4d4f',
  hangup: '#d93a2e',
  shadow: '#1a1547',
}

export const light = {
  ...brand,
  dark: false,
  brandBg: '#1a1547',
  pageBg: '#f5f4fa',
  surface: '#fff',
  text: '#1a1547',
  textSoft: '#3e3a57',
  mutedText: '#5b5775',
  line: '#e3e0ef',
  lineSoft: '#eceaf5',
  fieldBorder: '#cfcbe0',
  accent: '#1a1547',
  onAccent: '#fff',
  tintRed: '#fde7e5',
  onRed: '#b42318',
  tintGreen: '#ddf5e9',
  onGreen: '#0b5c38',
  tintYellow: '#ffe7b0',
  onYellow: '#3a2600',
  tintOrange: '#ffe9c2',
  onOrange: '#7a4300',
  tintNavy: '#e4e1f7',
}

export const dark = {
  ...brand,
  dark: true,
  brandBg: '#332c7d',
  pageBg: '#0a081c',
  surface: '#231d4f',
  text: '#f1effa',
  textSoft: '#d6d2ea',
  mutedText: '#b3add0',
  line: '#3d3770',
  lineSoft: '#2e2860',
  fieldBorder: '#736dad',
  accent: '#c9c4ec',
  onAccent: '#1a1547',
  tintRed: 'rgba(244, 107, 94, 0.18)',
  onRed: '#ff9d92',
  tintGreen: 'rgba(46, 190, 120, 0.18)',
  onGreen: '#7ce0a8',
  tintYellow: 'rgba(255, 194, 75, 0.18)',
  onYellow: '#ffd88a',
  tintOrange: 'rgba(255, 160, 60, 0.16)',
  onOrange: '#ffc48a',
  tintNavy: 'rgba(201, 196, 236, 0.16)',
}

export function useTheme() {
  return useColorScheme() === 'dark' ? dark : light
}
