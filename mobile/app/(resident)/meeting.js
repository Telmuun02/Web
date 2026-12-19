import { useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useTheme } from '../../lib/theme'
import useApi from '../../lib/useApi'
import RecordingList from '../../components/RecordingList'
import { Button, Card, Loading, PageTitle, Screen, Switch, Text } from '../../components/UI'

const weekdays = ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба']
const hhmm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
const when = (m) => {
  const from = new Date(m.starts_at)
  return `${weekdays[from.getDay()]}, ${from.getMonth() + 1}-р сарын ${from.getDate()} · ${hhmm(from)}–${hhmm(new Date(m.ends_at))}`
}
const avatars = [
  { name: 'Сар', icon: 'dark-mode' },
  { name: 'Од', icon: 'star' },
  { name: 'Уул', icon: 'terrain' },
  { name: 'Гэр', icon: 'cottage' },
  { name: 'Навч', icon: 'eco' },
  { name: 'Нар', icon: 'wb-sunny' },
]

export default function Meeting() {
  const c = useTheme()
  const { data, error, loading, reload } = useApi('/resident/meeting', ['meetings'])
  const [avatar, setAvatar] = useState(0)
  const [micOff, setMicOff] = useState(true)
  if (!data) return <Loading error={error} onRetry={reload} />
  const meetings = data.meetings ?? [data.meeting].filter(Boolean)

  return (
    <View style={{ flex: 1 }}>
    <PageTitle title="Хурал" />
    <Screen onRefresh={reload} refreshing={loading}>
      <Button title="Хуралд нэгдэх" icon="videocam" onPress={() => router.push('/meeting/live')} />
      {meetings.length ? (
        <>
          {meetings.map((m) => (
            <Card key={m.id} navy>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <View style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: c.yellow }}>
                  <Text size={13} weight="black" color={c.navy}>{new Date(m.starts_at) <= new Date() ? 'Явагдаж байна' : 'Удахгүй эхэлнэ'}</Text>
                </View>
                <Text size={14} color={c.link}>{m.location}</Text>
              </View>
              <View style={{ gap: 4 }}>
                <Text size={20} weight="black" color={c.white}>{m.title}</Text>
                <Text color={c.link}>{when(m)}</Text>
              </View>
              {m.description ? (
                <View style={{ gap: 6, padding: 14, borderRadius: 16, backgroundColor: c.glass }}>
                  <Text size={14} weight="bold" color={c.yellow}>Хэлэлцэх асуудал</Text>
                  <Text color={c.white}>{m.description}</Text>
                </View>
              ) : null}
            </Card>
          ))}

          <Card>
            <Text size={17} weight="black" accessibilityRole="header">Хуралд хэрхэн харагдах вэ?</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {avatars.map((a, i) => (
                  <Button key={a.name} label={`${a.name} аватар`} icon={a.icon} variant={i === avatar ? 'primary' : 'outline'} small onPress={() => setAvatar(i)} style={{ width: 52, paddingHorizontal: 0, borderRadius: 26 }} />
                ))}
            </View>
            <Switch label="Микрофон унтраалттай орох" value={micOff} onChange={setMicOff} />
          </Card>
        </>
      ) : (
        <Card style={{ alignItems: 'center' }}>
          <MaterialIcons name="event-busy" size={36} color={c.mutedText} />
          <Text color={c.mutedText}>Удахгүй болох хурал алга</Text>
        </Card>
      )}

      <RecordingList side="resident" />
    </Screen>
    </View>
  )
}
