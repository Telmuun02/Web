/**
 * Миний өрөө — /room (вэбийн resident/Room.jsx). Нүүрний од, байшингаас орно.
 * Дээр 3D өрөө (components/room/RoomScene): хуруугаар хажуу тийш чирж эргүүлнэ, хаалга/цонх дээр дарвал нээгдэнэ.
 * Байрлуулах: дэлгүүрээс "Авах" (од хүрэлцэхгүй бол алдаа) эсвэл өрөөнд байгаа тавилга дээр дарна (зөөх) →
 *   шалан дээр товшвол тавилга тэнд очно, ижил нүдэнд дахин товшвол хадгална (шинэ бол од хасагдана). "Эргүүлэх" — 90°, "Цуцлах".
 * Тавилгын жагсаалтаас "Зарах" — үнийн тал (дээш бүхэлчилсэн) од буцна. Альбом: он дээр дарвал тэр жилийн өрөө 3D-д харагдана.
 * GET /api/resident/room → { stars, items, catalog, colors }
 * POST /api/resident/room/items { item, color, x, z, rotation } → { stars, item }
 * PATCH /api/resident/room/items/:id { x, z, rotation, color } → { item }
 * DELETE /api/resident/room/items/:id → { stars }
 * GET /api/resident/room/album → [{ year, items }]
 *
 * startBuy(f) - од шалгаад шинэ тавилгыг байрлуулж эхэлнэ; pick(id) - өрөөнд байгаа тавилгыг зөөж эхэлнэ
 * tap(x, z) - шалан дээрх товшилт: эхнийх нь тавилгыг тэр нүдэнд аваачна, дахиад товшвол place()
 * place() - тавилгыг хадгална (шинэ бол авна); sell(id) - тавилгыг зарна
 */
import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { useTheme } from '../../lib/theme'
import api from '../../lib/api'
import useApi from '../../lib/useApi'
import RoomScene from '../../components/room/RoomScene'
import { fits, SIZE, size } from '../../components/room/layout'
import { Button, Card, FilterPills, Loading, MenuRow, Notice, Screen, Text } from '../../components/UI'

export default function Room() {
  const c = useTheme()
  const { data, error, loading, reload, setData } = useApi('/resident/room')
  const album = useApi('/resident/room/album')
  const [placing, setPlacing] = useState(null)
  const [cell, setCell] = useState(null)
  const [category, setCategory] = useState('')
  const [picked, setPicked] = useState({})
  const [year, setYear] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  if (!data) return <Loading error={error} onRetry={reload} />

  const info = (key) => data.catalog.find((f) => f.key === key)
  const categories = [...new Set(data.catalog.map((f) => f.category ?? 'Бусад'))]
  const current = categories.includes(category) ? category : categories[0]
  const shown = year && album.data?.find((a) => a.year === year)

  let ghost = placing
  if (placing && cell) {
    const { w, d } = size(info(placing.item), placing.rotation)
    const x = Math.max(0, Math.min(SIZE - w, cell[0] - Math.floor((w - 1) / 2)))
    const z = Math.max(0, Math.min(SIZE - d, cell[1] - Math.floor((d - 1) / 2)))
    ghost = { ...placing, x, z, ok: fits({ ...placing, x, z }, data.items, data.catalog) }
  }

  function begin(p) {
    setMessage('')
    setYear(null)
    setCell(null)
    setPlacing(p)
  }

  function startBuy(f) {
    if (data.stars < f.price) return setMessage(`Од хүрэлцэхгүй байна: ${f.name} ${f.price} од, танд ${data.stars} од байна`)
    begin({ item: f.key, color: picked[f.key] ?? null, rotation: 0 })
  }

  function pick(id) {
    const it = data.items.find((i) => i.id === id)
    begin({ id: it.id, item: it.item, color: it.color, rotation: it.rotation })
  }

  function tap(x, z) {
    if (cell && cell[0] === x && cell[1] === z) return place()
    setCell([x, z])
  }

  async function place() {
    if (!ghost?.ok) return setMessage(cell ? 'Тэнд багтахгүй байна' : 'Шалан дээр товшиж байрлалаа сонгоно уу')
    setBusy(true)
    setMessage('')
    const body = { x: ghost.x, z: ghost.z, rotation: ghost.rotation, color: ghost.color }
    try {
      if (placing.id) {
        const { item } = await api.patch(`/resident/room/items/${placing.id}`, body)
        setData((d) => ({ ...d, items: d.items.map((it) => (it.id === item.id ? item : it)) }))
      } else {
        const res = await api.post('/resident/room/items', { ...body, item: placing.item })
        setData((d) => ({ ...d, stars: res.stars, items: [...d.items, res.item] }))
      }
      setPlacing(null)
    } catch (err) {
      setMessage(err.message)
    } finally {
      setBusy(false)
    }
  }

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

      <View style={{ height: 320, borderRadius: 16, overflow: 'hidden', backgroundColor: c.surface }}>
        <RoomScene
          style={{ flex: 1 }}
          items={shown ? shown.items : data.items}
          catalog={data.catalog}
          ghost={shown ? null : ghost}
          onPick={shown ? undefined : pick}
          onPlace={tap}
        />
      </View>
      {shown && <Notice tone="yellow" icon="photo-library" onPress={() => setYear(null)}>{year} оны өрөө харагдаж байна — дарвал одоогийнх руу буцна</Notice>}
      {placing ? (
        <>
          <Text size={14} color={c.mutedText}>{info(placing.item)?.name}: шалан дээр товшиж байрлуулна, ижил газар дахин товшвол хадгална.</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button title="Эргүүлэх" icon="rotate-right" variant="outline" small style={{ flex: 1 }} onPress={() => setPlacing((p) => ({ ...p, rotation: (p.rotation + 1) % 4 }))} />
            <Button title="Хадгалах" icon="check" small disabled={busy} style={{ flex: 1 }} onPress={place} />
            <Button title="Цуцлах" variant="danger" small style={{ flex: 1 }} onPress={() => setPlacing(null)} />
          </View>
        </>
      ) : (
        !shown && <Text size={14} color={c.mutedText}>Хуруугаараа хажуу тийш чирж эргүүлнэ. Тавилга дээр дарвал зөөнө.</Text>
      )}
      {message ? <Notice tone="red">{message}</Notice> : null}

      <Card>
        <Text size={17} weight="black" accessibilityRole="header">Дэлгүүр</Text>
        <FilterPills label="Төрөл" options={categories.map((k) => ({ value: k, label: k }))} value={current} onChange={setCategory} />
        {data.catalog.filter((f) => (f.category ?? 'Бусад') === current).map((f, i) => (
          <View key={f.key} style={{ gap: 8, paddingTop: i ? 10 : 0, borderTopWidth: i ? 1 : 0, borderTopColor: c.lineSoft }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text weight="semibold">{f.name}</Text>
                <Text size={13} color={c.mutedText}>{f.price} од · {f.w}×{f.d}</Text>
              </View>
              <Button title="Авах" small onPress={() => startBuy(f)} />
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }} accessibilityRole="radiogroup" accessibilityLabel={`${f.name} өнгө`}>
              {data.colors.map((col) => (
                <Pressable
                  key={col}
                  onPress={() => setPicked((p) => ({ ...p, [f.key]: col }))}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: picked[f.key] === col }}
                  accessibilityLabel={col}
                  hitSlop={6}
                  style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: col, borderWidth: 3, borderColor: picked[f.key] === col ? c.navy : c.lineSoft }}
                />
              ))}
            </View>
          </View>
        ))}
      </Card>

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
          <MenuRow key={a.year} first={i === 0} icon="photo-library" label={`${a.year} он`} sub={`${a.items.length} тавилга`} onPress={() => { setPlacing(null); setYear(a.year) }} />
        ))}
      </Card>
    </Screen>
  )
}
