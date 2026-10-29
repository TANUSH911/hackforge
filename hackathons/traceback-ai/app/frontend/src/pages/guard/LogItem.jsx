import { useState } from 'react'
import { useLang } from '../../i18n.js'
import { go } from '../../lib.js'
import { Icon } from '../../components/icons.jsx'
import FoundForm from '../../components/FoundForm.jsx'
import { Badge, CatIcon, Notice } from '../../components/ui.jsx'

export default function LogItem({ idCard = false }) {
  const { t } = useLang()
  const [done, setDone] = useState(null)
  const [n, setN] = useState(0) // remount the form for "log another"

  if (done) return (
    <div className="max-w-xl mx-auto">
      <div className="card p-6 sm:p-8 text-center pop">
        <div className="mx-auto w-20 h-20 rounded-full bg-ok-soft text-ok grid place-items-center"><Icon name="check" size={40} stroke={2.4} /></div>
        <h1 className="text-2xl font-bold mt-4">{t('saved')}</h1>
        <div className="flex items-center gap-3 justify-center mt-4"><CatIcon cat={done.category} /><div className="text-left"><p className="font-semibold">{done.title}{done.colour ? ` · ${done.colour}` : ''}{done.brand ? ` · ${done.brand}` : ''}</p><p className="text-slate text-sm">{done.location} · #{done.id}</p></div></div>
        {done.owner_notified && <div className="mt-5"><Notice tone="green" icon="bell">Owner found by USN and notified with a handover code.</Notice></div>}
        {done.is_id_card && !done.owner_notified && <div className="mt-5"><Notice tone="amber" icon="alert">No student with this USN yet. The card stays at the desk.</Notice></div>}
        {done.matches_notified > 0 && <div className="mt-5"><Notice tone="green" icon="bell">{done.matches_notified} student{done.matches_notified > 1 ? 's' : ''} with a matching lost report {done.matches_notified > 1 ? 'were' : 'was'} alerted.</Notice></div>}
        {done.questions?.length > 0 && (
          <div className="mt-5 text-left">
            <p className="label">Secret questions for claimants</p>
            <ul className="space-y-2">{done.questions.map(q => <li key={q.id} className="rounded-xl bg-canvas px-4 py-3"><p>{q.q}</p><p className="text-sm text-slate">{t('expected')}: <b className="text-ink">{q.expected}</b></p></li>)}</ul>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3 mt-6">
          <button className="btn btn-primary btn-lg" onClick={() => { setDone(null); setN(n + 1) }}><Icon name="camera" />{t('log_another')}</button>
          <button className="btn btn-ghost btn-lg" onClick={() => go(`/guard/item/${done.id}`)}>{t('review')}</button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="max-w-2xl mx-auto">
      <div className="flex items-center justify-between gap-3 mb-5">
        <h1 className="text-[26px] sm:text-3xl font-bold tracking-tight">{idCard ? t('log_id') : t('log_item')}</h1>
        <Badge tone="blue"><Icon name="pin" size={14} />Main Gate desk</Badge>
      </div>
      <FoundForm key={n} t={t} idCard={idCard} onSaved={setDone} />
    </div>
  )
}
