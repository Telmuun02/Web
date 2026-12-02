/**
 * Switch({ label, sub, value, onChange }) — нэртэй асаах/унтраах мөр (Нэрээ нууцлах, Микрофон унтраалттай орох, мэдэгдэл)
 */
import { Switch as RNSwitch, View } from 'react-native'
import { useTheme } from '../../lib/theme'
import Text from './Text'

export default function Switch({ label, sub, value, onChange }) {
  const c = useTheme()

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text weight="semibold">{label}</Text>
        {sub && <Text size={13} color={c.mutedText}>{sub}</Text>}
      </View>
      <RNSwitch
        accessibilityLabel={label}
        value={value}
        onValueChange={onChange}
        trackColor={{ true: c.accent, false: c.line }}
        thumbColor={c.white}
      />
    </View>
  )
}
