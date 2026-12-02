/**
 * Засварын хүсэлт — /admin/requests (вэбийн admin/Requests.jsx, дизайны AdminPhoneRequests)
 * Шатаар шүүх (тоотой), мөр дээр дарвал дэлгэрэнгүй: явц, засварчин хуваарилах, дараагийн шат руу шилжүүлэх / татгалзах.
 * GET /api/admin/requests?stage= → { rows }; GET /api/admin/requests/counts; GET /api/admin/staff
 * PATCH /api/admin/requests/:id { assigned_to } | { status: 'in_progress' | 'resolved' | 'rejected' }
 *
 * update(body) - хүсэлтийг шинэчилж, жагсаалт ба тоог дахин татна
 */
import { useState } from 'react'
import { View } from 'react-native'
import { useTheme } from '../../lib/theme'
import api from '../../lib/api'
import useApi from '../../lib/useApi'
import { useTableChange } from '../../lib/realtime'
import { relativeDay } from '../../lib/format'
import { categories, positions, stages } from '../../lib/labels'
import { stageStep, steps } from '../../lib/requests'
import { BottomSheet, Button, Card, FilterPills, Loading, MenuRow, Notice, Pill, Screen, Select, Stepper, Text } from '../../components/UI'

const stageTabs = ['open', 'new', 'assigned', 'progress', 'done']
const stageLabel = { open: 'Нээлттэй', ...stages }

export default function Requests() {
  const c = useTheme()
  const [stage, setStage] = useState('open')
  const list = useApi(`/admin/requests?stage=${stage}`)
  const counts = useApi('/admin/requests/counts')
  const staff = useApi('/admin/staff')
  const [openId, setOpenId] = useState(null)
  const [message, setMessage] = useState('')
  useTableChange(['requests'], () => {
    list.reload()
    counts.reload()
  })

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
    <>
      <Screen onRefresh={list.reload} refreshing={list.loading}>
        <FilterPills label="Шат" options={stageTabs.map((s) => ({ value: s, label: stageLabel[s], count: counts.data?.[s] }))} value={stage} onChange={setStage} />
        {!list.data ? (
          <Loading error={list.error} onRetry={list.reload} />
        ) : (
          <Card>
            {rows.length === 0 && <Text color={c.mutedText}>Хүсэлт алга</Text>}
            {rows.map((r, i) => (
              <MenuRow
                key={r.id}
                first={i === 0}
                label={r.title}
                sub={`${r.unit_code} · ${categories[r.category] ?? r.category} · ${stages[r.stage]}${r.assigned_name ? ` · ${r.assigned_name}` : ''} · ${relativeDay(r.created_at)}`}
                onPress={() => {
                  setOpenId(r.id)
                  setMessage('')
                }}
              />
            ))}
          </Card>
        )}
      </Screen>

      <BottomSheet visible={Boolean(open)} title={open?.title ?? ''} onClose={() => setOpenId(null)}>
        {open && (
          <>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <Pill label={`${open.unit_code} тоот`} />
              <Pill tone="yellow" label={categories[open.category] ?? open.category} />
              {open.status === 'rejected' && <Pill tone="red" label="Татгалзсан" />}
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
    </>
  )
}
