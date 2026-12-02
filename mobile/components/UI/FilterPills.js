/**
 * FilterPills({ options, value, onChange, label }) — хэвтээ гүйдэг дугуй шүүлтүүр (admin хүсэлт: Бүгд, Шинэ, Хийгдэж буй ...)
 * options: [{ value, label, count? }]
 */
import { Pressable, ScrollView } from 'react-native'
import { useTheme } from '../../lib/theme'
import Text from './Text'

export default function FilterPills({ options, value, onChange, label }) {
  const c = useTheme()

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" accessibilityLabel={label} contentContainerStyle={{ gap: 8 }}>
      {options.map((o) => {
        const on = o.value === value
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={{ height: 40, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: on ? c.accent : c.line, backgroundColor: on ? c.accent : c.surface, justifyContent: 'center' }}
          >
            <Text size={14} weight="bold" color={on ? c.onAccent : c.text}>
              {o.count !== undefined ? `${o.label} · ${o.count}` : o.label}
            </Text>
          </Pressable>
        )
      })}
    </ScrollView>
  )
}
