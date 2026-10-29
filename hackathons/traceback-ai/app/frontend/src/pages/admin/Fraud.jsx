import { api } from '../../api.js'
import { FLAG_AFTER_REJECTIONS } from '../../constants.js'
import { timeAgo, useApi } from '../../lib.js'
import { Icon } from '../../components/icons.jsx'
import { Async, Badge, Empty, PageHead, StatusBadge, scoreTone } from '../../components/ui.jsx'

function Person({ entry, onUnflag }) {
  const u = entry.user
  return (
    <div className={`card p-5 ${u.flagged ? 'ring-2 ring-bad/30' : ''}`}>
      <div className="flex items-start gap-4 flex-wrap">
        <span className={`w-12 h-12 rounded-full grid place-items-center font-bold text-lg ${u.flagged ? 'bg-bad-soft text-bad' : 'bg-warn-soft text-warn'}`}>{u.name.split(' ').map(s => s[0]).join('')}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap"><p className="font-bold text-lg">{u.name}</p>{u.flagged ? <Badge tone="red"><Icon name="flag" size={13} />Flagged, claims blocked</Badge> : <Badge tone="amber">Watch: {FLAG_AFTER_REJECTIONS - u.rejected_claims} more rejection{FLAG_AFTER_REJECTIONS - u.rejected_claims === 1 ? '' : 's'} to flag</Badge>}</div>
          <p className="text-slate">{u.usn} · {u.email}</p>
        </div>
        <div className="text-right"><p className="text-4xl font-bold text-bad tabular">{u.rejected_claims}</p><p className="text-sm text-slate">rejected claims</p></div>
      </div>
      <ul className="mt-4 divide-y divide-line border-t border-line">
        {entry.claims.map(c => (
          <li key={c.id} className="py-2.5 flex items-center gap-3 text-[15px]">
            <Icon name={c.category} size={18} className="text-slate" />
            <span className="flex-1 truncate">{c.item_title} <span className="text-slate">#{c.item_id}</span></span>
            <span className="text-sm text-slate hidden sm:inline">{timeAgo(c.created_at)}</span>
            {c.score != null && <Badge tone={scoreTone(c.score)} className="tabular">{c.score}</Badge>}
            <StatusBadge kind="claim" status={c.status} />
          </li>
        ))}
      </ul>
      {u.flagged && <button className="btn btn-soft mt-4" onClick={() => onUnflag(u)}>Unflag after talking to them</button>}
    </div>
  )
}

export default function Fraud() {
  const q = useApi(api.flagged)
  async function unflag(u) {
    if (!confirm(`Unflag ${u.name}? They can claim again.`)) return
    try { await api.updateUser(u.id, { flagged: false }); q.reload(true) } catch (e) { alert(e.message) }
  }
  return (
    <div className="max-w-4xl">
      <PageHead title="Fraud panel" sub={`Accounts are flagged automatically after ${FLAG_AFTER_REJECTIONS} rejected claims. Flagged students can't submit new claims.`} />
      <Async q={q} rows={2} h="h-48">
        {d => (
          <>
            <h2 className="font-bold text-lg mb-3">Flagged <span className="text-slate font-semibold">({d.flagged.length})</span></h2>
            {d.flagged.length === 0 ? <Empty icon="shield" title="No flagged accounts" text="Nobody has hit the rejection limit." /> : <div className="space-y-4">{d.flagged.map(e => <Person key={e.user.id} entry={e} onUnflag={unflag} />)}</div>}
            <h2 className="font-bold text-lg mt-10 mb-3">Watchlist: 3+ rejections <span className="text-slate font-semibold">({d.watchlist.length})</span></h2>
            {d.watchlist.length === 0 ? <p className="text-slate">Nobody on the watchlist.</p> : <div className="space-y-4">{d.watchlist.map(e => <Person key={e.user.id} entry={e} onUnflag={unflag} />)}</div>}
          </>
        )}
      </Async>
    </div>
  )
}
