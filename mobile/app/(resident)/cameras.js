/**
 * Камер — /cameras (вэбийн resident/Cameras.jsx, дизайны Cameras). Нүүрний "Камер"-аас орно.
 * Дээр сонгосон камер том (expo-video, дуугүй, давтана), доор бүх камер 2 баганаар — дарвал сонгоно.
 * Видео нь R2 дахь урьдчилан бичсэн mp4 — бүх үзэгч ижил агшныг харна: currentTime = (одоо - epoch) % урт (вэбтэй ижил).
 * GET /api/resident/cameras → { epoch, cameras: [{ id, name }] }; видео /api/resident/cameras/:id/video (Authorization толгойтой)
 *
 * LiveView({ cam, epoch, token }) - сонгосон камерын видео: бэлэн болмогц одоогийн агшинд аваачна, алдаа гарвал "Дохио алга"
 */
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { useEventListener } from 'expo'
import { useVideoPlayer, VideoView } from 'expo-video'
import { BASE, getToken } from '../../lib/api'
import { useTheme } from '../../lib/theme'
import useApi from '../../lib/useApi'
import { CameraTile, Loading, Screen, Text } from '../../components/UI'

function LiveView({ cam, epoch, token }) {
  const c = useTheme()
  const [failed, setFailed] = useState(false)
  const player = useVideoPlayer({ uri: `${BASE}/resident/cameras/${cam.id}/video`, headers: { Authorization: `Bearer ${token}` } }, (p) => {
    p.loop = true
    p.muted = true
    p.play()
  })

  useEventListener(player, 'statusChange', ({ status }) => {
    if (status === 'error') setFailed(true)
    if (status === 'readyToPlay' && player.duration) player.currentTime = (Date.now() / 1000 - epoch) % player.duration
  })

  if (failed) {
    return (
      <View style={{ height: 220, borderRadius: 16, backgroundColor: c.callBg, alignItems: 'center', justifyContent: 'center' }}>
        <Text weight="bold" color={c.link}>Дохио алга</Text>
      </View>
    )
  }
  return <VideoView player={player} nativeControls={false} allowsFullscreen contentFit="cover" style={{ width: '100%', height: 220, borderRadius: 16, backgroundColor: c.callBg }} />
}

export default function Cameras() {
  const c = useTheme()
  const { data, error, reload } = useApi('/resident/cameras')
  const [selected, setSelected] = useState(null)
  const [token, setToken] = useState(null)
  const [now, setNow] = useState(new Date())

  useEffect(() => {
    getToken().then(setToken)
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  if (!data || !token) return <Loading error={error} onRetry={reload} />
  const cam = data.cameras.find((x) => x.id === selected) ?? data.cameras[0]
  if (!cam) return <Loading error="Камер алга" onRetry={reload} />

  return (
    <Screen>
      <View>
        <LiveView key={cam.id} cam={cam} epoch={data.epoch} token={token} />
        <View style={{ position: 'absolute', left: 10, top: 10, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, backgroundColor: c.backdrop }}>
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c.live }} />
          <Text size={11} weight="black" color={c.white}>ШУУД</Text>
        </View>
        <Text size={12} weight="bold" color={c.white} style={{ position: 'absolute', right: 10, top: 10 }}>{now.toLocaleTimeString('en-GB')}</Text>
        <Text size={13} weight="bold" color={c.white} style={{ position: 'absolute', left: 10, bottom: 8 }}>{cam.name}</Text>
      </View>
      <Text size={13} color={c.mutedText}>Зөвхөн нийтийн талбайн камер харагдана. Бичлэг 7 хоног хадгалагдана.</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {data.cameras.map((x) => (
          <View key={x.id} style={{ flexBasis: '47%', flexGrow: 1 }}>
            <CameraTile name={x.name} live={false} selected={x.id === cam.id} onPress={() => setSelected(x.id)} />
          </View>
        ))}
      </View>
    </Screen>
  )
}
