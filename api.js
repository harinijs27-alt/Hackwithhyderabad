export const conf = (k, d = '') => localStorage.getItem(k) || d
export const base = () => conf('api', import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '')
export async function api(path, body) {
  const r = await fetch(base() + '/api/' + path, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', 'X-App-Token': conf('token') }, body: body && JSON.stringify(body) })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(typeof d.detail === 'string' ? d.detail : `Request failed (${r.status}). Check the field lengths.`)
  return d
}
