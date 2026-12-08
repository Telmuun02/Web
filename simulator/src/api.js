/**
 * /api/sim руу хүсэлт (vite proxy → SIM_TARGET, X-Sim-Key-ийг proxy нэмнэ)
 *
 * call(method, path, body) - JSON хариу; алдаа гарвал { error }
 */

export async function call(method, path, body) {
  const res = await fetch(`/api/sim${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  return res.ok ? data : { error: data.error || `HTTP ${res.status}` }
}

export function clock(d = new Date()) {
  return d.toTimeString().slice(0, 8)
}
