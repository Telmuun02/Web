/**
 * ChatbotFab({ onPress }) — зүүн доод буланд хөвөх "AI туслах" товч (дизайнд бүх хуудсанд)
 */
import { Pressable } from 'react-native'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useTheme } from '../../lib/theme'
import Text from './Text'

export default function ChatbotFab({ onPress }) {
  const c = useTheme()

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="AI туслах"
      style={{ position: 'absolute', left: 16, bottom: 16, height: 52, paddingHorizontal: 16, borderRadius: 26, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.navy, shadowColor: c.shadow, shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 }}
    >
      <MaterialIcons name="auto-awesome" size={22} color={c.yellow} />
      <Text weight="black" color={c.white}>AI туслах</Text>
    </Pressable>
  )
}
