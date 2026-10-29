import { useState } from 'react'
import { api } from '../../api.js'
import { useApi } from '../../lib.js'
import { Icon } from '../../components/icons.jsx'
import { Async, Badge, Field, PageHead } from '../../components/ui.jsx'

function CreateGuard({ onDone }) {
  const [f, setF] = useState({ name: '', email: '', password: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError(null)
    try { await api.createUser({ ...f, role: 'guard' }); onDone() } catch (er) { setError(er.message) } finally { setBusy(false) }
  }
  return (
    <form className="card p-5 mb-6 fade" onSubmit={submit}>
      <p className="font-semibold text-lg">Create a guard account</p>
      <p className="text-slate text-sm">Guards don't have college emails, so only admins can create their accounts. Share the password in person.</p>
      <div className="grid sm:grid-cols-3 gap-4 mt-4">
        <Field label="Name"><input className="input" required value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></Field>
        <Field label="Email (any)"><input className="input" type="email" required value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Temporary password"><input className="input" required minLength={8} value={f.password} onChange={e => setF({ ...f, password: e.target.value })} /></Field>
      </div>
      {error && <p className="text-bad font-semibold mt-3" role="alert">{error}</p>}
      <button className="btn btn-primary mt-4" disabled={busy}>{busy ? 'Creating…' : 'Create guard'}</button>
    </form>
  )
}

export default function Users({ user: me }) {
  const q = useApi(api.users)
  const [creating, setCreating] = useState(false)
  const [filter, setFilter] = useState('')
  async function patch(u, d) {
    try { await api.updateUser(u.id, d); q.reload(true) } catch (e) { alert(e.message) }
  }
  return (
    <>
      <PageHead title="Users" sub="Change roles, unflag students and deactivate accounts." action={<button className="btn btn-primary" onClick={() => setCreating(!creating)}><Icon name="plus" size={18} />Create guard</button>} />
      {creating && <CreateGuard onDone={() => { setCreating(false); q.reload(true) }} />}
      <input className="input mb-4 max-w-sm" placeholder="Search name, email or USN" value={filter} onChange={e => setFilter(e.target.value)} aria-label="Search users" />
      <Async q={q} rows={6} h="h-14">
        {list => {
          const rows = list.filter(u => [u.name, u.email, u.usn].join(' ').toLowerCase().includes(filter.toLowerCase()))
          return (
            <div className="card overflow-x-auto">
              <table className="w-full text-left min-w-[720px]">
                <thead className="text-sm text-slate border-b border-line"><tr><th className="p-4 font-semibold">User</th><th className="p-4 font-semibold">Role</th><th className="p-4 font-semibold">Claims</th><th className="p-4 font-semibold">Status</th><th className="p-4" /></tr></thead>
                <tbody className="divide-y divide-line">
                  {rows.map(u => (
                    <tr key={u.id} className={u.active ? '' : 'opacity-60'}>
                      <td className="p-4"><p className="font-semibold">{u.name}</p><p className="text-sm text-slate">{u.email}{u.usn ? ` · ${u.usn}` : ''}</p></td>
                      <td className="p-4">
                        <select className="input min-h-10 py-1 w-32" value={u.role} disabled={u.id === me.id} onChange={e => patch(u, { role: e.target.value })} aria-label={`Role of ${u.name}`}>
                          <option value="student">Student</option><option value="guard">Guard</option><option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="p-4 tabular">{u.claims_total}{u.rejected_claims > 0 && <span className="text-bad text-sm font-semibold"> · {u.rejected_claims} rejected</span>}</td>
                      <td className="p-4"><div className="flex gap-1.5 flex-wrap">{u.flagged && <Badge tone="red"><Icon name="flag" size={13} />Flagged</Badge>}<Badge tone={u.active ? 'green' : 'gray'}>{u.active ? 'Active' : 'Deactivated'}</Badge></div></td>
                      <td className="p-4 text-right whitespace-nowrap">
                        {u.flagged && <button className="btn btn-soft min-h-10 mr-2" onClick={() => patch(u, { flagged: false })}>Unflag</button>}
                        {u.id !== me.id && <button className="btn btn-ghost min-h-10" onClick={() => patch(u, { active: !u.active })}>{u.active ? 'Deactivate' : 'Activate'}</button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {rows.length === 0 && <p className="p-6 text-center text-slate">No users match "{filter}".</p>}
            </div>
          )
        }}
      </Async>
    </>
  )
}
