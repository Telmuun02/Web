/**
 * PayQR({ size }) — QPay QR кодын жишээ дүрс (21×21 нүд, 3 буланд тэмдэг) — QPay холбогдох хүртэл жинхэнэ код биш
 * Вэбийн Pay.jsx-ийн buildQr-тэй ижил загвар
 */
import { View } from 'react-native'
import { useTheme } from '../../lib/theme'

const N = 21
const corners = [[0, 0], [0, 14], [14, 0]]
const cells = []
for (let r = 0; r < N; r++) {
  for (let col = 0; col < N; col++) {
    const corner = corners.find(([cr, cc]) => r - cr >= -1 && r - cr <= 7 && col - cc >= -1 && col - cc <= 7)
    if (corner) {
      const br = r - corner[0]
      const bc = col - corner[1]
      const inside = br >= 0 && br <= 6 && bc >= 0 && bc <= 6
      cells.push(inside && (br === 0 || br === 6 || bc === 0 || bc === 6 || (br >= 2 && br <= 4 && bc >= 2 && bc <= 4)))
    } else {
      cells.push((r * 31 + col * 17 + r * col * 7) % 5 < 2)
    }
  }
}

export default function PayQR({ size = 168 }) {
  const c = useTheme()
  const cell = size / N

  return (
    <View accessibilityRole="image" accessibilityLabel="QPay төлбөрийн QR код" style={{ padding: 10, borderRadius: 14, backgroundColor: c.white, alignSelf: 'center' }}>
      <View style={{ width: size, height: size, flexDirection: 'row', flexWrap: 'wrap' }}>
        {cells.map((on, i) => <View key={i} style={{ width: cell, height: cell, backgroundColor: on ? c.navy : c.white }} />)}
      </View>
    </View>
  )
}
