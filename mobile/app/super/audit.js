/**
 * Үйлдлийн бүртгэл — /super/audit (вэбийн super/Audit.jsx)
 * Өөрийн ажилтнуудын сүүлийн 100 үйлдэл, ажилтнаар шүүнэ
 * GET /api/super/admins (шүүлтүүр), GET /api/super/audit?admin=:id
 */
import { useState } from 'react'
import useApi from '../../lib/useApi'
import { dateTime } from '../../lib/format'
import { Card, FilterPills, Loading, MenuRow, Screen, Text } from '../../components/UI'

export default function SuperAudit() {
  const [admin, setAdmin] = useState('')
  const admins = useApi('/super/admins')
  const { data, error, loading, reload } = useApi(`/super/audit${admin ? `?admin=${admin}` : ''}`)

  const options = [{ value: '', label: 'Бүгд' }, ...(admins.data || []).map((a) => ({ value: String(a.id), label: a.name }))]

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <FilterPills label="Ажилтан" options={options} value={admin} onChange={setAdmin} />
      {!data ? <Loading error={error} onRetry={reload} /> : (
        <Card>
          {loading && <Text>Уншиж байна…</Text>}
          {!loading && data.length === 0 && <Text>Бүртгэл байхгүй.</Text>}
          {data.map((r, i) => <MenuRow key={r.id} first={i === 0} label={r.who} sub={r.what} value={dateTime(r.at)} right={null} />)}
        </Card>
      )}
    </Screen>
  )
}
