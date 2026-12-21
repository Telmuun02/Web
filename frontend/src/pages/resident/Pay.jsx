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
import { t, ts } from '../../i18n'
import './styles/Pay.css'

const historyColumns = [
  { label: t('Сар') },
  { label: t('Төлсөн огноо') },
  { label: t('Хэлбэр') },
  { label: t('Дүн'), align: 'right' },
  { label: t('Баримт'), align: 'right' },
]

function printReceipt(payment, unit, user) {
  const paidAt = new Date(payment.paid_at)
  return printReport(t('SUKH Hub — төлбөрийн баримт'), t('Энэхүү баримт нь төлбөр хүлээн авсныг баталгаажуулна.'), [{
    title: t('Баримт P-{0}', payment.id),
    columns: [t('Төлөгч'), ts(user.name)],
    rows: [
      [t('Тоот'), t('{0} тоот', unit.code)],
      [t('Сар'), t('{0}-р сарын хураамж', monthOf(payment.period))],
      [t('Төлсөн огноо'), `${paidAt.toLocaleDateString('en-CA')} ${paidAt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`],
      [t('Хэлбэр'), methodNames[payment.method] ?? payment.method],
      [t('Нийт'), money(payment.amount)],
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
  if (!data) return <div className="res-pay"><p>{t('Ачааллаж байна…')}</p></div>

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
        sub={invoice ? t('{0}-р сар · {1} тоот · төлөх хугацаа {2}', month, unit.code, monthDay(invoice.due_date)) : t('{0} тоот', unit.code)}
        title={t('Төлбөр төлөх')}
      />

      <div className="pay-top">

        <section className="pay-breakdown" aria-labelledby="bd-title">
          <h2 id="bd-title">{t('Задаргаа')}</h2>
          {invoice ? (
            <>
              {invoice.lines.map((l) => (
                <div key={l.name} className="pay-line">
                  <span>{ts(l.name)}</span>
                  <span className="pay-line-amount">{money(l.amount)}</span>
                </div>
              ))}
              {invoice.paid > 0 && (
                <div className="pay-line">
                  <span>{t('Төлсөн')}</span>
                  <span className="pay-line-amount">−{money(invoice.paid)}</span>
                </div>
              )}
              {debt > 0 && (
                <div className="pay-line">
                  <span>{t('Өмнөх саруудын өр (тусад нь)')}</span>
                  <span className="pay-line-amount">{money(debt)}</span>
                </div>
              )}
              <div className="pay-total">
                <span>{t('Энэ сард төлөх')}</span>
                <span className="pay-total-amount">{money(Math.max(left, 0))}</span>
              </div>
            </>
          ) : (
            <p>{t('Энэ сарын нэхэмжлэл хараахан гараагүй байна.')}</p>
          )}
          <div className="pay-note">
            <LightbulbOutlined sx={{ fontSize: 20 }} />
            <span>{t('Төлмөгц орцны зураг дээр таны цонх гэрэлтэнэ. Одоогоор {0} айлын {1} нь гэрэлтэй.', light.units, light.paid)}</span>
          </div>
        </section>

        <section className="pay-qpay" aria-labelledby="pay-title">
          {paid ? (
            <div className="pay-done" role="status">
              <span className="pay-done-icon" aria-hidden="true">
                <LightbulbOutlined sx={{ fontSize: 48 }} />
              </span>
              <div className="pay-done-text">
                <h2 id="pay-title">{t('Таны гэрэл асаалаа')}</h2>
                <span className="pay-done-thanks">
                  {t('Баярлалаа, {0}. {1}-р сарын төлбөр {2} бүрэн төлөгдлөө.', ts(user.name), month, money(invoice.amount))}
                </span>
                <span className="pay-done-light">{t('Орц {0}% гэрэлтэй · {1} айлын {2} нь төлсөн', litPercent, light.units, light.paid)}</span>
              </div>
              {data.starsAdded > 0 && (
                <div className="pay-stars">
                  <span className="pay-stars-fly" aria-hidden="true"><StarRounded /></span>
                  <strong>{t('+{0} од авлаа!', data.starsAdded)}</strong>
                  <span>{t('Одоо {0} одтой — өрөөндөө тавилга аваарай', data.stars)}</span>
                </div>
              )}
              <div className="pay-done-actions">
                {data.starsAdded > 0 && <Button as={Link} to="/room">{t('Миний өрөө')}</Button>}
                <Button as={Link} to="/" variant="primary">{t('Нүүр рүү буцах')}</Button>
              </div>
            </div>
          ) : invoice ? (
            <>
              <h2 id="pay-title">{t('Дансаар шилжүүлэх')}</h2>

              {bank ? (
                <div className="pay-banks">
                  <dl className="pay-account">
                    {[
                      [t('Банк'), bank.name],
                      [t('Данс'), bank.account, true],
                      [t('Хүлээн авагч'), bank.receiver],
                      [t('Гүйлгээний утга'), bank.reference, true],
                      [t('Дүн'), money(left)],
                    ].map(([label, value, copy]) => (
                      <div key={label} className="pay-account-row">
                        <dt>{label}</dt>
                        <dd>
                          {value ?? '—'}
                          {copy && <button type="button" className="pay-copy" onClick={() => navigator.clipboard.writeText(value)}>{t('Хуулах')}</button>}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ) : (
                <p>{t('Данс тохируулаагүй байна. СӨХ-д хандана уу.')}</p>
              )}

              <Toast>{state.message}</Toast>

              <button type="button" className="pay-demo" onClick={payDemo} disabled={state.sending}>
                {state.sending ? t('Бүртгэж байна…') : t('Төлсөн гэж дуурайх (демо) · {0}', money(left))}
              </button>
            </>
          ) : (
            <h2 id="pay-title">{t('Төлөх нэхэмжлэл алга')}</h2>
          )}
        </section>
      </div>

      <section className="pay-history" aria-labelledby="hist-title">
        <h2 id="hist-title">{t('Төлбөрийн түүх')}</h2>
        {history.length === 0 ? (
          <p>{t('Төлбөрийн түүх алга')}</p>
        ) : (
          <Table columns={historyColumns} minWidth={480}>
            {history.map((h) => (
              <tr key={h.id}>
                <td className="bold">{t('{0}-р сар', monthOf(h.period))}</td>
                <td className="dim">{monthDay(h.paid_at)}</td>
                <td className="dim">{methodNames[h.method] ?? h.method}</td>
                <td className="num bold">{money(h.amount)}</td>
                <td className="num">
                  <button type="button" className="pay-receipt" onClick={() => printReceipt(h, unit, user).catch((err) => setState({ sending: false, message: err.message }))} aria-label={t('{0}-р сарын баримт (PDF)', monthOf(h.period))}>PDF</button>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </section>
    </div>
  )
}
