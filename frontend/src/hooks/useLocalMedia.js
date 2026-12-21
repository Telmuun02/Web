/**
 * Өөрийн камер, микрофоныг асааж унтраана.
 * Ашигладаг газрууд:
 * components/Meeting/CallRoom
 */

import { useEffect, useState } from 'react'
import { t } from '../i18n'

const HD = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } }

export default function useLocalMedia() {
  const [stream] = useState(() => new MediaStream())
  const [tracks, setTracks] = useState({ audio: null, video: null })
  const [error, setError] = useState('')

  async function toggle(kind) {
    setError('')
    let track = null

    if (tracks[kind]) {
      tracks[kind].stop()
      stream.removeTrack(tracks[kind])
    } else {
      try {
        const media = await navigator.mediaDevices.getUserMedia({ [kind]: kind === 'video' ? HD : true })
        track = media.getTracks()[0]
        if (kind === 'video') track.contentHint = 'motion'
        stream.addTrack(track)
      } catch {
        return setError(t('Камер, микрофон нээгдсэнгүй. Browser-ийн зөвшөөрлөө шалгана уу.'))
      }
    }
    setTracks((t) => ({ ...t, [kind]: track }))
  }

  function stop() {
    if (tracks.audio) toggle('audio')
    if (tracks.video) toggle('video')
  }

  useEffect(() => () => stream.getTracks().forEach((t) => t.stop()), [stream])

  return { stream, ...tracks, error, toggle, stop }
}
