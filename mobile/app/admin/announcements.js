import { useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import { useTheme } from '../../lib/theme'
import api from '../../lib/api'
import useApi from '../../lib/useApi'
import { relativeDay } from '../../lib/format'
import { AppBar, Button, Card, FilterPills, Loading, Notice, Pill, Screen, Segmented, Switch, Text, TextField } from '../../components/UI'

const empty = { title: '', body: '', audience: 'all', important: false }

export default function Announcements() {
  const c = useTheme()
  const { data, error, loading, reload } = useApi('/admin/announcements', ['announcements'])
  const units = useApi('/admin/units')
  const entrances = [...new Set((units.data ?? []).map((u) => u.entrance))].sort((a, b) => a - b)
  const audiences = [{ value: 'all', label: 'Бүх орц' }, ...entrances.map((n) => ({ value: String(n), label: `${n}-р орц` }))]
  const [form, setForm] = useState(empty)
  const [message, setMessage] = useState('')
  const [done, setDone] = useState(false)
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }))

  async function save() {
    setMessage('')
    setDone(false)
    try {
      await api.post('/admin/announcements', { ...form, sms: false, meeting: null })
      setForm(empty)
      setDone(true)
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
    <View style={{ flex: 1 }}>
      <AppBar title="Зарлал ба санал">
        <Segmented navy label="Хэсэг" options={[{ value: 'news', label: 'Зарлал' }, { value: 'polls', label: 'Санал хураалт' }]} value="news" onChange={(v) => v !== 'news' && router.navigate('/admin/polls')} />
      </AppBar>
      <Screen onRefresh={reload} refreshing={loading}>
        {message ? <Notice tone="red">{message}</Notice> : null}
        {done ? <Notice tone="green" icon="check">Зарлал нийтлэгдлээ</Notice> : null}
        <Card>
          <Text size={17} weight="black" accessibilityRole="header">Шинэ зарлал</Text>
          <TextField label="Гарчиг" value={form.title} onChangeText={set('title')} maxLength={150} placeholder="Жишээ: Халуун ус түр хаагдана" />
          <TextField label="Агуулга" multiline value={form.body} onChangeText={set('body')} placeholder="Юу, хэзээ, хаана болохыг товч бичнэ үү" />
          <FilterPills label="Хэнд" options={audiences} value={form.audience} onChange={set('audience')} />
          <Switch label="Чухал" sub="Оршин суугчдад тодруулж харагдана" value={form.important} onChange={set('important')} />
          <Button title="Нийтлэх" onPress={save} disabled={!form.title.trim() || !form.body.trim()} />
        </Card>

        <Text size={17} weight="black" accessibilityRole="header">Нийтэлсэн</Text>
        {data.length === 0 && <Text color={c.mutedText}>Зарлал алга</Text>}
        {data.map((a) => (
          <Card key={a.id} style={{ gap: 8, padding: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {a.important ? <Pill tone="red" label="Чухал" /> : null}
              <Text size={13} color={c.mutedText}>{a.audience === 'all' ? 'Бүх орц' : `${a.audience}-р орц`} · {relativeDay(a.created_at)}</Text>
            </View>
            <Text size={16} weight="bold">{a.title}</Text>
            {a.body ? <Text size={14} color={c.textSoft}>{a.body}</Text> : null}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text size={13} color={c.mutedText}>{a.comment_count} сэтгэгдэл</Text>
              <Button title="Устгах" variant="danger" small onPress={() => remove(a.id)} />
            </View>
          </Card>
        ))}
      </Screen>
    </View>
  )
}
