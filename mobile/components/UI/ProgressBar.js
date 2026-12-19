import { View } from 'react-native'
import { useTheme } from '../../lib/theme'
import Text from './Text'

export default function ProgressBar({ value, label, mark, navy }) {
  const c = useTheme()
  const pct = Math.round(Math.max(0, Math.min(1, value)) * 100)

  return (
    <View style={{ gap: 6 }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: pct }}>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: navy ? c.glass : c.lineSoft }}>
        <View style={{ width: `${pct}%`, height: 8, borderRadius: 4, backgroundColor: c.yellow }} />
        {mark ? <View style={{ position: 'absolute', left: `${mark}%`, top: -4, bottom: -4, width: 2, backgroundColor: navy ? c.white : c.onRed }} /> : null}
      </View>
      {label && <Text size={14} color={navy ? c.link : c.mutedText}>{label}</Text>}
    </View>
  )
}
