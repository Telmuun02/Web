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
