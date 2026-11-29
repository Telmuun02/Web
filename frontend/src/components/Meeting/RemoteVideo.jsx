/**
 * RemoteVideo — хурлын бусад оролцогчийн видео, дуу. Баруун дээд буланд хүлээн авч буй дүрсний чанар (480p, 720p гэх мэт өндрөөр, кадр/сек) секунд тутам.
 * Props: stream (RTCPeerConnection-оос ирсэн MediaStream), muted (дууг хаах), on (дүрс ирж байгаа эсэх), children (дүрсгүй үед харуулах, жишээ нь профайл)
 * Дүрсгүй үед ч video элемент дуугаа тоглуулсаар байна.
 */

import { useEffect, useRef, useState } from 'react'
import './Meeting.css'

export default function RemoteVideo({ stream, muted, on, children }) {
  const videoRef = useRef(null)
  const [quality, setQuality] = useState('')

  useEffect(() => {
    videoRef.current.srcObject = stream
  }, [stream])

  useEffect(() => {
    const video = videoRef.current
    let frames = video.getVideoPlaybackQuality().totalVideoFrames
    const timer = setInterval(() => {
      const total = video.getVideoPlaybackQuality().totalVideoFrames
      setQuality(video.videoWidth ? `${video.videoHeight}p · ${total - frames} fps` : '')
      frames = total
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <>
      <div className="meeting-stage">
        <video ref={videoRef} className="meeting-remote" autoPlay playsInline muted={muted} hidden={!on} />
        {!on && children}
      </div>
      {on && quality && <span className="call-quality">{quality}</span>}
    </>
  )
}
