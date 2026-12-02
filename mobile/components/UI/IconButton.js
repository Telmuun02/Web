/**
 * IconButton({ icon, label, onPress, badge, light }) — 48×48 дүрстэй товч (MaterialIcons)
 * Анхдагч нь хар хөх дэвсгэр дээрх хагас тунгалаг; light — цагаан карт шиг. badge — баруун дээд буланд тоо
 * label — дэлгэц уншигчид (дүрс л байгаа тул заавал)
 */
import { Pressable } from 'react-native'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useTheme } from '../../lib/theme'
import Badge from './Badge'

export default function IconButton({ icon, label, onPress, badge, light }) {
  const c = useTheme()

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={badge ? `${label}, ${badge}` : label}
      style={({ pressed }) => ({
        width: 48,
        height: 48,
        borderRadius: 16,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: light ? c.surface : c.glass,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <MaterialIcons name={icon} size={24} color={light ? c.text : c.white} />
      {badge ? <Badge count={badge} style={{ position: 'absolute', top: 6, right: 6 }} /> : null}
    </Pressable>
  )
}
