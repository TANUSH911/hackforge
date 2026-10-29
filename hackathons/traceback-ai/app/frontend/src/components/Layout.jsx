import { api, DEMO_MODE } from '../api.js'
import { useLang, LANGS } from '../i18n.js'
import { go, setSession, usePoll } from '../lib.js'
import { Icon, Logo } from './icons.jsx'

const NAV = {
  student: [['/home', 'Home', 'home'], ['/report/lost', 'Report lost', 'search'], ['/report/found', 'Report found', 'plus'], ['/claims', 'My claims', 'shield'], ['/lost', 'My lost reports', 'file'], ['/vault', 'Vault', 'lock'], ['/messages', 'Messages', 'message']],
  guard: [['/guard', 'desk', 'home'], ['/guard/log', 'log_short', 'camera'], ['/guard/claims', 'claims', 'shield'], ['/guard/handover', 'handover', 'gift'], ['/guard/inventory', 'inventory', 'box'], ['/guard/id-card', 'id_card', 'id_card']],
  admin: [['/admin/analytics', 'Analytics', 'chart'], ['/admin/fraud', 'Fraud', 'flag'], ['/admin/expiring', 'Expiring', 'clock'], ['/admin/users', 'Users', 'users'], ['/admin/audit', 'Audit log', 'list']],
}

export function Brand({ dark = false }) {
  return (
    <button className="flex items-center gap-2.5 min-h-11" onClick={() => go('/')} aria-label="TraceBackAI home">
      <Logo size={32} />
      <span className={`font-bold text-lg tracking-tight ${dark ? 'text-white' : 'text-ink'}`}>TraceBack<span className="text-primary">AI</span></span>
    </button>
  )
}
export const DemoBadge = () => DEMO_MODE && <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-warn-soft text-warn border border-amber-200 whitespace-nowrap" title="All records are made-up seed data for the demo">Demo data</span>

function Bell() {
  const q = usePoll(api.notifications, 10000)
  const unread = q.data?.filter(n => !n.read).length || 0
  return (
    <button className="relative w-11 h-11 grid place-items-center rounded-xl hover:bg-slate-100 text-ink2" onClick={() => go('/notifications')} aria-label={`Notifications, ${unread} unread`}>
      <Icon name="bell" size={22} />
      {unread > 0 && <span className="absolute top-1.5 right-1.5 min-w-5 h-5 px-1 rounded-full bg-bad text-white text-xs font-bold grid place-items-center pop">{unread}</span>}
    </button>
  )
}

function LangToggle() {
  const { lang, setLang } = useLang()
  return (
    <div className="flex items-center rounded-xl border border-line bg-white p-0.5" role="group" aria-label="Language">
      {LANGS.map(([k, l]) => <button key={k} onClick={() => setLang(k)} aria-pressed={lang === k} className={`px-2.5 min-h-9 rounded-lg text-sm font-semibold ${lang === k ? 'bg-primary text-white' : 'text-ink2'}`}>{l}</button>)}
    </div>
  )
}

export default function Layout({ user, path, children }) {
  const { t } = useLang()
  const onGuard = path.startsWith('/guard') && user.role !== 'student'
  const items = user.role === 'student' ? NAV.student : user.role === 'guard' ? NAV.guard : [...NAV.admin, ...NAV.guard]
  const labelOf = (href, l) => (href.startsWith('/guard') ? t(l) : l)
  async function logout() { try { await api.logout() } catch { /* already gone */ } setSession(null, null); go('/login') }
  const active = href => (href === '/guard' || href === '/home' ? path === href : path.startsWith(href))
  return (
    <div className="min-h-screen">
      <header className="bg-white/90 backdrop-blur border-b border-line sticky top-0 z-30 no-print">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center gap-3">
          <Brand />
          <DemoBadge />
          <div className="flex-1" />
          {onGuard && <div className="hidden sm:block"><LangToggle /></div>}
          <Bell />
          <div className="hidden md:flex flex-col items-end leading-tight">
            <span className="font-semibold text-[15px]">{user.name}</span>
            <span className="text-xs text-slate capitalize">{user.role}{user.usn ? ` · ${user.usn}` : ''}</span>
          </div>
          <button className="w-11 h-11 grid place-items-center rounded-xl hover:bg-slate-100 text-ink2" onClick={logout} aria-label="Log out" title="Log out"><Icon name="logout" /></button>
        </div>
        <nav className="max-w-6xl mx-auto px-4 flex gap-1 overflow-x-auto no-scrollbar pb-2" aria-label="Main">
          {items.map(([href, l, icon]) => (
            <button key={href} onClick={() => go(href)} aria-current={active(href) ? 'page' : undefined}
              className={`flex items-center gap-1.5 px-3 min-h-10 rounded-lg text-[15px] font-semibold whitespace-nowrap transition ${active(href) ? 'bg-primary-soft text-primary-dark' : 'text-ink2 hover:bg-slate-100'}`}>
              <Icon name={icon} size={17} />{labelOf(href, l)}
            </button>
          ))}
        </nav>
        {onGuard && <div className="sm:hidden px-4 pb-2 flex justify-end"><LangToggle /></div>}
      </header>
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">{children}</main>
    </div>
  )
}
