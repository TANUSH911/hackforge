import { useState } from 'react'
import { api } from '../../api.js'
import { useLang } from '../../i18n.js'
import { go } from '../../lib.js'
import { Icon } from '../../components/icons.jsx'
import { Notice, Photo } from '../../components/ui.jsx'

export default function Handover() {
  const { t } = useLang()
  const [code, setCode] = useState('')
  const [found, setFound] = useState(null)
  const [done, setDone] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [idChecked, setIdChecked] = useState(false)

  async function lookup(e) {
    e.preventDefault(); setBusy(true); setError(null)
    try { setFound(await api.handoverLookup(code)); setIdChecked(false) } catch (er) { setError(er.message) } finally { setBusy(false) }
  }
  async function complete() {
    setBusy(true); setError(null)
    try { setDone(await api.handover(code, idChecked)) } catch (er) { setError(er.message) } finally { setBusy(false) }
  }
  const reset = () => { setCode(''); setFound(null); setDone(null); setError(null) }

  if (done) return (
    <div className="max-w-md mx-auto text-center card p-8 pop">
      <div className="mx-auto w-24 h-24 rounded-full bg-ok text-white grid place-items-center shadow-lg shadow-green-900/20"><Icon name="check" size={52} stroke={2.6} /></div>
      <h1 className="text-3xl font-bold mt-5">{t('returned')}</h1>
      <p className="text-ink2 mt-2">{found.item.title} handed to {found.claimant.name} ({found.claimant.usn}). The custody log is updated.</p>
      <div className="grid grid-cols-2 gap-3 mt-6">
        <button className="btn btn-primary btn-lg" onClick={reset}>{t('handover')}</button>
        <button className="btn btn-ghost btn-lg" onClick={() => go(`/guard/item/${done.item_id}`)}>Custody log</button>
      </div>
    </div>
  )

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-[26px] sm:text-3xl font-bold tracking-tight">{t('handover')}</h1>
      {!found ? (
        <form className="card p-6 mt-5" onSubmit={lookup}>
          <label className="label text-base" htmlFor="code">{t('enter_code')}</label>
          <input id="code" className="input text-center text-4xl font-bold tracking-[0.4em] min-h-20 tabular" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus
            value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="••••••" />
          {error && <p className="text-bad font-semibold mt-3" role="alert">{error}</p>}
          <button className="btn btn-primary btn-lg w-full mt-5" disabled={busy || code.length !== 6}><Icon name="search" />{busy ? '…' : t('find')}</button>
          <p className="text-sm text-slate mt-4 text-center">The student sees this code (and a QR of it) under My claims after a guard approves their claim.</p>
        </form>
      ) : (
        <div className="space-y-4 mt-5 fade">
          {found.high_value && <Notice tone="amber" icon="alert"><p className="font-bold text-lg">{t('high_value')}</p></Notice>}
          <div className="card p-5 flex gap-4 items-center">
            <Photo kind="found" id={found.item.id} has={found.item.has_photo} alt={found.item.title} className="w-24 h-24 shrink-0" />
            <div className="min-w-0"><p className="text-xl font-bold">{found.item.title} #{found.item.id}</p><p className="text-ink2">{[found.item.colour, found.item.brand].filter(Boolean).join(' · ')}</p><p className="text-sm text-slate">{found.item.location}</p></div>
          </div>
          <div className="card p-5">
            <p className="label">{t('check_id')}</p>
            <p className="text-2xl font-bold">{found.claimant.name}</p>
            <p className="text-3xl font-mono font-bold tracking-wider text-primary-dark mt-1">{found.claimant.usn}</p>
            <label className="flex items-center gap-3 mt-4 min-h-12 rounded-xl bg-canvas px-4 cursor-pointer">
              <input type="checkbox" className="w-6 h-6 accent-[#15803d]" checked={idChecked} onChange={e => setIdChecked(e.target.checked)} />
              <span className="font-semibold">Name and USN on the college ID match</span>
            </label>
          </div>
          {error && <p className="text-bad font-semibold" role="alert">{error}</p>}
          <button className="btn btn-ok btn-lg w-full min-h-16 text-xl" disabled={busy || !idChecked} onClick={complete}><Icon name="gift" />{busy ? '…' : t('handed_over')}</button>
          <button className="btn btn-ghost w-full" onClick={reset}>Cancel</button>
        </div>
      )}
    </div>
  )
}
