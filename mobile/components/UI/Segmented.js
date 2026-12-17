/**
 * Segmented({ options, value, onChange, label }) — 2–3 таб хоорондоо солих (Хүсэлт: жагсаалт / шинэ, Зарлал / Санал)
 * options: [{ value, label }]; сонгогдсон нь accent (хар хөх) дэвсгэр
 */
import { Pressable, View } from 'react-native'
import { useTheme } from '../../lib/theme'
import Text from './Text'

export default function Segmented({ options, value, onChange, label }) {
  const c = useTheme()

  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={{ flexDirection: 'row', padding: 4, gap: 4, borderRadius: 16, backgroundColor: c.lineSoft }}>
      {options.map((o) => {
        const on = o.value === value
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={{ flex: 1, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.accent : 'transparent' }}
          >
            <Text weight="bold" color={on ? c.onAccent : c.mutedText}>{o.label}</Text>
          </Pressable>
        )
      })}
    </View>
  )
}
