import { View } from 'react-native'
import { useTheme } from '../../lib/theme'
import Text from './Text'

export default function Pill({ label, tone = 'navy' }) {
  const c = useTheme()
  const Tone = tone[0].toUpperCase() + tone.slice(1)

  return (
    <View style={{ alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: c[`tint${Tone}`] }}>
      <Text size={13} weight="black" color={tone === 'navy' ? c.text : c[`on${Tone}`]}>{label}</Text>
    </View>
  )
}
