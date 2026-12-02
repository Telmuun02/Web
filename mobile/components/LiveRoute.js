/**
 * LiveRoute({ host }) — шууд хурлын route-ын хамгаалалт. react-native-webrtc нь Expo Go-д байхгүй бөгөөд import хиймэгц алдаа шиддэг
 * (expo-router бүх route-ыг эхэнд ачаалдаг тул бүх апп унана). Тиймээс WebRTCModule байвал л LiveRoom-ыг require хийнэ,
 * байхгүй бол "development build хэрэгтэй" гэсэн мэдэгдэл.
 */
import { NativeModules } from 'react-native'
import { router } from 'expo-router'
import { Button, Notice, Screen } from './UI'

export default function LiveRoute({ host }) {
  if (NativeModules.WebRTCModule) {
    const LiveRoom = require('./LiveRoom').default
    return <LiveRoom host={host} />
  }
  return (
    <Screen style={{ flex: 1, justifyContent: 'center' }}>
      <Notice tone="orange" icon="videocam-off" title="Шууд хурал энд ажиллахгүй">
        Expo Go-д WebRTC алга. Development build (eas build --profile development) суулгаад нээнэ үү.
      </Notice>
      <Button title="Буцах" variant="outline" onPress={() => router.back()} />
    </Screen>
  )
}
