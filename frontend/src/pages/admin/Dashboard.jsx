import { useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import AddOutlined from '@mui/icons-material/AddOutlined'
import CheckCircleOutlined from '@mui/icons-material/CheckCircleOutlined'
import ElevatorOutlined from '@mui/icons-material/ElevatorOutlined'
import PauseRounded from '@mui/icons-material/PauseRounded'
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded'
import ThermostatOutlined from '@mui/icons-material/ThermostatOutlined'
import VideocamOffOutlined from '@mui/icons-material/VideocamOffOutlined'
import api from '../../api/client'
import LiveNumber from '../../components/UI/LiveNumber'
import useApi from '../../hooks/useApi'
import useNow from '../../hooks/useNow'
import { categoryNames, million, money } from '../../utils/format'
import { t, ts } from '../../i18n'
import './styles/Dashboard.css'

const LIVE_TABLES = ['payments', 'invoices', 'requests', 'admins', 'alerts']

const alertIcons = { lift: ElevatorOutlined, cam: VideocamOffOutlined, heat: ThermostatOutlined }

function timeAgo(date, now) {
  const sec = Math.max(0, Math.floor((now - new Date(date)) / 1000))
  if (sec < 5) return t('дөнгөж сая')
  if (sec < 60) return t('{0} сек өмнө', sec)
  if (sec < 3600) return t('{0} мин өмнө', Math.floor(sec / 60))
  if (sec < 86400) return t('{0} цагийн өмнө', Math.floor(sec / 3600))
  return t('{0} өдрийн өмнө', Math.floor(sec / 86400))
}

function waitTime(date, now) {
  const sec = Math.max(0, Math.floor((now - new Date(date)) / 1000))
  if (sec < 60) return t('{0} сек', sec)
  if (sec < 3600) return t('{0} мин', Math.floor(sec / 60))
  if (sec < 86400) return t('{0} цаг', Math.floor(sec / 3600))
  return t('{0} өдөр', Math.floor(sec / 86400))
}

export default function Dashboard() {
  const { user } = useOutletContext()
  const now = useNow()
  const [paused, setPaused] = useState(false)
  const [ackedCount, setAckedCount] = useState(0)
  const [actionError, setActionError] = useState('')

  const { data, error } = useApi('/admin/dashboard', null, {
    fallback: null,
    live: paused ? null : LIVE_TABLES,
  })

  if (error && !data) return <div className="dashboard"><p role="alert">{error}</p></div>
  if (!data) return <div className="dashboard"><p>{t('Ачааллаж байна…')}</p></div>

  const { monthIncome, month, openRequests, building, payments, requests, debtors, alerts } = data

  const paidPercent = month.units ? Math.round((month.paidUnits / month.units) * 100) : 0
  const totalUnits = building.reduce((sum, e) => sum + e.units.length, 0)
  const unpaidUnits = building.reduce((sum, e) => sum + e.units.filter((u) => !u.paid).length, 0)
  const unseen = requests.filter((r) => !r.seen).length

  const clock = new Date(now).toLocaleTimeString('en-GB')

  async function acknowledge(request) {
    setActionError('')
    try {
      await api.patch(`/admin/requests/${request.id}`, { assigned_to: user.id })
    } catch (err) {
      setActionError(err.message)
    }
  }

  async function resolveAlert(alert) {
    setActionError('')
    try {
      await api.patch(`/admin/alerts/${alert.id}`)
      setAckedCount((n) => n + 1)
    } catch (err) {
      setActionError(err.message)
    }
  }

  return (
    <div className="dashboard">
      <div className="dash-head">
        <div className="dash-head-text">
          <span className="dash-hello">{t('Сайн байна уу,')}{' '}<Link to="/admin/profile">{user.name}</Link></span>
          <h1>{t('Шууд самбар')}</h1>
          <span className={paused ? 'dash-live paused' : 'dash-live'}>
            <i aria-hidden="true" />
            <span data-no-flash>{paused ? t('Түр зогсоосон') : t('ШУУД · {0}', clock)}</span>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? t('Шинэчлэлтийг үргэлжлүүлэх') : t('Шинэчлэлтийг түр зогсоох')}
              title={paused ? t('Үргэлжлүүлэх') : t('Түр зогсоох')}
            >
              {paused ? <PlayArrowRounded sx={{ fontSize: 16 }} /> : <PauseRounded sx={{ fontSize: 16 }} />}
            </button>
          </span>
        </div>
        <Link to="/admin/announcements" className="dash-cta">
          <AddOutlined sx={{ fontSize: 18 }} />{' '}{t('Зарлал нийтлэх')}
        </Link>
      </div>

      <section className="dash-hero" aria-label={t('Энэ сарын төлөлт ба орлого')}>
        {[4, 18, 31, 63, 72, 93].map((left, i) => (
          <span key={left} className="dash-star" aria-hidden="true" style={{ left: `${left}%`, top: `${[14, 82, 10, 8, 88, 22][i]}%`, animationDelay: `${i * 0.4}s` }} />
        ))}

        <Link to="/admin/invoices" className="dash-hero-month">
          <span className="dash-hero-label">{t('Энэ сарын төлөлт')}</span>
          <span className="dash-hero-big"><LiveNumber value={paidPercent} /><small>%</small></span>
          <span className="dash-hero-bar"><span style={{ width: `${paidPercent}%` }} /></span>
          <span className="dash-hero-note">
            <strong><LiveNumber value={month.paidUnits} /></strong>{' '}{t('/ {0} айл төлбөрөө төлсөн · {1} / {2} сая₮', month.units, million(month.collected), million(month.billed))}
          </span>
        </Link>

        <div
          className="dash-building"
          role="img"
          aria-label={t('{0} орц, {1} айл: {2} нь төлсөн (шар), {3} нь төлөөгүй (бараан)', building.length, totalUnits, totalUnits - unpaidUnits, unpaidUnits)}
        >
          <div className="dash-entrances">
            {building.map((e) => (
              <div key={e.number} className="dash-entrance">
                <div className="dash-windows" style={{ gridTemplateColumns: `repeat(${e.perFloor}, minmax(0, 1fr))` }}>
                  {e.units.map((u) => (
                    <span key={u.code} className={u.paid ? 'lit' : ''} title={`${u.code} — ${u.paid ? t('төлсөн') : t('төлөөгүй')}`} />
                  ))}
                </div>
                <span>{t('{0}-р орц', e.number)}</span>
              </div>
            ))}
          </div>
          <span className="dash-building-note">{t('Шар цонх — энэ сарын төлбөрөө төлсөн айл')}</span>
        </div>

        <Link to="/admin/invoices" className="dash-hero-income">
          <span className="dash-hero-label">{t('Энэ сард орсон')}</span>
          <span className="dash-hero-money"><LiveNumber value={monthIncome.amount} format={money} /><small> / {money(month.billed)}</small></span>
          <span className="dash-hero-note">
            {t('{0} төлбөр', monthIncome.count)}{payments[0] && <span data-no-flash>{' '}{t('· сүүлийнх {0}', timeAgo(payments[0].paidAt, now))}</span>}
          </span>
        </Link>
      </section>

      {alerts.length > 0 ? (
        <section className="dash-alerts" aria-labelledby="alert-title">
          <h2 id="alert-title"><i aria-hidden="true" />{t('Анхааруулга · {0}', alerts.length)}</h2>
          <div className="dash-alert-grid">
            {alerts.map((a) => {
              const Icon = alertIcons[a.kind]
              return (
                <div key={a.id} className="dash-alert">
                  <span className={`dash-alert-icon ${a.kind}`}><Icon sx={{ fontSize: 22 }} /></span>
                  <span className="dash-alert-text">
                    <strong>{ts(a.title)}</strong>
                    <span data-no-flash>{a.note && `${ts(a.note)} · `}{timeAgo(a.created_at, now)}</span>
                  </span>
                  <button type="button" className="dash-btn-line" onClick={() => resolveAlert(a)}>
                    {t('Хүлээж авлаа')}
                  </button>
                </div>
              )
            })}
          </div>
        </section>
      ) : (
        <section className="dash-allok" aria-label={t('Байрны систем')}>
          <CheckCircleOutlined sx={{ fontSize: 20 }} />
          {t('Лифт, камер, дулаан — бүгд хэвийн ажиллаж байна')}
          {ackedCount > 0 && <span>{t('· {0} анхааруулгыг хүлээж авсан', ackedCount)}</span>}
        </section>
      )}

      {actionError && <p className="dash-error" role="alert">{actionError}</p>}

      <div className="dash-grid">

        <section className="dash-card dash-scroll" aria-labelledby="req-title">
          <div className="dash-card-head">
            <div>
              <h2 id="req-title">{t('Хүсэлт ·')}{' '}<span className={unseen ? 'bad' : 'good'}>{unseen ? t('{0} хариугүй', unseen) : t('бүгд хүлээж авсан')}</span></h2>
              <span className="dash-card-sub">{t('Хариугүй нь эхэндээ')}</span>
            </div>
            <Link to="/admin/requests">{t('Бүгд ({0}) →', openRequests)}</Link>
          </div>
          <div className="dash-reqs">
            {requests.map((r) => (
              <div key={r.id} className={r.seen ? 'dash-req seen' : 'dash-req'}>
                <span className="dash-req-meta">
                  <strong>{r.unit}</strong>{categoryNames[r.category] ?? r.category}
                  {!r.seen && now - new Date(r.createdAt) < 3600000 && <span className="dash-tag new">{t('Шинэ')}</span>}
                </span>
                <span className="dash-req-title">{r.title}</span>
                {r.seen ? (
                  <span className="dash-req-done"><CheckCircleOutlined sx={{ fontSize: 16 }} />{t('Хүлээж авсан{0}', r.who && ` · ${r.who}`)}</span>
                ) : (
                  <span className="dash-req-actions">
                    <span className="dash-req-wait" data-no-flash>{t('{0} хүлээж байна', waitTime(r.createdAt, now))}</span>
                    <button type="button" className="dash-btn-dark" onClick={() => acknowledge(r)}>{t('Хүлээж авах')}</button>
                  </span>
                )}
              </div>
            ))}
            {!requests.length && <p className="dash-empty">{t('Шийдээгүй хүсэлт алга')}</p>}
          </div>
        </section>

        <section className="dash-card dash-scroll" aria-labelledby="feed-title">
          <div className="dash-card-head">
            <h2 id="feed-title"><i className="dash-dot" aria-hidden="true" />{t('Сүүлийн төлбөр')}</h2>
            <Link to="/admin/invoices">{t('Бүгд →')}</Link>
          </div>
          <ul className="dash-feed" aria-live="polite">
            {payments.map((p) => (
              <li key={p.id}>
                <span className="dash-unit">{p.unit}</span>
                <span className="dash-feed-who">
                  <span>{ts(p.name)}</span>
                  <small data-no-flash>{ts(p.via)} · {timeAgo(p.paidAt, now)}</small>
                </span>
                <span className="dash-feed-amount">+{money(p.amount)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="dash-grid">

        <section className="dash-card" aria-labelledby="debt-title">
          <div className="dash-card-head">
            <h2 id="debt-title">{t('Өр ихтэй тоот')}</h2>
            <Link to="/admin/invoices?tab=debtors">{t('Бүгд →')}</Link>
          </div>
          {debtors.map((d) => (
            <div key={d.unit_id} className="dash-debtor">
              <span className="dash-unit">{d.code}</span>
              <span className="dash-debtor-who">
                <span>{ts(d.name) ?? t('Оршин суугчгүй')}</span>
                <span className={d.months >= 2 ? 'dash-tag bad' : 'dash-tag warn'}>{t('{0} сар хэтэрсэн', d.months)}</span>
              </span>
              <span className="dash-debtor-debt">{money(d.debt)}</span>
            </div>
          ))}
          {!debtors.length && <p className="dash-empty">{t('Өртэй тоот алга')}</p>}
        </section>
      </div>
    </div>
  )
}
