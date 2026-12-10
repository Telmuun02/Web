/**
 * RecordingList({ side }) — "Хурлын бичлэгүүд": сэдэв, огноо, үргэлжлэх хугацаа, хэмжээ. Дарвал үзэх хуудас руу.
 * side — 'admin' (/admin/meeting/recordings/:id) эсвэл 'resident' (/meeting/recordings/:id)
 * GET /api/{side}/recordings → { recordings: [{ id, title, size, duration, created_at }] }
 */
import { router } from 'expo-router'
import { useTheme } from '../lib/theme'
import useApi from '../lib/useApi'
import { duration } from '../lib/format'
import { Card, MenuRow, Text } from './UI'

export default function RecordingList({ side }) {
  const c = useTheme()
  const { data, error } = useApi(`/${side}/recordings`, ['recordings'])
  const list = data?.recordings ?? []
  const base = side === 'admin' ? '/admin/meeting' : '/meeting'

  return (
    <Card>
      <Text size={17} weight="black" accessibilityRole="header">Хурлын бичлэгүүд</Text>
      {error ? <Text color={c.onRed}>{error}</Text> : null}
      {data && list.length === 0 && <Text color={c.mutedText}>Бичлэг алга</Text>}
      {list.map((r, i) => (
        <MenuRow
          key={r.id}
          first={i === 0}
          icon="play-circle-outline"
          label={r.title}
          sub={`${r.created_at.slice(0, 16).replace('T', ' ')} · ${duration(r.duration)} · ${(r.size / 1024 / 1024).toFixed(1)} MB`}
          onPress={() => router.push(`${base}/recordings/${r.id}`)}
        />
      ))}
    </Card>
  )
}
