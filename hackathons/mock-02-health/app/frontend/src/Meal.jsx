import { useEffect, useRef, useState } from 'react'
import { api, photoUrl } from './api.js'
import { T, S, LEVEL, useT } from './i18n.jsx'
import { go, useApi, useTween, Skeleton, ErrorBox, LevelPill, Sheet, Icon, fmtServ, fmtDate } from './ui.jsx'

const levelOf = pct => pct < 50 ? 'low' : pct < 90 ? 'fair' : 'good'
const r1 = x => Math.round(x * 10) / 10
const isDemoPhoto = url => url?.startsWith('/api/demo-photos/')
const aiLabel = m => ({ gemini: S.aiGemini, cache: S.aiDemo, manual: S.aiHand })[m.ai_source] ?? S.unavailable
const KIND = { staple: { en: 'Staples', kn: 'ಮುಖ್ಯ ಆಹಾರ' }, curry: { en: 'Curries', kn: 'ಸಾರು, ಸಾಂಬಾರ್' }, side: { en: 'Sides', kn: 'ಪಲ್ಯ ಮತ್ತು ಇತರೆ' }, snack: { en: 'Snacks', kn: 'ಕುರುಕಲು' } }
const itemsBody = items => items.map(i => ({ dish_id: i.dish_id, servings: i.servings }))

export default function Meal({ id, search }) {
  const meal = useApi(() => api.meal(id), [id])
  const dishes = useApi(api.dishes, [])
  const photos = useApi(api.demoPhotos, [])
  const [sheet, setSheet] = useState(null) // {type: 'edit', item} | {type: 'pick'} | {type: 'how'}
  const [saving, setSaving] = useState(false)
  const [err, setErr] = useState(null)
  const autoPicked = useRef(false)

  // Swap toggles live in the URL (?s=1,6): never saved, but a refresh mid-demo keeps them.
  const parse = q => new Set((new URLSearchParams(q).get('s') || '').split(',').filter(Boolean).map(Number))
  const sel = parse(search)
  const toggle = sid => {
    const next = parse(location.search); next.has(sid) ? next.delete(sid) : next.add(sid) // live URL, so quick double taps both count
    go(`/meal/${id}${next.size ? `?s=${[...next].sort((a, b) => a - b).join(',')}` : ''}`, true)
  }

  const m = meal.data
  useEffect(() => { // AI couldn't read the photo: open the picker once, with the contract's message.
    if (m && m.ai_source === 'unavailable' && !m.items.length && !autoPicked.current) { autoPicked.current = true; setSheet({ type: 'pick' }) }
  }, [m])

  async function put(body) {
    setSaving(true); setErr(null)
    try { meal.set(await api.updateMeal(id, { had_tea_coffee: m.had_tea_coffee, ...body })); setSheet(null) }
    catch (e) { setErr(e.message) } finally { setSaving(false) }
  }

  if (meal.loading) return <div className="space-y-4"><div className="skel aspect-[4/3]" /><Skeleton rows={2} h="h-32" /></div>
  if (meal.error) return <><BackLink /><div className="mt-4"><ErrorBox error={meal.error} retry={meal.reload} /></div></>

  const chosen = m.swaps.filter(s => sel.has(s.id))
  const credit = isDemoPhoto(m.photo_url) && photos.data?.find(p => m.photo_url.endsWith(`/${p.key}.jpg`))

  return (
    <div className="space-y-5 pb-28">
      <BackLink />
      <PhotoHeader m={m} credit={credit} />
      <PlateCard m={m} saving={saving} onEdit={item => setSheet({ type: 'edit', item })} onAdd={() => setSheet({ type: 'pick' })}
        onConfirm={() => put({})} />
      <IronCard m={m} chosen={chosen} />
      {m.items.length > 0 && m.had_tea_coffee === null && <TeaQuestion saving={saving} onAnswer={v => put({ had_tea_coffee: v })} />}
      {m.swaps.length > 0 && (
        <section>
          <h2 className="font-display text-[28px] leading-tight"><T {...S.swapsTitle} sub="font-sans !text-[0.6em] text-stone" /></h2>
          <p className="text-stone text-[16px] mt-1"><T {...S.swapsHint} one /></p>
          <div className="mt-3 space-y-3">{m.swaps.map((s, i) => <SwapCard key={s.id} s={s} on={sel.has(s.id)} rank={i} onClick={() => toggle(s.id)} />)}</div>
        </section>
      )}
      {m.tips.length > 0 && (
        <section>
          <h2 className="eyebrow mb-3"><T {...S.tips} one /></h2>
          <div className="space-y-3">{m.tips.map(tip => <Tip key={tip.key} tip={tip} />)}</div>
        </section>
      )}
      <div className="grid gap-3">
        <button className="btn btn-ghost w-full justify-between !rounded-[20px] !min-h-16" onClick={() => setSheet({ type: 'how' })}>
          <span className="flex items-center gap-3 text-left"><Icon.book /><T {...S.how} /></span><Icon.next />
        </button>
        <button className="btn btn-stone w-full justify-between !rounded-[20px] !min-h-16" onClick={() => go('/week')}>
          <span className="text-left"><T {...S.seeWeek} sub="!opacity-90" /></span><Icon.next />
        </button>
      </div>
      <p className="text-[15px] text-stone"><T kn={m.source_note_kn} en={m.source_note_en} /></p>

      <Dock m={m} chosen={chosen} />
      {err && (
        <div role="alert" className="fixed left-4 right-4 bottom-24 z-50 rounded-2xl bg-low text-white px-4 py-3 flex items-start gap-3 shadow-xl pop">
          <span className="flex-1">{err}</span>
          <button onClick={() => setErr(null)} aria-label="Dismiss" className="size-10 -m-1 grid place-items-center"><Icon.x /></button>
        </div>
      )}
      {sheet?.type === 'edit' && <EditSheet item={sheet.item} dishes={dishes.data} saving={saving} onClose={() => setSheet(null)}
        onSave={servings => put({ items: itemsBody(m.items.map(i => i.dish_id === sheet.item.dish_id ? { ...i, servings } : i)) })}
        onRemove={() => put({ items: itemsBody(m.items.filter(i => i.dish_id !== sheet.item.dish_id)) })} />}
      {sheet?.type === 'pick' && <PickSheet m={m} dishes={dishes} saving={saving} onClose={() => setSheet(null)}
        onDone={ids => ids.length ? put({ items: [...itemsBody(m.items), ...ids.map(d => ({ dish_id: d, servings: 1 }))] }) : setSheet(null)} />}
      {sheet?.type === 'how' && <HowSheet m={m} dishes={dishes} onClose={() => setSheet(null)} />}
    </div>
  )
}

const BackLink = () => (
  <button className="-ml-2 min-h-12 px-2 flex items-center gap-1 text-stone font-semibold" onClick={() => go('/')}>
    <Icon.back /><T {...S.back} one />
  </button>
)

function PhotoHeader({ m, credit }) {
  const t = useT()
  const [broken, setBroken] = useState(false)
  const src = photoUrl(m.photo_url)
  return (
    <figure className="rise">
      <div className="relative rounded-[28px] overflow-hidden bg-hairline">
        {src && !broken
          ? <img src={src} alt={m.items.map(i => t({ en: i.name_en, kn: i.name_kn })).join(', ') || 'Meal photo'} onError={() => setBroken(true)} className="w-full aspect-[4/3] object-cover" />
          : <div className="aspect-[16/9] grid place-items-center text-stone text-center p-6"><span><span className="inline-block mb-2"><Icon.plate size={40} w={1.5} /></span><T {...S.handEntered} /></span></div>}
        <div className="absolute inset-x-0 top-0 p-3 flex justify-between gap-2 items-start">
          <span className="rounded-full bg-white/90 backdrop-blur px-3 py-1 text-[14px] font-semibold text-ink whitespace-nowrap"><T {...S[m.meal_type]} one /> · {fmtDate(m.created_at)}</span>
          <span className="max-w-[60%] rounded-2xl bg-ink/75 backdrop-blur text-white px-3 py-1 text-[14px] font-semibold text-right leading-snug"><T {...aiLabel(m)} one /></span>
        </div>
      </div>
      {credit && <figcaption className="mt-1.5 px-1 text-[13px] text-quiet"><a href={credit.source_url} target="_blank" rel="noreferrer" className="underline underline-offset-2">{credit.credit}</a></figcaption>}
    </figure>
  )
}

function PlateCard({ m, saving, onEdit, onAdd, onConfirm }) {
  return (
    <section className="card p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="eyebrow"><T {...S.onPlate} one /></h2>
        <span className="text-[14px] text-stone"><T {...S.tapFix} one /></span>
      </div>
      {!m.items.length && <p className="mt-3 text-stone"><T {...S.noItems} /></p>}
      <ul className="mt-3 flex flex-wrap gap-2">
        {m.items.map((i, n) => (
          <li key={i.dish_id} className="pop" style={{ animationDelay: `${n * 70}ms` }}>
            <button onClick={() => onEdit(i)} className={`min-h-14 rounded-2xl px-3.5 py-2 text-left bg-canvas border-[1.5px] hover:border-stone transition-colors ${i.confidence !== null && i.confidence < 0.7 ? 'border-dashed border-gold' : 'border-hairline'}`}>
              <span className="flex items-baseline gap-2">
                <span className="font-semibold text-[17px] leading-tight"><T kn={i.name_kn} en={i.name_en} sub="text-stone" /></span>
                {i.servings !== 1 && <span className="font-semibold text-stone tnum">×{fmtServ(i.servings)}</span>}
              </span>
              <span className="block text-[13px] text-stone mt-0.5 tnum">{i.iron_mg.toFixed(1)} mg{i.confidence !== null && i.confidence < 0.7 ? ' · not sure?' : ''}</span>
            </button>
          </li>
        ))}
        <li>
          <button onClick={onAdd} className="min-h-14 rounded-2xl px-4 border-[1.5px] border-dashed border-silver text-stone font-semibold flex items-center gap-1.5">
            <Icon.plus size={18} /><T {...S.addDish} one />
          </button>
        </li>
      </ul>
      {m.unknown.length > 0 && (
        <p className="mt-4 text-[15px] text-stone leading-snug">
          <span className="font-semibold text-ink"><T {...S.notCounted} one />: </span>{m.unknown.join(', ')}
        </p>
      )}
      <div className="mt-4 pt-4 border-t border-hairline flex items-center justify-between gap-3">
        <p className="text-[14px] text-stone leading-snug"><T {...S.aiOnly} one /></p>
        {m.items.length > 0 && (m.confirmed
          ? <span className="shrink-0 flex items-center gap-1 text-good font-semibold text-[15px]"><Icon.check size={18} /><T {...S.checked} one /></span>
          : <button onClick={onConfirm} disabled={saving} className="shrink-0 btn btn-outline !min-h-12 !px-4 !text-[16px]"><Icon.check size={18} /><T {...S.looksRight} one /></button>)}
      </div>
    </section>
  )
}

function useBar(m, chosen) {
  const gain = chosen.reduce((s, x) => s + x.gain_mg, 0)
  const total = m.iron_mg + gain
  const pct = Math.round(100 * total / m.target_mg)
  return { gain, total, pct, level: chosen.length ? levelOf(pct) : m.level }
}

function Bar({ m, total, level, thin = false }) {
  const max = Math.max(m.target_mg * 1.25, total * 1.05)
  const w = x => `${Math.min(100, (100 * x) / max)}%`
  return (
    <div className={`relative ${thin ? 'h-3' : 'h-5'} rounded-full bg-[#ece5d9]`}>
      <div className={`bar-fill absolute inset-y-0 left-0 rounded-full ${LEVEL[level].bg}`} style={{ width: w(total) }} />
      {total > m.iron_mg && <div className="absolute inset-y-0 w-[3px] bg-white/90" style={{ left: w(m.iron_mg) }} title="before swaps" />}
      <div className="absolute -inset-y-1.5 w-0 border-l-2 border-dashed border-ink" style={{ left: w(m.target_mg) }} />
      {!thin && <span className="absolute top-full mt-2 -translate-x-1/2 text-[13px] text-stone whitespace-nowrap" style={{ left: w(m.target_mg) }}>target ~{Math.round(m.target_mg)} mg</span>}
    </div>
  )
}

const IronCard = ({ m, chosen }) => {
  const { gain, total, pct, level } = useBar(m, chosen)
  const shown = useTween(total)
  const target = Math.round(m.target_mg)
  return (
    <section id="iron-card" className={`card p-6 transition-colors duration-700 ${level === 'good' ? '!bg-sage-pale/60 !border-good/30' : ''}`}>
      <h2 className="eyebrow"><T {...(chosen.length ? S.withSwaps : S.ironIn)} one /></h2>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-x-3">
        <p className={`font-display font-light leading-none tnum ${LEVEL[level].fg} transition-colors duration-700`} aria-hidden="true">
          <span className="text-[30px] align-top mr-0.5">≈</span><span className="text-[76px]">{shown.toFixed(1)}</span><span className="text-[26px] ml-1 text-stone">mg</span>
        </p>
        <span key={level} className="pop mb-3"><LevelPill level={level} big /></span>
      </div>
      <p className="sr-only" aria-live="polite">About {total.toFixed(1)} mg of iron, {pct}% of the {target} mg this meal should give. {LEVEL[level].en}.</p>
      <p className="mt-1 text-stone text-[17px]" aria-hidden="true"><T one en={`of the ~${target} mg this meal should give`} kn={`ಈ ಊಟದಿಂದ ಬೇಕಾದ ~${target} mg ಪೈಕಿ`} /> · <span className="tnum font-semibold text-ink">{pct}%</span></p>
      <div id="iron-bar" className="mt-5 mb-8"><Bar m={m} total={total} level={level} /></div>
      {chosen.length > 0 && (
        <p key={chosen.length} className="mt-4 rounded-2xl bg-white/80 border border-hairline px-4 py-3 text-[16px] rise">
          <T one en="Was" kn="ಮೊದಲು" /> <span className="font-semibold tnum">≈{m.iron_mg.toFixed(1)} mg</span> <LevelPill level={m.level} /> → <span className="font-semibold text-good tnum">+{gain.toFixed(1)} mg</span>{' '}
          <T one en={`from ${chosen.length} swap${chosen.length > 1 ? 's' : ''}`} kn={`${chosen.length} ಬದಲಾವಣೆಯಿಂದ`} />
        </p>
      )}
    </section>
  )
}

// Sticky mini bar so the presenter sees the bar move while tapping swaps further down.
function Dock({ m, chosen }) {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const el = document.getElementById('iron-bar')
    if (!el) return
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting), { root: document.getElementById('scroll'), rootMargin: '-68px 0px 0px 0px' })
    io.observe(el); return () => io.disconnect()
  }, [])
  const { total, pct, level } = useBar(m, chosen)
  const shown = useTween(total, 600)
  if (!show || !m.items.length) return null
  return (
    <div className="fixed inset-x-3 bottom-3 z-30 rounded-[22px] bg-white/95 backdrop-blur border border-hairline shadow-[0_12px_40px_-10px_rgb(57_34_30/.35)] px-4 py-3 rise" aria-hidden="true">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[14px] font-semibold text-stone"><T {...(chosen.length ? S.withSwaps : S.ironIn)} one /></span>
        <span className="flex items-center gap-2">
          <span className={`font-display text-[26px] leading-none tnum ${LEVEL[level].fg}`}>≈{shown.toFixed(1)}<span className="text-[15px] text-stone ml-0.5">mg</span></span>
          <span key={level} className="pop"><LevelPill level={level} /></span>
        </span>
      </div>
      <div className="mt-2"><Bar m={m} total={total} level={level} thin /></div>
      <span className="sr-only">{pct}%</span>
    </div>
  )
}

const TeaQuestion = ({ saving, onAnswer }) => (
  <section className="rounded-[24px] bg-gold-pale p-5 rise">
    <div className="flex gap-3 items-start">
      <span className="size-12 shrink-0 rounded-full bg-white grid place-items-center text-gold"><Icon.cup /></span>
      <h2 className="font-semibold text-[20px] leading-snug pt-1"><T {...S.teaQ} sub="text-stone" /></h2>
    </div>
    <div className="mt-4 grid grid-cols-2 gap-3">
      <button className="btn btn-stone" disabled={saving} onClick={() => onAnswer(true)}><T {...S.yes} sub="!opacity-90" /></button>
      <button className="btn btn-outline bg-white" disabled={saving} onClick={() => onAnswer(false)}><T {...S.no} /></button>
    </div>
  </section>
)

// e.detail >= 2 is the 2nd click of a double-click: a double-click on tea "Yes" lands here once that card is gone.
const SwapCard = ({ s, on, rank, onClick }) => (
  <button aria-pressed={on} onClick={e => e.detail < 2 && onClick()} style={{ animationDelay: `${rank * 80}ms` }}
    className={`rise card w-full p-4 flex items-center gap-4 text-left !border-2 transition-all duration-300 ${on ? '!border-good !bg-sage-pale/70 shadow-none' : '!border-transparent hover:!border-hairline'}`}>
    <span className={`size-12 shrink-0 rounded-full grid place-items-center transition-colors duration-300 ${on ? 'bg-good text-white' : 'bg-canvas text-stone'}`}>
      {on ? <Icon.check /> : s.kind === 'replace' ? <Icon.swap /> : <Icon.plus />}
    </span>
    <span className="flex-1 min-w-0">
      <span className="block font-semibold text-[18px] leading-snug"><T kn={s.title_kn} en={s.title_en} sub="text-stone" /></span>
      <span className="block text-[14px] text-stone mt-1"><T kn={s.cost_note_kn} en={s.cost_note_en} one /></span>
    </span>
    <span className={`shrink-0 text-right tnum ${on ? 'text-good' : 'text-ink'}`}>
      <span className="block font-display text-[26px] leading-none">+{s.gain_mg.toFixed(1)}</span>
      <span className="block text-[13px] text-stone">mg iron</span>
    </span>
  </button>
)

const Tip = ({ tip }) => (
  <div className={`rise rounded-[20px] p-4 flex gap-3 ${tip.key === 'tea' ? 'bg-gold-pale' : 'bg-white border border-hairline'}`}>
    <span className={`size-11 shrink-0 rounded-full grid place-items-center ${tip.key === 'tea' ? 'bg-white text-gold' : 'bg-sage-pale text-good'}`}>{tip.key === 'tea' ? <Icon.cup /> : <Icon.leaf />}</span>
    <div className="min-w-0">
      <p className="text-[17px] leading-snug"><T kn={tip.text_kn} en={tip.text_en} sub="text-stone mt-1" /></p>
      <p className="mt-2 text-[13px] text-quiet">Source: {tip.source}</p>
    </div>
  </div>
)

function EditSheet({ item, dishes, saving, onClose, onSave, onRemove }) {
  const [servings, setServings] = useState(item.servings)
  const per = dishes?.find(d => d.id === item.dish_id)?.iron_mg ?? item.iron_mg / item.servings
  return (
    <Sheet title={<T kn={item.name_kn} en={item.name_en} sub="font-sans !text-[0.6em] text-stone" />} onClose={onClose}
      footer={<div className="grid grid-cols-2 gap-3">
        <button className="btn btn-outline !text-low !border-low" disabled={saving} onClick={onRemove}><T {...S.remove} one /></button>
        <button className="btn btn-stone" disabled={saving || servings === item.servings} onClick={() => onSave(servings)}>{saving ? '…' : <T {...S.save} one />}</button>
      </div>}>
      <p className="text-stone">1 serving = <T kn={item.serving_kn} en={item.serving_en} one /></p>
      <div className="mt-5 flex items-center justify-between gap-4">
        <button className="size-16 rounded-full bg-white border border-hairline grid place-items-center disabled:opacity-40" aria-label="Less" disabled={servings <= 0.5} onClick={() => setServings(s => s - 0.5)}><Icon.minus size={26} /></button>
        <p className="text-center" aria-live="polite"><span className="font-display text-[56px] leading-none tnum">×{fmtServ(servings)}</span><span className="block text-stone tnum">≈{r1(per * servings).toFixed(1)} mg iron</span></p>
        <button className="size-16 rounded-full bg-white border border-hairline grid place-items-center disabled:opacity-40" aria-label="More" disabled={servings >= 3} onClick={() => setServings(s => s + 0.5)}><Icon.plus size={26} /></button>
      </div>
      {item.confidence !== null && <p className="mt-5 text-[15px] text-stone">Confidence: {Math.round(item.confidence * 100)}%</p>}
    </Sheet>
  )
}

function PickSheet({ m, dishes, saving, onClose, onDone }) {
  const [picked, setPicked] = useState([])
  const flip = id => setPicked(p => p.includes(id) ? p.filter(x => x !== id) : [...p, id])
  const have = new Set(m.items.map(i => i.dish_id))
  return (
    <Sheet title={<T {...S.pickDishes} sub="font-sans !text-[0.6em] text-stone" />} onClose={onClose}
      footer={<button className="btn btn-stone w-full" disabled={saving} onClick={() => onDone(picked)}>{saving ? '…' : <><T {...S.done} one />{picked.length > 0 && ` (${picked.length})`}</>}</button>}>
      {m.ai_source === 'unavailable' && !m.items.length && <p role="status" className="mb-4 rounded-2xl bg-gold-pale px-4 py-3 font-semibold"><T {...S.unavailable} sub="text-stone font-normal" /></p>}
      {dishes.loading ? <Skeleton rows={4} h="h-14" /> : dishes.error ? <ErrorBox error={dishes.error} retry={dishes.reload} /> : (
        Object.entries(KIND).map(([kind, label]) => (
          <div key={kind} className="mb-5">
            <h3 className="eyebrow mb-2"><T {...label} one /></h3>
            <ul className="grid gap-2">
              {dishes.data.filter(d => d.kind === kind).map(d => {
                const on = picked.includes(d.id)
                return (
                  <li key={d.id}>
                    <button aria-pressed={on} onClick={() => flip(d.id)} className={`w-full min-h-16 rounded-2xl px-4 py-2 flex items-center gap-3 text-left border-[1.5px] transition-colors ${on ? 'border-good bg-sage-pale/70' : 'border-hairline bg-white'}`}>
                      <span className="flex-1">
                        <span className="block font-semibold leading-tight"><T kn={d.name_kn} en={d.name_en} sub="text-stone" /></span>
                        <span className="block text-[14px] text-stone"><T kn={d.serving_kn} en={d.serving_en} one />{have.has(d.id) && ' · already on plate'}</span>
                      </span>
                      <span className="text-[15px] text-stone tnum">{d.iron_mg.toFixed(1)} mg</span>
                      <span className={`size-8 rounded-full grid place-items-center ${on ? 'bg-good text-white' : 'border-2 border-silver'}`}>{on && <Icon.check size={18} />}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))
      )}
    </Sheet>
  )
}

function HowSheet({ m, dishes, onClose }) {
  const byId = Object.fromEntries((dishes.data || []).map(d => [d.id, d]))
  return (
    <Sheet title={<T {...S.how} sub="font-sans !text-[0.6em] text-stone" />} onClose={onClose}>
      <p className="rounded-2xl bg-white border border-hairline px-4 py-3 text-[16px]"><T {...S.aiOnly} sub="text-stone mt-1" /></p>
      {dishes.loading ? <div className="mt-4"><Skeleton rows={3} /></div> : dishes.error ? <div className="mt-4"><ErrorBox error={dishes.error} retry={dishes.reload} /></div> : (
        <ol className="mt-5 space-y-4">
          {m.items.map(i => (
            <li key={i.dish_id} className="rounded-[20px] bg-white border border-hairline p-4">
              <div className="flex justify-between gap-3">
                <p className="font-semibold text-[18px] leading-tight"><T kn={i.name_kn} en={i.name_en} sub="text-stone" /></p>
                <p className="font-display text-[22px] tnum shrink-0">{i.iron_mg.toFixed(1)} mg</p>
              </div>
              <p className="text-[14px] text-stone mt-1">×{fmtServ(i.servings)} of {i.serving_en} · {i.confidence !== null ? `${aiLabel(m).en}, confidence ${Math.round(i.confidence * 100)}%` : 'added or changed by hand'}</p>
              <ul className="mt-3 space-y-2 text-[14px]">
                {byId[i.dish_id]?.ingredients.map(g => (
                  <li key={g.food_id} className="border-t border-hairline pt-2">
                    <p className="font-semibold">{g.name_en} · <span className="tnum">{g.grams} g</span> per serving</p>
                    <p className="text-stone">{g.ifct_name}: <span className="tnum">{g.iron_mg_per_100g} mg iron / 100 g</span></p>
                    <p className="text-quiet">IFCT 2017 code {g.ifct_code}, page {g.ifct_page}</p>
                    {g.note && <p className="mt-1 rounded-xl bg-gold-pale px-3 py-2 text-espresso">{g.note}</p>}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
      <div className="mt-5 space-y-3 text-[15px] text-stone">
        <p><span className="font-semibold text-ink">Meal target ≈{m.target_mg} mg:</span> the ICMR-NIN 2020 iron RDA for adult women is 29 mg a day, split over 3 meals. <a className="underline" href="https://www.nin.res.in/rdabook/brief_note.pdf" target="_blank" rel="noreferrer">Source</a></p>
        <p><span className="font-semibold text-ink">Levels:</span> Low under 50% of the target, Fair under 90%, Good from 90%.</p>
        {m.unknown.length > 0 && <p><span className="font-semibold text-ink">Not counted:</span> {m.unknown.join(', ')}. These dishes are not in our list yet, so their iron is left out.</p>}
        <p>Longvah T, Ananthan R, Bhaskarachary K, Venkaiah K. <i>Indian Food Composition Tables 2017</i>. NIN-ICMR, Hyderabad. <a className="underline" href="https://nin.res.in/ebooks/IFCT2017.pdf" target="_blank" rel="noreferrer">PDF</a>. Recipe grams are our assumptions for standard home recipes.</p>
      </div>
    </Sheet>
  )
}
