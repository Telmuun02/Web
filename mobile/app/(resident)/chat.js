/**
 * Чат — /chat (вэбийн resident/Chat.jsx, дизайны Chat): орцны групп ба СӨХ-тэй хувийн чат, Segmented-ээр солино.
 * Шинэ мессеж WebSocket-оор шууд ирнэ (lib/useChatRoom). Групп чатад тогтоосон зарлал дээр харагдана (→ /news).
 * GET /api/messages → { rooms: [{ key, room, title, unread }], pinned, homes, staff, neighbors }
 */
import { useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import { useAuth } from '../../lib/auth'
import useApi from '../../lib/useApi'
import useChatRoom from '../../lib/useChatRoom'
import ChatThread from '../../components/ChatThread'
import { Loading, Notice, Segmented } from '../../components/UI'

export default function Chat() {
  const { user } = useAuth()
  const { data, error, reload } = useApi('/messages', ['chat_messages'])
  const [key, setKey] = useState('entrance')
  const room = data?.rooms.find((r) => r.key === key) ?? data?.rooms[0]
  const chat = useChatRoom(room ? `/messages/${encodeURIComponent(room.room)}` : null)
  if (!data) return <Loading error={error} onRetry={reload} />

  const isGroup = room.key === 'entrance'
  const options = data.rooms.map((r) => ({ value: r.key, label: r.unread && r.key !== key ? `${r.title} · ${r.unread}` : r.title }))

  return (
    <View style={{ flex: 1 }}>
      <View style={{ padding: 16, paddingBottom: 8, gap: 10 }}>
        <Segmented label="Чатууд" options={options} value={room.key} onChange={setKey} />
        {isGroup && data.pinned && (
          <Notice tone="orange" icon="push-pin" onPress={() => router.push('/news')}>Тогтоосон · СӨХ: {data.pinned.title}</Notice>
        )}
      </View>
      <ChatThread chat={chat} me={{ type: 'user', id: user.id }} placeholder={isGroup ? 'Хөршүүддээ бичих…' : 'СӨХ-д бичих…'} />
    </View>
  )
}
