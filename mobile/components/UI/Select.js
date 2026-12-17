/**
 * Select({ label, value, options, onChange, placeholder }) — сонгох талбар (admin: засварчин сонгох)
 * Дарахад BottomSheet-д options ([{ value, label }]) гарна, сонгосон нь ✓-тэй
 */
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import MaterialIcons from '@expo/vector-icons/MaterialIcons'
import { useTheme } from '../../lib/theme'
import BottomSheet from './BottomSheet'
import MenuRow from './MenuRow'
import Text from './Text'

export default function Select({ label, value, options, onChange, placeholder = 'Сонгох' }) {
  const c = useTheme()
  const [open, setOpen] = useState(false)
  const current = options.find((o) => o.value === value)

  return (
    <View style={{ gap: 6 }}>
      {label && <Text size={13} weight="bold">{label}</Text>}
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current?.label ?? placeholder}`}
        style={{ height: 52, borderRadius: 14, borderWidth: 1, borderColor: c.fieldBorder, backgroundColor: c.surface, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center' }}
      >
        <Text style={{ flex: 1 }} color={current ? c.text : c.mutedText}>{current?.label ?? placeholder}</Text>
        <MaterialIcons name="expand-more" size={22} color={c.mutedText} />
      </Pressable>
      <BottomSheet visible={open} title={label} onClose={() => setOpen(false)}>
        {options.map((o, i) => (
          <MenuRow
            key={o.value}
            label={o.label}
            first={i === 0}
            right={o.value === value ? 'check' : null}
            onPress={() => {
              onChange(o.value)
              setOpen(false)
            }}
          />
        ))}
      </BottomSheet>
    </View>
  )
}
