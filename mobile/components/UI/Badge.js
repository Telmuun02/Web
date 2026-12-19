import { View } from 'react-native'
import { useTheme } from '../../lib/theme'
import Text from './Text'

export default function Badge({ count, red, style }) {
  const c = useTheme()

  return (
    <View style={[{ minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 4, backgroundColor: red ? c.hangup : c.yellow, alignItems: 'center', justifyContent: 'center' }, style]}>
      <Text size={11} weight="black" color={red ? c.white : c.navy}>{count > 99 ? '99+' : count}</Text>
    </View>
  )
}
