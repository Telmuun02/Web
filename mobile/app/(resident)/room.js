/**
 * Миний өрөө — /room (вэбийн resident/Room.jsx-ийн товч хувилбар). Нүүрний од, байшингаас орно.
 * 3D өрөө (Three.js) утсанд хараахан алга — од, өрөөнд байгаа тавилгын жагсаалт (зарах), жилийн альбом.
 * GET /api/resident/room → { stars, items: [{ id, item, color }], catalog: [{ key, name, price }] }
 * DELETE /api/resident/room/items/:id → { stars } — үнийн тал од буцна
 * GET /api/resident/room/album → [{ year, items }]
 *
 * sell(id) - тавилга зарна
 */
import { useState } from 'react'
import { View } from 'react-native'
import { useTheme } from '../../lib/theme'
import api from '../../lib/api'
import useApi from '../../lib/useApi'
import { Button, Card, Loading, MenuRow, Notice, Screen, Text } from '../../components/UI'

export default function Room() {
  const c = useTheme()
  const { data, error, loading, reload, setData } = useApi('/resident/room')
  const album = useApi('/resident/room/album')
  const [message, setMessage] = useState('')
  if (!data) return <Loading error={error} onRetry={reload} />

  const info = (key) => data.catalog.find((f) => f.key === key)

  async function sell(id) {
    setMessage('')
    try {
      const { stars } = await api.delete(`/resident/room/items/${id}`)
      setData((d) => ({ ...d, stars, items: d.items.filter((it) => it.id !== id) }))
    } catch (err) {
      setMessage(err.message)
    }
  }

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <Card navy style={{ alignItems: 'center' }}>
        <Text size={36} display color={c.yellow}>{data.stars}</Text>
        <Text color={c.link}>од · төлбөрөө цагт нь төлөхөд нэмэгдэнэ</Text>
      </Card>
      <Notice tone="yellow" icon="view-in-ar">3D өрөөг тохижуулах, тавилга авах нь одоохондоо вэб дээр байна.</Notice>
      {message ? <Notice tone="red">{message}</Notice> : null}

      <Card>
        <Text size={17} weight="black" accessibilityRole="header">Өрөөнд байгаа тавилга ({data.items.length})</Text>
        {data.items.length === 0 && <Text color={c.mutedText}>Тавилга алга</Text>}
        {data.items.map((it, i) => {
          const f = info(it.item)
          return (
            <View key={it.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingTop: i ? 10 : 0, borderTopWidth: i ? 1 : 0, borderTopColor: c.lineSoft }}>
              <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: it.color ?? c.line }} />
              <Text weight="semibold" style={{ flex: 1 }}>{f?.name ?? it.item}</Text>
              <Button title={`Зарах +${Math.ceil((f?.price ?? 0) / 2)}`} variant="outline" small onPress={() => sell(it.id)} />
            </View>
          )
        })}
      </Card>

      <Card>
        <Text size={17} weight="black" accessibilityRole="header">Альбом</Text>
        {album.data?.length === 0 && <Text color={c.mutedText}>Жилийн сүүлд таны өрөө энд хадгалагдана</Text>}
        {album.data?.map((a, i) => (
          <MenuRow key={a.year} first={i === 0} icon="photo-library" label={`${a.year} он`} sub={`${a.items.length} тавилга`} right={null} />
        ))}
      </Card>
    </Screen>
  )
}
