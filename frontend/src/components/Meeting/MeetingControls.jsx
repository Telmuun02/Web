/**
 * Микрофон, камерын товчнууд.
 * Ашигладаг газрууд:
 * components/Meeting/CallRoom
 */

import VideocamOutlined from '@mui/icons-material/VideocamOutlined'
import VideocamOffOutlined from '@mui/icons-material/VideocamOffOutlined'
import MicOutlined from '@mui/icons-material/MicOutlined'
import MicOffOutlined from '@mui/icons-material/MicOffOutlined'
import MicLevel from './MicLevel'
import { t } from '../../i18n'
import './Meeting.css'

export default function MeetingControls({ media, camera = true }) {
  return (
    <div className="meeting-controls">
      <div className="meeting-mic">
        <button
          type="button"
          className="meeting-icon"
          aria-label={media.audio ? t('Микрофон унтраах') : t('Микрофон асаах')}
          aria-pressed={!!media.audio}
          onClick={() => media.toggle('audio')}
        >
          {media.audio ? <MicOutlined /> : <MicOffOutlined />}
        </button>
        {media.audio && <MicLevel track={media.audio} />}
      </div>
      {camera && (
        <button
          type="button"
          className="meeting-icon"
          aria-label={media.video ? t('Камер унтраах') : t('Камер асаах')}
          aria-pressed={!!media.video}
          onClick={() => media.toggle('video')}
        >
          {media.video ? <VideocamOutlined /> : <VideocamOffOutlined />}
        </button>
      )}
    </div>
  )
}
