/**
 * Нэг зарлалын пост.
 * Ашигладаг газрууд:
 * pages/admin/Announcements
 * pages/resident/News
 */

import { useState } from 'react'
import ChatBubbleOutlineRounded from '@mui/icons-material/ChatBubbleOutlineRounded'
import EditOutlined from '@mui/icons-material/EditOutlined'
import WarningAmberRounded from '@mui/icons-material/WarningAmberRounded'
import Badge from '../UI/Badge'
import Comments from '../Comments/Comments'
import { relativeDay } from '../../utils/format'
import { t } from '../../i18n'
import './FeedPost.css'

export default function FeedPost({ post, author = t('СӨХ'), meta, tag, action, children, type = 'announcements', onSave }) {
  const [open, setOpen] = useState(false)
  const [edit, setEdit] = useState(null)
  const [count, setCount] = useState(post.comment_count ?? 0)

  async function save(e) {
    e.preventDefault()
    setEdit((x) => ({ ...x, saving: true, error: '' }))
    try {
      await onSave({ title: edit.title.trim(), body: edit.body.trim() })
      setEdit(null)
    } catch (err) {
      setEdit((x) => ({ ...x, saving: false, error: err.message }))
    }
  }

  const time = new Date(post.created_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

  return (
    <article className={post.important ? 'feed-post important' : 'feed-post'}>
      <header className="feed-head">
        <span className="feed-av" aria-hidden="true">{author[0]?.toUpperCase()}</span>
        <span className="feed-who">
          <strong>{author}</strong>
          <small>{relativeDay(post.created_at)} · {time}{meta && ` · ${meta}`}</small>
        </span>
        {Boolean(post.important) && <Badge tone="red" small><WarningAmberRounded />{t('Чухал')}</Badge>}
        {tag && <Badge tone="yellow" small>{tag}</Badge>}
        {onSave && !edit && (
          <button type="button" className="feed-edit" aria-label={t('Засах')} title={t('Засах')} onClick={() => setEdit({ title: post.title, body: post.body ?? '', saving: false, error: '' })}>
            <EditOutlined sx={{ fontSize: 18 }} />
          </button>
        )}
      </header>

      {edit ? (
        <form className="feed-form" onSubmit={save}>
          <input value={edit.title} maxLength={150} aria-label={t('Гарчиг')} onChange={(e) => setEdit({ ...edit, title: e.target.value })} />
          <textarea rows="4" value={edit.body} aria-label={t('Агуулга')} onChange={(e) => setEdit({ ...edit, body: e.target.value })} />
          {edit.error && <span className="feed-error" role="alert">{edit.error}</span>}
          <div className="feed-form-buttons">
            <button type="button" onClick={() => setEdit(null)}>{t('Болих')}</button>
            <button type="submit" className="primary" disabled={edit.saving || !edit.title.trim() || !edit.body.trim()}>
              {edit.saving ? t('Хадгалж байна…') : t('Хадгалах')}
            </button>
          </div>
        </form>
      ) : (
        <>
          <h3>{post.title}</h3>
          {post.body && <p>{post.body}</p>}
        </>
      )}
      {children}
      {action}

      <div className="feed-actions">
        <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <ChatBubbleOutlineRounded sx={{ fontSize: 18 }} />
          {t('Сэтгэгдэл{0}', count > 0 && ` (${count})`)}
        </button>
      </div>

      {open && <Comments url={`/${type}/${post.id}/comments`} onCount={setCount} />}
    </article>
  )
}
