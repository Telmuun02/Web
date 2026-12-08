/**
 * Камерын симулятор — /camera-sim
 * Оршин суугчид R2-ийн clips/*.mp4-ийг EPOCH-оор ижил агшнаас "шууд" мэт үздэг (backend lib/cameras.js).
 * Энд ижил файлыг (simulator/clips/, vite publicDir) ижил агшинд тоглуулж, бичлэг доторх бэлдсэн үзэгдэлд хүрэхэд
 * POST /api/sim/emit { type: 'camera.motion', camera, label } — давталт бүрт нэг удаа (Лог хуудсанд харагдана).
 * Жинхэнэ системд энэ ажлыг камерын хөдөлгөөн илрүүлэгч хийнэ.
 *
 * mmss(s) - секундийг 'M:SS.s'
 */
import { useEffect, useRef, useState } from 'react'
import { call, clock } from './api'
import Header from './Header'
import './CameraSim.css'

const EPOCH = 1796659200
const cams = [
  { id: 'parking', name: 'Зогсоол', script: [[1.5, 'Машин зогсоолоор хөдөлж байна'], [10, 'Зогсоолын баруун талд хөдөлгөөн']] },
  { id: 'street', name: 'Орцны гадна', script: [[3, 'Олон хүн орцны гадна өнгөрч байна'], [18, 'Хүн орц руу дөхөж байна'], [30, 'Хүмүүсийн урсгал ихэслээ']] },
  { id: 'carpark', name: 'Зогсоол · зам', script: [[4, 'Зам дээр машины урсгал'], [12, 'Машин зогсоол руу эргэж байна']] },
  { id: 'parking_night', name: 'Зогсоол · шөнө', script: [[3, 'Хашааны дэргэд хөдөлгөөн']] },
]

function mmss(s) {
  return `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`
}

export default function CameraSim() {
  const [camId, setCamId] = useState(cams[0].id)
  const [auto, setAuto] = useState(true)
  const [pos, setPos] = useState({ t: 0, dur: 0, loop: 0 })
  const [sent, setSent] = useState({})
  const [error, setError] = useState('')
  const video = useRef(null)
  const fired = useRef(new Set())
  const cam = cams.find((c) => c.id === camId)

  useEffect(() => {
    const id = setInterval(() => {
      const v = video.current
      if (!v?.duration) return
      const elapsed = Date.now() / 1000 - EPOCH
      const want = elapsed % v.duration
      if (Math.abs(v.currentTime - want) > 1) v.currentTime = want
      setPos({ t: v.currentTime, dur: v.duration, loop: Math.floor(elapsed / v.duration) })
    }, 250)
    return () => clearInterval(id)
  }, [camId])

  const near = cam.script.findIndex(([at]) => pos.t >= at && pos.t < at + 1.5)

  useEffect(() => {
    if (!auto || near < 0) return
    const key = `${cam.id}-${pos.loop}-${near}`
    if (fired.current.has(key)) return
    fired.current.add(key)
    call('POST', '/emit', { type: 'camera.motion', camera: cam.name, label: cam.script[near][1] }).then((r) => {
      setError(r.error || '')
      if (!r.error) setSent((s) => ({ ...s, [`${cam.id}-${near}`]: { loop: pos.loop, at: clock() } }))
    })
  }, [auto, cam, near, pos.loop])

  return (
    <div className="sim">
      <Header><span className="sim-target">Оршин суугчийн «Камер» хуудастай ижил бичлэг, ижил агшин</span></Header>

      <main className="sim-main">
        <div className="sim-head">
          <div>
            <span className="sim-muted">Бичлэг дэх үзэгдэл → camera.motion (камерын хөдөлгөөн илрүүлэгчийн оронд)</span>
            <h1>Камерын симулятор</h1>
          </div>
          <button role="switch" aria-checked={auto} className={auto ? 'sim-btn stop dark' : 'sim-btn'} onClick={() => setAuto(!auto)}>
            {auto ? '● Үзэгдлийг автоматаар илгээж байна' : '○ Автомат илгээлт унтраастай'}
          </button>
        </div>

        <div className="sim-grid">
          <div className="sim-col cam-left">
            <section className="cam-player" aria-label="Тоглуулагч">
              <video key={cam.id} ref={video} src={`/${cam.id}.mp4`} muted autoPlay loop playsInline />
              <div className="cam-badges">
                <span className="cam-live"><span className="sim-dot" />ШУУД</span>
                <span className="cam-chip">{cam.name}</span>
              </div>
              <div className="cam-reveal">
                <span className="cam-meta"><span>clips/{cam.id}.mp4</span><span>{mmss(pos.t)} / {mmss(pos.dur)}</span><span>давталт #{pos.loop}</span></span>
                <div className="cam-progress">
                  <span style={{ width: `${pos.dur ? (pos.t / pos.dur) * 100 : 0}%` }} />
                  {pos.dur > 0 && cam.script.map(([at, label]) => <i key={at} title={label} style={{ left: `${(at / pos.dur) * 100}%` }} />)}
                </div>
              </div>
            </section>

            <div role="radiogroup" aria-label="Камер" className="cam-picker">
              {cams.map((c) => (
                <button key={c.id} role="radio" aria-checked={c.id === camId} className={c.id === camId ? 'sim-option on' : 'sim-option'} onClick={() => setCamId(c.id)}>
                  <b>{c.name}</b><small className="mono">{c.id}.mp4</small>
                </button>
              ))}
            </div>
          </div>

          <div className="sim-col">
            <section className="sim-card">
              <div className="sim-card-head"><h2>Бичлэг доторх үзэгдэл → event</h2><small className="sim-muted">Давталт бүрт дахин</small></div>
              {error && <p className="cam-error" role="alert">{error}</p>}
              {cam.script.map(([at, label], i) => {
                const done = sent[`${cam.id}-${i}`]
                const state = near === i && auto ? ['now', 'Яг одоо'] : done?.loop === pos.loop ? ['done', `Илгээсэн · ${done.at}`] : ['wait', 'Хүлээгдэж буй']
                return (
                  <div key={at} className="cam-script">
                    <b className="mono">{mmss(at)}</b>
                    <span>{label} <small className="sim-muted mono">→ camera.motion</small></span>
                    <span className={`cam-state ${state[0]}`}>{state[1]}</span>
                  </div>
                )
              })}
            </section>
          </div>
        </div>
      </main>
    </div>
  )
}
