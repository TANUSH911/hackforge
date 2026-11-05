import { api } from '../../api.js'
import { CAT_LABEL } from '../../constants.js'
import { go, useApi } from '../../lib.js'
import { Icon } from '../../components/icons.jsx'
import { Async, PageHead, Stat } from '../../components/ui.jsx'

// Hand-drawn campus schematic. Positions are made up, NOT to scale. Keys must match LOCATIONS.
const BLOCKS = {
  'Back Gate': [20, 20, 90, 34], 'Mechanical Block': [30, 74, 160, 72], 'Labs Block': [220, 30, 160, 72], 'Auditorium': [410, 30, 150, 72],
  'CSE Block': [30, 170, 160, 84], 'Library': [220, 136, 160, 100], 'Canteen': [410, 146, 150, 84], 'Sports Ground': [590, 30, 100, 240],
  'Admin Block': [220, 262, 160, 66], 'Hostel': [410, 256, 150, 84], 'Parking': [30, 280, 160, 84], 'Main Gate': [255, 360, 100, 36],
}
const lerp = (a, b, k) => Math.round(a + (b - a) * k)
// Sequential ramp for a dark page: dim steel (few) to bright bronze (many).
const heat = k => `rgb(${lerp(61, 226, k)},${lerp(77, 170, k)},${lerp(85, 122, k)})`

function Heatmap({ data }) {
  const max = Math.max(1, ...data.map(d => d.total))
  const by = Object.fromEntries(data.map(d => [d.location, d]))
  return (
    <figure>
      <svg viewBox="0 0 710 410" className="w-full h-auto" role="img" aria-label="Campus heatmap of lost and found reports by place">
        <rect x="0" y="0" width="710" height="410" rx="16" fill="#10232A" />
        <path d="M305 360 V250 M200 125 H590 M200 125 V350 M395 20 V350 M20 255 H590" stroke="#3D4D55" strokeWidth="14" fill="none" strokeLinecap="round" />
        {Object.entries(BLOCKS).map(([name, [x, y, w, h]]) => {
          const d = by[name] || { total: 0, lost: 0, found: 0 }, k = d.total / max
          const dark = k > 0.55
          return (
            <g key={name}>
              <title>{`${name}: ${d.found} found, ${d.lost} lost reports`}</title>
              <rect x={x} y={y} width={w} height={h} rx={name === 'Sports Ground' ? 40 : 10} fill={d.total ? heat(k) : '#161616'} stroke={d.total ? 'none' : '#A79E9C'} strokeDasharray={d.total ? undefined : '4 4'} />
              <text x={x + w / 2} y={y + h / 2 - (h > 50 ? 6 : 0)} textAnchor="middle" fontSize="13" fontWeight="600" fill={dark ? '#161616' : '#EDE3DC'}>{name}</text>
              {h > 50 && <text x={x + w / 2} y={y + h / 2 + 16} textAnchor="middle" fontSize="18" fontWeight="700" fill={dark ? '#161616' : '#D3C3B9'}>{d.total}</text>}
            </g>
          )
        })}
      </svg>
      <figcaption className="flex items-center justify-between gap-3 flex-wrap mt-3 text-sm text-slate">
        <span className="font-semibold">Schematic, not to scale. Place names are placeholders.</span>
        <span className="flex items-center gap-2">Fewer<span className="w-28 h-3 rounded-full" style={{ background: `linear-gradient(90deg, ${heat(0)}, ${heat(0.5)}, ${heat(1)})` }} />More reports</span>
      </figcaption>
    </figure>
  )
}

export default function Analytics() {
  const q = useApi(api.stats)
  return (
    <>
      <PageHead title="Campus analytics" sub="Where things get lost, and how fast they get back to their owners." />
      <Async q={q} rows={3} h="h-28">
        {d => {
          const k = d.kpis
          const hot = [...d.heatmap].sort((a, b) => b.total - a.total)
          const maxCat = Math.max(1, ...d.by_category.map(c => c.count))
          return (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Stat label="Items logged" value={k.items_logged} sub={`${k.open} still open`} />
                <Stat label="Returned to owners" value={k.returned} sub={`${k.return_rate}% of closed items`} tone="green" />
                <Stat label="Avg. days to return" value={k.avg_days_to_return} sub="found → handed over" />
                <Stat label="Rejected claims" value={k.rejected_claims} sub={`${k.flagged_users} account${k.flagged_users === 1 ? '' : 's'} flagged`} tone={k.flagged_users ? 'red' : undefined} />
              </div>
              <div className="grid grid-cols-2 gap-4 mt-4">
                <button className="card p-4 flex items-center gap-3 text-left hover:border-primary/60" onClick={() => go('/guard/claims')}><Icon name="shield" className="text-primary" /><span className="flex-1"><b className="tabular">{k.pending_claims}</b> claim{k.pending_claims === 1 ? '' : 's'} waiting for review</span><Icon name="chevron" className="text-slate" /></button>
                <button className="card p-4 flex items-center gap-3 text-left hover:border-primary/60" onClick={() => go('/admin/expiring')}><Icon name="clock" className="text-warn" /><span className="flex-1"><b className="tabular">{k.expiring}</b> item{k.expiring === 1 ? '' : 's'} at or past 25 days</span><Icon name="chevron" className="text-slate" /></button>
              </div>

              <div className="grid lg:grid-cols-[1.6fr_1fr] gap-6 mt-6">
                <div className="card p-5">
                  <p className="font-bold text-lg mb-3">Loss heatmap</p>
                  <Heatmap data={d.heatmap} />
                </div>
                <div className="card p-5">
                  <p className="font-bold text-lg mb-3">Hotspots</p>
                  <ol className="space-y-2.5">
                    {hot.slice(0, 6).map((h, i) => (
                      <li key={h.location} className="flex items-center gap-3">
                        <span className="w-6 text-slate font-semibold tabular">{i + 1}</span>
                        <span className="flex-1 font-semibold">{h.location}</span>
                        <span className="text-sm text-slate">{h.found} found · {h.lost} lost</span>
                        <span className="w-9 text-right font-bold tabular">{h.total}</span>
                      </li>
                    ))}
                  </ol>
                  <p className="font-bold text-lg mt-8 mb-3">By category</p>
                  <ul className="space-y-2">
                    {d.by_category.map(c => (
                      <li key={c.category} className="flex items-center gap-3">
                        <span className="w-28 text-[15px] truncate">{CAT_LABEL[c.category]}</span>
                        <span className="flex-1 h-3 rounded-full bg-white/5 overflow-hidden"><span className="block h-full rounded-full bg-primary" style={{ width: `${(100 * c.count) / maxCat}%` }} /></span>
                        <span className="w-6 text-right font-semibold tabular">{c.count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          )
        }}
      </Async>
    </>
  )
}
