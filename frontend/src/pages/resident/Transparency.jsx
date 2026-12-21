import { useState } from 'react'
import Card from '../../components/UI/Card'
import PageHeader from '../../components/UI/PageHeader'
import ProgressBar from '../../components/UI/ProgressBar'
import StatCard from '../../components/UI/StatCard'
import useApi from '../../hooks/useApi'
import { expenseNames, million, money, monthDay, monthLabel } from '../../utils/format'
import { t } from '../../i18n'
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
        <PageHeader sub={t('СӨХ-ийн орлого, зарлага')} title={t('Шилэн данс')} />
        <Card>
          <span className="dim">{error || (loading ? t('Ачаалж байна…') : t('СӨХ-ийн дарга одоогоор тайлан нийтлээгүй байна'))}</span>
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
        sub={t('{0} {1}-нд нийтэлсэн', published.published_by_name ?? t('СӨХ-ийн дарга'), monthDay(published.published_at))}
        title={t('Шилэн данс')}
      >
        <label className="transparency-month">
          <span>{t('Сар')}</span>
          <select value={published.period} onChange={(e) => setPeriod(e.target.value)}>
            {months.map((m) => <option key={m.period} value={m.period}>{monthLabel(m.period)}</option>)}
          </select>
        </label>
      </PageHeader>

      <div className="transparency-stats">
        <StatCard label={t('Цугласан')} value={t('{0} сая₮', million(summary.collected))} note={t('Нэхэмжилсний {0}%', percent)} />
        <StatCard label={t('Зарлага')} value={t('{0} сая₮', million(spent))} note={t('{0} зарлага', expenses.length)} />
        <StatCard
          label={t('Сарын үлдэгдэл')}
          value={t('{0}{1} сая₮', balance < 0 ? '−' : '+', million(Math.abs(balance)))}
          note={balance < 0 ? t('Нөөц сангаас зарцуулсан') : t('Нөөц санд нэмэгдсэн')}
          tone={balance < 0 ? 'bad' : undefined}
        />
        <StatCard label={t('Нөөц сан')} value={t('{0} сая₮', million(reserve))} note={t('Өнөөдрийн байдлаар')} />
      </div>

      <div className="transparency-columns">
        <Card title={t('Зарлага хаашаа зарцуулагдсан')} sub={t('Нийт {0}', money(spent))} className="transparency-expenses">
          {groups.length === 0 && <span className="dim">{t('Энэ сард зарлага бүртгэгдээгүй')}</span>}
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

        <Card title={t('Төлөлт')} sub={t('{0} айлаас {1} нь бүрэн төлсөн', summary.units, summary.paid_units)} className="transparency-entrances">
          {entrances.map((e) => {
            const value = e.units ? Math.round((e.paid_units / e.units) * 100) : 0
            return (
              <div key={e.entrance} className="transparency-entrance">
                <div className="transparency-entrance-head">
                  <span>{t('{0}-р орц', e.entrance)}</span>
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
