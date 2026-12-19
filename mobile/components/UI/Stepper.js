import { View } from 'react-native'
import { useTheme } from '../../lib/theme'
import Text from './Text'

export default function Stepper({ steps, current, labels = true }) {
  const c = useTheme()
  const fill = current === steps.length - 1 ? c.ok : c.yellow

  return (
    <View style={{ flexDirection: 'row', gap: 4 }} accessibilityLabel={`Явц: ${steps[current]}`}>
      {steps.map((s, i) => (
        <View key={s} style={{ flex: 1, gap: 6 }}>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: i <= current ? fill : c.lineSoft }} />
          {labels && <Text size={11} weight={i === current ? 'black' : 'semibold'} color={i <= current ? c.text : c.mutedText}>{s}</Text>}
        </View>
      ))}
    </View>
  )
}
