import { useState } from 'react'
import { api, DEMO_MODE, USE_MOCK } from '../../api.js'
import { resetMock } from '../../mock.js'
import { DEMO_QR_TOKEN } from '../../constants.js'
import { go, homeFor, setSession } from '../../lib.js'
import { Icon } from '../../components/icons.jsx'
import { Brand, DemoBadge } from '../../components/Layout.jsx'
import { Field, Notice } from '../../components/ui.jsx'

const DEMO_USERS = [
  ['admin@bmsce.ac.in', 'Kavitha Rao', 'Admin', 'Analytics, fraud panel, users'],
  ['guard@bmsce.ac.in', 'Ramesh Gowda', 'Guard', 'Log items, review claims, handover'],
  ['ananya@bmsce.ac.in', 'Ananya Sharma', 'Student', 'Lost her phone yesterday'],
  ['rahul@bmsce.ac.in', 'Rahul Verma', 'Student', '4 rejected claims so far'],
]

function after(res) {
  setSession(res.token, res.user)
  const next = sessionStorage.getItem('tb_next'); sessionStorage.removeItem('tb_next')
  go(next && next !== '/login' ? next : homeFor(res.user.role), { replace: true })
}

function AuthShell({ title, sub, children, aside }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="px-4 sm:px-8 py-6 flex flex-col">
        <div className="flex items-center gap-3"><Brand /><DemoBadge /></div>
        <div className="flex-1 flex items-center"><div className="w-full max-w-md mx-auto py-10 fade">
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          <p className="text-slate mt-2">{sub}</p>
          <div className="mt-8">{children}</div>
        </div></div>
      </div>
      <div className="hidden lg:flex bg-night/60 backdrop-blur-md border-l border-line text-ink p-12 items-center">{aside}</div>
    </div>
  )
}
const Aside = () => (
  <div className="max-w-md">
    <p className="text-primary font-semibold">Why TraceBackAI</p>
    <p className="text-3xl font-bold leading-tight mt-3">Found items stay hidden. Owners prove it's theirs.</p>
    <ul className="mt-8 space-y-4 text-ink2">
      {['Secret questions only the owner can answer', 'AI scores claims, a guard decides', 'One-time handover code + college ID check', 'Every step in a custody log'].map(t => <li key={t} className="flex gap-3"><span className="text-primary mt-0.5"><Icon name="check" /></span>{t}</li>)}
    </ul>
  </div>
)

export function Login() {
  const [f, setF] = useState({ email: '', password: '' })
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState(null)
  async function login(creds) {
    setBusy(creds.email); setError(null)
    try { after(await api.login(creds)) } catch (e) { setError(e.message) } finally { setBusy(null) }
  }
  return (
    <AuthShell title="Log in" sub="Students use their @bmsce.ac.in email. Guards use the account the admin created." aside={<Aside />}>
      <form className="space-y-4" onSubmit={e => { e.preventDefault(); login(f) }}>
        <Field label="Email" htmlFor="email"><input id="email" className="input" type="email" autoComplete="email" required value={f.email} onChange={e => setF({ ...f, email: e.target.value })} placeholder="you@bmsce.ac.in" /></Field>
        <Field label="Password" htmlFor="pw"><input id="pw" className="input" type="password" autoComplete="current-password" required value={f.password} onChange={e => setF({ ...f, password: e.target.value })} /></Field>
        {error && <p className="text-bad font-medium" role="alert">{error}</p>}
        <button className="btn btn-primary w-full" disabled={!!busy}>{busy === f.email ? 'Logging in…' : 'Log in'}</button>
      </form>
      <p className="text-center text-slate mt-5">New here? <button className="text-primary font-semibold" onClick={() => go('/signup')}>Create an account</button></p>

      {DEMO_MODE && (
        <div className="mt-10">
          <div className="flex items-center justify-between"><p className="label mb-0">Demo logins · password demo1234</p></div>
          <div className="grid sm:grid-cols-2 gap-3 mt-3">
            {DEMO_USERS.map(([email, name, role, note]) => (
              <button key={email} className="card p-4 text-left hover:border-primary transition disabled:opacity-60" disabled={!!busy} onClick={() => login({ email, password: 'demo1234' })}>
                <div className="flex items-center justify-between gap-2"><span className="font-semibold">{name}</span><span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary-soft text-primary-dark">{role}</span></div>
                <p className="text-sm text-slate mt-1">{busy === email ? 'Logging in…' : note}</p>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 mt-4 text-[15px]">
            <button className="text-primary font-semibold inline-flex items-center gap-1.5 min-h-10" onClick={() => go(`/q/${DEMO_QR_TOKEN}`)}><Icon name="qr" size={18} /> Stranger view: scan a QR sticker</button>
            {USE_MOCK && <button className="text-slate font-semibold min-h-10" onClick={() => { if (confirm('Reset all demo data to the starting state?')) { resetMock(); setSession(null, null); location.reload() } }}>Reset demo data</button>}
          </div>
        </div>
      )}
    </AuthShell>
  )
}

export function Signup() {
  const [f, setF] = useState({ name: '', email: '', usn: '', password: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const emailOk = /^[^@\s]+@bmsce\.ac\.in$/i.test(f.email.trim())
  const set = k => e => setF({ ...f, [k]: e.target.value })
  async function submit(e) {
    e.preventDefault()
    if (!emailOk) return setError('Sign-up is only for @bmsce.ac.in emails.')
    setBusy(true); setError(null)
    try { after(await api.signup({ ...f, email: f.email.trim(), usn: f.usn.trim().toUpperCase() })) } catch (er) { setError(er.message) } finally { setBusy(false) }
  }
  return (
    <AuthShell title="Create your account" sub="For BMSCE students. Use your college email." aside={<Aside />}>
      <form className="space-y-4" onSubmit={submit}>
        <Field label="Full name" htmlFor="n"><input id="n" className="input" required autoComplete="name" value={f.name} onChange={set('name')} /></Field>
        <Field label="College email" htmlFor="e" hint={f.email && !emailOk ? 'Must end with @bmsce.ac.in' : null}>
          <input id="e" className="input" type="email" required autoComplete="email" placeholder="name.cs23@bmsce.ac.in" value={f.email} onChange={set('email')} aria-invalid={!!f.email && !emailOk} />
        </Field>
        <Field label="USN" htmlFor="u" hint="Used to send you your ID card if a guard finds it."><input id="u" className="input uppercase" required placeholder="1BM23CS024" value={f.usn} onChange={set('usn')} /></Field>
        <Field label="Password" htmlFor="p" hint="At least 8 characters."><input id="p" className="input" type="password" required minLength={8} autoComplete="new-password" value={f.password} onChange={set('password')} /></Field>
        {error && <p className="text-bad font-medium" role="alert">{error}</p>}
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
      </form>
      <div className="mt-5"><Notice icon="shield">Security guards don't sign up here. The admin creates their accounts.</Notice></div>
      <p className="text-center text-slate mt-5">Already have an account? <button className="text-primary font-semibold" onClick={() => go('/login')}>Log in</button></p>
    </AuthShell>
  )
}
