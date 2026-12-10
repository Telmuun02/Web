/**
 * CameraTile({ name, live, selected, height, onPress }) — камерын жижиг хэсэг (радиус 16): бараан дэвсгэр, камерын дүрс,
 * зүүн дээд "Шууд" шошго, доор нэр. Видеог зөвхөн том дэлгэц (cameras.js) тоглуулна — жагсаалтад сүлжээ хэмнэнэ.
 * selected — шар хүрээ
 */
import { Pressable, View } from 'react-native'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useTheme } from '../../lib/theme'
import Text from './Text'

export default function CameraTile({ name, live = true, selected, height = 110, onPress }) {
  const c = useTheme()

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : 'image'}
      accessibilityLabel={live ? `${name} камер, шууд` : `${name} камер`}
      accessibilityState={{ selected: Boolean(selected) }}
      style={{ flex: 1, height, borderRadius: 16, overflow: 'hidden', backgroundColor: c.callBg, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: selected ? c.yellow : 'transparent' }}
    >
      <MaterialIcons name="videocam" size={30} color={c.link} />
      {live && (
        <View style={{ position: 'absolute', left: 8, top: 8, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, backgroundColor: c.backdrop }}>
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c.live }} />
          <Text size={11} weight="black" color={c.white}>Шууд</Text>
        </View>
      )}
      <Text size={13} weight="bold" color={c.white} style={{ position: 'absolute', left: 10, bottom: 8 }}>{name}</Text>
    </Pressable>
  )
}
