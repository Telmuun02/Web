/**
 * Шилэн данс — /transparency
 * СӨХ-ийн даргын нийтэлсэн сарын санхүү: цугласан дүн, зарлага, сарын үлдэгдэл, нөөц сан,
 * зарлага ангиллаар (доор нь зарлага бүр), орц бүрийн төлөлт. Нийтлээгүй сар харагдахгүй.
 * GET /api/resident/transparency?period=, live: expenses, published_reports
 * groupByCategory(expenses) - ангилал бүрийн нийт дүн ба зарлагууд, ихээс нь
 */

import { useState } from 'react'
import Card from '../../components/UI/Card'
import PageHeader from '../../components/UI/PageHeader'
import ProgressBar from '../../components/UI/ProgressBar'
import StatCard from '../../components/UI/StatCard'
import useApi from '../../hooks/useApi'
import { expenseNames, million, money, monthDay, monthLabel } from '../../utils/format'
import './styles/Transparency.css'

function groupByCategory(expenses) {
  const groups = {}
  expenses.forEach((x) => {
    groups[x.category] ??= { category: x.category, amount: 0, items: [] }
    groups[x.category].amount += x.amount
    groups[x.category].items.push(x)
  })
  return Object.values(groups).sort((a, b) => b.amount - a.amount)
}

export default function Transparency() {
  const [period, setPeriod] = useState(null)
  const { data, loading, error } = useApi('/resident/transparency', { period }, { fallback: null, live: ['expenses', 'published_reports'] })

  if (!data?.published) {
    return (
      <div className="res-transparency">
        <PageHeader sub="СӨХ-ийн орлого, зарлага" title="Шилэн данс" />
        <Card>
          <span className="dim">{error || (loading ? 'Ачаалж байна…' : 'СӨХ-ийн дарга одоогоор тайлан нийтлээгүй байна')}</span>
        </Card>
      </div>
    )
  }

  const { months, published, summary, entrances, expenses, reserve } = data
  const spent = expenses.reduce((sum, x) => sum + x.amount, 0)
  const balance = summary.collected - spent
  const percent = summary.billed ? Math.round((summary.collected / summary.billed) * 100) : 0
  const groups = groupByCategory(expenses)

  return (
    <div className="res-transparency">
      <PageHeader
        sub={`${published.published_by_name ?? 'СӨХ-ийн дарга'} ${monthDay(published.published_at)}-нд нийтэлсэн`}
        title="Шилэн данс"
      >
        <label className="transparency-month">
          <span>Сар</span>
          <select value={published.period} onChange={(e) => setPeriod(e.target.value)}>
            {months.map((m) => <option key={m.period} value={m.period}>{monthLabel(m.period)}</option>)}
          </select>
        </label>
      </PageHeader>

      <div className="transparency-stats">
        <StatCard label="Цугласан" value={`${million(summary.collected)} сая₮`} note={`Нэхэмжилсний ${percent}%`} />
        <StatCard label="Зарлага" value={`${million(spent)} сая₮`} note={`${expenses.length} зарлага`} />
        <StatCard
          label="Сарын үлдэгдэл"
          value={`${balance < 0 ? '−' : '+'}${million(Math.abs(balance))} сая₮`}
          note={balance < 0 ? 'Нөөц сангаас зарцуулсан' : 'Нөөц санд нэмэгдсэн'}
          tone={balance < 0 ? 'bad' : undefined}
        />
        <StatCard label="Нөөц сан" value={`${million(reserve)} сая₮`} note="Өнөөдрийн байдлаар" tone="dark" />
      </div>

      <div className="transparency-columns">
        <Card title="Зарлага хаашаа зарцуулагдсан" sub={`Нийт ${money(spent)}`} className="transparency-expenses">
          {groups.length === 0 && <span className="dim">Энэ сард зарлага бүртгэгдээгүй</span>}
          {groups.map((g) => (
            <div key={g.category} className="transparency-group">
              <div className="transparency-group-head">
                <span>{expenseNames[g.category] ?? g.category}</span>
                <ProgressBar value={(g.amount / groups[0].amount) * 100} size={12} />
                <b>{money(g.amount)}</b>
              </div>
              {g.items.map((x) => (
                <div key={x.id} className="transparency-item">
                  <span className="dim">{monthDay(x.spent_at)}</span>
                  <span>{x.title}</span>
                  <span>{money(x.amount)}</span>
                </div>
              ))}
            </div>
          ))}
        </Card>

        <Card title="Төлөлт" sub={`${summary.units} айлаас ${summary.paid_units} нь бүрэн төлсөн`} className="transparency-entrances">
          {entrances.map((e) => {
            const value = e.units ? Math.round((e.paid_units / e.units) * 100) : 0
            return (
              <div key={e.entrance} className="transparency-entrance">
                <div className="transparency-entrance-head">
                  <span>{e.entrance}-р орц</span>
                  <b>{value}%</b>
                </div>
                <ProgressBar value={value} color="var(--yellow)" size={12} />
              </div>
            )
          })}
        </Card>
      </div>
    </div>
  )
}
