import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import { useEventListener } from 'expo'
import { useVideoPlayer, VideoView } from 'expo-video'
import { BASE, getToken } from '../../lib/api'
import { useTheme } from '../../lib/theme'
import useApi from '../../lib/useApi'
import { Button, CameraTile, Loading, Notice, PageTitle, Screen, Text } from '../../components/UI'

function LiveView({ cam, epoch, token, view }) {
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
      <View style={{ height: 220, borderRadius: 20, backgroundColor: c.callBg, alignItems: 'center', justifyContent: 'center' }}>
        <Text weight="bold" color={c.link}>Дохио алга</Text>
      </View>
    )
  }
  return <VideoView ref={view} player={player} nativeControls={false} allowsFullscreen contentFit="cover" style={{ width: '100%', height: 220, borderRadius: 20, backgroundColor: c.callBg }} />
}

export default function Cameras() {
  const c = useTheme()
  const { data, error, reload } = useApi('/resident/cameras')
  const [selected, setSelected] = useState(null)
  const [token, setToken] = useState(null)
  const view = useRef(null)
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
    <View style={{ flex: 1 }}>
    <PageTitle back title="Камер" sub={`Нийтийн талбай · ${data.cameras.length} камер`} />
    <Screen>
      <View>
        <LiveView key={cam.id} cam={cam} epoch={data.epoch} token={token} view={view} />
        <View style={{ position: 'absolute', left: 10, top: 10, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, backgroundColor: c.backdrop }}>
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c.live }} />
          <Text size={11} weight="black" color={c.white}>ШУУД</Text>
        </View>
        <Text size={12} weight="bold" color={c.white} style={{ position: 'absolute', right: 10, top: 10 }}>{now.toLocaleTimeString('en-GB')}</Text>
        <Text size={17} weight="black" color={c.white} style={{ position: 'absolute', left: 14, bottom: 12 }}>{cam.name}</Text>
      </View>
      <Button title="Томоор" icon="fullscreen" variant="dark" small onPress={() => view.current?.enterFullscreen()} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {data.cameras.map((x) => (
          <View key={x.id} style={{ flexBasis: '47%', flexGrow: 1 }}>
            <CameraTile name={x.name} live={false} selected={x.id === cam.id} onPress={() => setSelected(x.id)} />
          </View>
        ))}
      </View>
      <Notice tone="navy" icon="shield">Зөвхөн нийтийн талбайн камер харагдана. Бичлэг 7 хоног хадгалагдана.</Notice>
    </Screen>
    </View>
  )
}
