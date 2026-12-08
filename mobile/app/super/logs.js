/**
 * Лог — /super/logs (вэбийн super/Logs.jsx)
 * Өөр болон өөрийн ажилтнуудын лог (сүүлийн 300), түвшингээр шүүнэ; Цэвэрлэх
 * GET /api/super/logs?level=, DELETE /api/super/logs
 *
 * clear() - баталгаажуулаад өөрийн хүрээний логийг устгана
 */
import { useState } from 'react'
import { Alert } from 'react-native'
import api from '../../lib/api'
import useApi from '../../lib/useApi'
import { dateTime } from '../../lib/format'
import { Button, Card, FilterPills, Loading, MenuRow, Screen, Text } from '../../components/UI'

const levels = [
  { value: '', label: 'Бүгд' },
  { value: 'info', label: 'Info' },
  { value: 'warn', label: 'Warn' },
  { value: 'error', label: 'Error' },
]

export default function SuperLogs() {
  const [level, setLevel] = useState('')
  const { data, error, loading, reload } = useApi(`/super/logs${level ? `?level=${level}` : ''}`)

  function clear() {
    Alert.alert('Логийг цэвэрлэх үү?', 'Таны хүрээний бүх лог устна', [
      { text: 'Болих', style: 'cancel' },
      { text: 'Цэвэрлэх', style: 'destructive', onPress: () => api.delete('/super/logs').then(reload) },
    ])
  }

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <FilterPills label="Түвшин" options={levels} value={level} onChange={setLevel} />
      {!data ? <Loading error={error} onRetry={reload} /> : (
        <Card>
          {loading && <Text>Уншиж байна…</Text>}
          {!loading && data.rows.length === 0 && <Text>Лог байхгүй.</Text>}
          {data.rows.map((r, i) => (
            <MenuRow key={r.id} first={i === 0} label={r.msg} sub={`${r.level} · ${r.module || '—'} · ${r.admin || '—'}`} value={dateTime(r.at)} right={null} />
          ))}
        </Card>
      )}
      <Button title="Цэвэрлэх" variant="danger" icon="delete-sweep" onPress={clear} />
    </Screen>
  )
}
