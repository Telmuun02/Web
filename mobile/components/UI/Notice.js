import { Pressable, View } from 'react-native'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useTheme } from '../../lib/theme'
import Text from './Text'

export default function Notice({ tone = 'orange', icon = 'info-outline', title, children, onPress }) {
  const c = useTheme()
  const Tone = tone[0].toUpperCase() + tone.slice(1)
  const fg = tone === 'navy' ? c.text : c[`on${Tone}`]

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'alert'}
      style={{ flexDirection: 'row', gap: 10, padding: 14, borderRadius: 16, backgroundColor: c[`tint${Tone}`] }}
    >
      <MaterialIcons name={icon} size={22} color={fg} />
      <View style={{ flex: 1, gap: 2 }}>
        {title && <Text weight="black" color={fg}>{title}</Text>}
        {children && <Text size={14} color={fg}>{children}</Text>}
      </View>
    </Pressable>
  )
}
