/**
 * Санал асуулга — /admin/polls (вэбийн admin/Polls.jsx). Цэснээс орно.
 * Санал хураалтууд (идэвхтэй / дууссан, оролцоо, тийм-ийн хувь), "Шинэ санал хураалт" — гарчиг, тайлбар, дуусах огноо, босго, сонголтууд.
 * GET /api/admin/polls; POST /api/admin/polls { title, description, ends_at ('YYYY-MM-DD'), threshold_percent, options: [..] }
 *
 * save() - үүсгэнэ
 */
import { useState } from 'react'
import { useTheme } from '../../lib/theme'
import api from '../../lib/api'
import useApi from '../../lib/useApi'
import { monthDay } from '../../lib/format'
import { BottomSheet, Button, Card, Loading, Notice, Pill, ProgressBar, Screen, Text, TextField } from '../../components/UI'

const inWeek = () => new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)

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
    <>
      <Screen onRefresh={reload} refreshing={loading}>
        <Button title="Шинэ санал хураалт" icon="add" onPress={() => { setForm({ title: '', description: '', ends_at: inWeek(), threshold: '50', options: 'Тийм, Үгүй' }); setMessage('') }} />
        {data.length === 0 && <Text color={c.mutedText}>Санал хураалт алга</Text>}
        {data.map((p) => (
          <Card key={p.id}>
            <Pill tone={p.status === 'active' ? 'green' : 'navy'} label={p.status === 'active' ? `Идэвхтэй · ${monthDay(p.ends_at)} хүртэл` : 'Дууссан'} />
            <Text size={17} weight="black">{p.title}</Text>
            {p.description ? <Text color={c.textSoft}>{p.description}</Text> : null}
            <ProgressBar value={p.turnout_percent / 100} label={`Оролцоо ${p.turnout_percent}% (${p.votes}/${p.total_units}) · босго ${p.threshold_percent}% · тийм ${p.yes_votes}`} />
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
    </>
  )
}
