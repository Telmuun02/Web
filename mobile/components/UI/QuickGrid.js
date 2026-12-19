import { Pressable, View } from 'react-native'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useTheme } from '../../lib/theme'
import Badge from './Badge'
import Card from './Card'
import Text from './Text'

export default function QuickGrid({ items }) {
  const c = useTheme()

  return (
    <Card style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 0, rowGap: 8, paddingHorizontal: 6, paddingVertical: 12 }}>
      {items.map((it) => (
        <Pressable
          key={it.label}
          onPress={it.onPress}
          accessibilityRole="button"
          accessibilityLabel={it.badge ? `${it.label}, ${it.badge}` : it.label}
          style={({ pressed }) => ({ width: '25%', alignItems: 'center', gap: 6, paddingVertical: 4, opacity: pressed ? 0.6 : 1 })}
        >
          <View style={{ width: 46, height: 46, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: it.badge ? c.tintYellow : c.lineSoft }}>
            <MaterialIcons name={it.icon} size={22} color={c.text} />
            {it.badge ? <Badge count={it.badge} red style={{ position: 'absolute', top: -4, right: -4 }} /> : null}
          </View>
          <Text size={12} weight="bold" style={{ textAlign: 'center' }}>{it.label}</Text>
        </Pressable>
      ))}
    </Card>
  )
}
