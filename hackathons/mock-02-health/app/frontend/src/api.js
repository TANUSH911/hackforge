import { mock } from './mock.js'

// Mock mode: build and demo the UI before the backend exists. Opt in with VITE_USE_MOCK=true, so a deploy never shows fake data by accident.
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'
const ORIGIN = import.meta.env.VITE_API_URL || 'http://localhost:8011' // backend README port; 8000 is taken on the dev Mac
const BASE = ORIGIN + '/api'

async function req(path, opts = {}) {
  if (opts.json) opts = { ...opts, method: opts.method || 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(opts.json) }
  let r
  try { r = await fetch(BASE + path, opts) } catch { throw Object.assign(new Error("Can't reach the server. Check your connection and try again."), { status: 0 }) }
  if (!r.ok) {
    const body = await r.json().catch(() => ({}))
    throw Object.assign(new Error(typeof body.detail === 'string' ? body.detail : `Request failed (${r.status})`), { status: r.status })
  }
  return r.json()
}

// photo_url and demo url are paths on the API host (contract). Mock mode serves the same paths from public/.
export const photoUrl = path => !path ? null : /^(blob|data):/.test(path) ? path : (USE_MOCK ? '' : ORIGIN) + path

// One function per endpoint in brief/contract.md.
export const api = USE_MOCK ? mock : {
  dishes: () => req('/dishes'),
  demoPhotos: () => req('/demo-photos'),
  createMeal: formData => req('/meals', { method: 'POST', body: formData }),
  meal: id => req(`/meals/${id}`),
  updateMeal: (id, body) => req(`/meals/${id}`, { method: 'PUT', json: body }),
  week: () => req('/persons/1/week'),
  hbCheck: answers => req('/persons/1/hb-check', { json: answers }),
  reset: () => req('/demo/reset', { method: 'POST' }),
}
