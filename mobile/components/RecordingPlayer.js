/**
 * RecordingPlayer({ side }) — хурлын бичлэг үзэх (expo-video). id-г замаас (useLocalSearchParams) авна.
 * Видео нь /api/{side}/recordings/:id/file — Authorization толгойтой (backend Range дэмждэг тул гүйлгэж болно)
 * GET /api/{side}/recordings/:id → { recording: { title, duration, created_at } }
 */
import { useEffect, useState } from 'react'
import { useLocalSearchParams } from 'expo-router'
import { useVideoPlayer, VideoView } from 'expo-video'
import { BASE, getToken } from '../lib/api'
import useApi from '../lib/useApi'
import { duration } from '../lib/format'
import { useTheme } from '../lib/theme'
import { Loading, Screen, Text } from './UI'

export default function RecordingPlayer({ side }) {
  const c = useTheme()
  const { id } = useLocalSearchParams()
  const { data, error, reload } = useApi(`/${side}/recordings/${id}`)
  const [token, setToken] = useState(null)
  const player = useVideoPlayer(token ? { uri: `${BASE}/${side}/recordings/${id}/file`, headers: { Authorization: `Bearer ${token}` } } : null, (p) => p.play())

  useEffect(() => {
    getToken().then(setToken)
  }, [])

  if (!data) return <Loading error={error} onRetry={reload} />
  const rec = data.recording

  return (
    <Screen>
      <Text size={20} weight="black">{rec.title}</Text>
      <Text color={c.mutedText}>{rec.created_at.slice(0, 16).replace('T', ' ')} · {duration(rec.duration)}</Text>
      <VideoView player={player} style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: 16, backgroundColor: c.callBg }} nativeControls allowsFullscreen />
    </Screen>
  )
}
