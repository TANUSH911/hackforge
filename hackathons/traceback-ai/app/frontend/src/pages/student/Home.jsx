import { useState } from 'react'
import { api } from '../../api.js'
import { CATEGORIES, LOCATIONS } from '../../constants.js'
import { go, timeAgo, useApi } from '../../lib.js'
import { Icon } from '../../components/icons.jsx'
import { Async, CatIcon, Notice, Select } from '../../components/ui.jsx'

function Alerts() {
  const q = useApi(api.myMatches)
  if (q.loading || q.error || !q.data.length) return null
  return (
    <section className="mb-8 space-y-3" aria-label="Match alerts">
      {q.data.map(m => (
        <div key={m.id} className="rounded-2xl bg-gradient-to-r from-primary to-sky-600 text-white p-5 flex flex-col sm:flex-row sm:items-center gap-4 shadow-lg shadow-sky-900/10 pop">
          <span className="w-12 h-12 rounded-xl bg-white/15 grid place-items-center shrink-0"><Icon name={m.category} size={24} /></span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-sky-100">Possible match for your lost report · {timeAgo(m.created_at)}</p>
            <p className="text-lg font-semibold mt-0.5">{m.message}</p>
          </div>
          {m.item_status === 'at_desk'
            ? <button className="btn bg-white text-primary-dark hover:bg-sky-50 shrink-0" onClick={() => go(`/claim/${m.found_id}`)}>This might be mine</button>
            : <span className="text-sm font-semibold bg-white/15 rounded-full px-3 py-1.5 shrink-0">Being dropped at the desk</span>}
        </div>
      ))}
    </section>
  )
}

export default function StudentHome({ user }) {
  const [cat, setCat] = useState('')
  const [loc, setLoc] = useState('')
  const q = useApi(() => api.feed({ category: cat, location: loc }), [cat, loc])
  return (
    <>
      <div className="flex items-end justify-between gap-4 flex-wrap mb-6">
        <div>
          <h1 className="text-[26px] sm:text-3xl font-bold tracking-tight">Hi {user.name.split(' ')[0]}</h1>
          <p className="text-slate mt-1">Items handed in at the security desk. Details stay hidden until you prove it's yours.</p>
        </div>
        <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto">
          <button className="btn btn-primary px-3 sm:px-5" onClick={() => go('/report/lost')}><Icon name="search" size={18} />I lost it</button>
          <button className="btn btn-ghost px-3 sm:px-5" onClick={() => go('/report/found')}><Icon name="plus" size={18} />I found it</button>
        </div>
      </div>

      <Alerts />

      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1" role="group" aria-label="Filter by category">
        <button className="chip" aria-pressed={!cat} onClick={() => setCat('')}>All</button>
        {CATEGORIES.filter(c => c.key !== 'id_card').map(c => <button key={c.key} className="chip" aria-pressed={cat === c.key} onClick={() => setCat(cat === c.key ? '' : c.key)}><Icon name={c.key} size={16} />{c.label}</button>)}
      </div>
      <div className="flex items-center gap-3 mt-3 mb-5">
        <Select className="max-w-xs" value={loc} onChange={setLoc} options={LOCATIONS} placeholder="Anywhere on campus" aria-label="Filter by place" />
        {q.data && <span className="text-slate text-sm">{q.data.length} item{q.data.length === 1 ? '' : 's'} at the desk</span>}
      </div>

      <Async q={q} rows={4} empty={{ icon: 'search', title: 'Nothing matches yet', text: cat || loc ? 'Try another category or place.' : 'No items at the desk right now.', action: <button className="btn btn-soft" onClick={() => go('/report/lost')}>Report what you lost and get an alert</button> }}>
        {items => (
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {items.map(it => (
              <li key={it.id}>
                <button className="card p-4 w-full text-left flex items-center gap-4 hover:border-sky-300 hover:shadow-md transition group" onClick={() => go(`/claim/${it.id}`)}>
                  <CatIcon cat={it.category} />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{it.title}</p>
                    <p className="text-sm text-slate flex items-center gap-1 mt-0.5"><Icon name="pin" size={14} />{it.location} · {timeAgo(it.found_at)}</p>
                  </div>
                  <span className="text-primary opacity-60 group-hover:opacity-100"><Icon name="chevron" /></span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Async>
      <div className="mt-8"><Notice icon="eyeoff">You see only the category, place and date. Colour, brand, photos and secret marks stay hidden so only the real owner can describe them.</Notice></div>
    </>
  )
}
