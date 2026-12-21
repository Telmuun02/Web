import { useState } from 'react'
import { Link } from 'react-router-dom'
import PageHeader from '../../components/UI/PageHeader'
import ProgressBar from '../../components/UI/ProgressBar'
import Toast from '../../components/UI/Toast'
import FeedPost from '../../components/Feed/FeedPost'
import PollSummary from '../../components/Feed/PollSummary'
import api from '../../api/client'
import useApi from '../../hooks/useApi'
import { monthDay } from '../../utils/format'
import { t, ts } from '../../i18n'
import './styles/News.css'

function PollCard({ poll, onVoted }) {
  const [state, setState] = useState({ sending: false, message: '', changing: false })

  const voted = poll.my_option_id != null && !state.changing
  const total = poll.options.reduce((sum, o) => sum + o.votes, 0)

  async function vote(optionId) {
    setState({ sending: true, message: '', changing: false })
    try {
      onVoted(await api.post(`/resident/polls/${poll.id}/vote`, { option_id: optionId }))
      setState({ sending: false, message: '', changing: false })
    } catch (err) {
      setState({ sending: false, message: err.message, changing: true })
    }
  }

  return (
    <FeedPost
      post={{ id: poll.id, title: poll.title, body: poll.description, created_at: poll.starts_at, comment_count: poll.comment_count }}
      meta={t('Бүх айл')}
      tag={t('Санал хураалт · {0} хүртэл', monthDay(poll.ends_at))}
      type="polls"
    >

      {voted ? (
        <div className="nw-results">
          <span role="status" className="nw-mine">
            {t('Таны санал: {0}', ts(poll.options.find((o) => o.id === poll.my_option_id)?.label))}
          </span>
          <button type="button" className="nw-change" onClick={() => setState((s) => ({ ...s, changing: true }))}>
            {t('Саналаа өөрчлөх')}
          </button>
          {poll.options.map((o, i) => {
            const percent = total ? Math.round((o.votes / total) * 100) : 0
            return (
              <div key={o.id} className="nw-result">
                <div className="nw-result-head"><span>{ts(o.label)}</span><span>{percent}%</span></div>
                <ProgressBar value={percent} color={i === 0 ? 'var(--accent)' : 'var(--field-border)'} track="var(--line-soft)" />
              </div>
            )
          })}
        </div>
      ) : (
        <div className="nw-vote">
          {poll.options.map((o, i) => (
            <button
              key={o.id}
              type="button"
              className={i === 0 ? 'nw-yes' : 'nw-no'}
              disabled={state.sending}
              aria-pressed={state.changing ? o.id === poll.my_option_id : undefined}
              onClick={() => vote(o.id)}
            >
              {ts(o.label)}
            </button>
          ))}
        </div>
      )}

      <Toast>{state.message}</Toast>
      <span className="nw-poll-info small">
        {t('{0}/{1} айл санал өгсөн{2}', poll.voted_units, poll.total_units, poll.threshold_percent > 0 && ` ${t('· босго {0}%', poll.threshold_percent)}`)}
      </span>
    </FeedPost>
  )
}

export default function News() {
  const { data, error } = useApi('/resident/news', null, { fallback: null, live: ['announcements', 'announcement_comments', 'polls', 'poll_votes', 'meetings'] })
  const [votedPolls, setVotedPolls] = useState({})

  if (error) return <div className="res-news"><p role="alert">{error}</p></div>
  if (!data) return <div className="res-news"><p>{t('Ачааллаж байна…')}</p></div>

  const { posts, past_polls: pastPolls, meeting_votes: meetingVotes } = data
  const activePolls = data.active_polls.map((p) => votedPolls[p.id] ?? p)
  const feed = [
    ...posts.map((p) => ({ kind: 'post', key: `a${p.id}`, date: p.created_at, item: p })),
    ...activePolls.map((p) => ({ kind: 'active', key: `p${p.id}`, date: p.starts_at, item: p })),
    ...pastPolls.map((p) => ({ kind: 'past', key: `p${p.id}`, date: p.ends_at, item: p })),
  ].sort((a, b) => new Date(b.date) - new Date(a.date))

  return (
    <div className="res-news">
      <PageHeader sub={t('СӨХ-ийн мэдээлэл ба орцны шийдвэрүүд')} title={t('Зарлал ба санал хураалт')} />

      <div className="nw-columns">

        <section className="nw-posts" aria-label={t('Зарлал ба санал хураалт')}>
          {feed.length === 0 && <p>{t('Зарлал алга')}</p>}
          {feed.map(({ kind, key, item: p }) => {
            if (kind === 'active') {
              return <PollCard key={key} poll={p} onVoted={(result) => setVotedPolls((v) => ({ ...v, [p.id]: result }))} />
            }
            if (kind === 'past') {
              return (
                <FeedPost
                  key={key}
                  post={{ id: p.id, title: p.title, created_at: p.ends_at, comment_count: p.comment_count }}
                  meta={t('Бүх айл')}
                  tag={t('Санал хураалт · дууссан')}
                  type="polls"
                >
                  <PollSummary yes={p.yes_percent} turnout={p.turnout_percent} result={p.passed ? 'passed' : 'failed'} />
                </FeedPost>
              )
            }
            return (
              <FeedPost
                key={key}
                post={p}
                meta={p.entrance_number ? t('{0}-р орц', p.entrance_number) : t('Бүх орц')}
                action={p.meeting_id && <Link to="/meeting" className="nw-post-meeting">{t('Хуралд орох')}</Link>}
              />
            )
          })}
        </section>

        {meetingVotes.length > 0 && (
          <aside className="nw-side">
            {meetingVotes.map((v) => (
              <Link key={v.title} to="/meeting" className="nw-meeting">
                <span className="nw-meeting-tag">{t('Хурал дээр хураана · {0}', monthDay(v.starts_at))}</span>
                <span className="nw-meeting-title">{v.title}</span>
                <span className="nw-meeting-go">{t('Хуралд нэгдэж санал өгнө үү →')}</span>
              </Link>
            ))}
          </aside>
        )}
      </div>
    </div>
  )
}
