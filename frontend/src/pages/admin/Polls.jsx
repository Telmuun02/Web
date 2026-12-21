import { useState } from 'react'
import AddOutlined from '@mui/icons-material/AddOutlined'
import api from '../../api/client'
import Badge from '../../components/UI/Badge'
import Button from '../../components/UI/Button'
import Card from '../../components/UI/Card'
import Field from '../../components/UI/Field'
import PageHeader from '../../components/UI/PageHeader'
import ProgressBar from '../../components/UI/ProgressBar'
import Table from '../../components/UI/Table'
import Toast from '../../components/UI/Toast'
import LiveBar from '../../components/admin/LiveBar'
import useApi from '../../hooks/useApi'
import { t, ts } from '../../i18n'
import './styles/Polls.css'

const optionColors = ['var(--accent)', '#b42318', '#9aa3b5']

const columns = [
  { label: t('Асуулт') },
  { label: t('Хаагдсан') },
  { label: t('Ирц'), align: 'right' },
  { label: t('Тийм'), align: 'right' },
  { label: t('Шийдвэр') },
]

const emptyForm = { question: '', endDate: '', audience: 'all', options: ['Тийм', 'Үгүй'] }

function percent(part, total) {
  return total ? Math.round((part / total) * 100) : 0
}

function dateLabel(value) {
  const d = new Date(value)
  return `${d.getMonth() + 1}/${String(d.getDate()).padStart(2, '0')}`
}

function deadline(value) {
  const d = new Date(value)
  const day = d.getDate()
  const suffix = [1, 4, 9].includes(day % 10) ? t('ний') : t('ны')
  const time = d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  return t('{0}-р сарын {1}-{2} {3} цаг хүртэл', d.getMonth() + 1, day, suffix, time)
}

function decision(p) {
  if (p.turnout < p.threshold) return { label: t('Ирц хүрээгүй'), tone: 'gray' }
  return p.yes > 50 ? { label: t('Батлагдсан'), tone: 'green' } : { label: t('Татгалзсан'), tone: 'red' }
}

function ActivePoll({ item }) {
  const { data: poll } = useApi(`/admin/polls/${item.id}`, null, { fallback: null, live: ['polls', 'poll_votes'] })
  if (!poll) return null
  const voted = poll.voted_units
  const units = poll.total_units
  const turnout = percent(voted, units)
  const titleId = `poll-title-${poll.id}`

  return (
    <Card aria-labelledby={titleId}>
      <div className="polls-head">
        <div className="polls-title">
          <Badge tone="orange">{t('Идэвхтэй · {0}', deadline(poll.ends_at))}</Badge>
          <h2 id={titleId}>{poll.title}{item.entrance_number && ` ${t('· {0}-р орц', item.entrance_number)}`}</h2>
          {poll.description && <span className="polls-info">{poll.description}</span>}
        </div>
      </div>

      <div className="polls-body">
        <div className="polls-turnout">
          <div className="polls-turnout-head">
            <span className="polls-subtitle">{t('Ирц')}</span>
            <span className="polls-turnout-value">{turnout}%</span>
          </div>
          <ProgressBar value={turnout} size={16} label={t('Ирц {0}%', turnout)} />
          <span className="polls-need">
            {t('{0} тоотоос {1} нь өгсөн', units, voted)}
          </span>
        </div>

        <div className="polls-results">
          <span className="polls-subtitle">{t('Одоогийн дүн')}</span>
          {poll.options.map((o, i) => (
            <div key={o.id} className="polls-result">
              <div className="polls-result-head">
                <span>{ts(o.label)}</span>
                <span className="polls-count"><strong>{o.votes}</strong> · {percent(o.votes, voted)}%</span>
              </div>
              <ProgressBar value={percent(o.votes, voted)} color={optionColors[i] ?? '#6a62b8'} size={12} />
            </div>
          ))}
          <span className="polls-note">
            {t('Санал нууц: ажилтан хэн юу гэж өгснийг харахгүй, зөвхөн хэн өгснийг харна.')}
          </span>
        </div>
      </div>
    </Card>
  )
}

export default function Polls() {
  const [showNew, setShowNew] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [toast, setToast] = useState('')

  const { data: list, reload } = useApi('/admin/polls', null, { fallback: [], live: ['polls', 'poll_votes'] })
  const { data: unitList } = useApi('/admin/units', null, { fallback: [], live: ['units'] })
  const entranceNumbers = [...new Set(unitList.map((u) => u.entrance))].sort((a, b) => a - b)
  const activeItems = list.filter((p) => p.status === 'active')

  const past = list
    .filter((p) => p.status === 'ended')
    .map((p) => ({
      id: p.id,
      question: p.entrance_number ? t('{0} · {1}-р орц', p.title, p.entrance_number) : p.title,
      closed: dateLabel(p.ends_at),
      turnout: p.turnout_percent,
      yes: percent(p.yes_votes, p.votes),
      threshold: p.threshold_percent,
    }))

  function change(field, value) {
    setForm({ ...form, [field]: value })
  }

  function changeOption(i, value) {
    setForm({ ...form, options: form.options.map((o, j) => (j === i ? value : o)) })
  }

  function removeOption(i) {
    setForm({ ...form, options: form.options.filter((_, j) => j !== i) })
  }

  function closeForm() {
    setShowNew(false)
    setForm(emptyForm)
  }

  const answers = form.options.map((o) => o.trim()).filter(Boolean)
  const cantStart = !form.question.trim() || !form.endDate || answers.length < 2 || new Set(answers).size !== answers.length

  async function start() {
    try {
      await api.post('/admin/polls', {
        title: form.question,
        ends_at: new Date(`${form.endDate}T23:59:00`).toISOString(),
        threshold_percent: 0,
        audience: form.audience,
        options: answers,
      })
      reload()
      closeForm()
      setToast(t('Санал хураалт эхэллээ'))
    } catch (err) {
      setToast(err.message)
    }
  }

  return (
    <div className="polls">
      <LiveBar page="polls" />

      <PageHeader title={t('Санал хураалт')}>
        <Button variant="primary" onClick={() => setShowNew(!showNew)} aria-expanded={showNew}>
          <AddOutlined sx={{ fontSize: 18 }} />{' '}{t('Шинэ санал хураалт')}
        </Button>
      </PageHeader>

      {showNew && (
        <Card title={t('Шинэ санал хураалт')}>
          <div className="polls-form">
            <Field label={t('Асуулт')} className="polls-question">
              <input
                value={form.question}
                onChange={(e) => change('question', e.target.value)}
                placeholder={t('Жишээ: Орцны хаалгыг шинэчлэх үү?')}
              />
            </Field>
            <Field label={t('Дуусах огноо')}>
              <input type="date" value={form.endDate} onChange={(e) => change('endDate', e.target.value)} />
            </Field>
            <Field label={t('Хэнд')}>
              <select value={form.audience} onChange={(e) => change('audience', e.target.value)}>
                <option value="all">{t('Бүх орц')}</option>
                {entranceNumbers.map((n) => <option key={n} value={n}>{t('{0}-р орц', n)}</option>)}
              </select>
            </Field>
            <div className="polls-options">
              {form.options.map((o, i) => (
                <div key={i} className="polls-option">
                  <Field label={t('{0}-р хариулт', i + 1)}>
                    <input value={o} onChange={(e) => changeOption(i, e.target.value)} placeholder={t('Хариулт')} />
                  </Field>
                  {form.options.length > 2 && (
                    <Button size="small" onClick={() => removeOption(i)} aria-label={t('{0}-р хариултыг хасах', i + 1)}>{t('Хасах')}</Button>
                  )}
                </div>
              ))}
              <div className="polls-options-foot">
                {form.options.length < 10 && (
                  <Button size="small" onClick={() => change('options', [...form.options, ''])}>
                    <AddOutlined sx={{ fontSize: 16 }} />{' '}{t('Хариулт нэмэх')}
                  </Button>
                )}
                <span className="polls-info">{t('Хамгийн багадаа 2 хариулт. Эхний хариулт нь «зөвшөөрсөн» гэж тооцогдоно.')}</span>
              </div>
            </div>
          </div>
          <div className="polls-form-actions">
            <Button onClick={closeForm}>{t('Цуцлах')}</Button>
            <Button variant="dark" onClick={start} disabled={cantStart}>
              {t('Эхлүүлэх')}
            </Button>
          </div>
        </Card>
      )}

      <Toast>{toast}</Toast>

      {activeItems.length ? (
        activeItems.map((p) => <ActivePoll key={p.id} item={p} />)
      ) : (
        <Card>
          <p className="polls-info">{t('Идэвхтэй санал хураалт алга · «Шинэ санал хураалт» товчоор эхлүүлнэ үү')}</p>
        </Card>
      )}

      <Card title={t('Өмнөх санал хураалт')}>
        <Table columns={columns} minWidth={680}>
          {past.map((p) => {
            const d = decision(p)
            return (
              <tr key={p.id}>
                <td className="bold">{p.question}</td>
                <td className="dim">{p.closed}</td>
                <td className="num">{p.turnout}%</td>
                <td className="num">{p.yes}%</td>
                <td><Badge tone={d.tone}>{d.label}</Badge></td>
              </tr>
            )
          })}
        </Table>
        {past.length === 0 && <p className="polls-info">{t('Дууссан санал хураалт алга')}</p>}
      </Card>
    </div>
  )
}
