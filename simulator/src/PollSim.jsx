/**
 * Санал хураалтын симулятор — /poll-sim (дизайны DevPollSim)
 * Админ үүсгэнэ → 3 "утас" (жинхэнэ оршин суугчид) дээр гарна → санал өгнө → дүн шинэчлэгдэнэ.
 * Бүгд жинхэнэ DB-д (polls, poll_options, poll_votes) бичигдэх тул админы вэб, оршин суугчийн апп дээр ч realtime-аар харагдана.
 * Энэ хуудсаар үүсгэсэн + одоо идэвхтэй жинхэнэ санал хураалтууд гарна. Жинхэнэ дээр зөвхөн санал нэмнэ (хаахгүй);
 * утас бүр өөрийн орцны / бүх байрны санал хураалтыг л харна. "Анхны байдалд" (/ хуудас) симуляторын бүх мөрийг устгана.
 * "Зөвхөн симуляторынх" асаалттай бол автомат санал жинхэнэ санал хураалтад орохгүй.
 * "Бусад айл автоматаар" асаалттай бол 2 сек тутам нээлттэй санал хураалтад санал өгөөгүй санамсаргүй айл санал өгнө.
 * API: GET /api/sim/polls, POST /api/sim/polls { title, options }, POST /api/sim/polls/:id/vote { userId?, optionId? },
 *      POST /api/sim/polls/:id/close
 *
 * load() - санал хураалт, утаснуудыг дахин татна
 * addLog(type, text) - event урсгалд нэмнэ
 * pickOption(poll) - (авто) эхний сонголт илүү магадлалтай санамсаргүй сонголт
 */
import { useEffect, useRef, useState } from 'react'
import { call, clock } from './api'
import Header from './Header'
import './PollSim.css'

const optionSets = {
  yn: { label: 'Тийм / Үгүй / Түдгэлзэх', options: ['Тийм', 'Үгүй', 'Түдгэлзэх'] },
  two: { label: 'Тийм / Үгүй', options: ['Тийм', 'Үгүй'] },
}
const barTones = ['navy', 'red', 'gray']
const logTones = { 'poll.created': 'yellow', 'poll.voted': 'blue', 'poll.closed': 'gray' }
const NEW_MS = 8000

function pickOption(poll) {
  const r = Math.random()
  const i = poll.options.length === 2 ? (r < 0.65 ? 0 : 1) : r < 0.6 ? 0 : r < 0.85 ? 1 : 2
  return poll.options[i]
}

function Bars({ poll, mine, small }) {
  const total = poll.options.reduce((a, o) => a + o.votes, 0)
  return poll.options.map((o, i) => {
    const pct = `${total ? Math.round((o.votes / total) * 100) : 0}%`
    return (
      <div key={o.id} className={small ? 'poll-bar small' : 'poll-bar'}>
        <span>
          <span className={mine === o.id ? 'mine' : ''}>{o.label}{mine === o.id && ' ✓'}</span>
          <span className="sim-muted">{small ? pct : `${o.votes} · ${pct}`}</span>
        </span>
        <span className="sim-track"><span className={barTones[i] || 'gray'} style={{ width: pct }} /></span>
      </div>
    )
  })
}

export default function PollSim() {
  const [data, setData] = useState(null)
  const [title, setTitle] = useState('')
  const [setKey, setSetKey] = useState('yn')
  const [auto, setAuto] = useState(true)
  const [onlySim, setOnlySim] = useState(true)
  const [error, setError] = useState('')
  const [log, setLog] = useState([])
  const [born, setBorn] = useState({})
  const [now, setNow] = useState(() => Date.now())
  const busy = useRef(false)

  async function load() {
    const r = await call('GET', '/polls')
    if (r.error) setError(r.error)
    else setData(r)
  }

  function addLog(type, text) {
    setLog((l) => [{ id: crypto.randomUUID(), time: clock(), type, text }, ...l].slice(0, 7))
  }

  async function create() {
    if (title.trim().length < 5) return setError('Асуултаа бичнэ үү (5-аас дээш тэмдэгт).')
    const r = await call('POST', '/polls', { title: title.trim(), options: optionSets[setKey].options })
    if (r.error) return setError(r.error)
    setError('')
    setTitle('')
    setBorn((b) => ({ ...b, [r.id]: Date.now() }))
    addLog('poll.created', `«${r.title}» · ${r.total_units} айлд илгээгдлээ`)
    load()
  }

  async function vote(poll, optionId, userId) {
    const r = await call('POST', `/polls/${poll.id}/vote`, { optionId, userId })
    if (r.error) return userId && setError(r.error)
    addLog('poll.voted', r.text)
    load()
  }

  async function close(poll) {
    const r = await call('POST', `/polls/${poll.id}/close`)
    if (r.error) return setError(r.error)
    const total = poll.options.reduce((a, o) => a + o.votes, 0)
    addLog('poll.closed', `«${poll.title}» хаагдлаа · ${total} санал`)
    load()
  }

  async function autoVote() {
    const open = data?.polls.filter((p) => p.open && (p.sim || !onlySim) && p.voted_units < p.total_units) || []
    if (busy.current || !open.length) return
    busy.current = true
    const poll = open[Math.floor(Math.random() * open.length)]
    await vote(poll, pickOption(poll).id)
    busy.current = false
  }

  const autoRef = useRef(autoVote)
  useEffect(() => {
    autoRef.current = autoVote
  })

  useEffect(() => {
    call('GET', '/polls').then((r) => (r.error ? setError(r.error) : setData(r)))
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (!auto) return
    const id = setInterval(() => autoRef.current(), 2000)
    return () => clearInterval(id)
  }, [auto])

  const fresh = (poll) => now - (born[poll.id] || 0) < NEW_MS
  const toast = Object.values(born).some((t) => now - t < 5000)

  return (
    <div className="sim">
      <Header><span className="sim-target">Жинхэнэ DB → админы вэб ба оршин суугчийн апп дээр ч шууд</span></Header>

      <main className="sim-main">
        <div className="sim-head">
          <div>
            <span className="sim-muted">Админ үүсгэнэ → утсан дээр шууд гарна → санал өгнө → админы дүн шууд шинэчлэгдэнэ</span>
            <h1>Санал хураалт · үүсгэхээс санал өгөх хүртэл</h1>
          </div>
          <div className="poll-switches">
          <button role="switch" aria-checked={auto} className={auto ? 'sim-btn stop dark' : 'sim-btn'} onClick={() => setAuto(!auto)}>
            {auto ? '● Бусад айлууд автоматаар санал өгч байна' : '○ Бусад айлын автомат санал унтраастай'}
          </button>
          <button role="switch" aria-checked={onlySim} className="sim-btn" onClick={() => setOnlySim(!onlySim)}>
            {onlySim ? '☑ Автомат санал: зөвхөн симуляторынх' : '☐ Автомат санал: жинхэнэд ч'}
          </button>
          </div>
        </div>

        <div className="sim-grid">
          <section className="sim-col" aria-labelledby="adm-title">
            <span id="adm-title" className="poll-kicker">АДМИН · ВЕБ</span>
            <div className="sim-card">
              <h2>Шинэ санал хураалт</h2>
              <label className="poll-field">Асуулт
                <input value={title} onChange={(e) => { setTitle(e.target.value); setError('') }} onKeyDown={(e) => e.key === 'Enter' && create()} placeholder="Жишээ: Орцны хаалгыг шинэчлэх үү?" />
              </label>
              <b className="sim-label">Хариултын хувилбар</b>
              <div role="radiogroup" aria-label="Хариултын хувилбар" className="poll-sets">
                {Object.entries(optionSets).map(([key, s]) => (
                  <button key={key} role="radio" aria-checked={setKey === key} className={setKey === key ? 'on' : ''} onClick={() => setSetKey(key)}>{s.label}</button>
                ))}
              </div>
              {error && <span className="poll-error" role="alert">{error}</span>}
              <button className="sim-btn dark-solid" onClick={create}>Үүсгэж, бүх айлд илгээх</button>
            </div>

            {!data && <div className="sim-empty">Уншиж байна…</div>}
            {data?.polls.map((p) => (
              <div key={p.id} className={fresh(p) ? 'sim-card poll-admin fresh' : 'sim-card poll-admin'}>
                <div className="poll-admin-head">
                  <span>
                    <span className="poll-tags">
                      <span className={p.open ? 'poll-tag green' : 'poll-tag gray'}>{p.open ? 'Идэвхтэй · шууд' : 'Хаагдсан'}</span>
                      {!p.sim && <span className="poll-tag blue">Жинхэнэ</span>}
                    </span>
                    <b>{p.title}</b>
                  </span>
                  {p.open && p.sim && <button className="sim-btn small" onClick={() => close(p)}>Хаах</button>}
                </div>
                <span className="sim-muted">Ирц <b>{p.voted_units} / {p.total_units}</b> · {p.turnout_percent}% ирц</span>
                <Bars poll={p} />
              </div>
            ))}
          </section>

          <section className="poll-right" aria-label="Оршин суугчдын утас">
            <span className="poll-kicker">ОРШИН СУУГЧ · ГАР УТАС</span>
            <div className="poll-phones">
              {data?.phones.map((ph) => (
                <div key={ph.id} className="poll-phone">
                  <div className="poll-screen">
                    <div className="poll-screen-head">
                      <small>{ph.code} тоот · {ph.name}</small>
                      <b>Санал хураалт</b>
                    </div>
                    {toast && <div className="poll-toast" role="status"><span aria-hidden="true">🔔</span>Шинэ санал хураалт ирлээ</div>}
                    <div className="poll-screen-body">
                      {data.polls.filter((p) => p.entrance_id == null || p.entrance_id === ph.entrance_id).length === 0 && <span className="sim-muted">Санал хураалт алга</span>}
                      {data.polls.filter((p) => p.entrance_id == null || p.entrance_id === ph.entrance_id).map((p) => {
                        const mine = ph.votes[p.id]
                        const voted = mine !== undefined
                        const isNew = fresh(p) && !voted
                        const tag = !p.open ? ['gray', 'Хаагдсан'] : voted ? ['green', 'Санал өгсөн'] : isNew ? ['yellow', 'ШИНЭ'] : ['yellow', 'Санал өгөөгүй']
                        return (
                          <div key={p.id} className={isNew ? 'poll-card new' : 'poll-card'}>
                            <span className={`poll-tag ${tag[0]}`}>{tag[1]}</span>
                            <b>{p.title}</b>
                            {p.open && !voted ? (
                              <div className="poll-choices">
                                {p.options.map((o) => <button key={o.id} onClick={() => vote(p, o.id, ph.id)}>{o.label}</button>)}
                              </div>
                            ) : (
                              <>
                                <Bars poll={p} mine={mine} small />
                                <small className="sim-muted">
                                  {voted && `Таны санал: ${p.options.find((o) => o.id === mine)?.label} · `}{p.voted_units} / {p.total_units} айл санал өгсөн
                                </small>
                              </>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="sim-card">
              <b>Event урсгал</b>
              {log.length === 0 && <span className="sim-muted">Санал хураалт үүсгэх эсвэл утсан дээр санал өгнө үү.</span>}
              {log.map((e, i) => (
                <div key={e.id} className={i === 0 ? 'poll-log fresh' : 'poll-log'}>
                  <span className="sim-muted">{e.time}</span>
                  <span className={`sim-type ${logTones[e.type]}`}>{e.type}</span>
                  <span className="sim-text">{e.text}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
