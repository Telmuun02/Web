/**
 * CameraTile({ camera, live, height, onPress }) — камерын хэсэг (радиус 16): зүүн дээд "Шууд" шошго, доор нэр
 * camera — { name, bg, ground, obj, p, q } (lib/samples.js): видео байхгүй тул тэнгэр, газар, 2 обьектоор дүрсэлнэ
 */
import { Pressable, View } from 'react-native'
import { useTheme } from '../../lib/theme'
import Text from './Text'

export default function CameraTile({ camera, live = true, height = 110, onPress }) {
  const c = useTheme()

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'image'}
      accessibilityLabel={live ? `${camera.name} камер, шууд` : `${camera.name} камер`}
      style={{ flex: 1, height, borderRadius: 16, overflow: 'hidden', backgroundColor: camera.bg }}
    >
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '35%', backgroundColor: camera.ground }} />
      <View style={{ position: 'absolute', left: `${camera.p * 100}%`, bottom: '22%', width: '20%', height: '22%', borderRadius: 6, backgroundColor: camera.obj }} />
      <View style={{ position: 'absolute', left: `${camera.q * 100}%`, bottom: '28%', width: '18%', height: '18%', borderRadius: 6, backgroundColor: camera.obj, opacity: 0.8 }} />
      {live && (
        <View style={{ position: 'absolute', left: 8, top: 8, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, backgroundColor: c.backdrop }}>
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c.live }} />
          <Text size={11} weight="black" color={c.white}>Шууд</Text>
        </View>
      )}
      <Text size={13} weight="bold" color={c.white} style={{ position: 'absolute', left: 10, bottom: 8 }}>{camera.name}</Text>
    </Pressable>
  )
}
