import { useState } from 'react'
import { Link } from 'react-router-dom'
import CampaignOutlined from '@mui/icons-material/CampaignOutlined'
import Button from '../../components/UI/Button'
import Dialog from '../../components/UI/Dialog'
import Field from '../../components/UI/Field'
import PageHeader from '../../components/UI/PageHeader'
import Segmented from '../../components/UI/Segmented'
import Switch from '../../components/UI/Switch'
import Toast from '../../components/UI/Toast'
import api from '../../api/client'
import FeedPost from '../../components/Feed/FeedPost'
import PollSummary from '../../components/Feed/PollSummary'
import LiveBar from '../../components/admin/LiveBar'
import useApi from '../../hooks/useApi'
import { monthDay } from '../../utils/format'
import { t } from '../../i18n'
import './styles/Announcements.css'

function audienceLabel(value) {
  return value === 'all' ? t('Бүх орц') : t('{0}-р орц', value)
}

function toPost(a) {
  return {
    ...a,
    author: a.created_by_name || t('СӨХ'),
    audience: audienceLabel(a.audience),
    meetingId: a.meeting_id ?? null,
  }
}

const pollTag = {
  active: (p) => t('Санал хураалт · {0} хүртэл', monthDay(p.ends_at)),
  upcoming: (p) => t('Санал хураалт · {0}-нд эхэлнэ', monthDay(p.starts_at)),
  ended: () => t('Санал хураалт · дууссан'),
}

function pollResult(p) {
  if (p.status !== 'ended') return null
  return p.turnout_percent >= p.threshold_percent && p.yes_votes * 2 > p.votes ? 'passed' : 'failed'
}

const toDbTime = (value) => `${value.replace('T', ' ')}:00`

export default function Announcements() {
  const [form, setForm] = useState({ title: '', body: '', audience: 'all', meeting: false, startsAt: '', endsAt: '' })
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const { title, body, audience, meeting, startsAt, endsAt } = form

  const { data: list, reload } = useApi('/admin/announcements', null, { fallback: [], live: ['announcements'] })
  const { data: units } = useApi('/admin/units', null, { fallback: [], live: ['units', 'users'] })
  const { data: polls } = useApi('/admin/polls', null, { fallback: [], live: ['polls', 'poll_votes'] })
  const posts = list.map(toPost)
  const feed = [
    ...posts.map((p) => ({ kind: 'post', key: `a${p.id}`, date: p.created_at, item: p })),
    ...polls.map((p) => ({ kind: 'poll', key: `p${p.id}`, date: p.starts_at, item: p })),
  ].sort((a, b) => new Date(b.date) - new Date(a.date))

  const unitCount = (value) => (value === 'all' ? units.length : units.filter((u) => String(u.entrance) === value).length)
  const audiences = ['all', ...[...new Set(units.map((u) => u.entrance))].sort((a, b) => a - b).map(String)]
  const audienceOptions = audiences.map((value) => ({ value, label: audienceLabel(value), note: t('{0} тоот', unitCount(value)) }))
  const targetUnits = unitCount(audience)

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))

  const badTime = meeting && (!startsAt || !endsAt || endsAt <= startsAt)
  const cantPublish = !title.trim() || !body.trim() || badTime

  function openForm() {
    setToast('')
    setError('')
    setOpen(true)
  }

  async function publish() {
    setError('')
    try {
      await api.post('/admin/announcements', {
        title, body, audience,
        meeting: meeting ? { starts_at: toDbTime(startsAt), ends_at: toDbTime(endsAt) } : null,
      })
      reload()
      setForm((f) => ({ ...f, title: '', body: '', meeting: false, startsAt: '', endsAt: '' }))
      setToast(t('{0} тоотод зарлал илгээгдлээ', targetUnits))
      setOpen(false)
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="announcements">
      <LiveBar page="announcements" />

      <PageHeader sub={t('Оршин суугчдад аппаар хүрнэ')} title={t('Зарлал')} />

      <Toast>{toast}</Toast>

      <button type="button" className="ann-open" onClick={openForm}>
        <span className="ann-open-icon"><CampaignOutlined /></span>
        <span className="ann-open-text">{t('Шинэ зарлал оруулах…')}</span>
      </button>

      {open && (
        <Dialog title={t('Шинэ зарлал')} onClose={() => setOpen(false)}>
          <Field label={t('Гарчиг')}>
            <input
              value={title}
              onChange={(e) => set('title', e.target.value)}
              placeholder={t('Жишээ: Халуун ус түр хаагдана')}
            />
          </Field>

          <Field label={t('Агуулга')}>
            <textarea
              rows="5"
              value={body}
              onChange={(e) => set('body', e.target.value)}
              placeholder={t('Хэзээ, хаана, юу болох, оршин суугч юу хийх ёстойг товч бичнэ үү')}
            />
          </Field>

          <fieldset className="ann-audience">
            <legend>{t('Хэнд')}</legend>
            <Segmented
              variant="pills"
              label={t('Хэнд')}
              options={audienceOptions}
              value={audience}
              onChange={(v) => set('audience', v)}
            />
          </fieldset>

          <div className="ann-switches">
            <Switch label={t('Хурал зарлах')} hint={t('Зарлалаас онлайн хурал руу орно')} checked={meeting} onChange={(v) => set('meeting', v)} />
          </div>

          {meeting && (
            <div className="ann-meeting">
              <Field label={t('Эхлэх')}>
                <input type="datetime-local" value={startsAt} onChange={(e) => set('startsAt', e.target.value)} />
              </Field>
              <Field label={t('Дуусах')}>
                <input type="datetime-local" value={endsAt} min={startsAt} onChange={(e) => set('endsAt', e.target.value)} />
              </Field>
            </div>
          )}

          {error && <span className="ann-error" role="alert">{error}</span>}

          <div className="ann-footer">
            <span className="ann-cost">{t('{0} тоотод хүрнэ', targetUnits)}</span>
            <Button variant="primary" onClick={publish} disabled={cantPublish}>{t('Нийтлэх')}</Button>
          </div>
        </Dialog>
      )}

      <section className="ann-feed" aria-labelledby="ann-feed-title">
        <h2 id="ann-feed-title">{t('Нийтэлсэн зарлал ба санал хураалт')}</h2>
        {feed.length === 0 && <p className="dim">{t('Нийтэлсэн зарлал алга')}</p>}
        {feed.map(({ kind, key, item: p }) => kind === 'poll' ? (
          <FeedPost
            key={key}
            post={{ id: p.id, title: p.title, body: p.description, created_at: p.starts_at, comment_count: p.comment_count }}
            author={t('СӨХ')}
            meta={t('Бүх айл')}
            tag={pollTag[p.status]?.(p)}
            type="polls"
            action={<Link to="/admin/polls" className="ann-meeting-link">{t('Дэлгэрэнгүй')}</Link>}
          >
            {p.status !== 'upcoming' && (
              <PollSummary
                yes={p.votes ? Math.round((p.yes_votes / p.votes) * 100) : 0}
                turnout={p.turnout_percent}
                threshold={p.threshold_percent}
                note={t('{0}/{1} айл', p.votes, p.total_units)}
                result={pollResult(p)}
              />
            )}
          </FeedPost>
        ) : (
          <FeedPost
            key={key}
            post={p}
            author={p.author}
            meta={p.audience}
            action={p.meetingId && <Link to="/admin/meeting" className="ann-meeting-link">{t('Хурал руу')}</Link>}
            onSave={async (changes) => { await api.patch(`/admin/announcements/${p.id}`, changes); reload() }}
          />
        ))}
      </section>
    </div>
  )
}
