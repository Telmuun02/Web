import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import AccountBalanceOutlined from '@mui/icons-material/AccountBalanceOutlined'
import ReceiptLongOutlined from '@mui/icons-material/ReceiptLongOutlined'
import Avatar from '../../components/UI/Avatar'
import Badge from '../../components/UI/Badge'
import Button from '../../components/UI/Button'
import Card from '../../components/UI/Card'
import Dialog from '../../components/UI/Dialog'
import Field from '../../components/UI/Field'
import ListItem from '../../components/UI/ListItem'
import PageHeader from '../../components/UI/PageHeader'
import LiveBar from '../../components/admin/LiveBar'
import useApi from '../../hooks/useApi'
import api from '../../api/client'
import { money } from '../../utils/format'
import { t, ts } from '../../i18n'
import './styles/Settings.css'

const positionInfo = {
  chairman: { role: t('СӨХ-ийн дарга'), label: t('Бүх эрх'), tone: 'yellow' },
  accountant: { role: t('Нягтлан'), label: t('Санхүү'), tone: 'green' },
  technician: { role: t('Засварчин'), label: t('Хүсэлт'), tone: 'gray' },
  staff: { role: t('Ажилтан'), label: t('Хүсэлт'), tone: 'gray' },
}

const feeTemplate = [
  { name: 'СӨХ-ийн хураамж', amount: 40000 },
  { name: 'Лифт', amount: 12000 },
  { name: 'Хамгаалалт, камер', amount: 18000 },
  { name: 'Цэвэрлэгээ', amount: 10000 },
  { name: 'Хог хаягдал', amount: 10000 },
]

const sum = (rows) => money(rows.reduce((total, f) => total + Number(f.amount), 0))

function Fees({ canEdit }) {
  const { data: fees, reload } = useApi('/admin/fees', null, { fallback: [], cached: false })
  const [form, setForm] = useState(null)
  const [error, setError] = useState('')

  const setRow = (i, key, value) => setForm(form.map((f, j) => (j === i ? { ...f, [key]: value } : f)))

  function close() {
    setForm(null)
    setError('')
  }

  async function save(e) {
    e.preventDefault()
    try {
      await api.put('/admin/fees', { fees: form.map((f) => ({ name: f.name, amount: Number(f.amount) })) })
      close()
      reload()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div>
      <ListItem
        icon={<span className="settings-icon"><ReceiptLongOutlined sx={{ fontSize: 20 }} /></span>}
        title={t('Сарын төлбөр')}
        hint={t('Нэг айлын төлөх дүн · өөрчлөлт дараагийн сараас үйлчилнэ')}
      >
        {canEdit && <Button size="small" onClick={() => setForm(fees)}>{t('Засах')}</Button>}
      </ListItem>

      <div className="settings-fees">
        {fees.map((f, i) => <div key={i} className="settings-fee"><span>{ts(f.name)}</span><b>{money(f.amount)}</b></div>)}
        <div className="settings-fee total"><span>{t('Нийт')}</span><b>{sum(fees)}</b></div>
      </div>

      {form && (
        <Dialog title={t('Сарын төлбөрийн задаргаа')} sub={t('Өөрчлөлт дараагийн сараас үйлчилнэ')} onClose={close}>
          <div className="settings-template">
            <div className="settings-template-head">
              <b>{t('Жишээ загвар')}</b>
              <Button size="small" onClick={() => setForm(feeTemplate)}>{t('Загвараар бөглөх')}</Button>
            </div>
            {feeTemplate.map((f) => <div key={f.name} className="settings-fee"><span>{f.name}</span><span>{money(f.amount)}</span></div>)}
            <div className="settings-fee total"><span>{t('Нийт')}</span><b>{sum(feeTemplate)}</b></div>
          </div>

          <form className="settings-bank" onSubmit={save}>
            {form.map((f, i) => (
              <div key={i} className="settings-fee-row">
                <input required maxLength={60} aria-label={t('{0}-р мөрийн нэр', i + 1)} placeholder={t('Жишээ: Лифт')} value={f.name} onChange={(e) => setRow(i, 'name', e.target.value)} />
                <input required type="number" min="1" step="1" aria-label={t('{0}-р мөрийн дүн', i + 1)} placeholder="₮" value={f.amount} onChange={(e) => setRow(i, 'amount', e.target.value)} />
                <Button size="small" disabled={form.length === 1} aria-label={t('{0} хасах', f.name || t('{0}-р мөр', i + 1))} onClick={() => setForm(form.filter((_, j) => j !== i))}>{t('Хасах')}</Button>
              </div>
            ))}
            <div className="settings-fee total"><span>{t('Нийт')}</span><b>{sum(form)}</b></div>
            {error && <p role="alert" className="settings-hint">{error}</p>}
            <div className="settings-bank-actions">
              {form.length < 20 && <Button size="small" className="settings-fee-add" onClick={() => setForm([...form, { name: '', amount: '' }])}>{t('+ Мөр нэмэх')}</Button>}
              <Button size="small" onClick={close}>{t('Болих')}</Button>
              <Button type="submit" size="small" variant="primary">{t('Хадгалах')}</Button>
            </div>
          </form>
        </Dialog>
      )}
    </div>
  )
}

export default function Settings() {
  const { user } = useOutletContext()
  const { data: staff, error: staffError } = useApi('/admin/staff', null, { fallback: [], live: ['admins'] })
  const { data: bank, reload: reloadBank } = useApi('/admin/bank', null, { fallback: null, cached: false })
  const [bankForm, setBankForm] = useState(null)
  const [bankError, setBankError] = useState('')

  const setBank = (key, value) => setBankForm((f) => ({ ...f, [key]: value }))

  function closeBank() {
    setBankForm(null)
    setBankError('')
  }

  async function saveBank() {
    try {
      await api.put('/admin/bank', bankForm)
      closeBank()
      reloadBank()
    } catch (err) {
      setBankError(err.message)
    }
  }

  return (
    <div className="settings">
      <LiveBar page="settings" />
      <PageHeader sub={t('Зөвхөн СӨХ-ийн дарга ба нягтлан өөрчилнө')} title={t('Тохиргоо')} />

      <div className="settings-columns">
        <Card title={t('Төлбөр')}>
          <div>
            <ListItem
              icon={<span className="settings-icon"><AccountBalanceOutlined sx={{ fontSize: 20 }} /></span>}
              title={t('Банкны данс')}
              hint={bank?.bank_account ? `${bank.bank_name} · ${bank.bank_account} · ${bank.bank_receiver ?? t('Хүлээн авагч оруулаагүй')}` : t('Данс оруулаагүй')}
            >
              <Button size="small" onClick={() => setBankForm({ bank_name: '', bank_account: '', bank_receiver: '', ...bank })}>{t('Засах')}</Button>
            </ListItem>
            {bankForm && (
              <Dialog title={t('Банкны данс засах')} onClose={closeBank}>
                <div className="settings-bank">
                  <Field label={t('Банк')}>
                    <input value={bankForm.bank_name ?? ''} onChange={(e) => setBank('bank_name', e.target.value)} placeholder={t('Хаан банк')} />
                  </Field>
                  <Field label={t('Дансны дугаар')}>
                    <input inputMode="numeric" value={bankForm.bank_account ?? ''} onChange={(e) => setBank('bank_account', e.target.value)} />
                  </Field>
                  <Field label={t('Хүлээн авагчийн нэр')}>
                    <input value={bankForm.bank_receiver ?? ''} onChange={(e) => setBank('bank_receiver', e.target.value)} placeholder={t('Нарны хотхон СӨХ')} />
                  </Field>
                  {bankError && <p role="alert" className="settings-hint">{bankError}</p>}
                  <div className="settings-bank-actions">
                    <Button size="small" onClick={closeBank}>{t('Болих')}</Button>
                    <Button size="small" variant="primary" onClick={saveBank}>{t('Хадгалах')}</Button>
                  </div>
                </div>
              </Dialog>
            )}
          </div>
          <Fees canEdit={['chairman', 'accountant'].includes(user.position)} />
        </Card>

        <Card title={t('Ажилтан')} className="settings-staff">
          <div className="settings-staff-list">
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
      </div>
    </div>
  )
}
