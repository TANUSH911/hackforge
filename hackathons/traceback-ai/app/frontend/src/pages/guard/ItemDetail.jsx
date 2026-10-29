import { useState } from 'react'
import { api } from '../../api.js'
import { HIGH_VALUE } from '../../constants.js'
import { useLang } from '../../i18n.js'
import { fmtDateTime, go, timeAgo, useApi } from '../../lib.js'
import { Icon } from '../../components/icons.jsx'
import { Async, Badge, Notice, PageHead, Photo, StatusBadge, scoreTone } from '../../components/ui.jsx'

export const ACTION = {
  logged: ['Logged', 'camera', 'bg-primary'], dropoff_confirmed: ['Received at desk', 'inbox', 'bg-primary'],
  claim_submitted: ['Claim submitted', 'file', 'bg-slate-500'], claim_approved: ['Claim approved', 'check', 'bg-ok'],
  claim_rejected: ['Claim rejected', 'x', 'bg-bad'], handed_over: ['Handed over', 'gift', 'bg-ok'],
  user_flagged: ['Claimant flagged', 'flag', 'bg-bad'], expired: ['Expired', 'clock', 'bg-warn'],
  donated: ['Donated', 'gift', 'bg-slate-500'], disposed: ['Disposed', 'trash', 'bg-slate-500'],
}

export function Timeline({ events }) {
  return (
    <ol className="relative ml-4 border-l-2 border-line space-y-5 py-1">
      {events.map(e => {
        const [label, icon, bg] = ACTION[e.action] || [e.action, 'list', 'bg-slate-500']
        return (
          <li key={e.id} className="pl-7 relative fade">
            <span className={`absolute -left-[15px] top-0 w-7 h-7 rounded-full ${bg} text-white grid place-items-center ring-4 ring-white`}><Icon name={icon} size={14} stroke={2.4} /></span>
            <p className="font-semibold leading-tight">{label}</p>
            <p className="text-ink2 text-[15px]">{e.note}</p>
            <p className="text-sm text-slate">{e.actor_name}{e.actor_role ? ` (${e.actor_role})` : ''} · {fmtDateTime(e.created_at)}</p>
          </li>
        )
      })}
    </ol>
  )
}

export default function ItemDetail({ params: [id], user }) {
  const { t } = useLang()
  const q = useApi(() => api.foundItem(id), [id])
  const [busy, setBusy] = useState(false)
  async function act(fn) { setBusy(true); try { await fn(); q.reload(true) } catch (e) { alert(e.message) } finally { setBusy(false) } }
  return (
    <Async q={q} rows={3} h="h-40">
      {f => (
        <>
          <PageHead back title={`${f.title} #${f.id}`} sub={`${f.location} · found ${timeAgo(f.found_at)} · by ${f.finder?.name || 'unknown'}`} action={<StatusBadge status={f.status} t={t} />} />
          {HIGH_VALUE.has(f.category) && <div className="mb-5"><Notice tone="amber" icon="alert">{t('high_value')}</Notice></div>}
          <div className="grid lg:grid-cols-[1fr_1.1fr] gap-6">
            <div className="space-y-5">
              {f.has_photo ? <Photo kind="found" id={f.id} alt={f.title} className="w-full aspect-[4/3]" /> : <div className="card aspect-[4/3] grid place-items-center text-slate">No photo</div>}
              <div className="card p-5 grid grid-cols-2 gap-4">
                {[[t('category'), t('cat_' + f.category)], [t('colour'), f.colour || '–'], [t('brand'), f.brand || '–'], [t('serial'), f.serial || '–'], ...(f.is_id_card ? [[t('usn'), f.usn || '–']] : []), ['Days at desk', f.days_at_desk]].map(([k, v]) => (
                  <div key={k}><p className="text-sm text-slate">{k}</p><p className="font-semibold break-words">{v}</p></div>
                ))}
              </div>
              {!f.is_id_card && (
                <div className="card p-5">
                  <p className="label flex items-center gap-1.5"><Icon name="eyeoff" size={16} />{t('hidden')}</p>
                  <p className="text-lg">{f.hidden_details}</p>
                  {f.visible_marks && <p className="text-sm text-slate mt-2">AI noticed: {f.visible_marks}</p>}
                  {f.questions?.length > 0 && <div className="mt-4 space-y-2">{f.questions.map(qq => <div key={qq.id} className="rounded-xl bg-canvas px-4 py-3"><p>{qq.q}</p><p className="text-sm text-slate">{t('expected')}: <b className="text-ink">{qq.expected}</b></p></div>)}</div>}
                </div>
              )}
              {f.status === 'awaiting_dropoff' && <button className="btn btn-ok btn-lg w-full" disabled={busy} onClick={() => act(() => api.confirmDropoff(f.id))}><Icon name="check" />{t('confirm_dropoff')}</button>}
              {f.status === 'expired' && user.role === 'admin' && (
                <div className="grid grid-cols-2 gap-3">
                  <button className="btn btn-primary" disabled={busy} onClick={() => act(() => api.dispose(f.id, 'donated'))}>Mark donated</button>
                  <button className="btn btn-ghost" disabled={busy} onClick={() => act(() => api.dispose(f.id, 'disposed'))}>Mark disposed</button>
                </div>
              )}
            </div>
            <div className="space-y-5">
              <div className="card p-5">
                <p className="font-bold text-lg mb-3">{t('claims')}</p>
                {f.claims.length === 0 ? <p className="text-slate">{t('nothing')}</p> : (
                  <ul className="divide-y divide-line">{f.claims.map(c => (
                    <li key={c.id}><button className="w-full flex items-center gap-3 py-3 text-left" onClick={() => go(`/guard/claims/${c.id}`)}>
                      <div className="flex-1 min-w-0"><p className="font-semibold">{c.claimant.name}</p><p className="text-sm text-slate">{c.claimant.usn} · {timeAgo(c.created_at)}</p></div>
                      {c.score != null && <Badge tone={scoreTone(c.score)} className="tabular">{c.score}</Badge>}
                      <StatusBadge kind="claim" status={c.status} />
                    </button></li>))}</ul>
                )}
              </div>
              <div className="card p-5">
                <p className="font-bold text-lg mb-4">Custody log</p>
                <Timeline events={f.events} />
              </div>
            </div>
          </div>
        </>
      )}
    </Async>
  )
}
