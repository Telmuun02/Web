import { useRef, useState } from 'react'
import FullscreenOutlined from '@mui/icons-material/FullscreenOutlined'
import Button from '../../components/UI/Button'
import PageHeader from '../../components/UI/PageHeader'
import useApi from '../../hooks/useApi'
import useNow from '../../hooks/useNow'
import './styles/Cameras.css'

function sync(video, epoch) {
  if (video.duration) video.currentTime = (Date.now() / 1000 - epoch) % video.duration
}

export default function Cameras() {
  const { data } = useApi('/resident/cameras', null, { fallback: { epoch: 0, cameras: [] } })
  const [selectedId, setSelectedId] = useState(null)
  const [failed, setFailed] = useState({})
  const now = useNow()
  const viewRef = useRef(null)

  const list = data.cameras
  const cam = list.find((c) => c.id === selectedId) || list[0]
  const src = (c) => `/api/resident/cameras/${c.id}/video`

  return (
    <div className="res-cameras">
      <PageHeader sub={`Нийтийн талбай · ${list.length} камер`} title="Камер" />

      {cam && (
        <div className="cm-columns">
          <section className="cm-main" aria-label="Сонгосон камер">
            <div key={cam.id} ref={viewRef} className="cm-view">
              {failed[cam.id] ? (
                <span className="cm-off">Дохио алга</span>
              ) : (
                <video
                  src={src(cam)}
                  aria-label={`${cam.name} камерын шууд дүрс`}
                  muted
                  autoPlay
                  loop
                  playsInline
                  onLoadedMetadata={(e) => sync(e.currentTarget, data.epoch)}
                  onError={() => setFailed((f) => ({ ...f, [cam.id]: true }))}
                />
              )}
              <span className="cm-live"><span className="cm-dot" />ШУУД</span>
              <span className="cm-clock">{new Date(now).toLocaleTimeString('en-GB')}</span>
              <span className="cm-name">{cam.name}</span>
            </div>

            <div className="cm-actions">
              <Button variant="dark" onClick={() => viewRef.current.requestFullscreen?.()}>
                <FullscreenOutlined sx={{ fontSize: 18 }} /> Бүтэн дэлгэцээр
              </Button>
            </div>
            <span className="cm-note">Зөвхөн нийтийн талбайн камер харагдана. Бичлэг 7 хоног хадгалагдаж, хэн үзсэн нь бүртгэгдэнэ.</span>
          </section>

          <section className="cm-list" aria-label="Камерын жагсаалт">
            {list.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={c.id === cam.id}
                className={c.id === cam.id ? 'cm-item on' : 'cm-item'}
                onClick={() => setSelectedId(c.id)}
              >
                <video src={`${src(c)}#t=2`} muted preload="metadata" aria-hidden="true" />
                <span className="cm-item-live"><span className="cm-dot small" />ШУУД</span>
                <span className="cm-item-name">{c.name}</span>
              </button>
            ))}
          </section>
        </div>
      )}
    </div>
  )
}
