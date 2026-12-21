/**
 * Өөрийн видео.
 * Ашигладаг газрууд:
 * components/Meeting/CallRoom
 * components/Meeting/CallScreen
 */

import { useEffect, useRef } from 'react'
import { t } from '../../i18n'
import './Meeting.css'

export default function LocalVideo({ stream, on }) {
  const videoRef = useRef(null)

  useEffect(() => {
    videoRef.current.srcObject = stream
  }, [stream, on])

  return (
    <div className="meeting-stage">
      <video ref={videoRef} className="meeting-video" autoPlay playsInline muted hidden={!on} />
      {!on && <p className="meeting-off">{t('Камер унтраалттай')}</p>}
    </div>
  )
}
