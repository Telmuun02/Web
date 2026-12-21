import { useState } from 'react'
import { View } from 'react-native'
import { useTheme } from '../lib/theme'
import api from '../lib/api'
import { monthDay } from '../lib/format'
import { Button, Card, Notice, Pill, ProgressBar, Text } from './UI'

export default function PollCard({ poll, onVoted }) {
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
            <Button key={o.id} title={o.label} variant={i === 0 ? 'yellow' : 'ghost'} onPress={() => vote(o.id)} disabled={sending} style={{ flex: 1 }} />
          ))}
        </View>
      )}
      {message ? <Notice tone="red">{message}</Notice> : null}
      <Text size={13} color={c.link}>{poll.voted_units}/{poll.total_units} айл санал өгсөн{poll.threshold_percent > 0 ? ` · босго ${poll.threshold_percent}%` : ''}</Text>
    </Card>
  )
}
