/**
 * Тайлан татах — frontend дээр үүсгэнэ, backend зөвхөн JSON өгнө.
 * printReport(title, sub, tables) - шинэ цонхонд хүснэгтүүдийг гаргаж хэвлэнэ → "Save as PDF".
 *   tables: [{ title, columns, rows }] эсвэл түүнийг буцаах Promise (цонхыг товч дармагц нээж popup blocker-оос сэргийлнэ)
 * downloadCsv(name, columns, rows) - .csv татна, BOM-тэй тул Excel кирилл зөв уншина
 */

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

const table = (t) => `<h2>${esc(t.title)}</h2><table>
<tr>${t.columns.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>
${t.rows.map((r) => `<tr>${r.map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</table>`

export async function printReport(title, sub, tables) {
  const win = window.open('', '_blank')
  if (!win) throw new Error('Шинэ цонх нээгдсэнгүй — popup зөвшөөрнө үү')
  try {
    const list = await tables
    win.document.write(`<!doctype html><html lang="mn"><head><meta charset="utf-8"><title>${esc(title)}</title>
<style>body{font-family:system-ui,sans-serif;color:#1a1547;margin:32px}h1{font-size:20px;margin:0 0 4px}p{margin:0 0 16px;color:#5b5775}
h2{font-size:15px;margin:24px 0 8px}table{width:100%;border-collapse:collapse;font-size:13px}
th,td{padding:6px 8px;border-bottom:1px solid #e3e0ef;text-align:left}th{background:#f4f2fa}</style></head><body>
<h1>${esc(title)}</h1><p>${esc(sub)}</p>${list.map(table).join('')}</body></html>`)
    win.document.close()
    win.focus()
    win.print()
  } catch (err) {
    win.close()
    throw err
  }
}

export function downloadCsv(name, columns, rows) {
  const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const text = '\uFEFF' + [columns, ...rows].map((r) => r.map(cell).join(',')).join('\r\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }))
  a.download = `${name}.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}
