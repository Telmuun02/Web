import PageHeader from '../../components/UI/PageHeader'
import CallRoom from '../../components/Meeting/CallRoom'
import RecordingList from '../../components/Meeting/RecordingList'
import { t } from '../../i18n'
import './styles/Meeting.css'

export default function Meeting() {
  return (
    <div className="meeting">
      <PageHeader sub={t('Оршин суугчдын онлайн хурал')} title={t('Хурал')} />
      <CallRoom host />
      <RecordingList />
    </div>
  )
}
