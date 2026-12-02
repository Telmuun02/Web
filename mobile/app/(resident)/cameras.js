/**
 * Камер — /cameras (вэбийн resident/Cameras.jsx, дизайны Cameras). Нүүрний "Камер"-аас орно.
 * Дээр сонгосон камер том, доор бүх камер 2 баганаар — дарвал сонгоно.
 * Backend-тэй холбоогүй — жишээ өгөгдөл (lib/samples.js)
 */
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { useTheme } from '../../lib/theme'
import { cameras } from '../../lib/samples'
import { CameraTile, Screen, Text } from '../../components/UI'

export default function Cameras() {
  const c = useTheme()
  const [selected, setSelected] = useState(cameras[0].id)
  const [now, setNow] = useState(new Date())
  const cam = cameras.find((x) => x.id === selected)

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  return (
    <Screen>
      <View>
        <CameraTile camera={cam} height={220} />
        <Text size={12} weight="bold" color={c.white} style={{ position: 'absolute', right: 10, top: 10 }}>{now.toLocaleTimeString('en-GB')}</Text>
      </View>
      <Text size={13} color={c.mutedText}>Зөвхөн нийтийн талбайн камер харагдана. Бичлэг 7 хоног хадгалагдана.</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {cameras.map((x) => (
          <View key={x.id} style={{ flexBasis: '47%', flexGrow: 1, borderRadius: 18, borderWidth: 2, borderColor: x.id === selected ? c.yellow : 'transparent' }}>
            <CameraTile camera={x} live={false} onPress={() => setSelected(x.id)} />
          </View>
        ))}
      </View>
    </Screen>
  )
}
