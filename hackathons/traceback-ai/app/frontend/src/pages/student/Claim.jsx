import { useState } from 'react'
import { api } from '../../api.js'
import { DESK, MAX_ATTEMPTS } from '../../constants.js'
import { go, timeAgo, useApi } from '../../lib.js'
import { Icon } from '../../components/icons.jsx'
import { Async, CatIcon, Field, Notice, PageHead } from '../../components/ui.jsx'

const BLOCKED = {
  flagged: ['red', 'flag', 'Your account is on hold', 'Several of your claims were rejected, so new claims are paused. Please meet the campus admin at the Admin Block with your college ID.'],
  finder: ['amber', 'alert', 'You reported finding this item', 'The person who found an item cannot claim it.'],
  attempts: ['red', 'lock', `No attempts left for this item`, `You have used all ${MAX_ATTEMPTS} attempts. If it really is yours, visit the ${DESK} with proof.`],
  pending: ['amber', 'clock', 'Your claim is under review', "A guard will check it soon. You'll get a notification."],
  unavailable: ['amber', 'alert', 'This item is no longer available', 'It may have been returned to its owner.'],
}

export default function Claim({ params: [id] }) {
  const q = useApi(() => api.questions(id), [id])
  const vault = useApi(api.vault)
  const [desc, setDesc] = useState('')
  const [answers, setAnswers] = useState({})
  const [vaultId, setVaultId] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [done, setDone] = useState(null)

  async function submit(e) {
    e.preventDefault(); setBusy(true); setError(null)
    try {
      setDone(await api.submitClaim({ item_id: Number(id), description: desc, answers: q.data.questions.map(x => ({ question_id: x.id, answer: answers[x.id] || '' })), vault_item_id: vaultId ? Number(vaultId) : null }))
    } catch (er) { setError(er.message); if (er.status === 403 || er.status === 409) q.reload(true) } finally { setBusy(false) }
  }

  if (done) return (
    <div className="max-w-lg mx-auto text-center card p-8 pop">
      <div className="mx-auto w-16 h-16 rounded-full bg-primary-soft text-primary grid place-items-center"><Icon name="clock" size={30} /></div>
      <h1 className="text-2xl font-bold mt-4">Claim sent for review</h1>
      <p className="text-ink2 mt-2">A guard will compare your answers with the hidden details. You'll get a notification, and if it's approved, a handover code to collect it.</p>
      <p className="text-sm text-slate mt-3">Attempt {done.attempts_used} of {MAX_ATTEMPTS} for this item.</p>
      <div className="flex gap-3 justify-center mt-6"><button className="btn btn-primary" onClick={() => go('/claims')}>See my claims</button><button className="btn btn-ghost" onClick={() => go('/home')}>Back to items</button></div>
    </div>
  )

  return (
    <div className="max-w-2xl">
      <PageHead back="/home" title="Is this yours?" sub="Answer from memory. Only the real owner knows these details." />
      <Async q={q} rows={3}>
        {d => {
          const b = d.blocked_reason && BLOCKED[d.blocked_reason]
          return (
            <>
              <div className="card p-5 flex items-center gap-4">
                <CatIcon cat={d.item.category} size="lg" />
                <div className="flex-1 min-w-0">
                  <p className="text-xl font-semibold">{d.item.title}</p>
                  <p className="text-slate flex items-center gap-1"><Icon name="pin" size={15} />Found at {d.item.location} · {timeAgo(d.item.found_at)}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm text-slate">Attempts left</p>
                  <p className="text-2xl font-bold tabular">{d.attempts_left}<span className="text-slate text-base font-semibold">/{MAX_ATTEMPTS}</span></p>
                </div>
              </div>

              {b ? (
                <div className="mt-5"><Notice tone={b[0]} icon={b[1]}><p className="font-semibold">{b[2]}</p><p className="mt-0.5">{b[3]}</p></Notice>
                  {d.blocked_reason === 'pending' && <button className="btn btn-soft mt-4" onClick={() => go('/claims')}>See my claims</button>}</div>
              ) : (
                <form className="space-y-5 mt-5" onSubmit={submit}>
                  <div className="card p-5 space-y-5">
                    <Field label="Describe your item" hint="Colour, brand, model, anything you remember." htmlFor="desc">
                      <textarea id="desc" className="input" required minLength={10} value={desc} onChange={e => setDesc(e.target.value)} placeholder="e.g. Black Samsung phone in a case, lost near the main gate yesterday evening" />
                    </Field>
                    {d.questions.map((x, i) => (
                      <Field key={x.id} label={`Question ${i + 1}. ${x.q}`} htmlFor={`q${x.id}`}>
                        <input id={`q${x.id}`} className="input" required value={answers[x.id] || ''} onChange={e => setAnswers({ ...answers, [x.id]: e.target.value })} />
                      </Field>
                    ))}
                  </div>
                  <div className="card p-5">
                    <Field label="Evidence from your Vault (optional)" hint="If you registered this item, its serial number is checked against the found item.">
                      {vault.loading ? <div className="skel h-12" /> : vault.error ? <p className="text-slate">Couldn't load your Vault.</p> : (
                        <select className="input" value={vaultId} onChange={e => setVaultId(e.target.value)}>
                          <option value="">No Vault item</option>
                          {vault.data.map(v => <option key={v.id} value={v.id}>{v.name}{v.serial ? ` · serial ending ${v.serial.slice(-4)}` : ''}</option>)}
                        </select>
                      )}
                    </Field>
                  </div>
                  <Notice icon="shield">Your answers go to a guard, who makes the decision. You have {d.attempts_left} attempt{d.attempts_left === 1 ? '' : 's'} left for this item, and false claims are flagged.</Notice>
                  {error && <p className="text-bad font-semibold" role="alert">{error}</p>}
                  <button className="btn btn-primary btn-lg w-full" disabled={busy}>{busy ? 'Sending…' : 'Submit claim'}</button>
                </form>
              )}
            </>
          )
        }}
      </Async>
    </div>
  )
}
