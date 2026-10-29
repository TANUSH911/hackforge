import { useEffect, useRef, useState } from 'react'
import { api } from '../../api.js'
import { go, timeAgo, usePoll } from '../../lib.js'
import { Icon } from '../../components/icons.jsx'
import { Async, CatIcon, ErrorBox, Notice, PageHead, Skeleton } from '../../components/ui.jsx'
import { ChatList } from '../public/QrFinder.jsx'

export function Messages() {
  const q = usePoll(api.threads, 10000)
  return (
    <div className="max-w-3xl">
      <PageHead title="Messages" sub="Anonymous chats with people who scanned your QR stickers." />
      <Async q={q} empty={{ icon: 'message', title: 'No messages yet', text: 'When someone scans a QR sticker on your item, their message appears here.', action: <button className="btn btn-soft" onClick={() => go('/vault/stickers')}>Print QR stickers</button> }}>
        {list => (
          <ul className="card divide-y divide-line overflow-hidden">
            {list.map(t => (
              <li key={t.id}>
                <button className="w-full text-left p-4 flex items-center gap-4 hover:bg-slate-50" onClick={() => go(`/messages/${t.id}`)}>
                  <CatIcon cat={t.vault_item.category} />
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between gap-2"><p className="font-semibold truncate">{t.vault_item.name}</p><span className="text-sm text-slate shrink-0">{t.last_message && timeAgo(t.last_message.created_at)}</span></div>
                    <p className="text-ink2 truncate">{t.last_message ? `${t.last_message.from_owner ? 'You: ' : 'Finder: '}${t.last_message.body}` : 'No messages'}</p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Async>
    </div>
  )
}

export function Thread({ params: [id] }) {
  const q = usePoll(() => api.thread(id), 10000, [id])
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const end = useRef(null)
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [q.data?.messages.length])
  async function send(e) {
    e.preventDefault(); setBusy(true); setError(null)
    try { await api.reply(id, body); setBody(''); q.reload(true) } catch (er) { setError(er.message) } finally { setBusy(false) }
  }
  if (q.loading) return <Skeleton rows={3} />
  if (q.error) return <ErrorBox error={q.error} retry={q.reload} />
  return (
    <div className="max-w-2xl">
      <PageHead back="/messages" title={q.data.vault_item.name} sub="The finder can't see your name. Updates every 10 s." />
      <Notice icon="shield">Safer to meet at the Main Gate security desk, or ask the finder to leave it there.</Notice>
      <ChatList messages={q.data.messages} mine={m => m.from_owner} theirLabel="Finder" />
      <div ref={end} />
      <form className="card p-3 mt-4 flex gap-2 sticky bottom-3" onSubmit={send}>
        <input className="input flex-1" placeholder="Reply to the finder" value={body} onChange={e => setBody(e.target.value)} maxLength={1000} aria-label="Reply" />
        <button className="btn btn-primary" disabled={busy || !body.trim()}><Icon name="send" size={18} /><span className="hidden sm:inline">Send</span></button>
      </form>
      {error && <p className="text-bad font-semibold mt-2" role="alert">{error}</p>}
    </div>
  )
}
