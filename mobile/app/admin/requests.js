import { useState } from 'react'
import { View } from 'react-native'
import { useTheme } from '../../lib/theme'
import api from '../../lib/api'
import useApi from '../../lib/useApi'
import { relativeDay } from '../../lib/format'
import { categories, positions, stages, stageTone } from '../../lib/labels'
import { stageStep, steps } from '../../lib/requests'
import { AppBar, BottomSheet, Button, Card, FilterPills, Loading, Notice, Pill, Screen, Select, Stepper, Text } from '../../components/UI'

const stageTabs = ['open', 'new', 'assigned', 'progress', 'done']
const edge = { new: 'onRed', assigned: 'yellow', progress: 'link', done: 'ok' }
const stageLabel = { open: 'Нээлттэй', ...stages }

function StagePill({ request: r }) {
  return r.status === 'rejected' ? <Pill tone="red" label="Татгалзсан" /> : <Pill tone={stageTone[r.stage]} label={stages[r.stage]} />
}

export default function Requests() {
  const c = useTheme()
  const [stage, setStage] = useState('open')
  const list = useApi(`/admin/requests?stage=${stage}`, ['requests'])
  const counts = useApi('/admin/requests/counts', ['requests'])
  const staff = useApi('/admin/staff')
  const [openId, setOpenId] = useState(null)
  const [message, setMessage] = useState('')

  const rows = list.data?.rows ?? []
  const open = rows.find((r) => r.id === openId)

  async function update(body) {
    setMessage('')
    try {
      await api.patch(`/admin/requests/${openId}`, body)
      list.reload()
      counts.reload()
    } catch (err) {
      setMessage(err.message)
    }
  }

  const next = open && { new: null, assigned: { status: 'in_progress', title: 'Ажил эхэлсэн' }, progress: { status: 'resolved', title: 'Шийдэгдсэн' } }[open.stage]

  return (
    <View style={{ flex: 1 }}>
      <AppBar title="Засварын хүсэлт" sub={counts.data ? `${counts.data.open} нээлттэй · ${counts.data.new} шинэ` : ''} />
      <Screen onRefresh={list.reload} refreshing={list.loading}>
        <FilterPills label="Шат" options={stageTabs.map((s) => ({ value: s, label: stageLabel[s], count: counts.data?.[s] }))} value={stage} onChange={setStage} />
        {!list.data ? (
          <Loading error={list.error} onRetry={list.reload} />
        ) : (
          <>
            {rows.length === 0 && <Text color={c.mutedText} style={{ textAlign: 'center' }}>Энэ төлөвт хүсэлт алга</Text>}
            {rows.map((r) => (
              <Card key={r.id} onPress={() => { setOpenId(r.id); setMessage('') }} style={{ gap: 6, padding: 14, borderLeftWidth: 4, borderLeftColor: c[edge[r.stage]] }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <Text size={13} color={c.mutedText}><Text size={14} weight="black">{r.unit_code}</Text> · {categories[r.category] ?? r.category}</Text>
                  <StagePill request={r} />
                </View>
                <Text weight="bold">{r.title}</Text>
                <Text size={13} color={c.mutedText}>{relativeDay(r.created_at)} · {r.assigned_name ?? 'Хариуцагчгүй'}</Text>
              </Card>
            ))}
          </>
        )}
      </Screen>

      <BottomSheet visible={Boolean(open)} title={open?.title ?? ''} onClose={() => setOpenId(null)}>
        {open && (
          <>
            <StagePill request={open} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {[['Тоот', open.unit_code], ['Ангилал', categories[open.category] ?? open.category]].map(([label, value]) => (
                <View key={label} style={{ flex: 1, gap: 2, padding: 12, borderRadius: 12, backgroundColor: c.lineSoft }}>
                  <Text size={12} color={c.mutedText}>{label}</Text>
                  <Text size={14} weight="bold">{value}</Text>
                </View>
              ))}
            </View>
            <Text color={c.textSoft}>{open.description || 'Тайлбаргүй'}</Text>
            <Text size={13} color={c.mutedText}>{open.anonymous ? 'Нэрээ нууцалсан' : open.created_by_name} · {relativeDay(open.created_at)}</Text>
            <Stepper steps={steps} current={stageStep[open.stage]} />
            {open.stage !== 'done' && (
              <Select
                label="Засварчин"
                value={open.assigned_to}
                options={(staff.data ?? []).map((s) => ({ value: s.id, label: `${s.name} · ${positions[s.position] ?? 'Ажилтан'}` }))}
                onChange={(id) => update({ assigned_to: id })}
              />
            )}
            {message ? <Notice tone="red">{message}</Notice> : null}
            {next && <Button title={next.title} variant="dark" onPress={() => update({ status: next.status })} />}
            {open.stage !== 'done' && <Button title="Татгалзах" variant="danger" small onPress={() => update({ status: 'rejected' })} />}
          </>
        )}
      </BottomSheet>
    </View>
  )
}
