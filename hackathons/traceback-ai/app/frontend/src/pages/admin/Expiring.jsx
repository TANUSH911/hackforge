import { useState } from 'react'
import { api } from '../../api.js'
import { go, useApi } from '../../lib.js'
import { Async, Badge, Notice, PageHead, Photo } from '../../components/ui.jsx'

export default function Expiring() {
  const q = useApi(api.expiring)
  const [busy, setBusy] = useState(null)
  async function dispose(id, action) {
    setBusy(id)
    try { await api.dispose(id, action); q.reload(true) } catch (e) { alert(e.message) } finally { setBusy(null) }
  }
  const expired = q.data?.filter(f => f.stage === 'expired').length || 0
  return (
    <div className="max-w-4xl">
      <PageHead title="Expiring items" sub="Reminder at 25 days at the desk. After 30 days with no approved claim, an item expires and can be donated or disposed." />
      {q.data && <div className="mb-5"><Notice tone={expired ? 'amber' : 'blue'} icon="clock"><b>{expired} expired</b> · {q.data.length - expired} in the reminder window (25 to 29 days)</Notice></div>}
      <Async q={q} rows={3} empty={{ icon: 'clock', title: 'Nothing is expiring', text: 'Items show up here after 25 days at the desk.' }}>
        {list => (
          <ul className="space-y-3">
            {list.map(f => (
              <li key={f.id} className="card p-4 flex items-center gap-4 flex-wrap">
                <button onClick={() => go(`/guard/item/${f.id}`)} className="shrink-0"><Photo kind="found" id={f.id} has={f.has_photo} alt={f.title} className="w-16 h-16" /></button>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold">{f.title} <span className="text-slate font-normal">#{f.id} · {[f.colour, f.brand].filter(Boolean).join(' ')}</span></p>
                  <p className="text-sm text-slate">{f.location} · {f.days_at_desk} days at the desk</p>
                </div>
                <Badge tone={f.stage === 'expired' ? 'red' : 'amber'}>{f.stage === 'expired' ? 'Expired' : `Day ${f.days_at_desk}`}</Badge>
                {f.stage === 'expired' && (
                  <div className="flex gap-2 w-full sm:w-auto">
                    <button className="btn btn-primary flex-1" disabled={busy === f.id} onClick={() => dispose(f.id, 'donated')}>Donate</button>
                    <button className="btn btn-ghost flex-1" disabled={busy === f.id} onClick={() => dispose(f.id, 'disposed')}>Dispose</button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Async>
    </div>
  )
}
