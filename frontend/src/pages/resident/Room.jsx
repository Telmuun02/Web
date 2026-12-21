import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import StarRounded from '@mui/icons-material/StarRounded'
import ShoppingCartOutlined from '@mui/icons-material/ShoppingCartOutlined'
import RotateRightRounded from '@mui/icons-material/RotateRightRounded'
import SellOutlined from '@mui/icons-material/SellOutlined'
import PhotoLibraryOutlined from '@mui/icons-material/PhotoLibraryOutlined'
import DownloadRounded from '@mui/icons-material/DownloadRounded'
import api from '../../api/client'
import Button from '../../components/UI/Button'
import PageHeader from '../../components/UI/PageHeader'
import Segmented from '../../components/UI/Segmented'
import { SIZE, size, fits } from '../../components/Room/layout'
import { t, ts } from '../../i18n'
import './styles/Room.css'

const RoomScene = lazy(() => import('../../components/Room/RoomScene'))
const FurniturePreview = lazy(() => import('../../components/Room/FurniturePreview'))

function Swatches({ colors, value, onChange, label }) {
  return (
    <div className="room-swatches" role="radiogroup" aria-label={label}>
      {colors.map((c) => (
        <button
          key={c}
          type="button"
          role="radio"
          aria-checked={c === value}
          aria-label={c}
          className={c === value ? 'active' : ''}
          style={{ background: c }}
          onClick={() => onChange(c)}
        />
      ))}
    </div>
  )
}

export default function Room() {
  const [data, setData] = useState(null)
  const [shop, setShop] = useState(false)
  const [category, setCategory] = useState('')
  const [picked, setPicked] = useState({})
  const [placing, setPlacing] = useState(null)
  const [selling, setSelling] = useState(false)
  const [hover, setHover] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [album, setAlbum] = useState(null)
  const [showAlbum, setShowAlbum] = useState(false)
  const [year, setYear] = useState(null)
  const stage = useRef(null)

  useEffect(() => {
    api.get('/resident/room').then(setData).catch((err) => setError(err.message))
  }, [])

  const active = placing !== null

  useEffect(() => {
    if (!active) return
    const el = stage.current
    const wheel = (e) => {
      e.preventDefault()
      rotate(e.deltaY > 0 ? 1 : 3)
    }
    const key = (e) => e.key === 'Escape' && setPlacing(null)
    el.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('keydown', key)
    return () => {
      el.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', key)
    }
  }, [active])

  function rotate(step) {
    setPlacing((p) => p && { ...p, rotation: (p.rotation + step) % 4 })
  }

  function startBuy(f) {
    if (data.stars < f.price) {
      setError(t('Од хүрэлцэхгүй байна: {0} {1} од, танд {2} од байна', ts(f.name), f.price, data.stars))
      return
    }
    setError('')
    setSelling(false)
    setPlacing({ item: f.key, color: picked[f.key] ?? null, rotation: 0 })
  }

  function pick(id) {
    if (selling) return sell(id)
    const it = data.items.find((i) => i.id === id)
    setError('')
    setPlacing({ id: it.id, item: it.item, color: it.color, rotation: it.rotation })
  }

  const info = placing && data.catalog.find((c) => c.key === placing.item)
  let ghost = null
  if (placing && hover) {
    const { w, d } = size(info, placing.rotation)
    const x = Math.max(0, Math.min(SIZE - w, hover[0] - Math.floor((w - 1) / 2)))
    const z = Math.max(0, Math.min(SIZE - d, hover[1] - Math.floor((d - 1) / 2)))
    ghost = { ...placing, x, z, ok: fits({ ...placing, x, z }, data.items, data.catalog) }
  } else if (placing) {
    ghost = placing
  }

  async function place(x, z) {
    if (!hover || hover[0] !== x || hover[1] !== z) {
      setHover([x, z])
      return
    }
    if (!ghost?.ok) {
      setError(t('Тэнд багтахгүй байна'))
      return
    }
    setBusy(true)
    setError('')
    const body = { x: ghost.x, z: ghost.z, rotation: ghost.rotation, color: ghost.color }
    try {
      if (placing.id) {
        const { item } = await api.patch(`/resident/room/items/${placing.id}`, body)
        setData((d) => ({ ...d, items: d.items.map((it) => (it.id === item.id ? item : it)) }))
      } else {
        const res = await api.post('/resident/room/items', { ...body, item: placing.item })
        setData((d) => ({ ...d, stars: res.stars, items: [...d.items, res.item] }))
      }
      setPlacing(null)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function toggleAlbum() {
    setPlacing(null)
    setSelling(false)
    setShowAlbum(!showAlbum)
    if (album) return
    try {
      const list = await api.get('/resident/room/album')
      setAlbum(list)
      setYear(list[0]?.year ?? null)
    } catch (err) {
      setError(err.message)
    }
  }

  function download() {
    const a = document.createElement('a')
    a.href = stage.current.querySelector('canvas').toDataURL('image/png')
    a.download = `oroo-${year}.png`
    a.click()
  }

  async function sell(id) {
    setBusy(true)
    setError('')
    try {
      const { stars } = await api.delete(`/resident/room/items/${id}`)
      setData((d) => ({ ...d, stars, items: d.items.filter((it) => it.id !== id) }))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const categories = [...new Set(data?.catalog.map((f) => f.category ?? t('Бусад')))]
  const current = categories.includes(category) ? category : categories[0]
  const shown = showAlbum ? album?.find((a) => a.year === year) : null

  return (
    <div className="res-room">
      <PageHeader sub={t('3D өрөө')} title={t('Миний өрөө')}>
        {data && (
          <span className="room-stars" aria-label={t('{0} од', data.stars)}>
            <StarRounded aria-hidden="true" />{data.stars}
          </span>
        )}
        <Button variant="primary" aria-pressed={shop} onClick={() => setShop(!shop)} disabled={!data}>
          <ShoppingCartOutlined />{' '}{t('Дэлгүүр')}
        </Button>
        <Button variant="outline" aria-pressed={showAlbum} onClick={toggleAlbum} disabled={!data}>
          <PhotoLibraryOutlined />{' '}{t('Альбом')}
        </Button>
        <Button
          variant={selling ? 'danger' : 'outline'}
          aria-pressed={selling}
          disabled={!data?.items.length || showAlbum}
          onClick={() => { setPlacing(null); setSelling(!selling) }}
        >
          <SellOutlined />{' '}{t('Зарах')}
        </Button>
        <Link to="/">{t('Буцах')}</Link>
      </PageHeader>

      {error && <p role="alert">{error}</p>}

      <div className="room-body">
        <div className="room-main">
          <div
            ref={stage}
            className={active ? 'room-stage placing' : selling ? 'room-stage selling' : 'room-stage'}
            onContextMenu={(e) => {
              if (!active) return
              e.preventDefault()
              setPlacing(null)
            }}
          >
            <Suspense fallback={<span>{t('Ачааллаж байна…')}</span>}>
              <RoomScene
                items={showAlbum ? shown?.items : data?.items}
                catalog={data?.catalog}
                ghost={ghost}
                onPick={busy || showAlbum ? undefined : pick}
                onHover={(x, z) => setHover([x, z])}
                onPlace={busy ? undefined : place}
              />
            </Suspense>
          </div>

          {showAlbum ? (
            <div className="room-tools">
              <strong>{t('Альбом')}</strong>
              {album?.length ? (
                <>
                  <Segmented label={t('Он')} variant="pills" options={album.map((a) => ({ value: a.year, label: `${a.year}` }))} value={year} onChange={setYear} />
                  <Button size="small" onClick={download}>
                    <DownloadRounded />{' '}{t('Зураг татах')}
                  </Button>
                </>
              ) : (
                <span className="dim">{album ? t('Жилийн сүүлд таны өрөө энд хадгалагдана') : t('Ачааллаж байна…')}</span>
              )}
              <Button size="small" onClick={toggleAlbum}>{t('Хаах')}</Button>
            </div>
          ) : placing ? (
            <div className="room-tools">
              <strong>{ts(info?.name)}</strong>
              <span className="dim">{t('Дугуйгаар эргүүлж, шалан дээр дарж байрлуулна{0}', !placing.id && ` ${t('· {0} од', info?.price)}`)}</span>
              <Button size="small" onClick={() => rotate(1)}>
                <RotateRightRounded />{' '}{t('Эргүүлэх')}
              </Button>
              <Swatches colors={data.colors} value={placing.color} onChange={(color) => setPlacing((p) => ({ ...p, color }))} label={t('Тавилгын өнгө')} />
              <Button size="small" onClick={() => setPlacing(null)}>{t('Цуцлах')}</Button>
            </div>
          ) : selling ? (
            <div className="room-tools">
              <strong>{t('Зарах')}</strong>
              <span className="dim">{t('Зарах тавилга дээрээ дарна — үнийн тал нь од болж буцна')}</span>
              <Button size="small" onClick={() => setSelling(false)}>{t('Болсон')}</Button>
            </div>
          ) : (
            data?.items.length > 0 && <p className="room-hint dim">{t('Тавилга дээр дарж зөөх, эргүүлэх, өнгө солих боломжтой')}</p>
          )}
        </div>

        {shop && data && (
          <div className="room-shop" aria-label={t('Тавилгын дэлгүүр')}>
            <Segmented label={t('Тавилгын төрөл')} variant="pills" options={categories.map((c) => ({ value: c, label: c }))} value={current} onChange={setCategory} />
            <ul>
              {data.catalog.filter((f) => (f.category ?? t('Бусад')) === current).map((f) => (
                <li key={f.key}>
                  <div className="room-preview" aria-hidden="true">
                    <Suspense fallback={null}>
                      <FurniturePreview item={f.key} w={f.w} d={f.d} color={picked[f.key]} />
                    </Suspense>
                  </div>
                  <span>{ts(f.name)}</span>
                  <Swatches
                    colors={data.colors}
                    value={picked[f.key]}
                    onChange={(c) => setPicked((p) => ({ ...p, [f.key]: c }))}
                    label={t('{0} өнгө', ts(f.name))}
                  />
                  <span className="room-price"><StarRounded aria-hidden="true" />{f.price}</span>
                  <Button size="small" aria-pressed={placing?.item === f.key && !placing.id} onClick={() => startBuy(f)}>
                    {t('Авах')}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
