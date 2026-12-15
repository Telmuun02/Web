import { router } from 'expo-router'
import RecordingList from '../../components/RecordingList'
import { Button, Screen } from '../../components/UI'

export default function AdminMeeting() {
  return (
    <Screen>
      <Button title="Хурал нээх" icon="videocam" onPress={() => router.push('/admin/meeting/live')} />
      <RecordingList side="admin" />
    </Screen>
  )
}
