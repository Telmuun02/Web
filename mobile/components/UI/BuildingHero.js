/**
 * BuildingHero({ windows, columns, label, onPress }) — Нүүрний байшин: орцны айлууд цонх болж (давхар бүр нэг мөр),
 *   төлсөн нь шар гэрэлтэй, өөрийн цонх шар хүрээтэй, дээр нь "Таны цонх". windows: [{ id, lit, mine }] — дээд давхраас эхэлнэ
 * columns — давхар дахь айлын тоо; label — дэлгэц уншигчид; onPress — дарвал (Миний өрөө)
 * Байшингийн өнгө нь зураг тул theme биш, энд тогтмол (RoomScene шиг)
 */
import { Pressable, View } from 'react-native'
import { useTheme } from '../../lib/theme'
import Text from './Text'

const WALL = '#2a2366'
const ROOF = '#3a3190'
const DARK_WINDOW = '#3a3478'
const WIDTH = 220
const PAD = 12
const GAP = 6

export default function BuildingHero({ windows, columns, label, onPress }) {
  const c = useTheme()
  const w = (WIDTH - PAD * 2 - GAP * (columns - 1)) / columns

  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : 'image'} accessibilityLabel={label} style={{ alignItems: 'center' }}>
      <View style={{ width: WIDTH * 0.62, height: 12, backgroundColor: ROOF, borderTopLeftRadius: 8, borderTopRightRadius: 8 }} />
      <View style={{ width: WIDTH, padding: PAD, paddingTop: 30, gap: GAP, flexDirection: 'row', flexWrap: 'wrap', backgroundColor: WALL, borderTopLeftRadius: 10, borderTopRightRadius: 10 }}>
        {windows.map((win) => (
          <View
            key={win.id}
            style={{ width: w, height: 14, borderRadius: 3, backgroundColor: win.lit ? c.yellow : DARK_WINDOW, borderWidth: win.mine ? 2 : 0, borderColor: c.white }}
          >
            {win.mine && (
              <View style={{ position: 'absolute', top: -24, left: w / 2 - 36, width: 72, paddingVertical: 2, borderRadius: 6, backgroundColor: c.yellow }}>
                <Text size={10} weight="black" color={c.navy} style={{ textAlign: 'center' }}>Таны цонх</Text>
              </View>
            )}
          </View>
        ))}
      </View>
    </Pressable>
  )
}
