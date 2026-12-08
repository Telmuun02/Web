/**
 * Realtime симулятор — /dev/simulator (дизайны DevSimulator)
 * Хуурамч event жинхэнэ model-уудаар DB-д бичигдэж (trigger → change_log → WebSocket) бүх клиентэд шууд хүрнэ.
 * Хувилбар (жин) ба хурдаар секунд тутам event илгээнэ, эсвэл гараар нэгийг. Тоонуудыг event бүрийн дараа дахин татна.
 * API (vite proxy → SIM_TARGET, X-Sim-Key-тэй): POST /api/sim/emit { type }, GET /api/sim/state, DELETE /api/sim
 *
 * send(type, source) - нэг event илгээж, лог ба тоог шинэчилнэ
 * tick() - running үед секунд тутам: хурдаас хамаарч n event, хувилбарын жингээр
 */
import { useEffect, useRef, useState } from 'react'
import { call, clock } from './api'
import Header from './Header'

const types = {
  'payment.received': { label: 'Төлбөр орлоо', icon: '₮', tone: 'green' },
  'request.created': { label: 'Шинэ хүсэлт', icon: '🔧', tone: 'yellow' },
  'request.closed': { label: 'Хүсэлт хаагдлаа', icon: '✓', tone: 'gray' },
  'camera.motion': { label: 'Камерт хөдөлгөөн', icon: '●', tone: 'red' },
  'chat.message': { label: 'Чат мессеж', icon: '💬', tone: 'purple' },
  'poll.voted': { label: 'Санал өгсөн', icon: '☑', tone: 'blue' },
  'alert.raised': { label: 'Анхааруулга', icon: '⚠', tone: 'red' },
}

const scenarios = [
  { key: 'normal', label: 'Ердийн өдөр', hint: 'Бүх төрлийн event холилдоно', weights: { 'payment.received': 3, 'request.created': 2, 'request.closed': 2, 'camera.motion': 2, 'chat.message': 3, 'poll.voted': 1, 'alert.raised': 1 } },
  { key: 'payday', label: 'Төлбөрийн өдөр (25-ны)', hint: 'Голдуу төлбөр орж ирнэ', weights: { 'payment.received': 9, 'chat.message': 1, 'request.created': 1 } },
  { key: 'water', label: 'Ус тасарсан', hint: 'Хүсэлт ба чат огцом өснө', weights: { 'request.created': 6, 'chat.message': 6, 'camera.motion': 1, 'alert.raised': 2 } },
  { key: 'meeting', label: 'Хурлын өдөр', hint: 'Санал хураалт ба хурлын чат', weights: { 'poll.voted': 8, 'chat.message': 3 } },
]

const speeds = [1, 5, 20]

function weighted(weights) {
  const list = Object.entries(weights)
  let r = Math.random() * list.reduce((a, [, w]) => a + w, 0)
  for (const [type, w] of list) if ((r -= w) <= 0) return type
  return list[0][0]
}

export default function Simulator() {
  const [running, setRunning] = useState(false)
  const [scenario, setScenario] = useState('normal')
  const [speed, setSpeed] = useState(1)
  const [log, setLog] = useState([])
  const [total, setTotal] = useState(0)
  const [last, setLast] = useState(null)
  const [state, setState] = useState(null)
  const [error, setError] = useState('')
  const [latency, setLatency] = useState(null)
  const busy = useRef(false)
  const tickRef = useRef(null)

  async function refresh() {
    const s = await call('GET', '/state')
    if (s.error) setError(s.error)
    else { setState(s); setError('') }
  }

  async function send(type, source) {
    const started = performance.now()
    const r = await call('POST', '/emit', { type })
    const ms = Math.round(performance.now() - started)
    setLatency(ms)
    const entry = { id: crypto.randomUUID(), time: clock(new Date()), type, ms, text: r.error || r.text, skipped: !!r.error }
    setLog((l) => [entry, ...l].slice(0, 14))
    if (!r.error) {
      setTotal((t) => t + 1)
      setLast({ type, at: new Date().toISOString(), source, data: r.data })
    }
  }

  async function tick() {
    if (busy.current) return
    busy.current = true
    const n = speed === 1 ? (Math.random() < 0.5 ? 1 : 0) : speed === 5 ? 1 + Math.floor(Math.random() * 2) : 3 + Math.floor(Math.random() * 3)
    const weights = scenarios.find((s) => s.key === scenario).weights
    for (let i = 0; i < n; i++) await send(weighted(weights), 'sim')
    if (n) await refresh()
    busy.current = false
  }

  async function fire(type) {
    await send(type, 'manual')
    await refresh()
  }

  async function reset() {
    setRunning(false)
    if (!window.confirm('Симуляторын үүсгэсэн бүх төлбөр, хүсэлт, чат, саналыг устгах уу?')) return
    const r = await call('DELETE', '')
    setLog([])
    setTotal(0)
    setLast(null)
    if (r.error) setError(r.error)
    await refresh()
  }

  useEffect(() => {
    call('GET', '/state').then((s) => (s.error ? setError(s.error) : setState(s)))
  }, [])

  useEffect(() => {
    tickRef.current = tick
  })

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => tickRef.current(), 1000)
    return () => clearInterval(id)
  }, [running])

  const bars = state && [
    { label: 'Төлсөн айл (энэ сар)', value: `${state.paid} / ${state.invoices}`, pct: state.paid / (state.invoices || 1), tone: 'green' },
    { label: 'Нээлттэй хүсэлт', value: state.open, pct: Math.min(1, state.open / 20), tone: 'yellow' },
    { label: 'Санал өгсөн (идэвхтэй)', value: `${state.votes} / ${state.units}`, pct: state.votes / (state.units || 1), tone: 'blue' },
    { label: 'Өнөөдрийн чат', value: state.chatToday, pct: Math.min(1, state.chatToday / 30), tone: 'purple' },
    { label: 'Идэвхтэй анхааруулга', value: state.alerts, pct: Math.min(1, state.alerts / 10), tone: 'red' },
    { label: 'Симуляторын мөр (DB-д)', value: state.simRows, pct: Math.min(1, state.simRows / 100), tone: 'red' },
  ]

  return (
    <div className="sim">
      <Header>
        <span className={error ? 'sim-conn bad' : 'sim-conn'}>
          <span className="sim-dot" />
          {error ? `Холбогдсонгүй: ${error}` : `Холбогдсон${latency !== null ? ` · ${latency} мс` : ''}`}
        </span>
        <span className="sim-target">→ {__SIM_TARGET__ || 'SIM_TARGET тохируулаагүй'}</span>
      </Header>

      <main className="sim-main">
        <div className="sim-head">
          <div>
            <span className="sim-muted">Хуурамч event жинхэнэтэй ижил замаар явж, бүх клиентэд шууд хүрнэ</span>
            <h1>Realtime симулятор</h1>
          </div>
          <div className="sim-actions">
            <span className="sim-muted">Нийт илгээсэн: <b>{total}</b></span>
            <button className="sim-btn" onClick={reset}>Өгөгдөл анхны байдалд</button>
            <button className={running ? 'sim-btn stop' : 'sim-btn run'} onClick={() => setRunning(!running)}>
              {running ? '■ Зогсоох' : '▶ Симуляци эхлүүлэх'}
            </button>
          </div>
        </div>

        <section className="sim-pipe" aria-label="Event-ийн зам">
          <div className="sim-pipe-head">
            <b>Event-ийн зам</b>
            <span key={total} className="sim-flash-text">{last ? `${last.type} → DB → бүх клиент` : 'Event хүлээж байна…'}</span>
          </div>
          <div className="sim-pipe-row">
            {[
              ['Симулятор', last ? `${last.source} · ${last.type}` : 'бэлэн', 'yellow'],
              ['POST /api/sim/emit', 'X-Sim-Key шалгана'],
              ['D1 trigger', 'change_log'],
              ['WebSocket', 'админ веб · утас · оршин суугч', 'green'],
            ].map(([title, sub, tone], i) => (
              <div key={title} className="sim-pipe-step">
                {i > 0 && <span className="sim-link"><span key={total} className={last ? 'sim-packet' : ''} /></span>}
                <span className={`sim-node ${tone || ''}`}><b>{title}</b><small>{sub}</small></span>
              </div>
            ))}
          </div>
        </section>

        <div className="sim-grid">
          <div className="sim-col">
            <section className="sim-card">
              <h2>Хувилбар</h2>
              <div role="radiogroup" aria-label="Хувилбар" className="sim-list">
                {scenarios.map((s) => (
                  <button key={s.key} role="radio" aria-checked={scenario === s.key} className={scenario === s.key ? 'sim-option on' : 'sim-option'} onClick={() => setScenario(s.key)}>
                    <b>{s.label}</b><small>{s.hint}</small>
                  </button>
                ))}
              </div>
              <b className="sim-label">Хурд</b>
              <div role="radiogroup" aria-label="Хурд" className="sim-seg">
                {speeds.map((v) => (
                  <button key={v} role="radio" aria-checked={speed === v} className={speed === v ? 'on' : ''} onClick={() => setSpeed(v)}>×{v}</button>
                ))}
              </div>
            </section>

            <section className="sim-card">
              <h2>Гараар нэг event илгээх</h2>
              <div className="sim-manual">
                {Object.entries(types).map(([type, t]) => (
                  <button key={type} className="sim-fire" onClick={() => fire(type)}>
                    <span className={`sim-icon ${t.tone}`} aria-hidden="true">{t.icon}</span>
                    <span><b>{t.label}</b><small>{type}</small></span>
                  </button>
                ))}
              </div>
            </section>
          </div>

          <section className="sim-card sim-log">
            <div className="sim-card-head"><h2>Event урсгал</h2><small className="sim-muted">Сүүлийн 14</small></div>
            {log.length === 0 && <div className="sim-empty">«Симуляци эхлүүлэх» эсвэл гараар event илгээнэ үү.</div>}
            {log.map((l, i) => (
              <div key={l.id} className={`sim-row ${i === 0 ? 'fresh' : ''} ${l.skipped ? 'skipped' : ''}`}>
                <span className="sim-muted">{l.time}</span>
                <span className={`sim-type ${types[l.type].tone}`}>{l.type}</span>
                <span className="sim-text">{l.text}</span>
                <span className="sim-muted">{l.ms} мс</span>
              </div>
            ))}
          </section>

          <div className="sim-col">
            <section className="sim-card">
              <h2>Клиент дээр яг одоо</h2>
              <small className="sim-muted">DB-ээс event бүрийн дараа дахин уншсан утгууд</small>
              {!bars && <div className="sim-empty">Уншиж байна…</div>}
              {bars && bars.map((b) => (
                <div key={b.label} className="sim-bar">
                  <span><span>{b.label}</span><b>{b.value}</b></span>
                  <span className="sim-track"><span className={b.tone} style={{ width: `${Math.round(b.pct * 100)}%` }} /></span>
                </div>
              ))}
            </section>

            <section className="sim-card sim-payload">
              <h2>Сүүлийн payload</h2>
              <pre>{last ? JSON.stringify(last, null, 2) : '// event илгээгдээгүй байна'}</pre>
            </section>
          </div>
        </div>
      </main>
    </div>
  )
}
