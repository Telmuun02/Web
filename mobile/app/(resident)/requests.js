import { useState } from 'react'
import { View } from 'react-native'
import { useTheme } from '../../lib/theme'
import api from '../../lib/api'
import useApi from '../../lib/useApi'
import { relativeDay } from '../../lib/format'
import { requestNote, stageStep, steps } from '../../lib/requests'
import { Button, Card, Loading, OptionCard, PageTitle, Pill, Screen, Segmented, Stepper, Switch, Text, TextField, Toast } from '../../components/UI'

const types = [
  { id: 'plumbing', label: 'Сантехник', icon: 'water-drop' },
  { id: 'electrical', label: 'Цахилгаан', icon: 'bolt' },
  { id: 'elevator', label: 'Лифт', icon: 'elevator' },
  { id: 'cleaning', label: 'Цэвэрлэгээ', icon: 'cleaning-services' },
  { id: 'other', label: 'Бусад', icon: 'more-horiz' },
]
const stageTone = { new: 'navy', assigned: 'yellow', progress: 'yellow', done: 'green' }
const emptyForm = { type: 'plumbing', title: '', body: '', anonymous: false }

export default function Requests() {
  const c = useTheme()
  const { data: list, error, loading, reload } = useApi('/resident/requests', ['requests'])
  const [tab, setTab] = useState('new')
  const [form, setForm] = useState(emptyForm)
  const [sending, setSending] = useState(false)
  const [toast, setToast] = useState('')
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }))
  const cantSend = form.title.trim().length < 3 || sending

  const tabs = [
    { value: 'new', label: 'Шинэ хүсэлт' },
    { value: 'list', label: list?.length ? `Миний хүсэлт (${list.length})` : 'Миний хүсэлт' },
  ]

  async function send() {
    setSending(true)
    try {
      await api.post('/resident/requests', { category: form.type, title: form.title.trim(), description: form.body.trim(), anonymous: form.anonymous })
      setForm(emptyForm)
      setTab('list')
      setToast('Хүсэлт илгээгдлээ. Явцыг энд харна.')
      reload()
    } catch (err) {
      setToast(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <PageTitle title="Санал хүсэлт" />
      <Screen onRefresh={tab === 'list' ? reload : undefined} refreshing={loading}>
        <Segmented label="Хүсэлт" options={tabs} value={tab} onChange={setTab} />

        {tab === 'new' ? (
          <>
            <Text weight="bold">Юуны тухай вэ?</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }} accessibilityRole="radiogroup">
              {types.map((t) => (
                <OptionCard key={t.id} title={t.label} icon={t.icon} selected={form.type === t.id} onPress={() => set('type')(t.id)} style={{ flexBasis: '46%', minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 10 }} />
              ))}
            </View>
            <TextField label="Гарчиг" value={form.title} onChangeText={set('title')} maxLength={150} placeholder="Жишээ: Угаалтуурын доор ус дусаж байна" />
            <TextField label="Дэлгэрэнгүй" multiline value={form.body} onChangeText={set('body')} maxLength={2000} placeholder="Хаана, хэзээнээс, ямар байдалтай байгааг бичнэ үү" />
            <Switch label="Нэрээ нууцлах" sub="Зөвхөн СӨХ-ийн дарга харна" value={form.anonymous} onChange={set('anonymous')} />
            <Button title={sending ? 'Илгээж байна…' : 'Илгээх'} onPress={send} disabled={cantSend} />
          </>
        ) : !list ? (
          <Loading error={error} onRetry={reload} />
        ) : list.length === 0 ? (
          <Text color={c.mutedText}>Та одоогоор хүсэлт илгээгээгүй байна</Text>
        ) : (
          list.map((r) => (
            <Card key={r.id}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10 }}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text size={13} color={c.mutedText}>{types.find((t) => t.id === r.category)?.label ?? r.category} · {relativeDay(r.created_at)}</Text>
                  <Text size={16} weight="bold">{r.title}</Text>
                </View>
                <Pill tone={r.status === 'rejected' ? 'red' : stageTone[r.stage]} label={r.status === 'rejected' ? 'Татгалзсан' : steps[stageStep[r.stage]]} />
              </View>
              <Stepper steps={steps} current={stageStep[r.stage]} labels={false} />
              <Text size={14} color={c.mutedText}>{requestNote(r)}</Text>
            </Card>
          ))
        )}
      </Screen>
      <Toast message={toast} onHide={() => setToast('')} />
    </View>
  )
}
