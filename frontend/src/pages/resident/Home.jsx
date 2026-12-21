import { Link, useOutletContext } from 'react-router-dom'
import CheckCircleRounded from '@mui/icons-material/CheckCircleRounded'
import LightbulbOutlined from '@mui/icons-material/LightbulbOutlined'
import StarRounded from '@mui/icons-material/StarRounded'
import useApi from '../../hooks/useApi'
import { daysUntil, dueText, money, monthOf, relativeDay, requestNote } from '../../utils/format'
import { t, ts } from '../../i18n'
import './styles/Home.css'

const weekdays = [t('Ням'), t('Даваа'), t('Мягмар'), t('Лхагва'), t('Пүрэв'), t('Баасан'), t('Бямба')]

const stars = [
  [24, 300], [60, 250], [130, 16], [210, 24], [340, 60], [365, 130], [660, 150], [720, 90],
  [300, 20], [362, 200], [645, 110], [640, 300], [675, 210], [350, 280], [700, 230], [20, 220],
]

const stages = ['new', 'assigned', 'progress', 'done']

export default function Home() {
  const { user } = useOutletContext()
  const { data, error } = useApi('/resident/home', null, { fallback: null })

  if (error) return <div className="res-home"><p role="alert">{error}</p></div>
  if (!data) return <div className="res-home"><p>{t('Ачааллаж байна…')}</p></div>

  const { unit, entrance, bill, news, request, meeting } = data
  const meetingAt = meeting ? new Date(meeting.starts_at) : null

  const windows = entrance.units
  const units = windows.length
  const paidCount = windows.filter((w) => w.paid).length
  const myDark = !windows.find((w) => w.id === unit.id)?.paid

  const perFloor = Math.max(1, ...Object.values(Object.groupBy(windows, (w) => w.floor ?? 0)).map((f) => f.length))
  const entranceName = t('{0}-р орц', unit.entrance)

  const latest = request.latest
  const otherDone = request.done_count - (latest?.stage === 'done' ? 1 : 0)
  const left = bill ? bill.amount - bill.paid : 0
  const dueDays = bill ? daysUntil(bill.due_date) : 0

  return (
    <div className="res-home">
      <div className="home-top">

        <section className="home-hero" aria-label={t('Таны орц')}>
          {stars.map(([x, y], i) => (
            <span
              key={i}
              className="home-star"
              aria-hidden="true"
              style={{ left: x, top: y, animationDelay: `${((i * 0.41) % 3).toFixed(2)}s` }}
            />
          ))}
          <span className="home-moon" aria-hidden="true" />
          <span className="home-sun" aria-hidden="true" />

          <div className="home-greet">
            <h1>{t('Сайн байна уу')},<br />{ts(user.name)}</h1>
            <span className="home-greet-text">
              {t('{0}ны {1} айлын {2} нь төлбөрөө төлж гэрлээ асаасан.{3}', entranceName, units, paidCount, myDark ? ` ${t('Таны цонх л харанхуй байна.')}` : ` ${t('Таны цонх ч гэрэлтэй байна!')}`)}
            </span>
            <Link to="/room" className="home-stars">
              <StarRounded aria-hidden="true" />{' '}{t('{0} од · Миний өрөө', unit.stars)}
            </Link>
            {left > 0 && (
              <Link to="/pay" className="home-greet-pay">
                <LightbulbOutlined sx={{ fontSize: 20 }} />{' '}{t('Төлбөр төлөх · {0}', money(left))}
              </Link>
            )}
          </div>

          <Link
            to="/room"
            className="home-building"
            aria-label={t('{0}ны зураг: {1} айлын {2} нь төлбөрөө төлж гэрэлтэй, таны цонх {3}. Миний өрөө рүү орох', entranceName, units, paidCount, myDark ? t('харанхуй') : t('гэрэлтэй'))}
          >
            <div className="home-roof" />
            <div className="home-windows" style={{ gridTemplateColumns: `repeat(${perFloor}, minmax(0, 1fr))` }}>
              {windows.map((w) => (
                <span key={w.id} className={`home-window${w.paid ? ' lit' : ''}${w.id === unit.id ? ' mine' : ''}`}>
                  {w.id === unit.id && <span className="home-window-tag">{t('Таны цонх')}</span>}
                </span>
              ))}
            </div>
          </Link>
          <div className="home-ground" aria-hidden="true" />
        </section>

        <section className="home-bill" aria-labelledby="bill-title">
          {bill ? (
            <>
              <div className="home-bill-head">
                <h2 id="bill-title">{t('{0}-р сарын төлбөр', monthOf(bill.period))}</h2>
                {(left > 0 || dueDays >= 0) && <span className={dueDays < 0 ? 'home-due late' : 'home-due'}>{dueText(dueDays)}</span>}
              </div>
              <span className="home-amount">{money(left > 0 ? left : bill.amount)}</span>
            </>
          ) : (
            <h2 id="bill-title">{t('Энэ сарын нэхэмжлэл хараахан гараагүй байна')}</h2>
          )}
          {bill && left <= 0 ? (
            <p className="home-thanks">
              <strong>{t('Баярлалаа!')}</strong>
              {t('Төлбөрөө төлж, орцоо гэрэлтүүлсэн танд талархъя.')}
            </p>
          ) : (
            <div className="home-spacer" />
          )}
          {left > 0 && (
            <Link to="/pay" className="home-pay">
              <LightbulbOutlined sx={{ fontSize: 22 }} />{' '}{t('Төлбөр төлж гэрлээ асаах')}
            </Link>
          )}
          {bill && left <= 0 && (
            <span className="home-paid">
              <CheckCircleRounded sx={{ fontSize: 22 }} />{' '}{t('Бүрэн төлөгдсөн')}
            </span>
          )}
          <Link to="/pay" className="home-history">{t('Төлбөрийн түүх харах')}</Link>
        </section>
      </div>

      <div className="home-cards">

        <Link to="/meeting" className="home-meeting">
          {meeting ? (
            <>
              <span className="home-meeting-head">
                <span className="home-meeting-date">
                  <span className="home-meeting-month">{t('{0}-р сар', meetingAt.getMonth() + 1)}</span>
                  <span className="home-meeting-day">{meetingAt.getDate()}</span>
                </span>
                <span className="home-meeting-info">
                  <span className="home-meeting-when">
                    {meeting.location} · {weekdays[meetingAt.getDay()]} {meetingAt.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  <span className="home-meeting-title">{meeting.title}</span>
                </span>
              </span>
              {meeting.description && <span className="home-meeting-text">{meeting.description}</span>}
              <span className="home-meeting-go">{t('Хуралд бэлдэх →')}</span>
            </>
          ) : (
            <>
              <div className="home-card-head"><h2>{t('Хурал')}</h2></div>
              <span className="home-request home-meeting-text">{t('Удахгүй болох хурал алга')}</span>
            </>
          )}
        </Link>

        <section className="home-card" aria-labelledby="news-title">
          <div className="home-card-head">
            <h2 id="news-title">{t('Сүүлийн зарлал')}</h2>
            <Link to="/news" className="home-card-link">{t('Бүгд')}</Link>
          </div>
          {news.length === 0 && <span className="home-muted small">{t('Зарлал алга')}</span>}
          {news.map((n) => (
            <Link key={n.id} to="/news" className="home-news">
              <span className={n.important ? 'home-news-tag important' : 'home-news-tag'}>
                {n.important ? t('Чухал') : t('Мэдээлэл')} · {relativeDay(n.created_at)}
              </span>
              <span className="home-news-title">{n.title}</span>
            </Link>
          ))}
        </section>

        <section className="home-card" aria-labelledby="req-title">
          <div className="home-card-head">
            <h2 id="req-title">{t('Миний хүсэлт')}</h2>
            <Link to="/requests" className="home-card-link">{t('+ Шинэ')}</Link>
          </div>
          {latest ? (
            <div className="home-request">
              <span className="home-request-title">{latest.title}</span>

              <span className="home-steps" aria-hidden="true">
                {stages.map((s, i) => (
                  <span key={s} className={i <= stages.indexOf(latest.stage) ? 'home-step done' : 'home-step'} />
                ))}
              </span>
              <span className="home-muted small">{requestNote(latest)}</span>
            </div>
          ) : (
            <span className="home-muted small">{t('Та одоогоор хүсэлт илгээгээгүй байна')}</span>
          )}
          {otherDone > 0 && <span className="home-muted small">{t('Өөр {0} хүсэлт шийдэгдсэн', otherDone)}</span>}
        </section>
      </div>
    </div>
  )
}
