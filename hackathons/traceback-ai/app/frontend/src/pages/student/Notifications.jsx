import { useEffect } from 'react'
import { api } from '../../api.js'
import { go, timeAgo, usePoll } from '../../lib.js'
import { Icon } from '../../components/icons.jsx'
import { Async, PageHead } from '../../components/ui.jsx'

export default function Notifications() {
  const q = usePoll(api.notifications, 10000)
  const unread = q.data?.filter(n => !n.read).length || 0
  // Mark read a moment after opening, so unread ones still show highlighted.
  useEffect(() => { if (unread) { const t = setTimeout(() => api.readNotifications().catch(() => {}), 1500); return () => clearTimeout(t) } }, [unread])
  return (
    <div className="max-w-3xl">
      <PageHead title="Notifications" sub="Match alerts, claim decisions and messages. Updates every 10 seconds." />
      <Async q={q} empty={{ icon: 'bell', title: "You're all caught up", text: 'Alerts about matches, claims and messages show up here.' }}>
        {list => (
          <ul className="card divide-y divide-line overflow-hidden">
            {list.map(n => (
              <li key={n.id}>
                <button className={`w-full text-left p-4 flex gap-3 items-start hover:bg-slate-50 ${n.read ? '' : 'bg-primary-soft/40'}`} onClick={() => n.link && go(n.link)}>
                  <span className={`mt-1 w-2.5 h-2.5 rounded-full shrink-0 ${n.read ? 'bg-transparent' : 'bg-primary'}`} />
                  <div className="flex-1 min-w-0"><p className={n.read ? 'text-ink2' : 'font-semibold'}>{n.text}</p><p className="text-sm text-slate mt-0.5">{timeAgo(n.created_at)}</p></div>
                  {n.link && <Icon name="chevron" className="text-slate shrink-0 mt-1" />}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Async>
    </div>
  )
}
