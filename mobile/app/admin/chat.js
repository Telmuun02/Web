import { useState } from 'react'
import { View } from 'react-native'
import { useAuth } from '../../lib/auth'
import { useTheme } from '../../lib/theme'
import { ago } from '../../lib/format'
import useApi from '../../lib/useApi'
import useChatRoom from '../../lib/useChatRoom'
import { useTableChange } from '../../lib/realtime'
import ChatThread from '../../components/ChatThread'
import { AppBar, Badge, Card, Loading, Screen, Segmented, Text } from '../../components/UI'

const preview = (last) => (last ? `${last.sender.name}: ${last.body ?? '…'}` : 'Мессеж алга')

export default function AdminChat() {
  const c = useTheme()
  const { user } = useAuth()
  const { data, error, loading, reload } = useApi('/messages')
  const [room, setRoom] = useState(null)
  const [tab, setTab] = useState('threads')
  const chat = useChatRoom(room ? `/messages/${encodeURIComponent(room.room)}` : null)
  useTableChange(['chat_messages'], reload)

  if (room) {
    return (
      <View style={{ flex: 1 }}>
        <AppBar title={room.title} sub={room.sub} onBack={() => { setRoom(null); reload() }} />
        <ChatThread chat={chat} me={{ type: 'admin', id: user.id }} placeholder="Бичих…" />
      </View>
    )
  }
  if (!data) return <Loading error={error} onRetry={reload} />

  const isThreads = tab === 'threads'
  const unread = data.threads.reduce((sum, t) => sum + t.unread, 0)
  const rows = isThreads
    ? data.threads.map((t) => ({ ...t, short: t.unit.code, title: `${t.unit.code} тоот`, sub: 'Оршин суугч' }))
    : data.groups.map((g) => ({ ...g, short: g.entrance.number, title: `${g.entrance.number}-р орцны групп`, sub: `${g.homes} айл` }))

  return (
    <View style={{ flex: 1 }}>
      <AppBar title="Чат" sub={`${unread} уншаагүй`}>
        <Segmented navy label="Чатын төрөл" options={[{ value: 'threads', label: 'Оршин суугчид', badge: isThreads ? 0 : unread }, { value: 'groups', label: 'Орцны групп' }]} value={tab} onChange={setTab} />
      </AppBar>
      <Screen onRefresh={reload} refreshing={loading} style={{ gap: 8 }}>
        {rows.length === 0 && <Text color={c.mutedText} style={{ textAlign: 'center' }}>Чат алга</Text>}
        {rows.map((r) => (
          <Card key={r.room} onPress={() => setRoom(r)} style={{ flexDirection: 'row', alignItems: 'center', padding: 12 }}>
            <View style={{ width: 48, height: 48, borderRadius: isThreads ? 24 : 14, alignItems: 'center', justifyContent: 'center', backgroundColor: isThreads ? c.tintYellow : c.brandBg }}>
              <Text size={13} weight="black" color={isThreads ? c.onYellow : c.yellow}>{r.short}</Text>
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                <Text weight="black">{r.title}</Text>
                {r.last && <Text size={12} color={c.mutedText}>{ago(r.last.created_at)}</Text>}
              </View>
              <Text size={14} numberOfLines={1} weight={r.unread ? 'bold' : 'regular'} color={r.unread ? c.text : c.mutedText}>{preview(r.last)}</Text>
            </View>
            {r.unread > 0 && <Badge count={r.unread} />}
          </Card>
        ))}
      </Screen>
    </View>
  )
}
