import { useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import { useTheme } from '../../lib/theme'
import api from '../../lib/api'
import useApi from '../../lib/useApi'
import { monthDay } from '../../lib/format'
import { AppBar, BottomSheet, Button, Card, Loading, Notice, Pill, ProgressBar, Screen, Segmented, Text, TextField } from '../../components/UI'

const inWeek = () => new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)

function ActivePoll({ poll }) {
  const c = useTheme()
  const { data } = useApi(`/admin/polls/${poll.id}`, ['poll_votes'])
  const need = Math.ceil((poll.total_units * poll.threshold_percent) / 100) - poll.votes

  return (
    <>
      <Card navy>
        <Text size={13} weight="black" color={c.yellow}>Идэвхтэй · {monthDay(poll.ends_at)} хүртэл</Text>
        <Text size={19} weight="black" color={c.white}>{poll.title}</Text>
        {poll.description ? <Text color={c.link}>{poll.description}</Text> : null}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text size={14} color={c.link}>Ирц</Text>
          <Text size={24} display color={c.white}>{poll.turnout_percent}%</Text>
        </View>
        <ProgressBar navy value={poll.turnout_percent / 100} mark={poll.threshold_percent} label={`${poll.votes}/${poll.total_units} тоот · ${need > 0 ? `босго хүртэл ${need} тоот` : 'босго хүрсэн'}`} />
      </Card>
      {data && (
        <Card>
          <Text size={17} weight="black" accessibilityRole="header">Одоогийн дүн</Text>
          {data.options.map((o) => {
            const part = data.voted_units ? o.votes / data.voted_units : 0
            return (
              <View key={o.id} style={{ gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text weight="bold">{o.label}</Text>
                  <Text color={c.mutedText}>{o.votes} · {Math.round(part * 100)}%</Text>
                </View>
                <ProgressBar value={part} />
              </View>
            )
          })}
        </Card>
      )}
    </>
  )
}

export default function Polls() {
  const c = useTheme()
  const { data, error, loading, reload } = useApi('/admin/polls', ['polls', 'poll_votes'])
  const [form, setForm] = useState(null)
  const [message, setMessage] = useState('')
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }))

  async function save() {
    setMessage('')
    try {
      await api.post('/admin/polls', {
        title: form.title,
        description: form.description,
        ends_at: form.ends_at,
        threshold_percent: Number(form.threshold),
        options: form.options.split(',').map((o) => o.trim()).filter(Boolean),
      })
      setForm(null)
      reload()
    } catch (err) {
      setMessage(err.message)
    }
  }

  if (!data) return <Loading error={error} onRetry={reload} />

  return (
    <View style={{ flex: 1 }}>
      <AppBar title="Зарлал ба санал">
        <Segmented navy label="Хэсэг" options={[{ value: 'news', label: 'Зарлал' }, { value: 'polls', label: 'Санал хураалт' }]} value="polls" onChange={(v) => v !== 'polls' && router.navigate('/admin/announcements')} />
      </AppBar>
      <Screen onRefresh={reload} refreshing={loading}>
        <Button title="Шинэ санал хураалт" icon="add" onPress={() => { setForm({ title: '', description: '', ends_at: inWeek(), threshold: '50', options: 'Тийм, Үгүй' }); setMessage('') }} />
        {data.length === 0 && <Text color={c.mutedText}>Санал хураалт алга</Text>}
        {data.filter((p) => p.status === 'active').map((p) => <ActivePoll key={p.id} poll={p} />)}
        {data.filter((p) => p.status !== 'active').map((p) => (
          <Card key={p.id}>
            <Pill label={p.status === 'upcoming' ? `${monthDay(p.starts_at)}-нд эхэлнэ` : 'Дууссан'} />
            <Text size={17} weight="black">{p.title}</Text>
            {p.description ? <Text color={c.textSoft}>{p.description}</Text> : null}
            <ProgressBar value={p.turnout_percent / 100} mark={p.threshold_percent} label={`Оролцоо ${p.turnout_percent}% (${p.votes}/${p.total_units}) · босго ${p.threshold_percent}% · тийм ${p.yes_votes}`} />
          </Card>
        ))}
      </Screen>

      <BottomSheet visible={Boolean(form)} title="Шинэ санал хураалт" onClose={() => setForm(null)}>
        {form && (
          <>
            <TextField label="Гарчиг" value={form.title} onChangeText={set('title')} />
            <TextField label="Тайлбар" value={form.description} onChangeText={set('description')} />
            <TextField label="Дуусах огноо (ОООО-СС-ӨӨ)" value={form.ends_at} onChangeText={set('ends_at')} />
            <TextField label="Босго (%)" value={form.threshold} onChangeText={set('threshold')} keyboardType="number-pad" />
            <TextField label="Сонголтууд (таслалаар)" value={form.options} onChangeText={set('options')} />
            {message ? <Notice tone="red">{message}</Notice> : null}
            <Button title="Үүсгэх" onPress={save} disabled={!form.title.trim()} />
          </>
        )}
      </BottomSheet>
    </View>
  )
}
