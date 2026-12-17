/**
 * Toast({ message, onHide }) — доод талд түр гарах мэдэгдэл ("Хүсэлт илгээгдлээ"). message хоосон биш үед 3 сек харагдаад onHide()
 *   const [toast, setToast] = useState('');  <Toast message={toast} onHide={() => setToast('')} />
 */
import { useEffect } from 'react'
import { View } from 'react-native'
import { useTheme } from '../../lib/theme'
import Text from './Text'

export default function Toast({ message, onHide }) {
  const c = useTheme()

  useEffect(() => {
    if (!message) return
    const t = setTimeout(onHide, 3000)
    return () => clearTimeout(t)
  }, [message])

  if (!message) return null
  return (
    <View accessibilityLiveRegion="polite" style={{ position: 'absolute', left: 16, right: 16, bottom: 24, padding: 14, borderRadius: 14, backgroundColor: c.navy }}>
      <Text weight="bold" color={c.white}>{message}</Text>
    </View>
  )
}
