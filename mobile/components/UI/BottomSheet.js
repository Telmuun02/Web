/**
 * BottomSheet({ visible, title, onClose, children }) — доороос гарах цонх (admin хүсэлтийн дэлгэрэнгүй, Select-ийн сонголтууд)
 * Ард нь бараан дэвсгэр — дарвал хаагдана. Android-ийн буцах товч ч хаана
 */
import { Modal, Pressable, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '../../lib/theme'
import IconButton from './IconButton'
import Text from './Text'

export default function BottomSheet({ visible, title, onClose, children }) {
  const c = useTheme()
  const { bottom } = useSafeAreaInsets()

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={{ flex: 1, backgroundColor: c.backdrop }} onPress={onClose} accessibilityLabel="Хаах" />
      <View style={{ backgroundColor: c.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 16, paddingBottom: bottom + 16, gap: 14, maxHeight: '85%' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text size={19} weight="black" style={{ flex: 1 }} accessibilityRole="header">{title}</Text>
          <IconButton icon="close" label="Хаах" onPress={onClose} light />
        </View>
        {children}
      </View>
    </Modal>
  )
}
