/**
 * Зарлал ба санал хураалт — /news (вэбийн resident/News.jsx, дизайны News)
 * Segmented: "Зарлал" (СӨХ-ийн зарлалууд, хурал дээр хураах саналууд) | "Санал хураалт" (идэвхтэй — санал өгөх/өөрчлөх, дууссан — дүн)
 * GET /api/resident/news → { posts, active_polls, past_polls, meeting_votes }
 * POST /api/resident/polls/:id/vote { option_id } → шинэчлэгдсэн санал хураалт
 *
 * PollCard({ poll, onVoted }) - идэвхтэй санал хураалт: санал өгөөгүй бол сонголтын товчнууд, өгсөн бол хувь + "Саналаа өөрчлөх"
 */
import { useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import { useTheme } from '../../lib/theme'
import api from '../../lib/api'
import useApi from '../../lib/useApi'
import { monthDay, relativeDay } from '../../lib/format'
import { Button, Card, EventCard, Loading, Notice, Pill, ProgressBar, Screen, Segmented, Text } from '../../components/UI'

const tabs = [
  { value: 'posts', label: 'Зарлал' },
  { value: 'polls', label: 'Санал хураалт' },
]

function PollCard({ poll, onVoted }) {
  const c = useTheme()
  const [changing, setChanging] = useState(false)
  const [sending, setSending] = useState(false)
  const [message, setMessage] = useState('')
  const voted = poll.my_option_id != null && !changing
  const total = poll.options.reduce((sum, o) => sum + o.votes, 0)

  async function vote(optionId) {
    setSending(true)
    setMessage('')
    try {
      onVoted(await api.post(`/resident/polls/${poll.id}/vote`, { option_id: optionId }))
      setChanging(false)
    } catch (err) {
      setMessage(err.message)
    } finally {
      setSending(false)
    }
  }

  return (
    <Card navy>
      <Pill tone="yellow" label={`Санал хураалт · ${monthDay(poll.ends_at)} хүртэл`} />
      <Text size={18} weight="black" color={c.white}>{poll.title}</Text>
      {poll.description ? <Text color={c.link}>{poll.description}</Text> : null}
      {voted ? (
        <>
          <Text weight="bold" color={c.yellow}>Таны санал: {poll.options.find((o) => o.id === poll.my_option_id)?.label}</Text>
          {poll.options.map((o) => {
            const pct = total ? o.votes / total : 0
            return (
              <View key={o.id} style={{ gap: 4 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Text color={c.white}>{o.label}</Text>
                  <Text weight="bold" color={c.white}>{Math.round(pct * 100)}%</Text>
                </View>
                <ProgressBar value={pct} />
              </View>
            )
          })}
          <Button title="Саналаа өөрчлөх" variant="ghost" small onPress={() => setChanging(true)} />
        </>
      ) : (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {poll.options.map((o, i) => (
            <Button key={o.id} title={o.label} variant={i === 0 ? 'primary' : 'ghost'} onPress={() => vote(o.id)} disabled={sending} style={{ flex: 1 }} />
          ))}
        </View>
      )}
      {message ? <Notice tone="red">{message}</Notice> : null}
      <Text size={13} color={c.link}>{poll.voted_units}/{poll.total_units} айл санал өгсөн · босго {poll.threshold_percent}%</Text>
    </Card>
  )
}

export default function News() {
  const c = useTheme()
  const { data, error, loading, reload, setData } = useApi('/resident/news', ['announcements', 'announcement_comments', 'polls', 'poll_votes', 'meetings'])
  const [tab, setTab] = useState('posts')
  if (!data) return <Loading error={error} onRetry={reload} />

  const { posts, active_polls: active, past_polls: past, meeting_votes: meetingVotes } = data
  const onVoted = (poll) => setData((d) => ({ ...d, active_polls: d.active_polls.map((p) => (p.id === poll.id ? poll : p)) }))

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <Segmented label="Зарлал ба санал хураалт" options={tabs} value={tab} onChange={setTab} />

      {tab === 'posts' ? (
        <>
          {meetingVotes.map((v) => (
            <EventCard key={v.title} date={new Date(v.starts_at)} kicker="Хурал дээр хураана" title={v.title} sub="Хуралд нэгдэж санал өгнө үү" onPress={() => router.push('/meeting')} />
          ))}
          {posts.length === 0 && <Text color={c.mutedText}>Зарлал алга</Text>}
          {posts.map((p) => (
            <Card key={p.id} style={p.important ? { borderWidth: 2, borderColor: c.yellow } : null}>
              <Text size={13} weight="bold" color={p.important ? c.onRed : c.mutedText}>
                {p.important ? 'Чухал' : 'Мэдээлэл'} · {p.entrance_number ? `${p.entrance_number}-р орц` : 'Бүх орц'} · {relativeDay(p.created_at)}
              </Text>
              <Text size={18} weight="black">{p.title}</Text>
              {p.body ? <Text color={c.textSoft}>{p.body}</Text> : null}
              {p.meeting_id ? <Button title="Хуралд орох" small onPress={() => router.push('/meeting')} style={{ alignSelf: 'flex-start' }} /> : null}
            </Card>
          ))}
        </>
      ) : (
        <>
          {active.length === 0 && past.length === 0 && <Text color={c.mutedText}>Санал хураалт алга</Text>}
          {active.map((p) => <PollCard key={p.id} poll={p} onVoted={onVoted} />)}
          {past.map((p) => (
            <Card key={p.id}>
              <Pill tone={p.passed ? 'green' : 'red'} label={p.passed ? 'Батлагдсан' : 'Батлагдаагүй'} />
              <Text weight="bold">{p.title}</Text>
              <Text size={14} color={c.mutedText}>Тийм {p.yes_percent}% · оролцоо {p.turnout_percent}% · {monthDay(p.ends_at)} дууссан</Text>
            </Card>
          ))}
        </>
      )}
    </Screen>
  )
}
