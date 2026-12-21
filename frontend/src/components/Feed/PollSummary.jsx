/**
 * Санал хураалтын үр дүн.
 * Ашигладаг газрууд:
 * pages/admin/Announcements
 * pages/resident/News
 */

import Badge from '../UI/Badge'
import ProgressBar from '../UI/ProgressBar'
import { t } from '../../i18n'
import './PollSummary.css'

export default function PollSummary({ yes, turnout, threshold, note, result = null }) {
  return (
    <div className="poll-sum">
      <div className="poll-sum-row">
        <span>{t('Тийм')}</span>
        <b>{yes}%</b>
      </div>
      <ProgressBar value={yes} color="var(--accent)" track="var(--line-soft)" />
      <div className="poll-sum-row">
        <span>{t('Ирц {0}%{1}{2}', turnout, threshold > 0 && ` ${t('· босго {0}%', threshold)}`, note && ` · ${note}`)}</span>
        {result && <Badge tone={result === 'passed' ? 'green' : 'red'} small>{result === 'passed' ? t('Батлагдсан') : t('Татгалзсан')}</Badge>}
      </div>
    </div>
  )
}
