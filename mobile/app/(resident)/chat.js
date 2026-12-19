import { useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useAuth } from '../../lib/auth'
import { useTheme } from '../../lib/theme'
import useApi from '../../lib/useApi'
import useChatRoom from '../../lib/useChatRoom'
import ChatThread from '../../components/ChatThread'
import { Loading, Notice, Segmented, Text } from '../../components/UI'

export default function Chat() {
  const c = useTheme()
  const { top } = useSafeAreaInsets()
  const { user } = useAuth()
  const { data, error, reload } = useApi('/messages', ['chat_messages'])
  const [key, setKey] = useState('entrance')
  const room = data?.rooms.find((r) => r.key === key) ?? data?.rooms[0]
  const chat = useChatRoom(room ? `/messages/${encodeURIComponent(room.room)}` : null)
  if (!data) return <Loading error={error} onRetry={reload} />

  const isGroup = room.key === 'entrance'
  const options = data.rooms.map((r) => ({ value: r.key, label: r.key === 'entrance' ? 'Орцны групп' : r.title, badge: r.key === room.key ? 0 : r.unread }))

  return (
    <View style={{ flex: 1 }}>
      <View style={{ backgroundColor: c.brandBg, paddingTop: top + 14, paddingHorizontal: 16, paddingBottom: 12, gap: 12 }}>
        <View style={{ gap: 2 }}>
          <Text size={18} weight="black" color={c.white} accessibilityRole="header">{isGroup ? room.title : 'СӨХ-тэй чат'}</Text>
          <Text size={13} color={c.link}>{isGroup ? `${data.homes} айл` : 'СӨХ-ийн ажилтан хариулна'}</Text>
        </View>
        <Segmented navy label="Чатууд" options={options} value={room.key} onChange={setKey} />
      </View>
      {isGroup && data.pinned && (
        <View style={{ paddingHorizontal: 12, paddingTop: 10 }}>
          <Notice tone="orange" icon="push-pin" onPress={() => router.push('/news')}>СӨХ: {data.pinned.title}</Notice>
        </View>
      )}
      <ChatThread chat={chat} me={{ type: 'user', id: user.id }} placeholder={isGroup ? 'Хөршүүддээ бичих…' : 'СӨХ-д бичих…'} />
    </View>
  )
}
