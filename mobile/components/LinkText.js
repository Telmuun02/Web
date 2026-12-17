/**
 * LinkText({ children, onPress, icon }) — холбоос шиг тод бичиг (дарагддаг), icon — өмнө нь жижиг дүрс (MaterialIcons)
 */
import { Pressable } from 'react-native'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useTheme } from '../lib/theme'
import { Text } from './UI'

export default function LinkText({ children, onPress, icon }) {
  const c = useTheme()
  return (
    <Pressable onPress={onPress} accessibilityRole="link" hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start' }}>
      {icon && <MaterialIcons name={icon} size={16} color={c.text} />}
      <Text size={14} weight="bold">{children}</Text>
    </Pressable>
  )
}
