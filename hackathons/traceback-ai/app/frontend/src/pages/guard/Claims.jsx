import { useState } from 'react'
import { api } from '../../api.js'
import { FLAG_AFTER_REJECTIONS, MAX_ATTEMPTS } from '../../constants.js'
import { useLang } from '../../i18n.js'
import { AI_SOURCE, go, timeAgo, useApi } from '../../lib.js'
import { Icon } from '../../components/icons.jsx'
import { Async, Badge, CatIcon, Notice, PageHead, Photo, ScoreRing, StatusBadge, scoreTone } from '../../components/ui.jsx'

const TABS = [['pending', 'Pending'], ['approved', 'Approved'], ['rejected', 'Rejected']]

export function ClaimList() {
  const { t } = useLang()
  const [status, setStatus] = useState('pending')
  const q = useApi(() => api.claims({ status }), [status])
  return (
    <>
      <h1 className="text-[26px] sm:text-3xl font-bold tracking-tight">{t('claims_review')}</h1>
      <div className="flex gap-2 mt-5 mb-5" role="group">
        {TABS.map(([k, l]) => <button key={k} className="chip" aria-pressed={status === k} onClick={() => setStatus(k)}>{k === 'pending' ? t('pending') : l}</button>)}
      </div>
      <Async q={q} rows={4} empty={{ icon: 'shield', title: t('nothing') }}>
        {list => (
          <ul className="space-y-3">
            {list.map(c => (
              <li key={c.id}>
                <button className="card p-4 w-full text-left flex items-center gap-4 hover:border-primary/60 transition" onClick={() => go(`/guard/claims/${c.id}`)}>
                  <CatIcon cat={c.item.category} />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold">{c.item.title} <span className="text-slate font-normal">· #{c.item.id}</span></p>
                    <p className="text-sm text-slate">{c.claimant.name} · {c.claimant.usn} · {timeAgo(c.created_at)}</p>
                    <div className="flex gap-1.5 mt-1.5 flex-wrap">
                      {c.high_value && <Badge tone="amber">High value</Badge>}
                      {c.serial_match && <Badge tone="green"><Icon name="check" size={13} />Serial</Badge>}
                      {c.claimant.flagged ? <Badge tone="red"><Icon name="flag" size={13} />Flagged</Badge> : c.claimant.rejected_claims >= 3 && <Badge tone="red">{c.claimant.rejected_claims} rejections</Badge>}
                    </div>
                  </div>
                  <div className="text-center shrink-0">
                    <p className={`text-3xl font-bold tabular ${{ green: 'text-ok', amber: 'text-warn', red: 'text-bad', gray: 'text-slate' }[scoreTone(c.score)]}`}>{c.score ?? '–'}</p>
                    <p className="text-xs text-slate">score</p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Async>
    </>
  )
}

const VERDICT = { match: ['green', 'check'], partial: ['amber', 'alert'], no: ['red', 'x'] }

export function ClaimReview({ params: [id] }) {
  const { t } = useLang()
  const q = useApi(() => api.claim(id), [id])
  const [busy, setBusy] = useState(null)
  const [result, setResult] = useState(null)
  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')

  async function decide(kind) {
    setBusy(kind)
    try {
      const r = kind === 'approve' ? await api.approve(id) : await api.reject(id, reason)
      setResult({ kind, ...r }); setRejecting(false); q.reload(true)
    } catch (e) { alert(e.message); q.reload(true) } finally { setBusy(null) }
  }

  return (
    <Async q={q} rows={3} h="h-48">
      {c => {
        const cl = c.claimant, it = c.item
        return (
          <div className="pb-28">
            <PageHead back="/guard/claims" title={`${t('review')}: ${it.title} #${it.id}`} sub={`${cl.name} · ${timeAgo(c.created_at)}`} action={<StatusBadge kind="claim" status={c.status} />} />
            {c.high_value && <div className="mb-5"><Notice tone="amber" icon="alert"><p className="font-bold text-lg">{t('high_value')}</p><p>Match the USN on the college ID with {cl.usn} at handover.</p></Notice></div>}
            {result && (
              <div className="mb-5 pop">
                {result.kind === 'approve'
                  ? <Notice tone="green" icon="check"><p className="font-bold">Approved. {cl.name.split(' ')[0]} got a handover code.</p><p>The item is reserved. Enter their code on the Handover screen when they come.</p></Notice>
                  : <Notice tone="red" icon="x"><p className="font-bold">Rejected. {cl.name} now has {result.claimant_rejected_claims} rejected claim{result.claimant_rejected_claims === 1 ? '' : 's'}.</p>{result.claimant_flagged && <p className="font-semibold mt-1">Account flagged for admin review. New claims are blocked.</p>}</Notice>}
              </div>
            )}

            <div className="grid lg:grid-cols-[340px_1fr] gap-6">
              {/* Score + evidence */}
              <div className="space-y-5">
                <div className="card p-6 text-center">
                  <p className="label">{t('score')}</p>
                  <div className="flex justify-center"><ScoreRing score={c.score} /></div>
                  <p className="text-ink2 mt-2">{c.summary}</p>
                  {c.ai_source && <p className="text-xs font-semibold text-slate mt-3 inline-flex items-center gap-1"><Icon name="sparkle" size={13} />{AI_SOURCE[c.ai_source] || c.ai_source}</p>}
                  <p className="text-sm font-semibold text-primary-dark bg-primary-soft rounded-lg py-2 mt-4">{t('ai_suggests')}</p>
                </div>
                <div className="card p-5 space-y-3">
                  <p className="font-bold">Evidence</p>
                  {c.serial_match === true && <div className="rounded-xl bg-ok-soft text-ok p-3 font-semibold flex items-center gap-2 pop"><Icon name="shield" />Strong evidence: {t('serial_match').toLowerCase()}</div>}
                  {c.serial_match === false && <div className="rounded-xl bg-bad-soft text-bad p-3 font-semibold flex items-center gap-2"><Icon name="x" />Serial does not match</div>}
                  {c.serial_match == null && <p className="text-slate">{c.vault_item ? 'Vault item attached, but no serial to compare.' : 'No Vault evidence attached.'}</p>}
                  {c.vault_item && <p className="text-[15px] text-ink2">Vault: <b>{c.vault_item.name}</b>{c.vault_item.serial ? <> · serial <span className="font-mono">{c.vault_item.serial}</span></> : ''}{c.vault_item.marks ? ` · ${c.vault_item.marks}` : ''}</p>}
                </div>
                <div className="card p-5">
                  <div className="flex items-center justify-between gap-2"><p className="font-bold">{cl.name}</p>{cl.flagged && <Badge tone="red"><Icon name="flag" size={13} />Flagged</Badge>}</div>
                  <p className="text-slate text-sm">{cl.usn} · {cl.email}</p>
                  <div className="grid grid-cols-2 gap-3 mt-4">
                    <div className={`rounded-xl p-3 ${cl.rejected_claims >= 3 ? 'bg-bad-soft text-bad' : 'bg-canvas'}`}><p className="text-3xl font-bold tabular">{cl.rejected_claims}</p><p className="text-sm font-semibold">rejected claims<br /><span className="font-normal">flag at {FLAG_AFTER_REJECTIONS}</span></p></div>
                    <div className="rounded-xl p-3 bg-canvas"><p className="text-3xl font-bold tabular">{cl.attempts_on_item}<span className="text-base text-slate">/{MAX_ATTEMPTS}</span></p><p className="text-sm font-semibold">attempts on this item</p></div>
                  </div>
                  <p className="label mt-5">{t('history')}</p>
                  {cl.history.length === 0 ? <p className="text-slate">First claim.</p> : (
                    <ul className="space-y-2">{cl.history.slice(0, 6).map(h => (
                      <li key={h.id} className="flex items-center gap-2 text-[15px]"><Icon name={h.category} size={16} className="text-slate" /><span className="flex-1 truncate">{h.item_title}</span><span className="text-slate text-sm">{timeAgo(h.created_at)}</span><StatusBadge kind="claim" status={h.status} /></li>
                    ))}</ul>
                  )}
                </div>
              </div>

              {/* Answers vs hidden details */}
              <div className="space-y-5">
                <div className="card p-5">
                  <p className="font-bold text-lg">Secret questions</p>
                  {c.answers.length === 0 ? <p className="text-slate mt-2">No questions (ID card routed by USN).</p> : (
                    <ul className="mt-3 space-y-3">{c.answers.map((a, i) => {
                      const [tone, icon] = VERDICT[a.verdict] || ['gray', 'list']
                      return (
                        <li key={a.question_id} className="rounded-xl border border-line p-4 fade" style={{ animationDelay: `${i * 120}ms` }}>
                          <div className="flex items-start justify-between gap-3"><p className="font-semibold">{a.q}</p><Badge tone={tone}><Icon name={icon} size={14} />{t(a.verdict)}</Badge></div>
                          <div className="grid sm:grid-cols-2 gap-3 mt-3">
                            <div className="rounded-lg bg-canvas p-3"><p className="text-xs font-semibold text-slate uppercase tracking-wide">{t('expected')}</p><p className="font-semibold mt-0.5">{a.expected}</p></div>
                            <div className={`rounded-lg p-3 ${tone === 'green' ? 'bg-ok-soft' : tone === 'amber' ? 'bg-warn-soft' : 'bg-bad-soft'}`}><p className="text-xs font-semibold text-slate uppercase tracking-wide">{t('their_answer')}</p><p className="font-semibold mt-0.5">"{a.answer}"</p></div>
                          </div>
                          {a.note && <p className="text-sm text-slate mt-2">{a.note}</p>}
                        </li>
                      )
                    })}</ul>
                  )}
                </div>
                <div className="card p-5 grid sm:grid-cols-2 gap-4">
                  <div><p className="label">Claimant's description</p><p>"{c.description}"</p></div>
                  <div><p className="label">{t('hidden')}</p><p>{it.hidden_details || '–'}</p><p className="text-sm text-slate mt-1">{[it.colour, it.brand].filter(Boolean).join(' · ')}</p></div>
                </div>
                <div className="card p-5">
                  <p className="font-bold text-lg">Photo check</p>
                  <p className="text-slate text-sm">{c.compare && c.compare.ai_source !== 'unavailable' ? `AI says same item: ${c.compare.same}. ${c.compare.reason}` : 'Compare by eye.'}</p>
                  <div className="grid grid-cols-2 gap-3 mt-3">
                    <figure><Photo kind="found" id={it.id} has={it.has_photo} alt="Found item" className="w-full aspect-square" /><figcaption className="text-sm text-slate mt-1 text-center">{t('found_item')}</figcaption></figure>
                    <figure>{c.vault_item?.has_photo ? <Photo kind="vault" id={c.vault_item.id} alt="Claimant's Vault photo" className="w-full aspect-square" /> : <div className="w-full aspect-square rounded-xl bg-white/5 grid place-items-center text-slate text-sm text-center p-3">No Vault photo from claimant</div>}<figcaption className="text-sm text-slate mt-1 text-center">Claimant's Vault photo</figcaption></figure>
                  </div>
                </div>
                <button className="text-primary font-semibold min-h-10" onClick={() => go(`/guard/item/${it.id}`)}>Open item and custody log</button>
              </div>
            </div>

            {c.status === 'pending' && (
              <div className="fixed bottom-0 inset-x-0 bg-night/85 backdrop-blur-md border-t border-line p-3 sm:p-4 z-20">
                <div className="max-w-6xl mx-auto">
                  {rejecting && <input className="input mb-3" autoFocus placeholder="Reason (optional), e.g. answers don't match the sticker" value={reason} onChange={e => setReason(e.target.value)} />}
                  <div className="grid grid-cols-2 gap-3">
                    {rejecting
                      ? <><button className="btn btn-ghost btn-lg" onClick={() => setRejecting(false)}>Cancel</button><button className="btn btn-lg bg-bad text-night" disabled={!!busy} onClick={() => decide('reject')}>{busy ? '…' : t('reject')}</button></>
                      : <><button className="btn btn-bad btn-lg" disabled={!!busy} onClick={() => setRejecting(true)}><Icon name="x" />{t('reject')}</button><button className="btn btn-ok btn-lg" disabled={!!busy} onClick={() => decide('approve')}><Icon name="check" />{busy === 'approve' ? '…' : t('approve')}</button></>}
                  </div>
                </div>
              </div>
            )}
          </div>
        )
      }}
    </Async>
  )
}
