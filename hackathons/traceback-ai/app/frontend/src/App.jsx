import { useEffect } from 'react'
import { api } from './api.js'
import { go, homeFor, setSession, usePath, useUser } from './lib.js'
import Layout from './components/Layout.jsx'
import { Empty } from './components/ui.jsx'
import Landing from './pages/public/Landing.jsx'
import { Login, Signup } from './pages/public/Auth.jsx'
import { QrFinder, QrThread } from './pages/public/QrFinder.jsx'
import StudentHome from './pages/student/Home.jsx'
import Claim from './pages/student/Claim.jsx'
import MyClaims from './pages/student/MyClaims.jsx'
import { ReportLost, MyLost } from './pages/student/Lost.jsx'
import ReportFound from './pages/student/ReportFound.jsx'
import { Vault, Stickers } from './pages/student/Vault.jsx'
import { Messages, Thread } from './pages/student/Messages.jsx'
import Notifications from './pages/student/Notifications.jsx'
import Desk from './pages/guard/Desk.jsx'
import LogItem from './pages/guard/LogItem.jsx'
import Inventory from './pages/guard/Inventory.jsx'
import ItemDetail from './pages/guard/ItemDetail.jsx'
import { ClaimList, ClaimReview } from './pages/guard/Claims.jsx'
import Handover from './pages/guard/Handover.jsx'
import Users from './pages/admin/Users.jsx'
import Fraud from './pages/admin/Fraud.jsx'
import Analytics from './pages/admin/Analytics.jsx'
import Expiring from './pages/admin/Expiring.jsx'
import Audit from './pages/admin/Audit.jsx'

const S = ['student'], G = ['guard', 'admin'], A = ['admin'], ANY = ['student', 'guard', 'admin']
// [pattern, page, roles]. No roles = public page without the app shell.
const ROUTES = [
  [/^\/$/, Landing], [/^\/login$/, Login], [/^\/signup$/, Signup],
  [/^\/q\/([\w-]+)\/t\/([\w-]+)$/, QrThread], [/^\/q\/([\w-]+)$/, QrFinder],
  [/^\/home$/, StudentHome, S], [/^\/claim\/(\d+)$/, Claim, S], [/^\/claims$/, MyClaims, S],
  [/^\/report\/lost$/, ReportLost, S], [/^\/report\/found$/, ReportFound, S], [/^\/lost$/, MyLost, S],
  [/^\/vault$/, Vault, S], [/^\/vault\/stickers$/, Stickers, S], [/^\/messages$/, Messages, S], [/^\/messages\/(\d+)$/, Thread, S],
  [/^\/notifications$/, Notifications, ANY],
  [/^\/guard$/, Desk, G], [/^\/guard\/log$/, LogItem, G], [/^\/guard\/id-card$/, p => <LogItem {...p} idCard />, G],
  [/^\/guard\/inventory$/, Inventory, G], [/^\/guard\/item\/(\d+)$/, ItemDetail, G],
  [/^\/guard\/claims$/, ClaimList, G], [/^\/guard\/claims\/(\d+)$/, ClaimReview, G], [/^\/guard\/handover$/, Handover, G],
  [/^\/admin\/users$/, Users, A], [/^\/admin\/fraud$/, Fraud, A], [/^\/admin\/analytics$/, Analytics, A],
  [/^\/admin\/expiring$/, Expiring, A], [/^\/admin\/audit$/, Audit, A],
]

export default function App() {
  const path = usePath()
  const user = useUser()
  // Refresh the stored user once per load (role/flag may have changed); a dead token logs you out.
  useEffect(() => { if (user) api.me().then(u => setSession(null, u), e => e.status === 401 && setSession(null, null)) }, [])

  const hit = ROUTES.map(([re, Page, roles]) => [path.match(re), Page, roles]).find(([m]) => m)
  if (!hit) return <Shell user={user} path={path}><Empty icon="search" title="Page not found" text="This link doesn't go anywhere." action={<button className="btn btn-primary" onClick={() => go(user ? homeFor(user.role) : '/')}>Go home</button>} /></Shell>
  const [m, Page, roles] = hit
  const params = m.slice(1)
  if (!roles) return <Page params={params} user={user} />
  if (!user) { sessionStorage.setItem('tb_next', path); return <Redirect to="/login" /> }
  if (!roles.includes(user.role)) return <Shell user={user} path={path}><Empty icon="lock" title="Not for your role" text={`This page is for ${roles.join(' / ')} accounts.`} action={<button className="btn btn-primary" onClick={() => go(homeFor(user.role))}>Go to my home</button>} /></Shell>
  return <Layout user={user} path={path}><Page key={path} params={params} user={user} /></Layout>
}

const Shell = ({ user, path, children }) => user ? <Layout user={user} path={path}>{children}</Layout> : <main className="max-w-xl mx-auto p-6 mt-16">{children}</main>
function Redirect({ to }) { useEffect(() => go(to, { replace: true }), [to]); return null }
