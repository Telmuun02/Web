import { View } from 'react-native'
import { useTheme } from '../../lib/theme'
import Text from './Text'

export default function ChatBubble({ text, author, time, mine }) {
  const c = useTheme()

  return (
    <View style={{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '80%', gap: 4 }}>
      {!mine && author && <Text size={12} weight="bold" color={c.mutedText}>{author}</Text>}
      <View style={{ paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, borderBottomRightRadius: mine ? 6 : 18, borderBottomLeftRadius: mine ? 18 : 6, backgroundColor: mine ? c.brandBg : c.surface }}>
        <Text color={mine ? c.white : c.text}>{text}</Text>
      </View>
      {time && <Text size={11} color={c.mutedText} style={{ alignSelf: mine ? 'flex-end' : 'flex-start' }}>{time}</Text>}
    </View>
  )
}
