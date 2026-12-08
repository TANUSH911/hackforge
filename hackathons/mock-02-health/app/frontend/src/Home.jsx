import { useState } from 'react'
import { api, photoUrl } from './api.js'
import { T, S, LEVEL, useT, useLang } from './i18n.jsx'
import { go, useApi, Skeleton, ErrorBox, Icon } from './ui.jsx'
import { downscale } from './image.js'

const mealTypeNow = () => { const h = new Date().getHours(); return h < 11 ? 'breakfast' : h < 16 ? 'lunch' : 'dinner' }

export default function Home() {
  const t = useT()
  const { lang } = useLang()
  const photos = useApi(api.demoPhotos, [])
  const week = useApi(api.week, [])
  const [busy, setBusy] = useState(null) // { src } while a meal is being read
  const [err, setErr] = useState(null)

  async function send(fd, src) {
    setErr(null); setBusy({ src })
    try { const m = await api.createMeal(fd); go(`/meal/${m.id}`) } catch (e) { setErr(e.message); setBusy(null) }
  }
  function pickDemo(p) {
    const fd = new FormData(); fd.append('demo_photo', p.key); fd.append('meal_type', p.meal_type)
    send(fd, photoUrl(p.url))
  }
  async function pickFile(e) {
    const file = e.target.files?.[0]; e.target.value = ''
    if (!file) return
    let blob
    try { blob = await downscale(file) } catch { return setErr('Could not read that photo. Try a JPEG or PNG.') }
    const fd = new FormData(); fd.append('photo', blob, 'meal.jpg'); fd.append('meal_type', mealTypeNow())
    send(fd, URL.createObjectURL(blob))
  }

  const p = week.data?.person
  return (
    <div className="space-y-8 pb-2">
      <section className="rise">
        <h1 className="font-display text-[40px] leading-[1.08] font-light"><T {...S.hero} sub="font-display !text-[0.55em] mt-1" /></h1>
        <p className="mt-3 text-stone text-[18px]"><T {...S.tagline} /></p>
      </section>

      {/* The hook: the one place the NFHS-5 statistic (and its wording) appears. */}
      <section className="rounded-[24px] bg-espresso text-white p-6 rise" style={{ animationDelay: '.05s' }}>
        <p className="font-display font-light text-[72px] leading-none tnum">57%</p>
        <p className="mt-2 text-[18px] text-white/90"><T {...S.stat} sub="text-white/75" /></p>
        <a className="mt-3 inline-block text-[13px] text-white/70 underline underline-offset-4" href="https://eparlib.nic.in/bitstream/123456789/1932251/1/AU5023.pdf" target="_blank" rel="noreferrer">
          NFHS-5 (2019–21), via Lok Sabha reply AU5023
        </a>
      </section>

      <section className="card p-5 flex gap-4 items-center rise" style={{ animationDelay: '.1s' }}>
        <div className="size-16 shrink-0 rounded-full bg-clay text-white grid place-items-center font-display text-[30px]" aria-hidden="true">S</div>
        {week.loading ? <div className="flex-1"><Skeleton rows={1} h="h-14" /></div> : p ? (
          <div className="min-w-0">
            <p className="font-semibold text-[20px] leading-tight">{lang === 'kn' ? p.name_kn : p.name}, {p.age}</p>
            <p className="text-stone text-[16px] leading-snug mt-0.5">{lang === 'kn' ? `${p.occupation_kn} · ${p.area_kn}` : `${p.occupation} · ${p.area}`}</p>
            {p.synthetic && <span className="inline-block mt-2 text-[13px] font-semibold rounded-full bg-gold-pale text-espresso px-2.5 py-0.5"><T {...S.syntheticPersona} one /></span>}
          </div>
        ) : <p className="text-stone">Savitha (synthetic demo persona)</p>}
      </section>

      <section className="rise" style={{ animationDelay: '.15s' }}>
        <label className="btn btn-primary w-full !min-h-[76px] !rounded-[28px] text-[20px] shadow-[0_12px_30px_-12px_rgb(42_114_222/.7)] cursor-pointer focus-within:outline focus-within:outline-3 focus-within:outline-primary focus-within:outline-offset-2">
          <Icon.camera size={28} />
          <span className="text-left leading-tight"><T {...S.snap} sub="!opacity-90" /></span>
          <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={pickFile} />
        </label>
        {err && <p role="alert" className="mt-3 rounded-2xl bg-low-pale text-low font-semibold px-4 py-3">{err}</p>}
      </section>

      <section>
        <h2 className="eyebrow mb-3"><T {...S.tryDemo} one /></h2>
        {photos.loading ? <div className="flex gap-3"><div className="skel h-60 w-[78%] shrink-0" /><div className="skel h-60 w-[22%]" /></div>
          : photos.error ? <ErrorBox error={photos.error} retry={photos.reload} />
          : <div className="-mx-5 px-5 flex gap-3 overflow-x-auto snap-x snap-mandatory no-scrollbar pb-2">
              {photos.data.map(ph => (
                <figure key={ph.key} className="snap-start shrink-0 w-[78%]">
                  <button onClick={() => pickDemo(ph)} disabled={!!busy} className="block w-full text-left card overflow-hidden !rounded-[24px] hover:shadow-lg transition-shadow">
                    <img src={photoUrl(ph.url)} alt={t({ en: ph.title_en, kn: ph.title_kn })} className="aspect-[4/3] w-full object-cover" />
                    <span className="flex items-center justify-between gap-2 px-4 py-3">
                      <span className="font-semibold text-[17px] leading-snug"><T kn={ph.title_kn} en={ph.title_en} /></span>
                      <span className="shrink-0 size-11 rounded-full bg-canvas grid place-items-center text-stone"><Icon.next /></span>
                    </span>
                  </button>
                  <figcaption className="mt-1.5 px-1 text-[13px] text-quiet leading-snug">
                    <a href={ph.source_url} target="_blank" rel="noreferrer" className="underline underline-offset-2">{ph.credit}</a>
                  </figcaption>
                </figure>
              ))}
            </div>}
      </section>

      <section>
        <button onClick={() => go('/week')} className="card w-full p-5 text-left hover:shadow-lg transition-shadow">
          <span className="flex items-center justify-between">
            <span className="eyebrow"><T {...S.thisWeek} one /></span>
            <span className="text-stone"><Icon.next /></span>
          </span>
          {week.loading ? <div className="mt-3"><Skeleton rows={1} h="h-10" /></div>
            : week.error ? <span className="block mt-2 text-low">{week.error.message}</span>
            : <WeekDots w={week.data} />}
        </button>
      </section>

      {busy && (
        <div className="fixed inset-0 z-50 bg-canvas/95 backdrop-blur-sm grid place-items-center p-8 fade-in" role="status" aria-live="polite">
          <div className="w-full">
            <div className="relative overflow-hidden rounded-[28px] aspect-[4/3] bg-hairline">
              {busy.src && <img src={busy.src} alt="" className="w-full h-full object-cover" />}
              <div className="absolute inset-x-0 h-1 bg-white shadow-[0_0_24px_6px_rgb(255_255_255/.8)] scan" />
            </div>
            <p className="mt-6 text-center font-display text-[28px]"><T {...S.reading} sub="!text-[0.6em] font-sans" /></p>
          </div>
        </div>
      )}
    </div>
  )
}

// Oldest to newest, 7 slots, colour plus a level label in the summary.
function WeekDots({ w }) {
  const meals = [...w.meals].reverse()
  return (
    <span className="block mt-3">
      <span className="flex gap-2" aria-hidden="true">
        {Array.from({ length: 7 }, (_, i) => {
          const m = meals[i]
          return <span key={i} className={`h-3 flex-1 rounded-full ${m ? LEVEL[m.level].bg : 'bg-hairline'}`} />
        })}
      </span>
      <span className="block mt-3 text-[18px] font-semibold leading-snug"><T kn={w.summary_kn} en={w.summary_en} sub="text-stone" /></span>
      <span className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-stone">{Object.entries(LEVEL).map(([k, L]) => <span key={k} className="flex items-center gap-1.5 whitespace-nowrap"><span className={`size-2.5 rounded-full ${L.bg}`} /><T kn={L.kn} en={L.en} one /></span>)}</span>
    </span>
  )
}
