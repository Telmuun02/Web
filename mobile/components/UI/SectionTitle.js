import { Pressable, View } from 'react-native'
import Text from './Text'

export default function SectionTitle({ title, action, onPress }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Text size={17} weight="black" accessibilityRole="header">{title}</Text>
      {action && (
        <Pressable onPress={onPress} accessibilityRole="link" hitSlop={10}>
          <Text size={14} weight="bold">{action}</Text>
        </Pressable>
      )}
    </View>
  )
}
