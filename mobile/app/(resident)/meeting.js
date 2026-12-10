/**
 * Хурал — /meeting (вэбийн resident/Meeting.jsx, дизайны Meeting)
 * Удахгүй болох / явагдаж буй хурал: огноо, хуралд хэрхэн харагдах (аватар, микрофон) — оршин суугч камер ашиглахгүй.
 * "Хуралд нэгдэх" → /meeting/live (шууд хурал, development build хэрэгтэй). Доор нь өмнөх хурлын бичлэгүүд.
 * GET /api/resident/meeting → { meeting: { title, starts_at, ends_at, location } | null }
 */
import { useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useTheme } from '../../lib/theme'
import useApi from '../../lib/useApi'
import RecordingList from '../../components/RecordingList'
import { Button, Card, EventCard, Loading, Screen, Switch, Text } from '../../components/UI'

const weekdays = ['Ням', 'Даваа', 'Мягмар', 'Лхагва', 'Пүрэв', 'Баасан', 'Бямба']
const hhmm = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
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

  const m = data.meeting
  const startsAt = m && new Date(m.starts_at)
  const endsAt = m && new Date(m.ends_at)

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      {m ? (
        <>
          <EventCard
            date={startsAt}
            kicker={startsAt <= new Date() ? 'Хурал явагдаж байна' : 'Удахгүй эхэлнэ'}
            title={m.title}
            sub={`${weekdays[startsAt.getDay()]} ${hhmm(startsAt)}–${hhmm(endsAt)} · ${m.location}`}
          />
          <Button title="Хуралд нэгдэх" icon="videocam" onPress={() => router.push('/meeting/live')} />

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
  )
}
