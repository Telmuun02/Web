/**
 * AuthHead({ title, lead }) — нэвтрэх картын гарчиг ба доор нь саарал тайлбар
 */
import { View } from 'react-native'
import { useTheme } from '../lib/theme'
import { Text } from './UI'

export default function AuthHead({ title, lead }) {
  const c = useTheme()
  return (
    <View style={{ gap: 4 }}>
      <Text size={22} weight="black" accessibilityRole="header">{title}</Text>
      {lead ? <Text size={14} color={c.mutedText}>{lead}</Text> : null}
    </View>
  )
}
