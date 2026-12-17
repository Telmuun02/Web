/**
 * Засварын хүсэлтийн явц — Нүүр, Хүсэлт хуудас хоёулаа хэрэглэнэ (вэбийн Home.jsx-тэй ижил)
 * steps — Stepper-ийн 4 алхам; stageStep[stage] → индекс; requestNote(r) — явцын тайлбар
 */
export const steps = ['Илгээсэн', 'Хүлээн авсан', 'Хийгдэж байна', 'Шийдэгдсэн']
export const stageStep = { new: 0, assigned: 1, progress: 2, done: 3 }

export function requestNote(r) {
  if (r.stage === 'new') return 'СӨХ хүлээн авахыг хүлээж байна'
  if (r.stage === 'assigned') return `${r.assigned_name ?? 'Ажилтан'} хариуцлаа`
  if (r.stage === 'progress') return `Хийгдэж байна${r.assigned_name ? ` · ${r.assigned_name}` : ''}`
  return r.status === 'rejected' ? 'Татгалзсан' : 'Шийдэгдсэн'
}
