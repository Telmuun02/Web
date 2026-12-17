/**
 * MenuRow({ icon, label, sub, value, right, first, onPress }) — жагсаалтын мөр: дүрс, нэр, тайлбар, баруун талд утга ба сум
 * (admin Цэс, Профайлын тохиргоо, Select-ийн сонголт). first биш бол дээрээ зураастай. right — сумны оронд өөр дүрс ('check')
 */
import { Pressable, View } from 'react-native'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useTheme } from '../../lib/theme'
import Text from './Text'

export default function MenuRow({ icon, label, sub, value, right = 'chevron-right', first, onPress }) {
  const c = useTheme()

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 14, borderTopWidth: first ? 0 : 1, borderTopColor: c.lineSoft, opacity: pressed ? 0.6 : 1 })}
    >
      {icon && (
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: c.tintNavy, alignItems: 'center', justifyContent: 'center' }}>
          <MaterialIcons name={icon} size={22} color={c.text} />
        </View>
      )}
      <View style={{ flex: 1, gap: 2, paddingVertical: 10 }}>
        <Text weight="semibold">{label}</Text>
        {sub && <Text size={13} color={c.mutedText}>{sub}</Text>}
      </View>
      {value !== undefined && <Text size={14} color={c.mutedText}>{value}</Text>}
      {right && <MaterialIcons name={right} size={22} color={c.mutedText} />}
    </Pressable>
  )
}
