/**
 * Тохиргоо — /admin/settings (ба /admin/invoices/settings)
 * Хураамж (тогтмол эсвэл м²-ээр), төлбөр хүлээн авах арга, ажилтан ба эрх, автомат үйлдэл.
 * Зөвхөн СӨХ-ийн дарга ба нягтлан өөрчилнө.
 * GET /api/admin/staff, GET/PUT /api/admin/settings (Cloudflare KV-д хадгалагдана), useLive('settings')
 */

import { useState } from 'react'
import AccountBalanceOutlined from '@mui/icons-material/AccountBalanceOutlined'
import QrCode2Outlined from '@mui/icons-material/QrCode2Outlined'
import Avatar from '../../components/UI/Avatar'
import Badge from '../../components/UI/Badge'
import Button from '../../components/UI/Button'
import Card from '../../components/UI/Card'
import Field from '../../components/UI/Field'
import ListItem from '../../components/UI/ListItem'
import PageHeader from '../../components/UI/PageHeader'
import Segmented from '../../components/UI/Segmented'
import Switch from '../../components/UI/Switch'
import Toast from '../../components/UI/Toast'
import LiveBar from '../../components/admin/LiveBar'
import useLive from '../../hooks/useLive'
import useApi from '../../hooks/useApi'
import api from '../../api/client'
import './styles/Settings.css'

const feeModes = [
  { value: 'fixed', label: 'Тоот бүрт тогтмол' },
  { value: 'area', label: 'Талбайгаар (м²)' },
]

const positionInfo = {
  chairman: { role: 'СӨХ-ийн дарга', label: 'Бүх эрх', tone: 'yellow' },
  accountant: { role: 'Нягтлан', label: 'Санхүү', tone: 'green' },
  technician: { role: 'Засварчин', label: 'Хүсэлт', tone: 'gray' },
  staff: { role: 'Ажилтан', label: 'Хүсэлт', tone: 'gray' },
}

const automationItems = [
  { key: 'autoInvoice', label: 'Нэхэмжлэл автоматаар үүсгэх', hint: 'Сар бүрийн 1-нд бүх тоотод' },
  { key: 'remind', label: 'Төлбөрийн сануулга', hint: 'Эцсийн хугацаанаас 3 хоногийн өмнө' },
  { key: 'smsDebt', label: 'Өртэй тоотод SMS', hint: 'Хугацаа хэтэрснээс 7 хоногийн дараа' },
  { key: 'record', label: 'Хурлыг бичлэгжүүлэх', hint: 'Оролцогч бүрт мэдэгдэл харагдана' },
]

function toNumber(text) {
  return Number(text.replace(/\D/g, '')) || 0
}

const money = (n) => Number(n).toLocaleString('en-US')

// API-ийн тоо → талбарт харагдах текст
function toForm(s) {
  return { mode: s.mode, fixedRate: money(s.fixedRate), areaRate: money(s.areaRate), due: s.due, penalty: `${s.penalty}%` }
}

function example(area, rate) {
  return (Math.round((area * rate) / 1000) * 1000).toLocaleString('en-US')
}

export default function Settings() {
  const live = useLive('settings')

  const { data: staff, error: staffError } = useApi('/admin/staff', null, { fallback: [], live: ['admins'] })
  const { data: stored, error: loadError } = useApi('/admin/settings', null, { fallback: null })
  const [form, setForm] = useState({ mode: 'fixed', fixedRate: '', areaRate: '', due: '25', penalty: '' })
  const [auto, setAuto] = useState({ autoInvoice: true, remind: true, smsDebt: true, record: false })
  const [status, setStatus] = useState({ saving: false, saved: false, error: '' })

  // KV-ээс ирсэн утгыг формд нэг удаа хийнэ (render үед — effect хэрэггүй)
  const [loaded, setLoaded] = useState(null)
  if (stored && stored !== loaded) {
    setLoaded(stored)
    setForm(toForm(stored))
    setAuto(stored.auto)
  }

  const fixed = form.mode === 'fixed'
  const rateField = fixed ? 'fixedRate' : 'areaRate'
  const areaRate = toNumber(form.areaRate)
  const feeHint = fixed
    ? 'Бүх тоот ижил дүн төлнө. Том тоотод тусгай дүн тоот тус бүрийн карт дээрээс тавина.'
    : `Жишээ: 62 м² ≈ ${example(62, areaRate)}₮ · 74 м² ≈ ${example(74, areaRate)}₮. Өөрчлөлтийг ерөнхий хурлаар батлуулах шаардлагатай.`

  function change(field, value) {
    setForm({ ...form, [field]: value })
    setStatus({ saving: false, saved: false, error: '' })
  }

  function toggle(key, value) {
    setAuto({ ...auto, [key]: value })
    setStatus({ saving: false, saved: false, error: '' })
  }

  async function save() {
    setStatus({ saving: true, saved: false, error: '' })
    try {
      const next = await api.put('/admin/settings', {
        mode: form.mode,
        fixedRate: toNumber(form.fixedRate),
        areaRate: toNumber(form.areaRate),
        due: form.due,
        penalty: Number(String(form.penalty).replace(/[^\d.]/g, '')),
        auto,
      })
      setForm(toForm(next))
      setStatus({ saving: false, saved: true, error: '' })
    } catch (err) {
      setStatus({ saving: false, saved: false, error: err.message })
    }
  }

  return (
    <div className="settings">

      <LiveBar stats={live.stats} events={live.events} />

      <PageHeader sub="Зөвхөн СӨХ-ийн дарга ба нягтлан өөрчилнө" title="Тохиргоо">
        <Button variant="primary" onClick={save} disabled={!stored || status.saving}>
          {status.saving ? 'Хадгалж байна…' : 'Хадгалах'}
        </Button>
      </PageHeader>

      <Toast>
        {status.saved && 'Тохиргоо хадгалагдлаа. Хураамжийн өөрчлөлт дараагийн сарын нэхэмжлэлээс үйлчилнэ.'}
      </Toast>
      {(status.error || loadError) && <p role="alert" className="settings-error">{status.error || loadError}</p>}

      <div className="settings-columns">
        <div className="settings-col">
          <Card title="Хураамж">
            <Segmented label="Тооцох арга" options={feeModes} value={form.mode} onChange={(v) => change('mode', v)} />

            <div className="settings-fields">
              <Field label={fixed ? 'Сарын хураамж (₮)' : '1 м²-ийн үнэ (₮)'}>
                <input inputMode="numeric" value={form[rateField]} onChange={(e) => change(rateField, e.target.value)} />
              </Field>
              <Field label="Төлөх эцсийн өдөр">
                <select value={form.due} onChange={(e) => change('due', e.target.value)}>
                  <option value="25">Сар бүрийн 25</option>
                  <option value="20">Сар бүрийн 20</option>
                  <option value="last">Сарын сүүлийн өдөр</option>
                </select>
              </Field>
              <Field label="Алданги (өдөрт)">
                <input value={form.penalty} onChange={(e) => change('penalty', e.target.value)} />
              </Field>
            </div>

            <p className="settings-hint">{feeHint}</p>
          </Card>

          <Card title="Төлбөр хүлээн авах">
            <div>
              <ListItem
                icon={<span className="settings-icon"><QrCode2Outlined sx={{ fontSize: 20 }} /></span>}
                title="QPay"
                hint="Нэхэмжлэл бүрт QR автоматаар үүснэ"
              >
                <Badge tone="green">Холбогдсон</Badge>
              </ListItem>
              <ListItem
                icon={<span className="settings-icon"><AccountBalanceOutlined sx={{ fontSize: 20 }} /></span>}
                title="Банкны данс"
                hint="[БАНК] · [ДАНСНЫ ДУГААР] · гүйлгээг өдөр бүр тулгана"
              >

                <Button size="small">Засах</Button>
              </ListItem>
            </div>
          </Card>
        </div>

        <div className="settings-col">

          <Card title="Ажилтан ба эрх" action={<Button size="small">+ Ажилтан нэмэх</Button>}>
            <div>
              {staffError && <p role="alert">{staffError}</p>}
              {staff.map((s) => {
                const info = positionInfo[s.position] ?? positionInfo.staff
                return (
                  <ListItem key={s.id} icon={<Avatar name={s.name} dark />} title={s.name} hint={info.role}>
                    <Badge tone={info.tone}>{info.label}</Badge>
                  </ListItem>
                )
              })}
            </div>
          </Card>

          <Card title="Автомат үйлдэл">
            <div>
              {automationItems.map((item) => (
                <Switch
                  key={item.key}
                  label={item.label}
                  hint={item.hint}
                  checked={auto[item.key]}
                  onChange={(value) => toggle(item.key, value)}
                />
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}
