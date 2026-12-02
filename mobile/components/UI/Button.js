/**
 * Button({ title, label, onPress, variant, icon, small, disabled, style }) — товч
 * variant: primary (шар — гол үйлдэл), dark (хар хөх), outline (цагаан, хүрээтэй), danger (улаан бичиг — гарах, устгах),
 *   ghost (хар хөх дэвсгэр дээр хагас тунгалаг). small — 44 өндөр, анхдагч 56. icon — MaterialIcons нэр
 * title-гүй (зөвхөн дүрстэй) бол label заавал — дэлгэц уншигчид
 */
import { Pressable } from 'react-native'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useTheme } from '../../lib/theme'
import Text from './Text'

export default function Button({ title, label, onPress, variant = 'primary', icon, small, disabled, style }) {
  const c = useTheme()
  const look = {
    primary: { bg: c.yellow, fg: c.navy },
    dark: { bg: c.accent, fg: c.onAccent },
    outline: { bg: c.surface, fg: c.text, border: c.line },
    danger: { bg: c.surface, fg: c.onRed, border: c.line },
    ghost: { bg: c.glass, fg: c.white },
  }[variant]

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        {
          height: small ? 44 : 56,
          paddingHorizontal: 18,
          borderRadius: small ? 14 : 16,
          borderWidth: look.border ? 2 : 0,
          borderColor: look.border,
          backgroundColor: look.bg,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      {icon && <MaterialIcons name={icon} size={small ? 18 : 22} color={look.fg} />}
      {title && <Text size={small ? 15 : 17} weight="black" color={look.fg}>{title}</Text>}
    </Pressable>
  )
}
