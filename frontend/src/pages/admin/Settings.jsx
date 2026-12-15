import { useState } from 'react'
import AccountBalanceOutlined from '@mui/icons-material/AccountBalanceOutlined'
import Avatar from '../../components/UI/Avatar'
import Badge from '../../components/UI/Badge'
import Button from '../../components/UI/Button'
import Card from '../../components/UI/Card'
import Field from '../../components/UI/Field'
import ListItem from '../../components/UI/ListItem'
import PageHeader from '../../components/UI/PageHeader'
import LiveBar from '../../components/admin/LiveBar'
import useApi from '../../hooks/useApi'
import api from '../../api/client'
import './styles/Settings.css'

const positionInfo = {
  chairman: { role: 'СӨХ-ийн дарга', label: 'Бүх эрх', tone: 'yellow' },
  accountant: { role: 'Нягтлан', label: 'Санхүү', tone: 'green' },
  technician: { role: 'Засварчин', label: 'Хүсэлт', tone: 'gray' },
  staff: { role: 'Ажилтан', label: 'Хүсэлт', tone: 'gray' },
}

export default function Settings() {
  const { data: staff, error: staffError } = useApi('/admin/staff', null, { fallback: [], live: ['admins'] })
  const { data: bank, reload: reloadBank } = useApi('/admin/bank', null, { fallback: null })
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
      <PageHeader sub="Зөвхөн СӨХ-ийн дарга ба нягтлан өөрчилнө" title="Тохиргоо" />

      <div className="settings-columns">
        <Card title="Төлбөр хүлээн авах данс" className="settings-col">
          <div>
            <ListItem
              icon={<span className="settings-icon"><AccountBalanceOutlined sx={{ fontSize: 20 }} /></span>}
              title="Банкны данс"
              hint={bank?.bank_account ? `${bank.bank_name} · ${bank.bank_account} · ${bank.bank_receiver ?? 'Хүлээн авагч оруулаагүй'}` : 'Данс оруулаагүй'}
            >
              {!bankForm && <Button size="small" onClick={() => setBankForm({ bank_name: '', bank_account: '', bank_receiver: '', ...bank })}>Засах</Button>}
            </ListItem>
            {bankForm && (
              <div className="settings-bank">
                <Field label="Банк">
                  <input value={bankForm.bank_name ?? ''} onChange={(e) => setBank('bank_name', e.target.value)} placeholder="Хаан банк" />
                </Field>
                <Field label="Дансны дугаар">
                  <input inputMode="numeric" value={bankForm.bank_account ?? ''} onChange={(e) => setBank('bank_account', e.target.value)} />
                </Field>
                <Field label="Хүлээн авагчийн нэр">
                  <input value={bankForm.bank_receiver ?? ''} onChange={(e) => setBank('bank_receiver', e.target.value)} placeholder="Нарны хотхон СӨХ" />
                </Field>
                {bankError && <p role="alert" className="settings-hint">{bankError}</p>}
                <div className="settings-bank-actions">
                  <Button size="small" onClick={closeBank}>Болих</Button>
                  <Button size="small" variant="primary" onClick={saveBank}>Хадгалах</Button>
                </div>
              </div>
            )}
          </div>
        </Card>

        <Card title="Ажилтан ба эрх" className="settings-col">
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
      </div>
    </div>
  )
}
