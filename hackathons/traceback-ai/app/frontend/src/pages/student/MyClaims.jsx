import { api } from '../../api.js'
import { DESK, MAX_ATTEMPTS } from '../../constants.js'
import { go, timeAgo, useApi } from '../../lib.js'
import { Async, CatIcon, PageHead, QR, StatusBadge } from '../../components/ui.jsx'

export default function MyClaims({ user }) {
  const q = useApi(api.myClaims)
  return (
    <div className="max-w-3xl">
      <PageHead title="My claims" sub="We never show scores. A guard decides each claim." />
      <Async q={q} empty={{ icon: 'shield', title: 'No claims yet', text: 'When you claim an item, it shows up here with its status.', action: <button className="btn btn-primary" onClick={() => go('/home')}>Browse found items</button> }}>
        {list => (
          <ul className="space-y-4">
            {list.map(c => (
              <li key={c.id} className={`card overflow-hidden ${c.status === 'approved' ? 'ring-2 ring-ok/40' : ''}`}>
                <div className="p-5 flex items-center gap-4">
                  <CatIcon cat={c.item.category} />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold">{c.item.title}</p>
                    <p className="text-sm text-slate">{c.item.location} · claimed {timeAgo(c.created_at)}{c.attempt_no ? ` · attempt ${c.attempt_no} of ${MAX_ATTEMPTS}` : ''}</p>
                  </div>
                  <StatusBadge kind="claim" status={c.status} />
                </div>
                {c.status === 'approved' && c.handover_code && (
                  <div className="border-t border-line bg-ok-soft/40 p-5 flex flex-col sm:flex-row items-center gap-6 fade">
                    <div className="bg-white p-2 rounded-xl border border-line"><QR value={c.handover_code} size={132} /></div>
                    <div className="text-center sm:text-left">
                      <p className="text-sm font-semibold text-ok">Approved. Your handover code</p>
                      <p className="text-5xl font-bold tracking-[0.2em] tabular mt-1">{c.handover_code}</p>
                      <p className="text-ink2 mt-2">Show this code and your college ID at the <b>{DESK}</b>. The guard checks both before handing it over.</p>
                    </div>
                  </div>
                )}
                {c.status === 'rejected' && <p className="border-t border-line px-5 py-3 text-ink2 text-[15px]">Not approved{c.reject_reason ? `: ${c.reject_reason}` : ''}. {user.flagged ? 'Your account is on hold, so new claims are paused. Please meet the campus admin with your college ID.' : c.attempts_left > 0 && c.item.status === 'at_desk' ? <>You have {c.attempts_left} attempt{c.attempts_left > 1 ? 's' : ''} left. <button className="text-primary font-semibold" onClick={() => go(`/claim/${c.item.id}`)}>Try again</button></> : c.attempts_left > 0 ? 'This item is no longer available.' : 'No attempts left for this item.'}</p>}
                {c.status === 'closed' && <p className="border-t border-line px-5 py-3 text-ink2 text-[15px]">Closed because the item went to its verified owner. This doesn't count against you.</p>}
                {c.status === 'handed_over' && <p className="border-t border-line px-5 py-3 text-ink2 text-[15px]">Collected. Glad it found its way back.</p>}
              </li>
            ))}
          </ul>
        )}
      </Async>
    </div>
  )
}
