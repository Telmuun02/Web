/**
 * Header({ title, sub, back, children }) — хар хөх толгой (navigator-ийн header-гүй хуудсанд: Нүүр, Профайл)
 * sub — дээд жижиг бичиг ("Нарны хотхон · 45 тоот"), back — буцах товч, children — баруун талын IconButton-ууд
 */
import { View } from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '../../lib/theme'
import IconButton from './IconButton'
import Text from './Text'

export default function Header({ title, sub, back, children }) {
  const c = useTheme()
  const { top } = useSafeAreaInsets()

  return (
    <View style={{ backgroundColor: c.navy, paddingTop: top + 12, paddingHorizontal: 16, paddingBottom: 16, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {back && <IconButton icon="arrow-back" label="Буцах" onPress={() => router.back()} />}
      <View style={{ flex: 1, gap: 4 }}>
        {sub && <Text size={14} color={c.link}>{sub}</Text>}
        <Text size={22} weight="black" color={c.white}>{title}</Text>
      </View>
      {children}
    </View>
  )
}
