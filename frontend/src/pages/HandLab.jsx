/**
 * Гарын туршилт — /hand (нэвтэрсэн хэн ч, цэсэнд холбоосгүй — зөвхөн URL-аар)
 * Вебкамерын дүрсийг толин тусгал байдлаар харуулна. Дараагийн алхамд энд гар таних (MediaPipe) нэмж туршина.
 * Камер зөвхөн localhost эсвэл https дээр ажиллана.
 *
 * start() - камерын зөвшөөрөл асууж асаана
 * stop() - камерыг унтраана
 */

import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../components/UI/Button'
import './styles/HandLab.css'

export default function HandLab() {
  const video = useRef(null)
  const [stream, setStream] = useState(null)
  const [error, setError] = useState('')

  async function start() {
    setError('')
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } })
      video.current.srcObject = s
      setStream(s)
    } catch (err) {
      setError(err.name === 'NotAllowedError' ? 'Камерын зөвшөөрөл өгөөгүй байна' : err.message)
    }
  }

  function stop() {
    stream?.getTracks().forEach((t) => t.stop())
    setStream(null)
  }

  useEffect(() => () => stream?.getTracks().forEach((t) => t.stop()), [stream])

  return (
    <main className="hand-lab">
      <header>
        <h1>Гарын туршилт</h1>
        {stream ? <Button onClick={stop}>Камер унтраах</Button> : <Button variant="primary" onClick={start}>Камер асаах</Button>}
        <Link to="/">Буцах</Link>
      </header>
      {error && <p role="alert">{error}</p>}
      <div className="hand-stage">
        <video ref={video} autoPlay muted playsInline />
        {!stream && <span className="hand-empty">Камер асаагүй байна</span>}
      </div>
    </main>
  )
}
