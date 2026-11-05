import { useEffect, useRef, useState } from 'react'
import { api } from '../../api.js'
import { CAT_LABEL, DESK } from '../../constants.js'
import { go, useApi, usePoll, timeAgo } from '../../lib.js'
import { Icon } from '../../components/icons.jsx'
import { Brand, DemoBadge } from '../../components/Layout.jsx'
import { CatIcon, ErrorBox, Notice, Skeleton } from '../../components/ui.jsx'

const Frame = ({ children }) => (
  <div className="min-h-screen bg-canvas">
    <header className="max-w-xl mx-auto px-4 h-16 flex items-center gap-3"><Brand /><DemoBadge /></header>
    <main className="max-w-xl mx-auto px-4 pb-16">{children}</main>
  </div>
)

export function QrFinder({ params: [token] }) {
  const q = useApi(() => api.qr(token), [token])
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState(null)
  const [dropped, setDropped] = useState(false)
  const saved = localStorage.getItem('tb_qr_' + token)

  async function send(e) {
    e.preventDefault(); setBusy('msg'); setError(null)
    try {
      const { secret } = await api.qrMessage(token, { body })
      localStorage.setItem('tb_qr_' + token, secret)
      go(`/q/${token}/t/${secret}`)
    } catch (er) { setError(er.message) } finally { setBusy(null) }
  }
  async function dropping() {
    setBusy('drop'); setError(null)
    try { await api.qrDropping(token); setDropped(true) } catch (er) { setError(er.message) } finally { setBusy(null) }
  }

  return (
    <Frame>
      {q.loading ? <Skeleton rows={2} h="h-40" /> : q.error ? <ErrorBox error={q.error} retry={q.reload} /> : (
        <div className="fade">
          <div className="card p-6 text-center">
            <div className="flex justify-center"><CatIcon cat={q.data.category} size="lg" /></div>
            <h1 className="text-2xl font-bold mt-4">This {CAT_LABEL[q.data.category].toLowerCase()} belongs to a BMSCE student</h1>
            <p className="text-ink2 mt-2">Thank you for scanning! The owner stays anonymous, and so do you. Pick one option below.</p>
          </div>

          {dropped ? (
            <div className="card p-6 mt-4 text-center pop">
              <div className="mx-auto w-14 h-14 rounded-full bg-ok-soft text-ok grid place-items-center"><Icon name="check" size={28} /></div>
              <p className="text-xl font-bold mt-3">The owner has been told</p>
              <p className="text-ink2 mt-1">Please hand it to the guard at the <b>{DESK}</b>. Thanks for being kind.</p>
            </div>
          ) : (
            <>
              <button className="btn btn-primary btn-lg w-full mt-4" onClick={dropping} disabled={!!busy}><Icon name="shield" />{busy === 'drop' ? 'Telling the owner…' : "I'll drop it at the security desk"}</button>
              <p className="text-center text-slate my-4 text-sm font-semibold">or send the owner a message</p>
              <form className="card p-5" onSubmit={send}>
                <label className="label" htmlFor="msg">Message to the owner</label>
                <textarea id="msg" className="input" maxLength={1000} required placeholder="e.g. Found your calculator in the library, 2nd floor. I'm near the reading room till 5." value={body} onChange={e => setBody(e.target.value)} />
                <p className="text-sm text-slate mt-2">Don't share your phone number unless you want to. You'll get a private link to read replies.</p>
                <button className="btn btn-soft w-full mt-4" disabled={!!busy || body.trim().length < 2}><Icon name="send" size={18} />{busy === 'msg' ? 'Sending…' : 'Send message'}</button>
              </form>
            </>
          )}
          {error && <p className="text-bad font-medium mt-3" role="alert">{error}</p>}
          {saved && <button className="mt-4 w-full text-primary font-semibold min-h-11" onClick={() => go(`/q/${token}/t/${saved}`)}>Open your earlier conversation</button>}
        </div>
      )}
    </Frame>
  )
}

export function QrThread({ params: [token, secret] }) {
  const q = usePoll(() => api.qrThread(token, secret), 10000, [token, secret])
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const end = useRef(null)
  useEffect(() => { localStorage.setItem('tb_qr_' + token, secret) }, [token, secret])
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [q.data?.messages.length])
  async function send(e) {
    e.preventDefault(); setBusy(true); setError(null)
    try { await api.qrMessage(token, { body, secret }); setBody(''); q.reload(true) } catch (er) { setError(er.message) } finally { setBusy(false) }
  }
  return (
    <Frame>
      {q.loading ? <Skeleton rows={3} /> : q.error ? <ErrorBox error={q.error} retry={q.reload} /> : (
        <div className="fade">
          <div className="flex items-center gap-3"><CatIcon cat={q.data.category} /><div><h1 className="text-xl font-bold">Chat with the owner</h1><p className="text-slate text-sm">About a {CAT_LABEL[q.data.category].toLowerCase()} · updates every 10 s</p></div></div>
          <div className="mt-4"><Notice icon="lock">This is your private link. Bookmark it to see replies later. Nobody's name is shared.</Notice></div>
          <ChatList messages={q.data.messages} mine={m => !m.from_owner} theirLabel="Owner" />
          <div ref={end} />
          <form className="card p-3 mt-4 flex gap-2 sticky bottom-3" onSubmit={send}>
            <input className="input flex-1" placeholder="Write a reply" value={body} onChange={e => setBody(e.target.value)} maxLength={1000} aria-label="Message" />
            <button className="btn btn-primary" disabled={busy || !body.trim()} aria-label="Send"><Icon name="send" size={18} /></button>
          </form>
          {error && <p className="text-bad font-medium mt-2" role="alert">{error}</p>}
        </div>
      )}
    </Frame>
  )
}

export function ChatList({ messages, mine, theirLabel }) {
  if (!messages.length) return <p className="text-slate text-center py-10">No messages yet.</p>
  return (
    <ul className="mt-5 space-y-3">
      {messages.map(m => (
        <li key={m.id} className={`flex ${mine(m) ? 'justify-end' : 'justify-start'}`}>
          <div className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${mine(m) ? 'bg-primary text-night rounded-br-md' : 'bg-white/5 border border-line rounded-bl-md'}`}>
            <p className="whitespace-pre-wrap break-words">{m.body}</p>
            <p className={`text-xs mt-1 ${mine(m) ? 'text-night/70' : 'text-slate'}`}>{mine(m) ? 'You' : theirLabel} · {timeAgo(m.created_at)}</p>
          </div>
        </li>
      ))}
    </ul>
  )
}
