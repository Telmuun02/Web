import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '../../lib/theme'
import IconButton from './IconButton'
import Text from './Text'

export default function AppBar({ title, sub, onBack, right, children }) {
  const c = useTheme()
  const { top } = useSafeAreaInsets()

  return (
    <View style={{ backgroundColor: c.brandBg, paddingTop: top + 8, paddingHorizontal: 16, paddingBottom: 12, gap: 12 }}>
      <View style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {onBack && <IconButton icon="chevron-left" label="Буцах" onPress={onBack} />}
        <View style={{ flex: 1, gap: 2 }}>
          <Text size={18} weight="black" color={c.white} accessibilityRole="header">{title}</Text>
          {sub ? <Text size={13} color={c.link}>{sub}</Text> : null}
        </View>
        {right}
      </View>
      {children}
    </View>
  )
}
