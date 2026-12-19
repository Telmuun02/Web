import { Pressable, View } from 'react-native'
import { useTheme } from '../../lib/theme'
import Badge from './Badge'
import Text from './Text'

export default function Segmented({ options, value, onChange, label, navy }) {
  const c = useTheme()
  const look = navy
    ? { bg: c.glass, on: c.yellow, onText: c.navy, offText: c.white }
    : { bg: c.lineSoft, on: c.accent, onText: c.onAccent, offText: c.text }

  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={{ flexDirection: 'row', padding: 5, gap: 6, borderRadius: 16, backgroundColor: look.bg }}>
      {options.map((o) => {
        const on = o.value === value
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={{ flex: 1, height: 44, borderRadius: 12, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? look.on : 'transparent' }}
          >
            <Text weight="bold" color={on ? look.onText : look.offText}>{o.label}</Text>
            {o.badge ? <Badge count={o.badge} /> : null}
          </Pressable>
        )
      })}
    </View>
  )
}
