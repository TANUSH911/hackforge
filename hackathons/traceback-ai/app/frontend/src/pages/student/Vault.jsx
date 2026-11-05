import { useState } from 'react'
import { api } from '../../api.js'
import { CATEGORIES } from '../../constants.js'
import { go, resizeImage, useApi } from '../../lib.js'
import { Icon, Logo } from '../../components/icons.jsx'
import { Async, Badge, Field, Notice, PageHead, Photo, QR, Select } from '../../components/ui.jsx'

const qrUrl = token => `${location.origin}/q/${token}`

function AddForm({ onAdded, onCancel }) {
  const [f, setF] = useState({ name: '', category: '', serial: '', marks: '' })
  const [photo, setPhoto] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const set = k => v => setF(p => ({ ...p, [k]: v }))
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError(null)
    const fd = new FormData(); Object.entries(f).forEach(([k, v]) => fd.append(k, v))
    try { if (photo) fd.append('photo', await resizeImage(photo)); onAdded(await api.addVault(fd)) } catch (er) { setError(er.message) } finally { setBusy(false) }
  }
  return (
    <form className="card p-5 space-y-4 fade" onSubmit={submit}>
      <p className="font-semibold text-lg">Register a valuable</p>
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Name"><input className="input" required value={f.name} onChange={e => set('name')(e.target.value)} placeholder="Casio fx-991ES Plus" /></Field>
        <Field label="Category"><Select value={f.category} onChange={set('category')} options={CATEGORIES.map(c => [c.key, c.label])} placeholder="Choose" required /></Field>
        <Field label="Serial no. / IMEI" hint="Strong proof when you claim. Never shown to finders."><input className="input" value={f.serial} onChange={e => set('serial')(e.target.value)} /></Field>
        <Field label="Photo (optional)"><input type="file" accept="image/*" className="input py-2.5" onChange={e => setPhoto(e.target.files[0] || null)} /></Field>
      </div>
      <Field label="Identifying marks"><textarea className="input" value={f.marks} onChange={e => set('marks')(e.target.value)} placeholder="Blue tape on the lid, initials under the battery cover" /></Field>
      {error && <p className="text-bad font-semibold" role="alert">{error}</p>}
      <div className="flex gap-3"><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Add to Vault'}</button><button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button></div>
    </form>
  )
}

export function Vault() {
  const q = useApi(api.vault)
  const [adding, setAdding] = useState(false)
  async function remove(v) {
    if (!confirm(`Remove ${v.name} from your Vault? Its QR sticker will stop working.`)) return
    try { await api.deleteVault(v.id); q.reload(true) } catch (e) { alert(e.message) }
  }
  return (
    <>
      <PageHead title="My Vault" sub="Register valuables before you lose them. Each gets a QR sticker: whoever finds it can message you without seeing your name."
        action={<div className="flex gap-2">{q.data?.length > 0 && <button className="btn btn-ghost" onClick={() => go('/vault/stickers')}><Icon name="printer" size={18} />Print stickers</button>}<button className="btn btn-primary" onClick={() => setAdding(true)}><Icon name="plus" size={18} />Add item</button></div>} />
      {adding && <div className="mb-6"><AddForm onCancel={() => setAdding(false)} onAdded={() => { setAdding(false); q.reload(true) }} /></div>}
      <Async q={q} rows={2} h="h-40" empty={{ icon: 'lock', title: 'Your Vault is empty', text: 'Add your phone, laptop or calculator. A serial number makes claims much faster.', action: !adding && <button className="btn btn-primary" onClick={() => setAdding(true)}>Add your first item</button> }}>
        {list => (
          <ul className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {list.map(v => (
              <li key={v.id} className="card p-5 flex gap-4">
                {v.has_photo ? <Photo kind="vault" id={v.id} alt={v.name} className="w-24 h-24 shrink-0" /> : <div className="w-24 h-24 shrink-0 rounded-xl bg-primary-soft text-primary grid place-items-center"><Icon name={v.category} size={34} /></div>}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-lg leading-tight">{v.name}</p>
                  {v.serial && <p className="text-sm text-slate mt-1">Serial <span className="font-mono break-all">{v.serial}</span></p>}
                  {v.marks && <p className="text-[15px] text-ink2 mt-1">{v.marks}</p>}
                  <div className="flex flex-wrap items-center gap-x-2 mt-3">
                    <Badge tone="blue"><Icon name="qr" size={14} />QR active</Badge>
                    <button className="text-sm font-semibold text-primary min-h-9" onClick={() => go(`/q/${v.qr_token}`)}>Preview finder page</button>
                  </div>
                </div>
                <div className="flex flex-col items-end justify-between">
                  <QR value={qrUrl(v.qr_token)} size={64} />
                  <button className="w-10 h-10 grid place-items-center rounded-lg text-slate hover:text-bad hover:bg-bad-soft" onClick={() => remove(v)} aria-label={`Remove ${v.name}`}><Icon name="trash" size={18} /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Async>
    </>
  )
}

export function Stickers() {
  const q = useApi(api.vault)
  return (
    <>
      <div className="no-print">
        <PageHead back="/vault" title="QR stickers" sub="Print on sticker paper, cut along the dashed lines and stick one on each item." action={<button className="btn btn-primary" onClick={() => print()}><Icon name="printer" size={18} />Print</button>} />
        <div className="mb-6"><Notice icon="eyeoff">The sticker holds a random code, not your name. Finders see only "this belongs to a BMSCE student".</Notice></div>
      </div>
      <Async q={q} rows={2} h="h-48" empty={{ icon: 'qr', title: 'No stickers yet', text: 'Add items to your Vault first.', action: <button className="btn btn-primary" onClick={() => go('/vault')}>Go to Vault</button> }}>
        {list => (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 print:gap-0 print:grid-cols-3">
            {list.flatMap(v => [v, v]).map((v, i) => (
              <div key={i} className="sticker bg-white text-night border-2 border-dashed border-slate-300 rounded-2xl print:rounded-none p-4 flex flex-col items-center text-center">
                <div className="flex items-center gap-1.5"><Logo size={18} /><span className="text-xs font-bold">TraceBack<span className="text-primary">AI</span></span></div>
                <QR value={qrUrl(v.qr_token)} size={120} className="mt-2" />
                <p className="font-bold mt-2 leading-tight">Found this? Scan me</p>
                <p className="text-xs text-steel mt-0.5">No login needed · BMSCE</p>
                <p className="text-[11px] text-steel mt-1 truncate max-w-full">{v.name}</p>
              </div>
            ))}
          </div>
        )}
      </Async>
    </>
  )
}
