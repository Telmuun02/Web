import { View } from 'react-native'
import { useTheme } from '../../lib/theme'

export default function EntranceGrid({ entrances }) {
  const c = useTheme()

  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', gap: 6 }}>
      {entrances.map((e) => (
        <View
          key={e.number}
          accessibilityLabel={`${e.number}-р орц: ${e.units.filter((u) => u.paid).length}/${e.units.length} төлсөн`}
          style={{ width: e.perFloor * 11 + 7, padding: 5, gap: 3, flexDirection: 'row', flexWrap: 'wrap', borderRadius: 7, backgroundColor: c.glass }}
        >
          {e.units.map((u) => (
            <View key={u.code} style={{ width: 8, height: 7, borderRadius: 1, backgroundColor: u.paid ? c.yellow : c.glass }} />
          ))}
        </View>
      ))}
    </View>
  )
}
