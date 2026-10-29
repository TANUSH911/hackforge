import { useState } from 'react'
import { DESK } from '../../constants.js'
import { tEn } from '../../i18n.js'
import { go } from '../../lib.js'
import { Icon } from '../../components/icons.jsx'
import FoundForm from '../../components/FoundForm.jsx'
import { PageHead } from '../../components/ui.jsx'

export default function ReportFound() {
  const [done, setDone] = useState(null)
  if (done) return (
    <div className="max-w-lg mx-auto text-center card p-8 pop">
      <div className="mx-auto w-16 h-16 rounded-full bg-ok-soft text-ok grid place-items-center"><Icon name="check" size={30} /></div>
      <h1 className="text-2xl font-bold mt-4">Thank you! One more step</h1>
      <p className="text-ink2 mt-2">Please drop the {done.title.toLowerCase()} at the <b>{DESK}</b>. It shows as <b>awaiting drop-off</b> until a guard confirms it.</p>
      {done.matches_notified > 0 && <p className="mt-3 text-primary-dark font-semibold">{done.matches_notified} student{done.matches_notified > 1 ? 's' : ''} with a matching lost report {done.matches_notified > 1 ? 'were' : 'was'} alerted.</p>}
      <div className="flex gap-3 justify-center mt-6"><button className="btn btn-primary" onClick={() => go('/home')}>Done</button><button className="btn btn-ghost" onClick={() => setDone(null)}>Report another</button></div>
    </div>
  )
  return (
    <div className="max-w-2xl">
      <PageHead title="Report a found item" sub="Take a photo and add a few hidden details. The owner will have to describe them to claim it." />
      <FoundForm t={tEn} student onSaved={setDone} />
    </div>
  )
}
