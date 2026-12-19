import { View } from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { useTheme } from '../../lib/theme'
import useApi from '../../lib/useApi'
import { monthDay, relativeDay } from '../../lib/format'
import PollCard from '../../components/PollCard'
import { Button, Card, EventCard, Loading, PageTitle, Pill, ProgressBar, Screen, Segmented, Text } from '../../components/UI'

export default function News() {
  const c = useTheme()
  const { data, error, loading, reload, setData } = useApi('/resident/news', ['announcements', 'announcement_comments', 'polls', 'poll_votes', 'meetings'])
  const { tab = 'posts' } = useLocalSearchParams()
  if (!data) return <Loading error={error} onRetry={reload} />

  const { posts, active_polls: active, past_polls: past, meeting_votes: meetingVotes } = data
  const tabs = [
    { value: 'posts', label: `Зарлал (${posts.length})` },
    { value: 'polls', label: 'Санал хураалт', badge: active.filter((p) => p.my_option_id == null).length },
  ]
  const onVoted = (poll) => setData((d) => ({ ...d, active_polls: d.active_polls.map((p) => (p.id === poll.id ? poll : p)) }))

  return (
    <View style={{ flex: 1 }}>
    <PageTitle title="Зарлал" />
    <Screen onRefresh={reload} refreshing={loading}>
      <Segmented label="Зарлал ба санал хураалт" options={tabs} value={tab} onChange={(v) => router.setParams({ tab: v })} />

      {tab === 'posts' ? (
        <>
          {meetingVotes.map((v) => (
            <EventCard key={v.title} date={new Date(v.starts_at)} kicker="Хурал дээр хураана" title={v.title} sub="Хуралд нэгдэж санал өгнө үү" onPress={() => router.push('/meeting')} />
          ))}
          {posts.length === 0 && <Text color={c.mutedText}>Зарлал алга</Text>}
          {posts.map((p) => (
            <Card key={p.id} style={p.important ? { borderWidth: 2, borderColor: c.yellow } : null}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Pill tone={p.important ? 'yellow' : 'navy'} label={p.important ? 'Чухал' : p.meeting_id ? 'Хурал' : 'Мэдээлэл'} />
                <Text size={13} color={c.mutedText}>{p.entrance_number ? `${p.entrance_number}-р орц · ` : ''}{relativeDay(p.created_at)}</Text>
              </View>
              <Text size={18} weight="black">{p.title}</Text>
              {p.body ? <Text color={c.textSoft}>{p.body}</Text> : null}
              {p.meeting_id ? <Button title="Хурлын дэлгэрэнгүй" small onPress={() => router.push('/meeting')} style={{ alignSelf: 'flex-start' }} /> : null}
            </Card>
          ))}
        </>
      ) : (
        <>
          {active.length === 0 && past.length === 0 && <Text color={c.mutedText}>Санал хураалт алга</Text>}
          {active.map((p) => <PollCard key={p.id} poll={p} onVoted={onVoted} />)}
          {past.length > 0 && <Text weight="black" accessibilityRole="header">Өмнөх дүнгүүд</Text>}
          {past.map((p) => (
            <Card key={p.id}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <Text size={16} weight="bold" style={{ flex: 1 }}>{p.title}</Text>
                <Pill tone={p.passed ? 'green' : 'red'} label={p.passed ? 'Батлагдсан' : 'Батлагдаагүй'} />
              </View>
              <ProgressBar value={p.yes_percent / 100} label={`Тийм ${p.yes_percent}% · ирц ${p.turnout_percent}% · ${monthDay(p.ends_at)}`} />
            </Card>
          ))}
        </>
      )}
    </Screen>
    </View>
  )
}
