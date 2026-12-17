/**
 * Stepper({ steps, current }) — хүсэлтийн явц: цэгүүд зураасаар холбогдоно, current хүртэлх нь бөглөгдсөн
 * steps: ['Илгээсэн', 'Хүлээн авсан', 'Хийгдэж байна', 'Шийдэгдсэн'], current — индекс
 */
import { View } from 'react-native'
import { useTheme } from '../../lib/theme'
import Text from './Text'

export default function Stepper({ steps, current }) {
  const c = useTheme()

  return (
    <View style={{ flexDirection: 'row' }} accessibilityLabel={`Явц: ${steps[current]}`}>
      {steps.map((s, i) => {
        const done = i <= current
        return (
          <View key={s} style={{ flex: 1, alignItems: 'center', gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', width: '100%' }}>
              <View style={{ flex: 1, height: 2, backgroundColor: i === 0 ? 'transparent' : done ? c.accent : c.line }} />
              <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: done ? c.accent : c.line }} />
              <View style={{ flex: 1, height: 2, backgroundColor: i === steps.length - 1 ? 'transparent' : i < current ? c.accent : c.line }} />
            </View>
            <Text size={11} weight={i === current ? 'black' : 'regular'} color={done ? c.text : c.mutedText} style={{ textAlign: 'center' }}>{s}</Text>
          </View>
        )
      })}
    </View>
  )
}
