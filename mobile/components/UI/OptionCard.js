/**
 * OptionCard({ title, sub, icon, selected, onPress, style }) — 2px хүрээтэй сонголтын карт
 * (хүсэлтийн төрөл: Лифт, Ус ...; хуралд камертай / аватараар орох). Сонгогдвол хүрээ нь accent
 */
import { Pressable } from 'react-native'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useTheme } from '../../lib/theme'
import Text from './Text'

export default function OptionCard({ title, sub, icon, selected, onPress, style }) {
  const c = useTheme()

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      style={[{ flex: 1, minHeight: 72, padding: 14, gap: 6, borderRadius: 16, borderWidth: 2, borderColor: selected ? c.accent : c.line, backgroundColor: c.surface }, style]}
    >
      {icon && <MaterialIcons name={icon} size={24} color={c.text} />}
      <Text weight="bold">{title}</Text>
      {sub && <Text size={13} color={c.mutedText}>{sub}</Text>}
    </Pressable>
  )
}
