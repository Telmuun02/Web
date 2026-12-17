/**
 * Text({ weight, size, color, display, style, ...props }) — апп-ын бичиг: Onest фонт, theme-ийн өнгө
 * weight: regular | medium | semibold | bold | black (анхдагч regular); display — Unbounded (том тоо, мөнгөн дүн)
 * color — анхдагч нь c.text
 */
import { Text as RNText } from 'react-native'
import { fonts, useTheme } from '../../lib/theme'

export default function Text({ weight = 'regular', size = 15, color, display, style, ...props }) {
  const c = useTheme()
  return (
    <RNText
      style={[{ fontFamily: display ? fonts.display : fonts[weight], fontSize: size, color: color ?? c.text }, style]}
      {...props}
    />
  )
}
