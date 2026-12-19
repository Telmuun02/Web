import { Pressable, View } from 'react-native'
import { useTheme } from '../../lib/theme'
import Text from './Text'

export default function BuildingHero({ windows, columns, label, onPress, compact }) {
  const c = useTheme()
  const [WIDTH, PAD, GAP, HEIGHT] = compact ? [156, 10, 5, 8] : [220, 12, 6, 14]
  const w = (WIDTH - PAD * 2 - GAP * (columns - 1)) / columns

  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : 'image'} accessibilityLabel={label} style={{ alignItems: 'center' }}>
      <View style={{ width: WIDTH * 0.62, height: 12, backgroundColor: c.roof, borderTopLeftRadius: 8, borderTopRightRadius: 8 }} />
      <View style={{ width: WIDTH, padding: PAD, paddingTop: compact ? PAD : 30, gap: GAP, flexDirection: 'row', flexWrap: 'wrap', backgroundColor: c.wall, borderTopLeftRadius: 10, borderTopRightRadius: 10 }}>
        {windows.map((win) => (
          <View
            key={win.id}
            style={{ width: w, height: HEIGHT, borderRadius: compact ? 2 : 3, backgroundColor: win.lit ? (win.mine ? c.yellow : c.windowLit) : c.windowOff, borderWidth: win.mine ? 2 : 0, borderColor: c.mine }}
          >
            {win.mine && !compact && (
              <View style={{ position: 'absolute', top: -24, left: w / 2 - 36, width: 72, paddingVertical: 2, borderRadius: 6, backgroundColor: c.mine }}>
                <Text size={10} weight="black" color={c.navy} style={{ textAlign: 'center' }}>Таны цонх</Text>
              </View>
            )}
          </View>
        ))}
      </View>
    </Pressable>
  )
}
