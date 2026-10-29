import { go, homeFor } from '../../lib.js'
import { Icon } from '../../components/icons.jsx'
import { Brand, DemoBadge } from '../../components/Layout.jsx'

const STEPS = [
  ['camera', 'Found items stay hidden', 'Guards log what they find with a photo and secret details. Students only see "Phone · Library · today", never the photo.'],
  ['shield', 'Owners prove it', 'To claim, you answer questions only the real owner can: the sticker on the back, the crack on the screen. AI scores the answers.'],
  ['gift', 'A guard hands it over', 'A guard reviews the claim and approves it. You collect with a one-time code and your college ID. Every step is logged.'],
]

export default function Landing({ user }) {
  return (
    <div className="min-h-screen bg-white">
      <header className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-3">
        <Brand /><DemoBadge /><div className="flex-1" />
        {user
          ? <button className="btn btn-primary" onClick={() => go(homeFor(user.role))}>Open my dashboard</button>
          : <><button className="btn btn-ghost hidden sm:inline-flex" onClick={() => go('/login')}>Log in</button><button className="btn btn-primary" onClick={() => go('/signup')}>Sign up</button></>}
      </header>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 sm:pt-16 pb-16 grid lg:grid-cols-[1.1fr_1fr] gap-12 items-center">
        <div className="fade">
          <p className="inline-flex items-center gap-2 text-sm font-semibold text-primary bg-primary-soft rounded-full px-3 py-1"><Icon name="pin" size={16} /> BMS College of Engineering · lost &amp; found</p>
          <h1 className="text-4xl sm:text-[52px] font-bold tracking-tight leading-[1.08] mt-5">Lost it on campus?<br />Get it back, <span className="text-primary">only if it's yours.</span></h1>
          <p className="text-lg text-ink2 mt-5 max-w-xl">In WhatsApp groups anyone can see the photo and say "that's mine". TraceBackAI keeps found items hidden and asks the claimant questions only the real owner can answer.</p>
          <div className="flex flex-wrap gap-3 mt-8">
            <button className="btn btn-primary btn-lg" onClick={() => go(user ? homeFor(user.role) : '/signup')}>{user ? 'Go to dashboard' : 'Sign up with @bmsce.ac.in'}</button>
            {!user && <button className="btn btn-ghost btn-lg" onClick={() => go('/login')}>Log in</button>}
          </div>
          <p className="text-sm text-slate mt-4">Found a sticker with a QR code? Just scan it. No account needed.</p>
        </div>

        {/* Product preview: what a guard sees when reviewing a claim. Illustrative, not live data. */}
        <div className="card p-5 sm:p-6 relative fade" aria-label="Example of a claim review">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-slate">Claim review · example</p>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-warn-soft text-warn">High value</span>
          </div>
          <div className="flex items-center gap-5 mt-4">
            <div className="w-24 h-24 rounded-full border-[10px] border-ok grid place-items-center shrink-0"><span className="text-3xl font-bold tabular">94</span></div>
            <div>
              <p className="font-semibold text-lg">Phone · Main Gate</p>
              <p className="text-slate">Claimed by a student · 2 of 2 secret answers match</p>
              <p className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-ok bg-ok-soft rounded-full px-2.5 py-0.5"><Icon name="check" size={15} /> Serial matches Vault entry</p>
            </div>
          </div>
          <div className="mt-5 space-y-2">
            {[['What is on the lock-screen wallpaper?', 'BTS'], ['Where is the screen cracked?', 'Bottom-left corner']].map(([q, a]) => (
              <div key={q} className="flex items-center justify-between gap-3 rounded-xl bg-canvas px-4 py-3">
                <div className="min-w-0"><p className="text-sm text-slate">{q}</p><p className="font-semibold">"{a}"</p></div>
                <span className="text-sm font-semibold text-ok bg-ok-soft rounded-full px-2.5 py-0.5">Match</span>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 mt-5"><span className="btn btn-bad pointer-events-none">Reject</span><span className="btn btn-ok pointer-events-none">Approve</span></div>
          <p className="text-xs text-slate mt-3 text-center">AI only suggests. A guard makes every decision.</p>
        </div>
      </section>

      <section className="bg-canvas border-y border-line">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">How it works</h2>
          <div className="grid md:grid-cols-3 gap-5 mt-8">
            {STEPS.map(([icon, title, text], i) => (
              <div key={title} className="card p-6">
                <div className="flex items-center gap-3"><span className="w-11 h-11 rounded-xl bg-primary text-white grid place-items-center"><Icon name={icon} /></span><span className="text-sm font-bold text-slate">STEP {i + 1}</span></div>
                <h3 className="font-semibold text-lg mt-4">{title}</h3>
                <p className="text-ink2 mt-1.5">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 grid md:grid-cols-3 gap-6">
        {[['qr', 'QR stickers for valuables', 'Register your calculator or laptop in the Vault and stick a QR on it. Whoever finds it can message you without seeing your name.'],
          ['bell', 'Match alerts', 'Report what you lost. When a similar item is handed in, you get an alert to claim it.'],
          ['flag', 'Fake claims get stopped', '3 attempts per item. After 5 rejected claims the account is flagged for the admin.']].map(([icon, title, text]) => (
          <div key={title} className="flex gap-4"><span className="w-11 h-11 shrink-0 rounded-xl bg-primary-soft text-primary grid place-items-center"><Icon name={icon} /></span><div><h3 className="font-semibold">{title}</h3><p className="text-ink2 mt-1">{text}</p></div></div>
        ))}
      </section>

      <footer className="border-t border-line"><div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 text-sm text-slate flex flex-wrap gap-2 justify-between"><span>TraceBackAI · FSD course project, BMSCE</span><span>Found something? Bring it to the Main Gate security desk.</span></div></footer>
    </div>
  )
}
