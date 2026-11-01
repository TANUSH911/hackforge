import { mock } from './mock.js'
import { TOKEN_KEY, USER_KEY } from './constants.js'

// Mock mode: the whole app runs on an in-browser fake backend, with no server. Turn on with VITE_USE_MOCK=true.
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true'
// Demo mode: one-click demo logins + "Demo data" badge. Turn off with VITE_DEMO_MODE=false once real data is loaded.
export const DEMO_MODE = USE_MOCK || (import.meta.env.VITE_DEMO_MODE ?? 'true') !== 'false'
const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8000') + '/api'

async function req(path, opts = {}) {
  const headers = { ...(opts.headers || {}) }
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) headers.Authorization = `Bearer ${token}`
  if (opts.json !== undefined) { headers['Content-Type'] = 'application/json'; opts = { ...opts, method: opts.method || 'POST', body: JSON.stringify(opts.json) } }
  if (opts.form) opts = { ...opts, method: 'POST', body: opts.form }
  let r
  try { r = await fetch(BASE + path, { ...opts, headers }) } catch { throw Object.assign(new Error("Can't reach the server. Check your connection and try again."), { status: 0 }) }
  if (!r.ok) {
    if (r.status === 401 && token) { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); dispatchEvent(new Event('auth')) }
    const body = await r.json().catch(() => ({}))
    throw Object.assign(new Error(typeof body.detail === 'string' ? body.detail : `Request failed (${r.status})`), { status: r.status })
  }
  return opts.raw ? r : r.json()
}
const qs = o => { const p = new URLSearchParams(Object.entries(o || {}).filter(([, v]) => v !== undefined && v !== null && v !== '')).toString(); return p ? '?' + p : '' }

// One function per endpoint in brief/contract.md. mock.js implements the same names and shapes.
export const api = USE_MOCK ? mock : {
  signup: d => req('/auth/signup', { json: d }),
  login: d => req('/auth/login', { json: d }),
  logout: () => req('/auth/logout', { method: 'POST' }),
  me: () => req('/me'),

  feed: f => req('/feed' + qs(f)),

  // Exact bytes, no resize, so the pre-seeded AI answer for this photo still matches.
  demoPhoto: async () => new File([await (await req('/demo/phone.png', { raw: true })).blob()], 'demo-phone.png', { type: 'image/png' }),
  extract: form => req('/found/extract', { form }),
  logFound: form => req('/found', { form }),
  found: f => req('/found' + qs(f)),
  foundItem: id => req(`/found/${id}`),
  confirmDropoff: id => req(`/found/${id}/confirm-dropoff`, { method: 'POST' }),
  dispose: (id, action) => req(`/found/${id}/dispose`, { json: { action } }),

  questions: id => req(`/found/${id}/questions`),
  submitClaim: d => req('/claims', { json: d }),
  myClaims: () => req('/claims/mine'),
  claims: f => req('/claims' + qs(f)),
  claim: id => req(`/claims/${id}`),
  approve: id => req(`/claims/${id}/approve`, { method: 'POST' }),
  reject: (id, reason) => req(`/claims/${id}/reject`, { json: { reason } }),
  handoverLookup: code => req(`/handover/${encodeURIComponent(code)}`),
  handover: (code, id_checked) => req('/handover', { json: { code, id_checked } }),

  reportLost: form => req('/lost', { form }),
  myLost: () => req('/lost/mine'),
  closeLost: id => req(`/lost/${id}/close`, { method: 'POST' }),
  myMatches: () => req('/matches/mine'),

  vault: () => req('/vault'),
  addVault: form => req('/vault', { form }),
  deleteVault: id => req(`/vault/${id}`, { method: 'DELETE' }),

  qr: token => req(`/q/${token}`),
  qrMessage: (token, d) => req(`/q/${token}/message`, { json: d }),
  qrDropping: token => req(`/q/${token}/dropping`, { method: 'POST' }),
  qrThread: (token, secret) => req(`/q/${token}/t/${secret}`),

  threads: () => req('/threads'),
  thread: id => req(`/threads/${id}`),
  reply: (id, body) => req(`/threads/${id}/reply`, { json: { body } }),

  notifications: () => req('/notifications'),
  readNotifications: () => req('/notifications/read', { method: 'POST' }),

  // Photos need the Bearer header, so fetch the bytes and hand <img> an object URL.
  photo: async (kind, id) => URL.createObjectURL(await (await req(`/photos/${kind}/${id}`, { raw: true })).blob()),

  users: () => req('/admin/users'),
  createUser: d => req('/admin/users', { json: d }),
  updateUser: (id, d) => req(`/admin/users/${id}`, { method: 'PATCH', json: d }),
  flagged: () => req('/admin/flagged'),
  stats: () => req('/admin/stats'),
  expiring: () => req('/admin/expiring'),
  events: f => req('/admin/events' + qs(f)),
}
