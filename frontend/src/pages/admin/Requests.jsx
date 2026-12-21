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
import { t, ts } from '../../i18n'
import './styles/Requests.css'

const statusInfo = {
  new: { label: t('Шинэ'), tone: 'red', action: t('Засварчин томилох') },
  assigned: { label: t('Томилсон'), tone: 'orange', action: t('Ажил эхэлсэн гэж тэмдэглэх'), done: (r) => t('{0} тоотын хүсэлтэд засварчин томилогдлоо', r.unit) },
  progress: { label: t('Хийгдэж буй'), tone: 'navy', action: t('Шийдсэн гэж хаах'), done: (r) => t('R-{0} ажил эхэлсэн гэж тэмдэглэлээ', r.id) },
  done: { label: t('Шийдсэн'), tone: 'green', done: (r) => t('R-{0} шийдэгдлээ', r.id) },
}
const order = ['new', 'assigned', 'progress', 'done']

const tabs = [
  { key: 'open', label: t('Нээлттэй') },
  { key: 'new', label: t('Шинэ') },
  { key: 'assigned', label: t('Томилсон') },
  { key: 'progress', label: t('Хийгдэж буй') },
  { key: 'done', label: t('Шийдсэн') },
]

const steps = [t('Хүсэлт ирсэн'), t('Засварчин томилсон'), t('Ажил эхэлсэн'), t('Шийдсэн')]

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
    name: r.anonymous ? (r.created_by_name ? t('{0} (нэрээ нууцалсан)', ts(r.created_by_name)) : t('Нэрээ нууцалсан')) : (ts(r.created_by_name) ?? '—'),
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
      setToast(t('Хариуцагч солигдлоо'))
    } catch (err) {
      setToast(err.message)
    }
  }

  async function advance() {
    if (sel.status === 'new' && !tech) {
      setToast(t('Эхлээд хариуцах засварчнаа сонгоно уу'))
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

      <PageHeader sub={t('{0} нээлттэй', counts.open ?? 0)} title={t('Засварын хүсэлт')}>
        <Tabs
          label={t('Төлөвөөр шүүх')}
          items={tabs.map((t) => ({ ...t, count: counts[t.key] }))}
          value={tab}
          onChange={(key) => { setTab(key); setPage(0) }}
        />
      </PageHeader>

      <Toast>{toast}</Toast>

      {error && <p className="requests-error" role="alert">{error}</p>}

      <div className="requests-columns">
        <section className="requests-list" aria-label={t('Хүсэлтийн жагсаалт')} aria-busy={loading}>
          <Pager page={page} size={size} total={counts[tab]} onPage={setPage} onSize={setSize} />
          {items.map((r) => (
            <button
              key={r.id}
              aria-pressed={r.id === sel.id}
              className={r.id === sel.id ? 'requests-row selected' : 'requests-row'}
              onClick={() => { setSelId(r.id); setToast('') }}
            >
              <span className="requests-row-meta"><b>R-{r.id}</b>{' '}{t('{0} тоот · {1}', r.unit, r.cat)}</span>
              <span className="requests-row-status">
                <Badge tone={statusInfo[r.status].tone}>{statusInfo[r.status].label}</Badge>
              </span>
              <span className="requests-row-title">{r.title}</span>
              <span className="requests-row-time">{r.time}</span>
            </button>
          ))}

          {!loading && !error && items.length === 0 && <p className="requests-empty">{t('Энэ төлөвт хүсэлт алга')}</p>}
          {loading && <p className="requests-empty">{t('Ачааллаж байна…')}</p>}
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
              <div><span>{t('Тоот')}</span><b>{sel.unit} · {sel.name}</b></div>
              <div><span>{t('Ангилал')}</span><b>{sel.cat}</b></div>
            </div>

            {sel.desc && <p className="requests-desc">{sel.desc}</p>}

            <Field label={t('Хариуцах засварчин')}>
              <select value={tech} disabled={sel.status === 'done'} onChange={(e) => pickTech(e.target.value)}>
                <option value="">{t('Сонгох…')}</option>
                {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>

            <ol className="requests-steps" aria-label={t('Явц')}>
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
