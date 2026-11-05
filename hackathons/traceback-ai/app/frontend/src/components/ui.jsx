import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import { api } from '../api.js'
import { CAT_LABEL } from '../constants.js'
import { go } from '../lib.js'
import { Icon } from './icons.jsx'

export const Skeleton = ({ rows = 3, h = 'h-20' }) => <div className="space-y-3" aria-busy="true" aria-label="Loading">{Array.from({ length: rows }, (_, i) => <div key={i} className={`skel ${h}`} />)}</div>

export function ErrorBox({ error, retry }) {
  return (
    <div className="card p-6 text-center fade" role="alert">
      <div className="mx-auto w-11 h-11 rounded-full bg-bad-soft text-bad grid place-items-center"><Icon name="alert" /></div>
      <p className="font-semibold mt-3">{error.status === 403 ? "You can't open this" : error.status === 404 ? 'Not found' : 'Something went wrong'}</p>
      <p className="text-slate mt-1">{error.message}</p>
      {retry && error.status !== 403 && error.status !== 404 && <button className="btn btn-soft mt-4" onClick={() => retry()}>Try again</button>}
    </div>
  )
}

export function Empty({ icon = 'inbox', title, text, action }) {
  return (
    <div className="card p-8 text-center fade">
      <div className="mx-auto w-12 h-12 rounded-full bg-primary-soft text-primary grid place-items-center"><Icon name={icon} size={22} /></div>
      <p className="font-semibold mt-3">{title}</p>
      {text && <p className="text-slate mt-1 max-w-sm mx-auto">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

// Loading / error / empty / data for one useApi() result.
export function Async({ q, children, empty, rows, h }) {
  if (q.loading) return <Skeleton rows={rows} h={h} />
  if (q.error) return <ErrorBox error={q.error} retry={q.reload} />
  if (empty && Array.isArray(q.data) && q.data.length === 0) return <Empty {...empty} />
  return children(q.data)
}

const TONES = { blue: 'bg-primary-soft text-primary-dark', green: 'bg-ok-soft text-ok', amber: 'bg-warn-soft text-warn', red: 'bg-bad-soft text-bad', gray: 'bg-white/5 text-ink2', dark: 'bg-ink text-night' }
export const Badge = ({ tone = 'gray', children, className = '' }) => <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-sm font-semibold whitespace-nowrap ${TONES[tone]} ${className}`}>{children}</span>

const ITEM_STATUS = { at_desk: ['At desk', 'blue'], awaiting_dropoff: ['Awaiting drop-off', 'amber'], reserved: ['Reserved', 'dark'], returned: ['Returned', 'green'], expired: ['Expired', 'red'], donated: ['Donated', 'gray'], disposed: ['Disposed', 'gray'] }
const CLAIM_STATUS = { pending: ['Under review', 'amber'], approved: ['Approved', 'green'], rejected: ['Not approved', 'red'], closed: ['Closed', 'gray'], handed_over: ['Collected', 'blue'] }
export function StatusBadge({ status, kind = 'item', t }) {
  const [txt, tone] = (kind === 'claim' ? CLAIM_STATUS : ITEM_STATUS)[status] || [status, 'gray']
  return <Badge tone={tone}>{t && kind === 'item' ? t('st_' + status) : txt}</Badge>
}

export function CatIcon({ cat, size = 'md' }) {
  const s = { sm: ['w-9 h-9', 18], md: ['w-12 h-12', 22], lg: ['w-16 h-16', 30] }[size]
  return <span className={`${s[0]} shrink-0 rounded-xl bg-primary-soft text-primary grid place-items-center`} title={CAT_LABEL[cat]}><Icon name={cat} size={s[1]} /></span>
}

export function PageHead({ title, sub, back, action }) {
  return (
    <div className="mb-6">
      {back && <button className="text-primary font-semibold inline-flex items-center gap-1 mb-3 min-h-10" onClick={() => (typeof back === 'string' ? go(back) : history.back())}><Icon name="back" size={18} /> Back</button>}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <span className="block w-10 h-1 rounded-full bg-primary mb-3" aria-hidden="true" />
          <h1 className="text-[26px] sm:text-3xl tracking-tight leading-tight">{title}</h1>
          {sub && <p className="text-slate mt-1.5 max-w-2xl">{sub}</p>}
        </div>
        {action}
      </div>
    </div>
  )
}

export const Field = ({ label, hint, children, htmlFor }) => (
  <div>
    <label className="label" htmlFor={htmlFor}>{label}</label>
    {children}
    {hint && <p className="text-sm text-slate mt-1.5">{hint}</p>}
  </div>
)

export const Notice = ({ tone = 'blue', icon = 'shield', children }) => {
  const c = { blue: 'bg-primary-soft text-primary-dark border-primary/30', amber: 'bg-warn-soft text-warn border-warn/30', red: 'bg-bad-soft text-bad border-bad/30', green: 'bg-ok-soft text-ok border-ok/30' }[tone]
  return <div className={`flex gap-3 items-start rounded-xl border p-4 ${c}`}><Icon name={icon} className="mt-0.5 shrink-0" /><div className="min-w-0">{children}</div></div>
}

// Authenticated photo (found photos are staff-only; vault/lost photos owner-only).
export function Photo({ kind, id, alt, className = '', has = true }) {
  const [s, setS] = useState({ loading: true })
  useEffect(() => {
    if (!has) return setS({})
    let url, alive = true
    setS({ loading: true })
    api.photo(kind, id).then(u => { url = u; alive && setS({ url: u }) }, e => alive && setS({ error: e }))
    return () => { alive = false; if (url?.startsWith('blob:')) URL.revokeObjectURL(url) }
  }, [kind, id, has])
  if (s.loading) return <div className={`skel ${className}`} />
  if (!s.url) return <div className={`bg-white/5 text-slate grid place-items-center text-sm rounded-xl ${className}`}>No photo</div>
  return <img src={s.url} alt={alt} className={`object-cover bg-white/5 rounded-xl ${className}`} />
}

export function QR({ value, size = 160, className = '' }) {
  const [src, setSrc] = useState(null)
  useEffect(() => { QRCode.toDataURL(value, { width: size * 2, margin: 1, color: { dark: '#161616', light: '#ffffff' } }).then(setSrc) }, [value, size])
  return src ? <img src={src} width={size} height={size} alt="QR code" className={className} /> : <div className="skel" style={{ width: size, height: size }} />
}

// Big animated score ring for the claim review "wow" moment.
export function ScoreRing({ score, size = 168 }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (score == null) return
    const t0 = performance.now()
    let raf
    const step = t => { const k = Math.min(1, (t - t0) / 900); setN(Math.round(score * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(step) }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [score])
  const color = score >= 75 ? 'stroke-ok' : score >= 40 ? 'stroke-warn' : 'stroke-bad'
  const r = 70, C = 2 * Math.PI * r
  return (
    <svg width={size} height={size} viewBox="0 0 168 168" role="img" aria-label={`Score ${score} out of 100`}>
      <circle cx="84" cy="84" r={r} fill="none" className="stroke-line" strokeWidth="14" />
      <circle cx="84" cy="84" r={r} fill="none" className={color} strokeWidth="14" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - n / 100)} transform="rotate(-90 84 84)" />
      <text x="84" y="92" textAnchor="middle" fontSize="48" fontWeight="700" className="tabular fill-ink">{score == null ? '–' : n}</text>
      <text x="84" y="116" textAnchor="middle" fontSize="13" className="fill-slate">out of 100</text>
    </svg>
  )
}
export const scoreTone = s => (s == null ? 'gray' : s >= 75 ? 'green' : s >= 40 ? 'amber' : 'red')

export function Select({ value, onChange, options, placeholder, className = '', ...rest }) {
  return (
    <select className={`input ${className}`} value={value} onChange={e => onChange(e.target.value)} {...rest}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map(o => Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o} value={o}>{o}</option>)}
    </select>
  )
}

export function Stat({ label, value, sub, tone }) {
  return (
    <div className="card p-5">
      <p className="text-sm font-semibold text-slate">{label}</p>
      <p className={`text-4xl font-bold mt-1 tabular ${tone === 'green' ? 'text-ok' : tone === 'red' ? 'text-bad' : 'text-ink'}`}>{value}</p>
      {sub && <p className="text-sm text-slate mt-1">{sub}</p>}
    </div>
  )
}
