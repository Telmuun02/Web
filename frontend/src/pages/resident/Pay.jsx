import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import LightbulbOutlined from '@mui/icons-material/LightbulbOutlined'
import StarRounded from '@mui/icons-material/StarRounded'
import Button from '../../components/UI/Button'
import PageHeader from '../../components/UI/PageHeader'
import Table from '../../components/UI/Table'
import Toast from '../../components/UI/Toast'
import api from '../../api/client'
import useApi from '../../hooks/useApi'
import { printReport } from '../../utils/export'
import { methodNames, money, monthDay, monthOf } from '../../utils/format'
import './styles/Pay.css'

const historyColumns = [
  { label: 'Сар' },
  { label: 'Төлсөн огноо' },
  { label: 'Хэлбэр' },
  { label: 'Дүн', align: 'right' },
  { label: 'Баримт', align: 'right' },
]

function printReceipt(payment, unit, user) {
  const paidAt = new Date(payment.paid_at)
  return printReport('СӨХ Hub — төлбөрийн баримт', 'Энэхүү баримт нь төлбөр хүлээн авсныг баталгаажуулна.', [{
    title: `Баримт P-${payment.id}`,
    columns: ['Төлөгч', user.name],
    rows: [
      ['Тоот', `${unit.code} тоот`],
      ['Сар', `${monthOf(payment.period)}-р сарын хураамж`],
      ['Төлсөн огноо', `${paidAt.toLocaleDateString('en-CA')} ${paidAt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`],
      ['Хэлбэр', methodNames[payment.method] ?? payment.method],
      ['Нийт', money(payment.amount)],
    ],
  }])
}

export default function Pay() {
  const { user } = useOutletContext()

  const { data: loaded, error } = useApi('/resident/pay', null, { fallback: null, cached: false })
  const [fresh, setFresh] = useState(null)
  const [state, setState] = useState({ sending: false, message: '' })
  const data = fresh ?? loaded

  if (error) return <div className="res-pay"><p role="alert">{error}</p></div>
  if (!data) return <div className="res-pay"><p>Ачааллаж байна…</p></div>

  const { unit, invoice, debt, entrance_light: light, history, bank } = data
  const left = invoice ? invoice.amount - invoice.paid : 0
  const paid = Boolean(invoice) && left <= 0
  const litPercent = light.units ? Math.round((light.paid / light.units) * 100) : 0
  const month = invoice ? monthOf(invoice.period) : new Date().getMonth() + 1

  async function payDemo() {
    setState({ sending: true, message: '' })
    try {
      setFresh(await api.post('/resident/pay'))
      setState({ sending: false, message: '' })
    } catch (err) {
      setState({ sending: false, message: err.message })
    }
  }

  return (
    <div className="res-pay">
      <PageHeader
        sub={invoice ? `${month}-р сар · ${unit.code} тоот · төлөх хугацаа ${monthDay(invoice.due_date)}` : `${unit.code} тоот`}
        title="Төлбөр төлөх"
      />

      <div className="pay-top">

        <section className="pay-breakdown" aria-labelledby="bd-title">
          <h2 id="bd-title">Задаргаа</h2>
          {invoice ? (
            <>
              {invoice.lines.map((l) => (
                <div key={l.name} className="pay-line">
                  <span>{l.name}</span>
                  <span className="pay-line-amount">{money(l.amount)}</span>
                </div>
              ))}
              {invoice.paid > 0 && (
                <div className="pay-line">
                  <span>Төлсөн</span>
                  <span className="pay-line-amount">−{money(invoice.paid)}</span>
                </div>
              )}
              {debt > 0 && (
                <div className="pay-line">
                  <span>Өмнөх саруудын өр (тусад нь)</span>
                  <span className="pay-line-amount">{money(debt)}</span>
                </div>
              )}
              <div className="pay-total">
                <span>Энэ сард төлөх</span>
                <span className="pay-total-amount">{money(Math.max(left, 0))}</span>
              </div>
            </>
          ) : (
            <p>Энэ сарын нэхэмжлэл хараахан гараагүй байна.</p>
          )}
          <div className="pay-note">
            <LightbulbOutlined sx={{ fontSize: 20 }} />
            <span>Төлмөгц орцны зураг дээр таны цонх гэрэлтэнэ. Одоогоор {light.units} айлын {light.paid} нь гэрэлтэй.</span>
          </div>
        </section>

        <section className="pay-qpay" aria-labelledby="pay-title">
          {paid ? (
            <div className="pay-done" role="status">
              <span className="pay-done-icon" aria-hidden="true">
                <LightbulbOutlined sx={{ fontSize: 48 }} />
              </span>
              <div className="pay-done-text">
                <h2 id="pay-title">Таны гэрэл асаалаа</h2>
                <span className="pay-done-thanks">
                  Баярлалаа, {user.name}. {month}-р сарын төлбөр {money(invoice.amount)} бүрэн төлөгдлөө.
                </span>
                <span className="pay-done-light">Орц {litPercent}% гэрэлтэй · {light.units} айлын {light.paid} нь төлсөн</span>
              </div>
              {data.starsAdded > 0 && (
                <div className="pay-stars">
                  <span className="pay-stars-fly" aria-hidden="true"><StarRounded /></span>
                  <strong>+{data.starsAdded} од авлаа!</strong>
                  <span>Одоо {data.stars} одтой — өрөөндөө тавилга аваарай</span>
                </div>
              )}
              <div className="pay-done-actions">
                {data.starsAdded > 0 && <Button as={Link} to="/room">Миний өрөө</Button>}
                <Button as={Link} to="/" variant="primary">Нүүр рүү буцах</Button>
              </div>
            </div>
          ) : invoice ? (
            <>
              <h2 id="pay-title">Дансаар шилжүүлэх</h2>

              {bank ? (
                <div className="pay-banks">
                  <dl className="pay-account">
                    {[
                      ['Банк', bank.name],
                      ['Данс', bank.account, true],
                      ['Хүлээн авагч', bank.receiver],
                      ['Гүйлгээний утга', bank.reference, true],
                      ['Дүн', money(left)],
                    ].map(([label, value, copy]) => (
                      <div key={label} className="pay-account-row">
                        <dt>{label}</dt>
                        <dd>
                          {value ?? '—'}
                          {copy && <button type="button" className="pay-copy" onClick={() => navigator.clipboard.writeText(value)}>Хуулах</button>}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ) : (
                <p>Данс тохируулаагүй байна. СӨХ-д хандана уу.</p>
              )}

              <Toast>{state.message}</Toast>

              <button type="button" className="pay-demo" onClick={payDemo} disabled={state.sending}>
                {state.sending ? 'Бүртгэж байна…' : `Төлсөн гэж дуурайх (демо) · ${money(left)}`}
              </button>
            </>
          ) : (
            <h2 id="pay-title">Төлөх нэхэмжлэл алга</h2>
          )}
        </section>
      </div>

      <section className="pay-history" aria-labelledby="hist-title">
        <h2 id="hist-title">Төлбөрийн түүх</h2>
        {history.length === 0 ? (
          <p>Төлбөрийн түүх алга</p>
        ) : (
          <Table columns={historyColumns} minWidth={480}>
            {history.map((h) => (
              <tr key={h.id}>
                <td className="bold">{monthOf(h.period)}-р сар</td>
                <td className="dim">{monthDay(h.paid_at)}</td>
                <td className="dim">{methodNames[h.method] ?? h.method}</td>
                <td className="num bold">{money(h.amount)}</td>
                <td className="num">
                  <button type="button" className="pay-receipt" onClick={() => printReceipt(h, unit, user).catch((err) => setState({ sending: false, message: err.message }))} aria-label={`${monthOf(h.period)}-р сарын баримт (PDF)`}>PDF</button>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </section>
    </div>
  )
}
