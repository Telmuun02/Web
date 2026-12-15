export const steps = ['Илгээсэн', 'Хүлээн авсан', 'Хийгдэж байна', 'Шийдэгдсэн']
export const stageStep = { new: 0, assigned: 1, progress: 2, done: 3 }

export function requestNote(r) {
  if (r.stage === 'new') return 'СӨХ хүлээн авахыг хүлээж байна'
  if (r.stage === 'assigned') return `${r.assigned_name ?? 'Ажилтан'} хариуцлаа`
  if (r.stage === 'progress') return `Хийгдэж байна${r.assigned_name ? ` · ${r.assigned_name}` : ''}`
  return r.status === 'rejected' ? 'Татгалзсан' : 'Шийдэгдсэн'
}
