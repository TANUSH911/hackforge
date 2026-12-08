import { useEffect, useState } from 'react'
import { api, USE_MOCK } from './api.js'
import { LangProvider, useLang, T, S } from './i18n.jsx'
import { usePath, go, Logo } from './ui.jsx'
import Home from './Home.jsx'
import Meal from './Meal.jsx'
import Week from './Week.jsx'

function LangToggle() {
  const { lang, setLang } = useLang()
  return (
    <div className="flex rounded-full border border-silver bg-white p-1 text-[15px] font-semibold" role="group" aria-label="Language">
      {[['kn', 'ಕನ್ನಡ'], ['en', 'English']].map(([l, label]) => (
        <button key={l} lang={l} aria-pressed={lang === l} onClick={() => setLang(l)}
          className={`min-h-10 px-3 rounded-full transition-colors ${lang === l ? 'bg-stone text-white' : 'text-stone'}`}>{label}</button>
      ))}
    </div>
  )
}

function Footer() {
  const [busy, setBusy] = useState(false)
  async function reset() {
    setBusy(true)
    try { await api.reset(); location.assign('/') } catch (e) { alert(e.message); setBusy(false) }
  }
  return (
    <footer className="mt-10 px-5 pt-6 pb-10 border-t border-hairline text-[15px] text-stone space-y-3">
      <T {...S.footer} />
      <p>Iron: IFCT 2017, NIN-ICMR · Target: ICMR-NIN 2020 RDA (29 mg/day, adult women) ÷ 3 meals</p>
      <button className="underline underline-offset-4 min-h-11 disabled:opacity-50" onClick={reset} disabled={busy}>{busy ? 'Resetting…' : <T {...S.reset} one />}</button>
    </footer>
  )
}

function Shell() {
  const path = usePath()
  const [pathname] = path.split('?')
  const meal = pathname.match(/^\/meal\/(\d+)$/)
  useEffect(() => { document.getElementById('scroll')?.scrollTo(0, 0) }, [pathname])
  const screen = meal ? <Meal key={meal[1]} id={meal[1]} search={location.search} /> : pathname === '/week' ? <Week search={location.search} /> : <Home />
  return (
    <div className="min-h-dvh sm:flex sm:items-center sm:justify-center sm:gap-16 sm:py-5">
      {/* Laptop/projector only: what this is, beside the phone. */}
      <aside className="hidden lg:block w-[340px]">
        <Logo size={56} />
        <p className="mt-5 font-display text-[44px] leading-[1.05] font-light">IronPlate</p>
        <p className="mt-3 text-[20px] text-stone leading-snug">Snap an everyday meal. See its iron. Get cheap local swaps, and an honest nudge to get a free Hb test.</p>
        <ol className="mt-6 space-y-2 text-[16px] text-stone">
          <li>1 · AI names the dishes, from a fixed list</li>
          <li>2 · Iron comes from IFCT 2017 (NIN-ICMR)</li>
          <li>3 · Swaps and the Hb nudge are plain rules. No diagnosis.</li>
        </ol>
        <p className="mt-6 text-[14px] text-quiet">Kannada and English · synthetic persona · demo data</p>
      </aside>
      <div className="phone shrink-0">
        <div id="scroll" className="absolute inset-0 overflow-y-auto overscroll-contain no-scrollbar">
          <header className="sticky top-0 z-30 bg-canvas/90 backdrop-blur-md border-b border-hairline/70">
            <div className="px-5 h-[68px] flex items-center justify-between gap-3">
              <button className="flex items-center gap-2.5 min-h-12" onClick={() => go('/')} aria-label="IronPlate home">
                <Logo size={34} />
                <span className="font-display text-[24px] font-medium tracking-tight">IronPlate</span>
              </button>
              <LangToggle />
            </div>
          </header>
          <div className="px-5 pt-3 flex flex-wrap gap-2">
            <p className="text-[13px] leading-snug text-stone bg-white/70 border border-hairline rounded-2xl px-3 py-1.5">
              <T {...S.honest} one />
            </p>
            {USE_MOCK && <p className="text-[13px] font-semibold text-espresso bg-gold-pale rounded-full px-3 py-1.5">Mock mode: no server, demo data</p>}
          </div>
          <main className="px-5 pt-5">{screen}</main>
          <Footer />
        </div>
      </div>
    </div>
  )
}

export default function App() {
  return <LangProvider><Shell /></LangProvider>
}
