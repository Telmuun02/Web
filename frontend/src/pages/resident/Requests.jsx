import { useState } from 'react'
import Field from '../../components/UI/Field'
import Switch from '../../components/UI/Switch'
import PageHeader from '../../components/UI/PageHeader'
import Toast from '../../components/UI/Toast'
import api from '../../api/client'
import useApi from '../../hooks/useApi'
import { categoryNames, monthDay, requestNote } from '../../utils/format'
import './styles/Requests.css'

const tints = {
  plumbing: 'var(--tint-navy)',
  electrical: 'var(--tint-yellow)',
  elevator: 'var(--tint-orange)',
  cleaning: 'var(--tint-green)',
  other: 'var(--tint-red)',
}

const requestSteps = ['Илгээсэн', 'Хүлээн авсан', 'Хийгдэж байна', 'Шийдсэн']
const stageStep = { new: 1, assigned: 2, progress: 3, done: 4 }

export default function Requests() {
  const [form, setForm] = useState({ type: 'plumbing', title: '', body: '', anonymous: false })
  const [sending, setSending] = useState(false)
  const [toast, setToast] = useState('')
  const { data: list, loading, error, reload } = useApi('/resident/requests', null, { fallback: [] })

  const { type, title, body, anonymous } = form
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  async function send() {
    setSending(true)
    setToast('')
    try {
      await api.post('/resident/requests', { category: type, title: title.trim(), description: body.trim(), anonymous })
      set('title', '')
      set('body', '')
      setToast('Хүсэлт илгээгдлээ. Явцыг энд харна.')
      reload()
    } catch (err) {
      setToast(err.message)
    }
    setSending(false)
  }

  return (
    <div className="res-requests">
      <PageHeader sub="Засвар, гомдол, санал — СӨХ-д шууд хүрнэ" title="Санал хүсэлт" />

      <div className="rq-columns">
        <section className="rq-form">
          <h2>Шинэ хүсэлт</h2>

          <fieldset className="rq-types">
            <legend>Юуны тухай вэ?</legend>
            <div className="rq-types-grid">
              {Object.entries(categoryNames).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={type === id ? 'rq-type on' : 'rq-type'}
                  onClick={() => set('type', id)}
                >
                  <span className="rq-type-letter" style={{ background: tints[id] }}>{label[0]}</span>
                  {label}
                </button>
              ))}
            </div>
          </fieldset>

          <Field label="Гарчиг">
            <input
              value={title}
              maxLength={150}
              onChange={(e) => set('title', e.target.value)}
              placeholder="Жишээ: Угаалтуурын доор ус дусаж байна"
            />
          </Field>

          <Field label="Дэлгэрэнгүй">
            <textarea
              rows="4"
              maxLength={2000}
              value={body}
              onChange={(e) => set('body', e.target.value)}
              placeholder="Хаана, хэзээнээс, ямар байдалтай байгааг бичнэ үү"
            />
          </Field>

          <Switch label="Нэрээ нууцлах" hint="Зөвхөн СӨХ-ийн дарга харна" checked={anonymous} onChange={(v) => set('anonymous', v)} />

          <Toast>{toast}</Toast>

          <button type="button" className="rq-send" onClick={send} disabled={title.trim().length < 3 || sending}>
            {sending ? 'Илгээж байна…' : 'Илгээх'}
          </button>
        </section>

        <section className="rq-mine">
          <h2>Миний хүсэлт ({list.length})</h2>
          {error && <p role="alert">{error}</p>}
          {!error && list.length === 0 && <p>{loading ? 'Ачааллаж байна…' : 'Та одоогоор хүсэлт илгээгээгүй байна'}</p>}

          {list.map((r) => {
            const step = stageStep[r.stage]
            return (
              <article key={r.id} className="rq-item">
                <span className="rq-meta">
                  {categoryNames[r.category] ?? r.category} · {monthDay(r.created_at)}
                </span>
                <span className="rq-title">{r.title}</span>
                <ol className={step === 4 ? 'rq-steps done' : 'rq-steps'}>
                  {requestSteps.map((s, i) => (
                    <li key={s} className={i < step ? 'reached' : undefined}><span className="rq-bar" />{s}</li>
                  ))}
                </ol>
                <span className="rq-note">{requestNote(r)}</span>
              </article>
            )
          })}
        </section>
      </div>
    </div>
  )
}
