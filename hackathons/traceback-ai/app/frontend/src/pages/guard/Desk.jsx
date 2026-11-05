import { useState } from 'react'
import { api } from '../../api.js'
import { useLang } from '../../i18n.js'
import { go, timeAgo, useApi } from '../../lib.js'
import { Icon } from '../../components/icons.jsx'
import { Async, Badge, CatIcon, scoreTone } from '../../components/ui.jsx'

export const Section = ({ title, count, children, action }) => (
  <section className="mt-8">
    <div className="flex items-center justify-between mb-3"><h2 className="text-sm font-bold uppercase tracking-[.12em] text-primary flex items-center gap-2">{title}{count != null && <span className="text-sm font-bold px-2 py-0.5 rounded-full bg-white/10 text-ink2 tabular">{count}</span>}</h2>{action}</div>
    {children}
  </section>
)

function Dropoffs({ t }) {
  const q = useApi(() => api.found({ status: 'awaiting_dropoff' }))
  const [busy, setBusy] = useState(null)
  async function confirm(id) {
    setBusy(id)
    try { await api.confirmDropoff(id); q.reload(true) } catch (e) { alert(e.message) } finally { setBusy(null) }
  }
  return (
    <Section title={t('dropoffs')} count={q.data?.length}>
      <Async q={q} rows={1} empty={{ icon: 'inbox', title: t('nothing') }}>
        {list => <ul className="space-y-3">{list.map(f => (
          <li key={f.id} className="card p-4 flex items-center gap-4 flex-wrap">
            <CatIcon cat={f.category} />
            <div className="flex-1 min-w-0"><p className="font-semibold">{[f.title, f.colour, f.brand].filter(Boolean).join(' · ')}</p><p className="text-sm text-slate">{f.finder?.name} · {f.location} · {timeAgo(f.found_at)}</p></div>
            <button className="btn btn-ok w-full sm:w-auto" onClick={() => confirm(f.id)} disabled={busy === f.id}><Icon name="check" size={18} />{t('confirm_dropoff')}</button>
          </li>))}</ul>}
      </Async>
    </Section>
  )
}

export default function Desk() {
  const { t } = useLang()
  const pending = useApi(() => api.claims({ status: 'pending' }))
  const all = useApi(() => api.found({}))
  const today = all.data?.filter(f => new Date(f.found_at).toDateString() === new Date().toDateString())
  const tiles = [
    ['/guard/log', 'camera', t('log_item'), null, 'bg-primary text-night'],
    ['/guard/claims', 'shield', t('claims_review'), pending.data?.length, ''],
    ['/guard/handover', 'gift', t('handover'), null, ''],
    ['/guard/id-card', 'id_card', t('log_id'), null, ''],
  ]
  return (
    <>
      <h1 className="text-[26px] sm:text-3xl font-bold tracking-tight">{t('desk')}</h1>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
        {tiles.map(([href, icon, label, count, cls], i) => (
          <button key={href} onClick={() => go(href)} className={`${cls} ${i ? 'card text-ink' : 'rounded-2xl shadow-lg shadow-black/30'} min-h-32 p-5 flex flex-col justify-between text-left hover:-translate-y-0.5 transition`}>
            <div className="flex items-center justify-between w-full"><Icon name={icon} size={30} />{count > 0 && <span className="min-w-8 h-8 px-2 rounded-full bg-bad text-night font-bold grid place-items-center tabular">{count}</span>}</div>
            <span className="text-lg font-bold leading-tight mt-4">{label}</span>
          </button>
        ))}
      </div>

      <Section title={t('claims_review')} count={pending.data?.length} action={<button className="text-primary font-semibold min-h-10" onClick={() => go('/guard/claims')}>{t('all')}</button>}>
        <Async q={pending} rows={2} empty={{ icon: 'shield', title: t('nothing') }}>
          {list => <ul className="space-y-3">{list.slice(0, 4).map(c => (
            <li key={c.id}><button className="card p-4 w-full text-left flex items-center gap-4 hover:border-primary/60" onClick={() => go(`/guard/claims/${c.id}`)}>
              <CatIcon cat={c.item.category} />
              <div className="flex-1 min-w-0"><p className="font-semibold">{c.item.title} · {c.claimant.name}</p><p className="text-sm text-slate">{c.claimant.usn} · {timeAgo(c.created_at)}{c.claimant.rejected_claims >= 3 ? ` · ${c.claimant.rejected_claims} past rejections` : ''}</p></div>
              <Badge tone={scoreTone(c.score)} className="text-base tabular">{c.score ?? '–'}</Badge>
            </button></li>))}</ul>}
        </Async>
      </Section>

      <Dropoffs t={t} />

      <Section title={t('today')} count={today?.length}>
        <Async q={all} rows={2}>
          {() => today.length === 0 ? <p className="text-slate">{t('nothing')}</p> : <ul className="grid sm:grid-cols-2 gap-3">{today.map(f => (
            <li key={f.id}><button className="card p-4 w-full text-left flex items-center gap-4 hover:border-primary/60" onClick={() => go(`/guard/item/${f.id}`)}>
              <CatIcon cat={f.category} /><div className="flex-1 min-w-0"><p className="font-semibold">{f.title}</p><p className="text-sm text-slate">{f.location} · {timeAgo(f.found_at)}</p></div>
              <Badge tone="blue">{t('st_' + f.status)}</Badge>
            </button></li>))}</ul>}
        </Async>
      </Section>
    </>
  )
}
