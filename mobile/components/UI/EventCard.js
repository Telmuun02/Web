/**
 * EventCard({ date, kicker, title, sub, onPress }) — хар хөх карт, зүүн талд шар огнооны блок (хурал)
 * date — Date; kicker — шар жижиг бичиг ("Онлайн хурал · Пүрэв 19:00"), sub — саарал ("3 асуудал")
 */
import { View } from 'react-native'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useTheme } from '../../lib/theme'
import Card from './Card'
import Text from './Text'

export default function EventCard({ date, kicker, title, sub, onPress }) {
  const c = useTheme()

  return (
    <Card navy onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
      <View style={{ width: 52, height: 56, borderRadius: 14, backgroundColor: c.yellow, alignItems: 'center', justifyContent: 'center' }}>
        <Text size={11} weight="black" color={c.navy}>{date.getMonth() + 1}-р сар</Text>
        <Text size={20} display color={c.navy}>{date.getDate()}</Text>
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        {kicker && <Text size={13} weight="bold" color={c.yellow}>{kicker}</Text>}
        <Text size={16} weight="bold" color={c.white}>{title}</Text>
        {sub && <Text size={13} color={c.link}>{sub}</Text>}
      </View>
      {onPress && <MaterialIcons name="chevron-right" size={24} color={c.link} />}
    </Card>
  )
}
