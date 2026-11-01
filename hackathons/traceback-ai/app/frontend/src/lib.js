import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { TOKEN_KEY, USER_KEY } from './constants.js'

// Tiny router: every screen has its own URL, so a refresh during the demo keeps your place.
// useSyncExternalStore keeps path and user updates in the same render (no flash of "logged out" on login).
const subPath = cb => { addEventListener('popstate', cb); return () => removeEventListener('popstate', cb) }
export const usePath = () => useSyncExternalStore(subPath, () => location.pathname)
export function go(to, { replace = false } = {}) {
  history[replace ? 'replaceState' : 'pushState'](null, '', to)
  dispatchEvent(new PopStateEvent('popstate'))
  scrollTo(0, 0)
}

// Loading / error / data for any API call. reload(true) refreshes silently (used by polling).
export function useApi(fn, deps = []) {
  const [s, setS] = useState({ loading: true })
  const alive = useRef(true)
  const load = (silent = false) => {
    if (!silent) setS({ loading: true })
    fn().then(data => alive.current && setS({ data }), error => alive.current && !silent && setS({ error }))
  }
  useEffect(() => { alive.current = true; load(); return () => { alive.current = false } }, deps)
  return { ...s, reload: load }
}

// Same as useApi but refreshes every `ms` (notifications, messages). No websockets by design.
export function usePoll(fn, ms, deps = []) {
  const q = useApi(fn, deps)
  useEffect(() => { const t = setInterval(() => q.reload(true), ms); return () => clearInterval(t) }, deps)
  return q
}

// Auth state lives in localStorage so a refresh keeps you logged in.
export function getUser() { try { return JSON.parse(localStorage.getItem(USER_KEY)) } catch { return null } }
export function setSession(token, user) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user)); else { localStorage.removeItem(USER_KEY); localStorage.removeItem(TOKEN_KEY) }
  dispatchEvent(new Event('auth'))
}
const subUser = cb => { addEventListener('auth', cb); addEventListener('storage', cb); return () => { removeEventListener('auth', cb); removeEventListener('storage', cb) } }
export function useUser() {
  const raw = useSyncExternalStore(subUser, () => localStorage.getItem(USER_KEY))
  return useMemo(() => { try { return JSON.parse(raw) } catch { return null } }, [raw])
}
export const homeFor = role => ({ student: '/home', guard: '/guard', admin: '/admin/analytics' }[role] || '/')

export function timeAgo(iso) {
  const s = (Date.now() - new Date(iso)) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  const d = Math.floor(s / 86400)
  return d === 1 ? 'yesterday' : `${d} days ago`
}
export const fmtDate = iso => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
export const fmtDateTime = iso => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
export const daysSince = iso => Math.floor((Date.now() - new Date(iso)) / 864e5)

// Resize in the browser before upload (plan: max 2 MB). Returns a JPEG Blob that keeps the file name.
export async function resizeImage(file, max = 1024) {
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('That file is not an image.')); i.src = URL.createObjectURL(file) })
  const k = Math.min(1, max / Math.max(img.width, img.height))
  const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
  URL.revokeObjectURL(img.src)
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.8))
  return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })
}

export const AI_SOURCE = {
  gemini: 'Gemini AI',
  cache: 'Saved answer (demo ones are pre-written)',
  fallback: 'Basic match (AI offline)',
  unavailable: 'AI offline',
  mock: 'Demo AI result (mock)',
}
