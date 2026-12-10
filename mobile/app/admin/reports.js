/**
 * Тайлан — /admin/reports (вэбийн admin/Reports.jsx). Цэснээс орно.
 * Нийт нэхэмжилсэн / цуглуулсан, хэтэрсэн өр, нөөц сан, сар бүрийн цуглуулалт, хүсэлтийн төрлүүд.
 * GET /api/admin/reports → { months, totals, overdue, categories, avg_resolve_hours, reserve }
 */
import { View } from 'react-native'
import { useTheme } from '../../lib/theme'
import useApi from '../../lib/useApi'
import { money, monthOf } from '../../lib/format'
import { categories } from '../../lib/labels'
import { Card, Loading, ProgressBar, Screen, StatGrid, Text } from '../../components/UI'

export default function Reports() {
  const c = useTheme()
  const { data, error, loading, reload } = useApi('/admin/reports', ['payments', 'invoices', 'expenses', 'requests', 'published_reports'])
  if (!data) return <Loading error={error} onRetry={reload} />

  const { months, totals, overdue, reserve, avg_resolve_hours: hours } = data
  const maxCat = Math.max(1, ...data.categories.map((x) => x.count))

  return (
    <Screen onRefresh={reload} refreshing={loading}>
      <StatGrid
        items={[
          { label: 'Цуглуулалт', value: `${totals.percent}%` },
          { label: `Өр · ${overdue.units} айл`, value: money(overdue.debt) },
          { label: 'Шийдэх дундаж', value: `${hours} цаг` },
        ]}
      />

      <Card>
        <Text size={17} weight="black" accessibilityRole="header">Сар бүрийн цуглуулалт</Text>
        {months.map((m) => (
          <View key={m.period} style={{ gap: 4 }}>
            <Text size={14} weight="semibold">{monthOf(m.period)}-р сар · {money(m.collected)} / {money(m.billed)}</Text>
            <ProgressBar value={m.billed ? m.collected / m.billed : 0} label={`${m.paid_units}/${m.units} айл төлсөн`} />
          </View>
        ))}
      </Card>

      <Card>
        <Text size={17} weight="black" accessibilityRole="header">Нөөц сан</Text>
        <Text>Орлого {money(reserve.collected)} · Зарлага {money(reserve.spent)}</Text>
        <Text size={24} display>{money(reserve.balance)}</Text>
      </Card>

      <Card>
        <Text size={17} weight="black" accessibilityRole="header">Хүсэлтийн төрөл</Text>
        {data.categories.map((x) => (
          <View key={x.category} style={{ gap: 4 }}>
            <Text size={14} weight="semibold">{categories[x.category] ?? x.category} · {x.count}</Text>
            <ProgressBar value={x.count / maxCat} />
          </View>
        ))}
      </Card>
      <Text size={13} color={c.mutedText}>Дэлгэрэнгүй график, орц бүрийн тайлан вэб дээр.</Text>
    </Screen>
  )
}
