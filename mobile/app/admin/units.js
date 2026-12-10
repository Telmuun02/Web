/**
 * Тоот ба оршин суугч — /admin/units (вэбийн admin/Units.jsx). Цэснээс орно.
 * Тоот/нэрээр хайх, жагсаалт (оршин суугч, өр). Дарвал дэлгэрэнгүй: утаснууд (хасах), утас нэмэх.
 * Дээр нь холбогдохыг хүлээж буй бүртгэлүүд — тоотын кодыг бичээд холбох эсвэл татгалзах.
 * GET /api/admin/units?q=; GET /api/admin/units/:id → { code, residents: [{ id, name, phone, activated }] }
 * POST /api/admin/units/:id/phones { phone }; DELETE /api/admin/units/:id/phones/:userId
 * GET /api/admin/units/pending; POST /api/admin/units/pending/:userId { unitId }; DELETE /api/admin/units/pending/:userId
 *
 * act(fn) - үйлдэл хийгээд жагсаалт, дэлгэрэнгүйг дахин татна; link(p) - хүлээгдэж буй бүртгэлийг тоотод холбоно
 */
import { useState } from 'react'
import { View } from 'react-native'
import { useTheme } from '../../lib/theme'
import api from '../../lib/api'
import useApi from '../../lib/useApi'
import { money } from '../../lib/format'
import { BottomSheet, Button, Card, Loading, MenuRow, Notice, Pill, Screen, Text, TextField } from '../../components/UI'

export default function Units() {
  const c = useTheme()
  const [q, setQ] = useState('')
  const units = useApi(`/admin/units${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`, ['units', 'users'])
  const pending = useApi('/admin/units/pending', ['users'])
  const [openId, setOpenId] = useState(null)
  const detail = useApi(openId ? `/admin/units/${openId}` : null, ['units', 'users', 'invoices', 'payments'])
  const [phone, setPhone] = useState('')
  const [codes, setCodes] = useState({})
  const [message, setMessage] = useState('')

  async function act(fn) {
    setMessage('')
    try {
      await fn()
      units.reload()
      pending.reload()
      if (openId) detail.reload()
    } catch (err) {
      setMessage(err.message)
    }
  }

  function link(p) {
    const unit = units.data?.find((u) => u.code === (codes[p.id] ?? '').trim())
    if (!unit) return setMessage('Ийм тоот олдсонгүй (жишээ: 1-09)')
    act(() => api.post(`/admin/units/pending/${p.id}`, { unitId: unit.id }))
  }

  return (
    <>
      <Screen onRefresh={units.reload} refreshing={units.loading}>
        <TextField value={q} onChangeText={setQ} placeholder="Тоот эсвэл нэрээр хайх" autoCapitalize="none" />
        {message && !openId ? <Notice tone="red">{message}</Notice> : null}

        {pending.data?.length > 0 && (
          <Card>
            <Text size={17} weight="black" accessibilityRole="header">Холбогдохыг хүлээж буй ({pending.data.length})</Text>
            {pending.data.map((p) => (
              <View key={p.id} style={{ gap: 8 }}>
                <Text weight="bold">{p.phone}</Text>
                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
                  <View style={{ flex: 1 }}>
                    <TextField value={codes[p.id] ?? ''} onChangeText={(v) => setCodes((s) => ({ ...s, [p.id]: v }))} placeholder="Тоот (1-09)" />
                  </View>
                  <Button title="Холбох" small onPress={() => link(p)} />
                  <Button label="Татгалзах" icon="close" variant="danger" small onPress={() => act(() => api.delete(`/admin/units/pending/${p.id}`))} />
                </View>
              </View>
            ))}
          </Card>
        )}

        {!units.data ? (
          <Loading error={units.error} onRetry={units.reload} />
        ) : (
          <Card>
            {units.data.length === 0 && <Text color={c.mutedText}>Тоот олдсонгүй</Text>}
            {units.data.map((u, i) => (
              <MenuRow
                key={u.id}
                first={i === 0}
                label={`${u.code} тоот`}
                sub={`${u.entrance}-р орц · ${u.floor} давхар · ${u.residents} оршин суугч`}
                value={u.debt > 0 ? money(u.debt) : undefined}
                onPress={() => { setOpenId(u.id); setPhone(''); setMessage('') }}
              />
            ))}
          </Card>
        )}
      </Screen>

      <BottomSheet visible={Boolean(openId)} title={detail.data ? `${detail.data.code} тоот` : 'Тоот'} onClose={() => setOpenId(null)}>
        {detail.data && (
          <>
            <Text color={c.mutedText}>{detail.data.entrance}-р орц · {detail.data.floor} давхар · {detail.data.area_m2} м² · {detail.data.stars} од</Text>
            {detail.data.residents.map((r) => (
              <View key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <Text weight="semibold">{r.phone ?? r.email}</Text>
                  <Text size={13} color={c.mutedText}>{r.name}</Text>
                </View>
                <Pill tone={r.activated ? 'green' : 'navy'} label={r.activated ? 'Идэвхжсэн' : 'Бүртгүүлээгүй'} />
                <Button label="Хасах" icon="delete-outline" variant="danger" small onPress={() => act(() => api.delete(`/admin/units/${openId}/phones/${r.id}`))} />
              </View>
            ))}
            <TextField label="Утас нэмэх" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="99112233" />
            {message ? <Notice tone="red">{message}</Notice> : null}
            <Button title="Нэмэх" small onPress={() => act(async () => { await api.post(`/admin/units/${openId}/phones`, { phone: phone.trim() }); setPhone('') })} disabled={!phone.trim()} />
          </>
        )}
      </BottomSheet>
    </>
  )
}
