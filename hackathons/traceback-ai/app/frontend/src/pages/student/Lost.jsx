import { useState } from 'react'
import { api } from '../../api.js'
import { CATEGORIES, CAT_LABEL, LOCATIONS } from '../../constants.js'
import { fmtDate, go, resizeImage, timeAgo, useApi } from '../../lib.js'
import { Icon } from '../../components/icons.jsx'
import { Async, Badge, CatIcon, Field, Notice, PageHead, Select } from '../../components/ui.jsx'

const today = () => new Date().toISOString().slice(0, 10)

export function ReportLost() {
  const vault = useApi(api.vault)
  const [f, setF] = useState({ category: '', description: '', colour: '', brand: '', location: '', lost_at: today(), vault_item_id: '' })
  const [photo, setPhoto] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [done, setDone] = useState(null)
  const set = k => v => setF(p => ({ ...p, [k]: v }))

  function pickVault(id) {
    const v = vault.data?.find(x => x.id === Number(id))
    setF(p => ({ ...p, vault_item_id: id, ...(v ? { category: v.category, description: p.description || [v.name, v.marks].filter(Boolean).join('. ') } : {}) }))
  }
  async function submit(e) {
    e.preventDefault(); setError(null)
    if (!f.category) return setError('Pick a category.')
    setBusy(true)
    const fd = new FormData()
    Object.entries(f).forEach(([k, v]) => fd.append(k, v))
    try { if (photo) fd.append('photo', await resizeImage(photo)); setDone(await api.reportLost(fd)) } catch (er) { setError(er.message) } finally { setBusy(false) }
  }

  if (done) return (
    <div className="max-w-lg mx-auto text-center card p-8 pop">
      <div className="mx-auto w-16 h-16 rounded-full bg-primary-soft text-primary grid place-items-center"><Icon name="bell" size={30} /></div>
      <h1 className="text-2xl font-bold mt-4">{done.matches_found ? `${done.matches_found} possible match${done.matches_found > 1 ? 'es' : ''} already!` : "We're watching for it"}</h1>
      <p className="text-ink2 mt-2">{done.matches_found ? 'Check the alert on your home page and claim it.' : "When a similar item is handed in, you'll get an alert right away."}</p>
      <div className="flex gap-3 justify-center mt-6"><button className="btn btn-primary" onClick={() => go('/home')}>Go to home</button><button className="btn btn-ghost" onClick={() => go('/lost')}>My lost reports</button></div>
    </div>
  )

  return (
    <div className="max-w-2xl">
      <PageHead title="Report a lost item" sub="We match it against everything handed in over the last 14 days and alert you when something similar arrives." />
      <form className="space-y-5" onSubmit={submit}>
        {vault.data?.length > 0 && (
          <div className="card p-5">
            <Field label="Is it in your Vault?" hint="Picking it fills the form and lets guards check the serial number.">
              <Select value={f.vault_item_id} onChange={pickVault} options={vault.data.map(v => [String(v.id), v.name])} placeholder="No, describe it below" />
            </Field>
          </div>
        )}
        <div className="card p-5 space-y-5">
          <Field label="Category">
            <Select value={f.category} onChange={set('category')} options={CATEGORIES.map(c => [c.key, c.label])} placeholder="Choose a category" required />
          </Field>
          <Field label="Description" hint="Colour, brand, stickers, what was inside. Be specific: it helps matching.">
            <textarea className="input" required minLength={10} value={f.description} onChange={e => set('description')(e.target.value)} placeholder="Black Samsung Galaxy S23 with a BTS wallpaper, black Spigen case" />
          </Field>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Colour"><input className="input" value={f.colour} onChange={e => set('colour')(e.target.value)} /></Field>
            <Field label="Brand"><input className="input" value={f.brand} onChange={e => set('brand')(e.target.value)} /></Field>
            <Field label="Where did you lose it?"><Select value={f.location} onChange={set('location')} options={LOCATIONS} placeholder="Not sure" /></Field>
            <Field label="When?"><input type="date" className="input" max={today()} value={f.lost_at} onChange={e => set('lost_at')(e.target.value)} /></Field>
          </div>
          <Field label="Old photo (optional)" hint="Only you and the guards can see it.">
            <input type="file" accept="image/*" className="input py-2.5" onChange={e => setPhoto(e.target.files[0] || null)} />
          </Field>
        </div>
        {error && <p className="text-bad font-semibold" role="alert">{error}</p>}
        <button className="btn btn-primary btn-lg w-full" disabled={busy}>{busy ? 'Saving…' : 'Report lost item'}</button>
      </form>
    </div>
  )
}

export function MyLost() {
  const q = useApi(api.myLost)
  async function close(id) {
    try { await api.closeLost(id); q.reload(true) } catch (e) { alert(e.message) }
  }
  return (
    <div className="max-w-3xl">
      <PageHead title="My lost reports" sub="Open reports are matched against every new found item." action={<button className="btn btn-primary" onClick={() => go('/report/lost')}><Icon name="plus" size={18} />New report</button>} />
      <Async q={q} empty={{ icon: 'file', title: 'No lost reports', text: 'Lost something? Report it and get an alert when it turns up.', action: <button className="btn btn-primary" onClick={() => go('/report/lost')}>Report a lost item</button> }}>
        {list => (
          <ul className="space-y-4">
            {list.map(l => (
              <li key={l.id} className="card p-5">
                <div className="flex items-start gap-4">
                  <CatIcon cat={l.category} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap"><p className="font-semibold">{CAT_LABEL[l.category]}</p><Badge tone={l.status === 'open' ? 'blue' : 'gray'}>{l.status === 'open' ? 'Open' : 'Closed'}</Badge></div>
                    <p className="text-ink2 mt-1">{l.description}</p>
                    <p className="text-sm text-slate mt-1">{l.location || 'Place not sure'} · lost {fmtDate(l.lost_at)} · reported {timeAgo(l.created_at)}</p>
                  </div>
                  {l.status === 'open' && <button className="btn btn-ghost shrink-0 hidden sm:inline-flex" onClick={() => close(l.id)}>I found it</button>}
                </div>
                {l.status === 'open' && l.matches.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {l.matches.map(m => (
                      <div key={m.id} className="rounded-xl bg-primary-soft p-3 flex items-center gap-3 flex-wrap">
                        <Icon name="bell" className="text-primary" />
                        <p className="flex-1 min-w-0 text-primary-dark font-medium">Possible match: {m.title} at {m.location}, {timeAgo(m.found_at)}</p>
                        {m.item_status === 'at_desk' ? <button className="btn btn-primary" onClick={() => go(`/claim/${m.found_id}`)}>Claim it</button> : <Badge tone="amber">Being dropped at the desk</Badge>}
                      </div>
                    ))}
                  </div>
                )}
                {l.status === 'open' && <button className="btn btn-ghost w-full mt-4 sm:hidden" onClick={() => close(l.id)}>I found it, close report</button>}
              </li>
            ))}
          </ul>
        )}
      </Async>
      <div className="mt-6"><Notice icon="lock">Tip: register valuables in your Vault. A serial number is strong proof when you claim.</Notice></div>
    </div>
  )
}
