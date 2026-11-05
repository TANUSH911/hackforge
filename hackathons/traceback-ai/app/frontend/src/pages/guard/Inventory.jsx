import { useEffect, useState } from 'react'
import { api } from '../../api.js'
import { useLang } from '../../i18n.js'
import { go, timeAgo, useApi } from '../../lib.js'
import { Icon } from '../../components/icons.jsx'
import { Async, Badge, Photo, StatusBadge } from '../../components/ui.jsx'

const STATUSES = ['at_desk', 'awaiting_dropoff', 'reserved', 'returned', 'expired']

export default function Inventory() {
  const { t } = useLang()
  const [status, setStatus] = useState('at_desk')
  const [text, setText] = useState('')
  const [search, setSearch] = useState('')
  useEffect(() => { const h = setTimeout(() => setSearch(text), 300); return () => clearTimeout(h) }, [text])
  const q = useApi(() => api.found({ status, q: search }), [status, search])
  return (
    <>
      <h1 className="text-[26px] sm:text-3xl font-bold tracking-tight">{t('inventory')}</h1>
      <div className="relative mt-5">
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate"><Icon name="search" /></span>
        <input className="input pl-12 min-h-14 text-[17px]" placeholder={`${t('search')}: title, colour, brand, hidden details, USN`} value={text} onChange={e => setText(e.target.value)} aria-label={t('search')} />
      </div>
      <div className="flex gap-2 overflow-x-auto no-scrollbar mt-3 pb-1" role="group" aria-label="Status">
        {STATUSES.map(s => <button key={s} className="chip" aria-pressed={status === s} onClick={() => setStatus(s)}>{t('st_' + s)}</button>)}
        <button className="chip" aria-pressed={!status} onClick={() => setStatus('')}>{t('all')}</button>
      </div>
      <div className="mt-5">
        <Async q={q} rows={5} empty={{ icon: 'box', title: t('nothing'), text: search ? 'Try a different search.' : null }}>
          {list => (
            <ul className="space-y-3">
              {list.map(f => (
                <li key={f.id}>
                  <button className="card p-3 sm:p-4 w-full text-left flex items-center gap-4 hover:border-primary/60 transition" onClick={() => go(`/guard/item/${f.id}`)}>
                    <Photo kind="found" id={f.id} has={f.has_photo} alt={f.title} className="w-16 h-16 sm:w-20 sm:h-20 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap"><p className="font-semibold">{f.title}</p><span className="text-ink2">{[f.colour, f.brand].filter(Boolean).join(' · ')}</span></div>
                      <p className="text-sm text-slate truncate mt-0.5">{f.is_id_card ? `USN ${f.usn || 'unknown'}` : f.hidden_details}</p>
                      <p className="text-sm text-slate mt-0.5">{f.location} · {timeAgo(f.found_at)} · #{f.id}</p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <StatusBadge status={f.status} t={t} />
                      {f.pending_claims > 0 && <Badge tone="amber">{f.pending_claims} {t('pending')}</Badge>}
                      {f.status === 'at_desk' && f.days_at_desk >= 25 && <Badge tone="red">{f.days_at_desk}d</Badge>}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Async>
      </div>
    </>
  )
}
