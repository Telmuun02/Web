/**
 * ProgressBar({ value, label }) — шар зураас (value 0–1): орцны төлөлт гэх мэт. label — доор нь саарал тайлбар
 */
import { View } from 'react-native'
import { useTheme } from '../../lib/theme'
import Text from './Text'

export default function ProgressBar({ value, label }) {
  const c = useTheme()
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100)

  return (
    <View style={{ gap: 6 }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: pct }}>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: c.lineSoft, overflow: 'hidden' }}>
        <View style={{ width: `${pct}%`, height: 8, borderRadius: 4, backgroundColor: c.yellow }} />
      </View>
      {label && <Text size={14} color={c.mutedText}>{label}</Text>}
    </View>
  )
}
