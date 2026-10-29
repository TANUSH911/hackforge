import { useState } from 'react'
import { api } from '../../api.js'
import { fmtDateTime, go, useApi } from '../../lib.js'
import { Icon } from '../../components/icons.jsx'
import { Async, PageHead } from '../../components/ui.jsx'
import { ACTION } from '../guard/ItemDetail.jsx'

export default function Audit() {
  const q = useApi(() => api.events({}))
  const [action, setAction] = useState('')
  const [text, setText] = useState('')
  return (
    <>
      <PageHead title="Audit log" sub="Every custody event: who did what, to which item, and when." />
      <div className="flex gap-3 flex-wrap mb-4">
        <input className="input max-w-xs" placeholder="Search item, person or note" value={text} onChange={e => setText(e.target.value)} aria-label="Search events" />
        <select className="input max-w-[220px]" value={action} onChange={e => setAction(e.target.value)} aria-label="Filter by action">
          <option value="">All actions</option>
          {Object.entries(ACTION).map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </div>
      <Async q={q} rows={8} h="h-12" empty={{ icon: 'list', title: 'No events yet' }}>
        {list => {
          const s = text.toLowerCase()
          const rows = list.filter(e => (!action || e.action === action) && (!s || [e.item_title, e.actor_name, e.note, e.item_id].join(' ').toLowerCase().includes(s)))
          return (
            <div className="card overflow-x-auto">
              <table className="w-full text-left min-w-[760px]">
                <thead className="text-sm text-slate border-b border-line"><tr><th className="p-3 pl-4 font-semibold">When</th><th className="p-3 font-semibold">Action</th><th className="p-3 font-semibold">Item</th><th className="p-3 font-semibold">By</th><th className="p-3 font-semibold">Note</th></tr></thead>
                <tbody className="divide-y divide-line text-[15px]">
                  {rows.map(e => {
                    const [label, icon, bg] = ACTION[e.action] || [e.action, 'list', 'bg-slate-500']
                    return (
                      <tr key={e.id} className="hover:bg-slate-50">
                        <td className="p-3 pl-4 whitespace-nowrap text-slate tabular">{fmtDateTime(e.created_at)}</td>
                        <td className="p-3 whitespace-nowrap"><span className="inline-flex items-center gap-2 font-semibold"><span className={`w-6 h-6 rounded-full ${bg} text-white grid place-items-center`}><Icon name={icon} size={12} stroke={2.4} /></span>{label}</span></td>
                        <td className="p-3"><button className="text-primary font-semibold" onClick={() => go(`/guard/item/${e.item_id}`)}>{e.item_title} #{e.item_id}</button></td>
                        <td className="p-3 whitespace-nowrap">{e.actor_name}{e.actor_role && <span className="text-slate text-sm"> · {e.actor_role}</span>}</td>
                        <td className="p-3 text-ink2">{e.note}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
              {rows.length === 0 && <p className="p-6 text-center text-slate">No events match.</p>}
            </div>
          )
        }}
      </Async>
    </>
  )
}
