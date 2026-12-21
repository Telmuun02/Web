import { useState } from 'react'
import Badge from '../../components/UI/Badge'
import Button from '../../components/UI/Button'
import Card from '../../components/UI/Card'
import Field from '../../components/UI/Field'
import PageHeader from '../../components/UI/PageHeader'
import Pager from '../../components/UI/Pager'
import Tabs from '../../components/UI/Tabs'
import Toast from '../../components/UI/Toast'
import LiveBar from '../../components/admin/LiveBar'
import api from '../../api/client'
import useApi from '../../hooks/useApi'
import useTabParam from '../../hooks/useTabParam'
import { categoryNames } from '../../utils/format'
import './styles/Requests.css'

const statusInfo = {
  new: { label: 'Шинэ', tone: 'red', action: 'Засварчин томилох' },
  assigned: { label: 'Томилсон', tone: 'orange', action: 'Ажил эхэлсэн гэж тэмдэглэх', done: (r) => `${r.unit} тоотын хүсэлтэд засварчин томилогдлоо` },
  progress: { label: 'Хийгдэж буй', tone: 'navy', action: 'Шийдсэн гэж хаах', done: (r) => `R-${r.id} ажил эхэлсэн гэж тэмдэглэлээ` },
  done: { label: 'Шийдсэн', tone: 'green', done: (r) => `R-${r.id} шийдэгдлээ` },
}
const order = ['new', 'assigned', 'progress', 'done']

const tabs = [
  { key: 'open', label: 'Нээлттэй' },
  { key: 'new', label: 'Шинэ' },
  { key: 'assigned', label: 'Томилсон' },
  { key: 'progress', label: 'Хийгдэж буй' },
  { key: 'done', label: 'Шийдсэн' },
]

const steps = ['Хүсэлт ирсэн', 'Засварчин томилсон', 'Ажил эхэлсэн', 'Шийдсэн']

const nextPatch = {
  assigned: (tech) => ({ assigned_to: Number(tech) }),
  progress: () => ({ status: 'in_progress' }),
  done: () => ({ status: 'resolved' }),
}

function timeLabel(value) {
  const d = new Date(value)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getMonth() + 1}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function toRow(r) {
  return {
    id: r.id,
    unit: r.unit_code ?? '—',
    name: r.anonymous ? (r.created_by_name ? `${r.created_by_name} (нэрээ нууцалсан)` : 'Нэрээ нууцалсан') : (r.created_by_name ?? '—'),
    cat: categoryNames[r.category] ?? r.category,
    title: r.title,
    desc: r.description ?? '',
    time: timeLabel(r.created_at),
    status: r.stage,
    tech: r.assigned_to ? String(r.assigned_to) : '',
  }
}

export default function Requests() {
  const [tab, setTab] = useTabParam('open')
  const [page, setPage] = useState(0)
  const [size, setSize] = useState(10)
  const [selId, setSelId] = useState(null)
  const [draft, setDraft] = useState({})
  const [toast, setToast] = useState('')

  const { data: list, loading, error, reload } = useApi(
    '/admin/requests',
    { stage: tab, limit: size, offset: page * size },
    { fallback: { rows: [] }, live: ['requests'] },
  )
  const { data: counts, reload: reloadCounts } = useApi('/admin/requests/counts', null, { fallback: {}, live: ['requests'] })
  const { data: staff } = useApi('/admin/staff', null, { fallback: [], live: ['admins'] })

  const items = loading ? [] : list.rows.map(toRow)
  const sel = items.find((r) => r.id === selId) ?? items[0]
  const step = sel ? order.indexOf(sel.status) : 0
  const tech = draft.id === sel?.id ? draft.tech : sel?.tech

  async function save(r, body) {
    await api.patch(`/admin/requests/${r.id}`, body)
    reload()
    reloadCounts()
  }

  async function pickTech(value) {
    setDraft({ id: sel.id, tech: value })
    if (sel.status === 'new' || !value) return
    try {
      await save(sel, { assigned_to: Number(value) })
      setToast('Хариуцагч солигдлоо')
    } catch (err) {
      setToast(err.message)
    }
  }

  async function advance() {
    if (sel.status === 'new' && !tech) {
      setToast('Эхлээд хариуцах засварчнаа сонгоно уу')
      return
    }
    const next = order[step + 1]
    try {
      await save(sel, nextPatch[next](tech))
      setToast(statusInfo[next].done(sel))
    } catch (err) {
      setToast(err.message)
    }
  }

  return (
    <div className="requests">
      <LiveBar page="requests" />

      <PageHeader sub={`${counts.open ?? 0} нээлттэй`} title="Засварын хүсэлт">
        <Tabs
          label="Төлөвөөр шүүх"
          items={tabs.map((t) => ({ ...t, count: counts[t.key] }))}
          value={tab}
          onChange={(key) => { setTab(key); setPage(0) }}
        />
      </PageHeader>

      <Toast>{toast}</Toast>

      {error && <p className="requests-error" role="alert">{error}</p>}

      <div className="requests-columns">
        <section className="requests-list" aria-label="Хүсэлтийн жагсаалт" aria-busy={loading}>
          <Pager page={page} size={size} total={counts[tab]} onPage={setPage} onSize={setSize} />
          {items.map((r) => (
            <button
              key={r.id}
              aria-pressed={r.id === sel.id}
              className={r.id === sel.id ? 'requests-row selected' : 'requests-row'}
              onClick={() => { setSelId(r.id); setToast('') }}
            >
              <span className="requests-row-meta"><b>R-{r.id}</b> {r.unit} тоот · {r.cat}</span>
              <span className="requests-row-status">
                <Badge tone={statusInfo[r.status].tone}>{statusInfo[r.status].label}</Badge>
              </span>
              <span className="requests-row-title">{r.title}</span>
              <span className="requests-row-time">{r.time}</span>
            </button>
          ))}

          {!loading && !error && items.length === 0 && <p className="requests-empty">Энэ төлөвт хүсэлт алга</p>}
          {loading && <p className="requests-empty">Ачааллаж байна…</p>}
        </section>

        {sel && (
          <Card as="aside" className="requests-detail" aria-labelledby="detail-title">
            <div className="requests-detail-head">
              <div>
                <span className="requests-sub">R-{sel.id} · {sel.time}</span>
                <h2 id="detail-title">{sel.title}</h2>
              </div>
              <Badge tone={statusInfo[sel.status].tone}>{statusInfo[sel.status].label}</Badge>
            </div>

            <div className="requests-facts">
              <div><span>Тоот</span><b>{sel.unit} · {sel.name}</b></div>
              <div><span>Ангилал</span><b>{sel.cat}</b></div>
            </div>

            {sel.desc && <p className="requests-desc">{sel.desc}</p>}

            <Field label="Хариуцах засварчин">
              <select value={tech} disabled={sel.status === 'done'} onChange={(e) => pickTech(e.target.value)}>
                <option value="">Сонгох…</option>
                {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>

            <ol className="requests-steps" aria-label="Явц">
              {steps.map((label, i) => (
                <li key={label} className={i < step ? 'done' : i === step ? 'done current' : undefined}>
                  <span className="requests-step-dot">{i + 1}</span>{label}
                </li>
              ))}
            </ol>

            {sel.status !== 'done' && (
              <Button variant="dark" onClick={advance}>{statusInfo[sel.status].action}</Button>
            )}
          </Card>
        )}
      </div>
    </div>
  )
}
