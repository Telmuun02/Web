import PageHeader from '../../components/UI/PageHeader'
import CallRoom from '../../components/Meeting/CallRoom'
import RecordingList from '../../components/Meeting/RecordingList'
import './styles/Meeting.css'

export default function Meeting() {
  return (
    <div className="meeting">
      <PageHeader sub="Оршин суугчдын онлайн хурал" title="Хурал" />
      <CallRoom host />
      <RecordingList />
    </div>
  )
}
