/**
 * Зарлал — /admin/announcements (вэбийн admin/Announcements.jsx, дизайны AdminPhoneNews)
 * Зарлалын жагсаалт (устгах), "Шинэ зарлал" — гарчиг, агуулга, хэнд (бүх орц / нэг орц), чухал эсэх.
 * GET /api/admin/announcements; GET /api/admin/units — орцны дугаарууд (хэнд); POST /api/admin/announcements { title, body, audience, important, sms: false, meeting: null }
 * DELETE /api/admin/announcements/:id
 *
 * save() - нийтэлнэ; remove(id) - устгана
 */
import { useState } from 'react'
import { View } from 'react-native'
import { useTheme } from '../../lib/theme'
import api from '../../lib/api'
import useApi from '../../lib/useApi'
import { relativeDay } from '../../lib/format'
import { BottomSheet, Button, Card, Loading, Notice, Screen, Segmented, Switch, Text, TextField } from '../../components/UI'

const empty = { title: '', body: '', audience: 'all', important: false }

export default function Announcements() {
  const c = useTheme()
  const { data, error, loading, reload } = useApi('/admin/announcements', ['announcements'])
  const units = useApi('/admin/units')
  const entrances = [...new Set((units.data ?? []).map((u) => u.entrance))].sort((a, b) => a - b)
  const audiences = [{ value: 'all', label: 'Бүх орц' }, ...entrances.map((n) => ({ value: String(n), label: `${n}-р орц` }))]
  const [form, setForm] = useState(null)
  const [message, setMessage] = useState('')
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }))

  async function save() {
    setMessage('')
    try {
      await api.post('/admin/announcements', { ...form, sms: false, meeting: null })
      setForm(null)
      reload()
    } catch (err) {
      setMessage(err.message)
    }
  }

  async function remove(id) {
    try {
      await api.delete(`/admin/announcements/${id}`)
      reload()
    } catch (err) {
      setMessage(err.message)
    }
  }

  if (!data) return <Loading error={error} onRetry={reload} />

  return (
    <>
      <Screen onRefresh={reload} refreshing={loading}>
        <Button title="Шинэ зарлал" icon="add" onPress={() => { setForm(empty); setMessage('') }} />
        {message && !form ? <Notice tone="red">{message}</Notice> : null}
        {data.length === 0 && <Text color={c.mutedText}>Зарлал алга</Text>}
        {data.map((a) => (
          <Card key={a.id} style={a.important ? { borderWidth: 2, borderColor: c.yellow } : null}>
            <Text size={13} weight="bold" color={a.important ? c.onRed : c.mutedText}>
              {a.important ? 'Чухал' : 'Мэдээлэл'} · {a.audience === 'all' ? 'Бүх орц' : `${a.audience}-р орц`} · {relativeDay(a.created_at)} · {a.comment_count} сэтгэгдэл
            </Text>
            <Text size={17} weight="black">{a.title}</Text>
            {a.body ? <Text color={c.textSoft}>{a.body}</Text> : null}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text size={13} color={c.mutedText}>{a.created_by_name}</Text>
              <Button title="Устгах" variant="danger" small onPress={() => remove(a.id)} />
            </View>
          </Card>
        ))}
      </Screen>

      <BottomSheet visible={Boolean(form)} title="Шинэ зарлал" onClose={() => setForm(null)}>
        {form && (
          <>
            <TextField label="Гарчиг" value={form.title} onChangeText={set('title')} maxLength={150} />
            <TextField label="Агуулга" multiline value={form.body} onChangeText={set('body')} />
            <Segmented label="Хэнд" options={audiences} value={form.audience} onChange={set('audience')} />
            <Switch label="Чухал" sub="Оршин суугчдад тодруулж харагдана" value={form.important} onChange={set('important')} />
            {message ? <Notice tone="red">{message}</Notice> : null}
            <Button title="Нийтлэх" onPress={save} disabled={!form.title.trim()} />
          </>
        )}
      </BottomSheet>
    </>
  )
}
