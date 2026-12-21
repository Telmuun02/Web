/**
 * Хурал эхлүүлэх хэсэг (ажилтан).
 * Ашигладаг газрууд:
 * components/Meeting/CallRoom
 */

import { useState } from 'react'
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded'
import Button from '../UI/Button'
import Segmented from '../UI/Segmented'
import useApi from '../../hooks/useApi'
import { t } from '../../i18n'
import './Meeting.css'

export default function HostStart({ onStart }) {
  const [title, setTitle] = useState('')
  const [scope, setScope] = useState('all')
  const { data: units } = useApi('/admin/units', null, { fallback: [] })

  const entrances = [...new Set(units.map((u) => u.entrance))].sort((a, b) => a - b)
  const options = [
    { value: 'all', label: t('Бүх байр'), note: t('{0} тоот', units.length) },
    ...entrances.map((n) => ({
      value: String(n),
      label: t('{0}-р орц', n),
      note: t('{0} тоот', units.filter((u) => u.entrance === n).length),
    })),
  ]

  function submit(e) {
    e.preventDefault()
    onStart({ title: title.trim() || t('Хурал'), entrance: scope === 'all' ? null : Number(scope) })
  }

  return (
    <form className="meeting-start" onSubmit={submit}>
      <h2>{t('Шинэ хурал')}</h2>
      <p>{t('Дараагийн алхамд камер, микрофоноо шалгаад эхлүүлнэ. Сонгосон айлууд "Хурал" хуудаснаас нэгдэнэ.')}</p>
      <label>
        {t('Гарчиг')}
        <input value={title} maxLength={100} placeholder={t('Жишээ: Орцны ээлжит хурал')} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <fieldset className="meeting-scope">
        <legend>{t('Хэний хурал')}</legend>
        <Segmented variant="pills" label={t('Хэний хурал')} options={options} value={scope} onChange={setScope} />
      </fieldset>
      <Button variant="primary" type="submit"><PlayArrowRounded sx={{ fontSize: 20 }} />{' '}{t('Хурал эхлүүлэх')}</Button>
    </form>
  )
}
