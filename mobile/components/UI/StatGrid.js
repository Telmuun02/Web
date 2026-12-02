/**
 * StatGrid({ items }) — хар хөх карт дотор 3 багана тоо (admin: өнөөдрийн орлого, төлөлт, хүсэлт)
 * items: [{ label, value }]
 */
import { View } from 'react-native'
import { useTheme } from '../../lib/theme'
import Card from './Card'
import Text from './Text'

export default function StatGrid({ items }) {
  const c = useTheme()

  return (
    <Card navy style={{ flexDirection: 'row' }}>
      {items.map((it) => (
        <View key={it.label} style={{ flex: 1, gap: 4 }}>
          <Text size={20} display color={c.white}>{it.value}</Text>
          <Text size={12} color={c.link}>{it.label}</Text>
        </View>
      ))}
    </Card>
  )
}
