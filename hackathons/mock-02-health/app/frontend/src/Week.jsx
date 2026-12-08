import { useState } from 'react'
import { api } from './api.js'
import { T, S, LEVEL, useLang } from './i18n.jsx'
import { go, useApi, Skeleton, ErrorBox, LevelPill, Icon, Logo, fmtDate } from './ui.jsx'

const TARGET = 9.7 // MEAL_TARGET_MG from brief/contract.md; the week endpoint doesn't return it
const QS = [['tired', S.tiredQ], ['breathless', S.breathQ], ['heavy_periods', S.periodsQ]]

// Answers live in the URL (?a=110 = tired, breathless, not heavy periods; &nurse=1 opens the card), so a refresh keeps the result.
export default function Week({ search }) {
  const q = new URLSearchParams(search)
  const a = /^[01]{3}$/.test(q.get('a') || '') ? q.get('a') : null
  const asked = a && Object.fromEntries(QS.map(([k], i) => [k, a[i] === '1']))
  const [ans, setAns] = useState(() => asked || { tired: false, breathless: false, heavy_periods: false })
  const week = useApi(api.week, [])
  const hb = useApi(() => asked ? api.hbCheck(asked) : Promise.resolve(null), [a])
  const bits = QS.map(([k]) => (ans[k] ? 1 : 0)).join('')

  return (
    <div className="space-y-6 pb-4">
      <button className="-ml-2 min-h-12 px-2 flex items-center gap-1 text-stone font-semibold" onClick={() => go('/')}><Icon.back /><T {...S.back} one /></button>

      <section className="rise">
        <div className="flex items-center gap-2 flex-wrap">
          <h1 className="eyebrow"><T {...S.thisWeek} one /></h1>
          <span className="text-[13px] font-semibold rounded-full bg-gold-pale text-espresso px-2.5 py-0.5"><T {...S.syntheticWeek} one /></span>
        </div>
        {week.loading ? <div className="mt-3"><Skeleton rows={1} h="h-24" /></div>
          : week.error ? <div className="mt-3"><ErrorBox error={week.error} retry={week.reload} /></div>
          : <p className="mt-2 font-display font-light text-[34px] leading-[1.12]"><T kn={week.data.summary_kn} en={week.data.summary_en} sub="font-sans !text-[0.5em] text-stone mt-2" /></p>}
      </section>

      {week.data && (week.data.total === 0
        ? <button className="btn btn-primary w-full" onClick={() => go('/')}><Icon.camera /><T {...S.snap} one /></button>
        : <ul className="card divide-y divide-hairline overflow-hidden">
            {week.data.meals.map((m, i) => (
              <li key={m.meal_id} className="rise" style={{ animationDelay: `${i * 50}ms` }}>
                <button onClick={() => go(`/meal/${m.meal_id}`)} className="w-full min-h-16 px-4 py-3 text-left hover:bg-paper transition-colors">
                  <span className="flex items-center justify-between gap-3">
                    <span className="leading-tight"><span className="font-semibold text-[16px]">{fmtDate(m.created_at)}</span> <span className="text-[14px] text-stone">· <T {...S[m.meal_type]} one /></span></span>
                    <LevelPill level={m.level} />
                  </span>
                  <span className="mt-2 flex items-center gap-3">
                    <span className="flex-1 h-2.5 rounded-full bg-[#ece5d9] relative" aria-hidden="true">
                      <span className={`absolute inset-y-0 left-0 rounded-full ${LEVEL[m.level].bg}`} style={{ width: `${Math.min(100, (100 * m.iron_mg) / (TARGET * 1.25))}%` }} />
                      <span className="absolute -inset-y-1 border-l-2 border-dashed border-ink/60" style={{ left: '80%' }} />
                    </span>
                    <span className="w-[64px] text-right font-semibold tnum text-[16px]">{m.iron_mg.toFixed(1)}<span className="text-[13px] text-stone"> mg</span></span>
                  </span>
                </button>
              </li>
            ))}
            <li className="px-4 py-2.5 text-[13px] text-quiet bg-paper">Dashed line: the ~10 mg a meal should give</li>
          </ul>)}

      <section className="card p-5">
        <h2 className="font-display text-[26px] leading-tight"><T {...S.hbIntro} sub="font-sans !text-[0.6em] text-stone" /></h2>
        <div className="mt-4 grid gap-3">
          {QS.map(([k, label]) => (
            <button key={k} aria-pressed={ans[k]} onClick={() => setAns(s => ({ ...s, [k]: !s[k] }))}
              className={`min-h-[68px] rounded-[20px] px-4 py-3 flex items-center gap-3 text-left border-2 transition-colors ${ans[k] ? 'border-clay bg-[#f3e6e1]' : 'border-hairline bg-canvas'}`}>
              <span className="flex-1 font-semibold text-[18px] leading-snug"><T {...label} sub="text-stone font-normal" /></span>
              <span className={`shrink-0 h-10 min-w-[84px] px-3 rounded-full grid place-items-center font-semibold text-[15px] ${ans[k] ? 'bg-clay text-white' : 'bg-white border border-silver text-stone'}`}>
                <T {...(ans[k] ? S.yes : S.no)} one />
              </span>
            </button>
          ))}
        </div>
        <button className="btn btn-stone w-full mt-4" onClick={() => go(`/week?a=${bits}`)} disabled={hb.loading && !!asked}><T {...S.check} sub="!opacity-90" /></button>
      </section>

      {asked && (hb.loading ? <Skeleton rows={1} h="h-48" /> : hb.error ? <ErrorBox error={hb.error} retry={hb.reload} /> : hb.data && <HbCard r={hb.data} onNurse={() => go(`/week?a=${a}&nurse=1`)} />)}
      {asked && q.get('nurse') === '1' && hb.data && <NurseCard r={hb.data} onClose={() => go(`/week?a=${a}`, true)} />}
    </div>
  )
}

function HbCard({ r, onNurse }) {
  const strong = r.level === 'strongly_suggest'
  return (
    <section className={`rounded-[24px] p-6 pop ${strong ? 'bg-clay text-white' : 'card'}`} aria-live="polite">
      <span className={`inline-flex items-center gap-2 text-[13px] font-bold uppercase tracking-wider ${strong ? 'text-white/80' : 'text-stone'}`}><Icon.heart size={18} />Hb test</span>
      <h2 className="mt-2 font-display text-[30px] leading-[1.15]"><T kn={r.title_kn} en={r.title_en} sub="font-sans !text-[0.58em] mt-1" /></h2>
      <p className={`mt-4 text-[17px] leading-relaxed ${strong ? 'text-white/95' : ''}`}><T kn={r.body_kn} en={r.body_en} sub="mt-2" /></p>
      {r.reasons_en.length > 0 && (
        <ul className={`mt-4 space-y-2 rounded-2xl p-4 ${strong ? 'bg-white/10' : 'bg-canvas'}`}>
          {r.reasons_en.map((en, i) => (
            <li key={i} className="flex gap-2 text-[16px] leading-snug"><span className="mt-0.5 shrink-0"><Icon.check size={18} /></span><T kn={r.reasons_kn[i]} en={en} /></li>
          ))}
        </ul>
      )}
      <button className="btn btn-primary w-full mt-5 !min-h-16" onClick={onNurse}><T {...S.showNurse} sub="!opacity-90" /></button>
    </section>
  )
}

// Full-screen, high-contrast, both languages at once: the user hands the phone over.
function NurseCard({ r, onClose }) {
  const { lang } = useLang()
  const [first, second, l1, l2] = lang === 'kn' ? [r.nurse_card.lines_kn, r.nurse_card.lines_en, 'kn', 'en'] : [r.nurse_card.lines_en, r.nurse_card.lines_kn, 'en', 'kn']
  return (
    <div className="fixed inset-0 z-50 bg-white overflow-y-auto fade-in" role="dialog" aria-modal="true" aria-label="Card for the nurse">
      <div className="p-6 pb-10">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 font-display text-[22px]"><Logo size={30} />IronPlate</span>
          <button onClick={onClose} className="size-14 rounded-full bg-ink text-white grid place-items-center" aria-label="Close"><Icon.x size={26} /></button>
        </div>
        <ol className="mt-8 space-y-6">
          {first.map((line, i) => (
            <li key={i} className={`border-l-[6px] pl-4 ${i === 1 ? 'border-low' : 'border-ink'}`}>
              <p lang={l1} className={`font-semibold leading-snug text-ink ${i === 1 ? 'text-[30px]' : 'text-[24px]'}`}>{line}</p>
              <p lang={l2} className={`mt-1 leading-snug text-ink ${i === 1 ? 'text-[24px] font-semibold' : 'text-[20px]'}`}>{second[i]}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
