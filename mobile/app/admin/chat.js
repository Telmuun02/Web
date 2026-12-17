/**
 * Чат — /admin/chat (вэбийн admin/Chat.jsx, дизайны AdminPhoneChat)
 * Жагсаалт: оршин суугчдын СӨХ-тэй чатууд (уншаагүйтэй) ба орцны группүүд. Дарвал тэр өрөөний мессежүүд, "Буцах"-аар жагсаалт руу.
 * GET /api/messages → { threads: [{ room, unit, last, unread }], groups: [{ room, entrance, homes, last }] }
 */
import { useState } from 'react'
import { View } from 'react-native'
import { useAuth } from '../../lib/auth'
import { useTheme } from '../../lib/theme'
import useApi from '../../lib/useApi'
import useChatRoom from '../../lib/useChatRoom'
import { useTableChange } from '../../lib/realtime'
import ChatThread from '../../components/ChatThread'
import { Badge, Card, Loading, MenuRow, Screen, Text } from '../../components/UI'
import LinkText from '../../components/LinkText'

const preview = (last) => (last ? `${last.sender.name}: ${last.body ?? '…'}` : 'Мессеж алга')

export default function AdminChat() {
  const c = useTheme()
  const { user } = useAuth()
  const { data, error, loading, reload } = useApi('/messages')
  const [room, setRoom] = useState(null)
  const chat = useChatRoom(room ? `/messages/${encodeURIComponent(room.room)}` : null)
  useTableChange(['chat_messages'], reload)

  if (room) {
    return (
      <View style={{ flex: 1 }}>
        <View style={{ padding: 16, paddingBottom: 8, gap: 4 }}>
          <LinkText icon="arrow-back" onPress={() => { setRoom(null); reload() }}>Буцах</LinkText>
          <Text size={18} weight="black">{room.title}</Text>
        </View>
        <ChatThread chat={chat} me={{ type: 'admin', id: user.id }} placeholder="Бичих…" />
      </View>
    )
  }
  if (!data) return <Loading error={error} onRetry={reload} />

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <Card>
        <Text size={17} weight="black" accessibilityRole="header">Орцны групп</Text>
        {data.groups.map((g, i) => (
          <MenuRow key={g.room} first={i === 0} icon="groups" label={`${g.entrance.number}-р орц · ${g.homes} айл`} sub={preview(g.last)} onPress={() => setRoom({ room: g.room, title: `${g.entrance.number}-р орцны групп` })} />
        ))}
      </Card>
      <Card>
        <Text size={17} weight="black" accessibilityRole="header">Оршин суугчид</Text>
        {data.threads.length === 0 && <Text color={c.mutedText}>Чат алга</Text>}
        {data.threads.map((t, i) => (
          <View key={t.room} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <MenuRow first={i === 0} icon="home" label={`${t.unit.code} тоот`} sub={preview(t.last)} onPress={() => setRoom({ room: t.room, title: `${t.unit.code} тоот` })} />
            </View>
            {t.unread > 0 && <Badge count={t.unread} />}
          </View>
        ))}
      </Card>
    </Screen>
  )
}
