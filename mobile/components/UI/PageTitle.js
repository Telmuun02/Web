import { View } from 'react-native'
import { router } from 'expo-router'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '../../lib/theme'
import IconButton from './IconButton'
import Text from './Text'

export default function PageTitle({ title, sub, back }) {
  const c = useTheme()
  const { top } = useSafeAreaInsets()

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: top + 14, paddingHorizontal: 16, paddingBottom: 4, backgroundColor: c.pageBg }}>
      {back && <IconButton icon="chevron-left" label="Буцах" light onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />}
      <View style={{ flex: 1 }}>
        <Text size={back ? 20 : 24} weight="black" accessibilityRole="header">{title}</Text>
        {sub && <Text size={14} color={c.mutedText}>{sub}</Text>}
      </View>
    </View>
  )
}
