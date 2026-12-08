import { useEffect, useRef, useState } from 'react'
import { T, S, LEVEL } from './i18n.jsx'

// Tiny router: every screen has its own URL (path + query), so a refresh during the demo keeps your place.
export function usePath() {
  const get = () => location.pathname + location.search
  const [path, setPath] = useState(get)
  useEffect(() => { const f = () => setPath(get()); addEventListener('popstate', f); return () => removeEventListener('popstate', f) }, [])
  return path
}
export function go(to, replace = false) { history[replace ? 'replaceState' : 'pushState'](null, '', to); dispatchEvent(new PopStateEvent('popstate')) }

// Loading / error / data for any API call. `set` swaps in fresh data (e.g. the MealOut a PUT returns).
export function useApi(fn, deps) {
  const [s, setS] = useState({ loading: true })
  const load = () => { setS({ loading: true }); fn().then(data => setS({ data }), error => setS({ error })) }
  useEffect(load, deps)
  return { ...s, reload: load, set: data => setS({ data }) }
}

// Animate a number toward `to` (the iron count-up). Jumps straight there if the user prefers reduced motion.
export function useTween(to, ms = 900) {
  const [v, setV] = useState(0)
  const from = useRef(0)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { from.current = to; return setV(to) }
    const start = performance.now(), a = from.current
    let raf
    const step = t => {
      const k = Math.min(1, (t - start) / ms), e = 1 - Math.pow(1 - k, 3)
      from.current = a + (to - a) * e; setV(from.current)
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [to])
  return v
}

export const fmtServ = s => ({ 0.5: '½', 1: '1', 1.5: '1½', 2: '2', 2.5: '2½', 3: '3' })[s] ?? String(s)
export const fmtDate = iso => new Date(iso).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })

export const Skeleton = ({ rows = 2, h = 'h-20' }) => <div className="space-y-3" aria-busy="true">{Array.from({ length: rows }, (_, i) => <div key={i} className={`skel ${h}`} />)}</div>

export const ErrorBox = ({ error, retry }) => (
  <div className="card p-6 text-center" role="alert">
    <p className="font-semibold"><T {...S.wrong} /></p>
    <p className="text-stone mt-2">{error.message}</p>
    {retry && <button className="btn btn-ghost mt-4" onClick={retry}><T {...S.retry} one /></button>}
  </div>
)

export const LevelPill = ({ level, big = false }) => {
  const L = LEVEL[level]
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full font-semibold ${L.bg} ${L.text} ${big ? 'px-4 py-1.5 text-lg' : 'px-3 py-0.5 text-[15px]'}`}>
      <span lang="kn">{L.kn}</span><span aria-hidden="true" className="opacity-60">·</span><span lang="en">{L.en}</span>
    </span>
  )
}

// Bottom sheet inside the phone frame. Escape or the scrim closes it.
export function Sheet({ title, onClose, children, footer }) {
  useEffect(() => { const f = e => e.key === 'Escape' && onClose(); addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [onClose])
  return (
    <div className="fixed inset-0 z-40 flex flex-col justify-end" role="dialog" aria-modal="true">
      <button aria-label="Close" className="absolute inset-0 bg-espresso/45 fade-in cursor-default" onClick={onClose} />
      <div className="relative sheet-in bg-canvas rounded-t-[28px] max-h-[88%] flex flex-col shadow-2xl">
        <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-3 border-b border-hairline">
          <h2 className="font-display text-[26px] leading-tight">{title}</h2>
          <button onClick={onClose} className="shrink-0 size-12 rounded-full bg-white border border-hairline grid place-items-center" aria-label="Close"><Icon.x /></button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="px-6 py-4 border-t border-hairline bg-paper">{footer}</div>}
      </div>
    </div>
  )
}

export const Logo = ({ size = 36 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <circle cx="16" cy="16" r="15" fill="#fff" stroke="#4a4741" strokeWidth="1.6" />
    <circle cx="16" cy="16" r="10" fill="none" stroke="#e1dcd3" strokeWidth="1.4" />
    <path d="M16 8.5c3.2 3.8 4.8 6.6 4.8 8.7a4.8 4.8 0 0 1-9.6 0c0-2.1 1.6-4.9 4.8-8.7z" fill="#B3261E" />
    <path d="M14.2 17.6a2 2 0 0 0 1.8 2" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity=".8" />
  </svg>
)

const svg = (d, extra = {}) => (p) => (
  <svg width={p.size || 22} height={p.size || 22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={p.w || 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...extra}>{d}</svg>
)
export const Icon = {
  camera: svg(<><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" /><circle cx="12" cy="13.5" r="3.5" /></>),
  back: svg(<path d="M15 5l-7 7 7 7" />),
  next: svg(<path d="M9 5l7 7-7 7" />),
  plus: svg(<path d="M12 5v14M5 12h14" />),
  minus: svg(<path d="M5 12h14" />),
  check: svg(<path d="M5 12.5l4.5 4.5L19 7.5" />),
  x: svg(<path d="M6 6l12 12M18 6L6 18" />),
  swap: svg(<><path d="M7 4L3 8l4 4" /><path d="M3 8h14" /><path d="M17 20l4-4-4-4" /><path d="M21 16H7" /></>),
  cup: svg(<><path d="M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5V9z" /><path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H17" /><path d="M8 3c0 1.5 1 1.5 1 3M12 3c0 1.5 1 1.5 1 3" /></>),
  leaf: svg(<><path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15" /><path d="M5 19l7-7" /></>),
  book: svg(<><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5z" /><path d="M4 19a2 2 0 0 1 2-2h13" /></>),
  heart: svg(<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />),
  plate: svg(<><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /></>),
}
