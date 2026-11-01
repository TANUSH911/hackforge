// In-browser mock backend. Same shapes as brief/contract.md, so the UI works before the real API exists.
// State lives in localStorage so a refresh keeps your place mid-demo. "Reset demo data" on the login page re-seeds it.
// shortcut: passwords are plain text and AI is canned/keyword-based here; the real backend hashes and calls Gemini.
import { CAT_LABEL, CATEGORIES, DESK, HIGH_VALUE, LOCATIONS, MAX_ATTEMPTS, FLAG_AFTER_REJECTIONS, TOKEN_KEY, DEMO_QR_TOKEN } from './constants.js'
import { ICONS } from './components/icons.jsx'

const KEY = 'tb_mock_db_v2' // bump when the seed changes
const DAY = 864e5
const wait = (ms = 350) => new Promise(r => setTimeout(r, ms))
const nowIso = () => new Date().toISOString()
const err = (status, detail) => Object.assign(new Error(detail), { status })
const rand = n => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 56]).join('')
const code6 = () => String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000))

function load() { try { const s = localStorage.getItem(KEY); if (s) return JSON.parse(s) } catch { /* corrupt: reseed */ } const d = seed(); persist(d); return d }
function persist(d = db) { try { localStorage.setItem(KEY, JSON.stringify(d)) } catch { /* quota full: keep in memory */ } }
export function resetMock() { db = seed(); persist(); localStorage.removeItem(TOKEN_KEY) }
const nextId = () => ++db.seq

// ---------- helpers ----------
function me(roles) {
  const t = localStorage.getItem(TOKEN_KEY)
  const u = t && db.users.find(x => x.id === db.sessions[t] && x.active)
  if (!u) throw err(401, 'Please log in again.')
  if (roles && !roles.includes(u.role)) throw err(403, "You don't have access to this.")
  return u
}
const user = id => db.users.find(u => u.id === id)
const item = id => { const f = db.found.find(x => x.id === Number(id)); if (!f) throw err(404, 'Item not found.'); return f }
const isStaff = u => u.role === 'guard' || u.role === 'admin'
const daysSince = iso => Math.floor((Date.now() - new Date(iso)) / DAY)
function event(item_id, actor_id, action, note) { db.events.push({ id: nextId(), item_id, actor_id, action, note, created_at: nowIso() }) }
function notify(user_id, text, link) { db.notifications.push({ id: nextId(), user_id, text, link, read: false, created_at: nowIso() }) }
const notifyStaff = (text, link) => db.users.filter(u => isStaff(u) && u.active).forEach(u => notify(u.id, text, link))
const label = cat => CAT_LABEL[cat] || 'Item'
const formObj = form => Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === 'string').map(([k, v]) => [k, v.trim()]))
const blobToDataUrl = b => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(b) })
const readPhoto = form => { const p = form.get('photo'); return p && p.size ? blobToDataUrl(p) : null }

const pubUser = u => ({ id: u.id, name: u.name, email: u.email, usn: u.usn, role: u.role, flagged: u.flagged, rejected_claims: u.rejected_claims, active: u.active, created_at: u.created_at })
const teaser = f => ({ id: f.id, category: f.category, title: f.title, location: f.location, found_at: f.found_at })
const pendingCount = f => db.claims.filter(c => c.item_id === f.id && c.status === 'pending').length
const full = f => ({
  ...teaser(f), colour: f.colour, brand: f.brand, serial: f.serial, hidden_details: f.hidden_details, visible_marks: f.visible_marks,
  status: f.status, is_id_card: f.is_id_card, usn: f.usn, finder: f.finder_id ? { id: f.finder_id, name: user(f.finder_id)?.name, role: user(f.finder_id)?.role } : null,
  has_photo: f.has_photo, photo_url: `/api/photos/found/${f.id}`, days_at_desk: daysSince(f.found_at), pending_claims: pendingCount(f),
  returned_at: f.returned_at || null, created_at: f.created_at,
})
const vaultOut = v => ({ id: v.id, name: v.name, category: v.category, serial: v.serial, marks: v.marks, has_photo: v.has_photo, photo_url: `/api/photos/vault/${v.id}`, qr_token: v.qr_token, created_at: v.created_at })

// ---------- "AI" (mock): canned demo results + keyword fallback, same contract as the backend ----------
const STOP = new Set('the a an and with of on in at to is it my was its for from near lost found has have this that i me one some there their our very small big'.split(' '))
const toks = s => new Set(String(s || '').toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 1 && !STOP.has(w)))
const overlap = (a, b) => [...a].filter(w => b.has(w)).length
const GENERIC_Q = ['Describe any stickers, marks or damage on it.', 'What was inside it or attached to it?', 'Where and when did you lose it?']
// Pre-seeded results for the demo records (the backend keeps these in ai_cache).
const DEMO_AI = [
  { test: /\bbts\b/i, questions: [{ q: 'What is on the lock-screen wallpaper?', expected: 'BTS' }, { q: 'Where is the screen cracked?', expected: 'bottom-left corner' }],
    score: q => q === 1 && { score: 94, summary: 'Both secret answers match exactly (BTS wallpaper, crack at the bottom-left). Description gets the colour and brand right.' } },
  { test: /\bAK\b.*scratch|scratch.*\bAK\b/i, questions: [{ q: 'What mark is on the left earbud?', expected: 'red dot sticker' }, { q: 'What is scratched on the case lid?', expected: 'AK' }],
    score: q => q === 0 && { score: 18, summary: "Neither answer mentions the red dot sticker or the 'AK' scratch. Description only repeats the public category and a guessed colour." } },
]
function makeQuestions(hidden) {
  const d = DEMO_AI.find(x => x.test.test(hidden))
  if (d) return d.questions.map((q, i) => ({ id: i + 1, ...q }))
  return GENERIC_Q.map((q, i) => ({ id: i + 1, q, expected: hidden }))
}
function scoreClaim(f, description, answers) {
  const per = f.questions.map(qq => {
    const answer = answers.find(a => a.question_id === qq.id)?.answer || ''
    const exp = toks(qq.expected), hit = overlap(exp, toks(answer)) / Math.max(1, exp.size)
    const verdict = hit >= 0.6 ? 'match' : hit > 0 ? 'partial' : 'no'
    const note = { match: 'Matches the hidden detail.', partial: 'Some words match the hidden detail.', no: "Doesn't match the hidden detail." }[verdict]
    return { question_id: qq.id, q: qq.q, expected: qq.expected, answer, verdict, note }
  })
  const q = per.reduce((s, p) => s + { match: 1, partial: 0.5, no: 0 }[p.verdict], 0) / per.length
  const ht = toks([f.hidden_details, f.colour, f.brand].join(' '))
  const d = Math.min(1, 1.5 * overlap(ht, toks(description)) / Math.max(1, ht.size))
  const demo = DEMO_AI.find(x => x.test.test(f.hidden_details || ''))?.score(q)
  if (demo) return { ...demo, per_question: per, ai_source: 'mock' }
  const score = Math.max(3, Math.min(97, Math.round(100 * (0.75 * q + 0.25 * d))))
  return { score, per_question: per, summary: `Keyword overlap: ${per.filter(p => p.verdict === 'match').length} of ${per.length} answers match the hidden details.`, ai_source: 'fallback' }
}
function matchScore(lost, f) {
  if (lost.category !== f.category) return 0
  if (Math.abs(new Date(f.found_at) - new Date(lost.lost_at)) > 14 * DAY) return 0
  const a = toks([lost.description, lost.colour, lost.brand].join(' ')), b = toks([f.title, f.colour, f.brand, f.hidden_details, f.visible_marks].join(' '))
  return Math.min(99, 40 + (lost.location === f.location ? 5 : 0) + Math.round(60 * overlap(a, b) / Math.max(3, Math.min(a.size, b.size))))
}
function alertText(f) {
  return f.status === 'at_desk'
    ? `A ${label(f.category).toLowerCase()} that may be yours was handed in at the ${DESK}. Claim it.`
    : `A ${label(f.category).toLowerCase()} that may be yours was found and is being dropped at the ${DESK}.`
}
function addMatch(lost, f, score) {
  if (score < 60 || db.matches.some(m => m.lost_id === lost.id && m.found_id === f.id)) return false
  db.matches.push({ id: nextId(), lost_id: lost.id, found_id: f.id, score, reason: 'Same category, similar description', source: 'fallback', created_at: nowIso() })
  notify(lost.user_id, alertText(f), '/home')
  return true
}
const matchFound = f => db.lost.filter(l => l.status === 'open' && l.user_id !== f.finder_id).filter(l => addMatch(l, f, matchScore(l, f))).length
const matchLost = l => db.found.filter(f => ['at_desk', 'awaiting_dropoff'].includes(f.status)).filter(f => addMatch(l, f, matchScore(l, f))).length

// Expiry is computed on read (plan: no cron). Day 25 = reminder, day 30 = expired.
function sweepExpiry() {
  for (const f of db.found) {
    if (f.status !== 'at_desk' || daysSince(f.found_at) < 30) continue
    if (db.claims.some(c => c.item_id === f.id && ['pending', 'approved'].includes(c.status))) continue
    f.status = 'expired'; event(f.id, null, 'expired', '30 days at the desk with no approved claim')
  }
}

// ---------- demo item images (SVG drawn from the category icon + colour) ----------
const COLOURS = { black: '#1f2937', blue: '#2563eb', navy: '#1e3a8a', white: '#cbd5e1', silver: '#94a3b8', grey: '#64748b', steel: '#94a3b8', red: '#dc2626', green: '#16a34a', brown: '#92400e', pink: '#db2777', gold: '#ca8a04', beige: '#d6c7a1', yellow: '#eab308', purple: '#7c3aed' }
function svgPhoto(category, colour, caption) {
  const c = COLOURS[String(colour || '').toLowerCase().split(' ')[0]] || '#475569'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f1f5f9"/><stop offset="1" stop-color="#dbe4ee"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/><g transform="translate(130 80) scale(5.8)" fill="none" stroke="${c}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${ICONS[category] || ICONS.other}</g><text x="200" y="285" text-anchor="middle" font-family="sans-serif" font-size="13" fill="#64748b">${caption} · demo image</text></svg>`
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
}

// ---------- seed (plan §8) ----------
function seed() {
  const d = { seq: 1000, users: [], sessions: {}, found: [], lost: [], matches: [], claims: [], vault: [], threads: [], messages: [], notifications: [], events: [], photos: {} }
  const at = (days, h = 0) => new Date(Date.now() - days * DAY + h * 3600e3).toISOString()
  let seq = 1000; const nid = () => ++seq
  const U = (id, name, email, role, usn = null, rejected = 0) => d.users.push({ id, name, email, usn, role, password: 'demo1234', flagged: false, rejected_claims: rejected, active: true, created_at: at(60) })
  U(1, 'Kavitha Rao', 'admin@bmsce.ac.in', 'admin')
  U(2, 'Ramesh Gowda', 'guard@bmsce.ac.in', 'guard')
  U(3, 'Suresh Kumar', 'suresh.security@gmail.com', 'guard')
  U(4, 'Ananya Sharma', 'ananya@bmsce.ac.in', 'student', '1BM23CS024')
  U(5, 'Rahul Verma', 'rahul@bmsce.ac.in', 'student', '1BM23ME101', 4)
  U(6, 'Priya Nair', 'priya@bmsce.ac.in', 'student', '1BM23EC045')
  U(7, 'Karthik Reddy', 'karthik@bmsce.ac.in', 'student', '1BM23CS056')
  U(8, 'Sneha Patil', 'sneha@bmsce.ac.in', 'student', '1BM24IS012')
  U(9, 'Arjun Hegde', 'arjun@bmsce.ac.in', 'student', '1BM22ME077')
  U(10, 'Divya Menon', 'divya@bmsce.ac.in', 'student', '1BM23CV031')
  U(11, 'Mohammed Faiz', 'faiz@bmsce.ac.in', 'student', '1BM24CS118')
  const ev = (item_id, actor_id, action, note, created_at) => d.events.push({ id: nid(), item_id, actor_id, action, note, created_at })

  // [days ago, category, title, colour, brand, location, status, hidden details, finder id]
  const rows = [
    [0.2, 'bottle', 'Water bottle', 'Blue', 'Milton', 'Library', 'at_desk', 'Name "Sneha" written under the base in marker, dent near the cap', 2],
    [1, 'earphones', 'Earphones', 'Black', 'boAt', 'Canteen', 'at_desk', "Red dot sticker on the left bud, 'AK' scratched on the case lid", 3],
    [1.5, 'umbrella', 'Umbrella', 'Black', '', 'CSE Block', 'at_desk', 'One broken spoke near the handle, wooden handle wrapped in tape', 2],
    [2, 'book', 'Textbook', '', '', 'Library', 'at_desk', 'Data Structures textbook, pencil notes in chapter 4, name torn off the first page', 8],
    [2.5, 'charger', 'Laptop charger', 'White', 'Dell', 'Library', 'at_desk', '65W, black tape on the cable near the plug', 2],
    [3, 'wallet', 'Wallet', 'Brown', 'Woodland', 'Canteen', 'at_desk', '₹350 cash, Namma Metro card, small photo of a dog', 3],
    [4, 'keys', 'Keys', 'Silver', '', 'Parking', 'at_desk', 'Two keys on a Royal Enfield keychain with a small bell', 2],
    [4.5, 'bag', 'Backpack', 'Grey', 'Wildcraft', 'Auditorium', 'awaiting_dropoff', 'Physics lab record inside, broken zip on the front pocket', 11],
    [5, 'calculator', 'Calculator', 'Grey', 'Casio', 'Labs Block', 'at_desk', 'fx-991ES Plus, initials "PN" etched on the back, battery cover missing', 3],
    [6, 'bottle', 'Water bottle', 'Steel', '', 'Canteen', 'at_desk', 'Steel flask with a cat sticker, dented at the bottom', 2],
    [6.5, 'earphones', 'Earbuds', 'White', 'Apple', 'Library', 'reserved', 'AirPods Pro, blue silicone cover, letter "P" written inside the lid', 2],
    [7, 'jewellery', 'Ring', 'Gold', '', 'Hostel', 'at_desk', 'Thin gold band with a small red stone, engraved "S&R" inside', 3],
    [8, 'book', 'Notebook', '', 'Classmate', 'Library', 'returned', 'Lab notebook, "Karthik" on the cover, DSA notes', 2],
    [9, 'id_card', 'ID card', '', '', 'Sports Ground', 'returned', 'College ID card', 3],
    [10, 'phone', 'Phone', 'Blue', 'Redmi', 'Canteen', 'returned', 'Cracked back glass, Spider-Man case', 2],
    [11, 'bottle', 'Water bottle', 'Green', 'Tupperware', 'Sports Ground', 'returned', 'Green lid, "SP" scratched on the side', 3],
    [12, 'laptop', 'Laptop', 'Silver', 'HP', 'Library', 'returned', 'NASA and GitHub stickers on the lid, small dent on the left corner', 2],
    [13, 'charger', 'Phone charger', 'Black', 'Samsung', 'Canteen', 'returned', '25W brick, one bent pin', 2],
    [14, 'umbrella', 'Umbrella', 'Navy', '', 'Main Gate', 'returned', 'Auto-open button stuck, tag with initials "MF"', 3],
    [15, 'keys', 'Keys', '', '', 'Hostel', 'returned', 'Hostel room 214 tag, small torch on the ring', 2],
    [17, 'wallet', 'Wallet', 'Black', '', 'Library', 'returned', 'Library card and ₹120, torn inner pocket', 3],
    [18, 'bag', 'Tote bag', 'Beige', '', 'Canteen', 'returned', 'Printed "Bengaluru" on the side, lunch box inside', 2],
    [19, 'bottle', 'Water bottle', 'Blue', '', 'Library', 'returned', 'Blue bottle, Marvel sticker', 3],
    [20, 'calculator', 'Calculator', 'Black', 'Casio', 'Mechanical Block', 'returned', 'fx-82MS, name scratched off the back', 2],
    [22, 'book', 'Book', '', '', 'Library', 'returned', 'Engineering Graphics book, roll number on the inside cover', 3],
    [26, 'bottle', 'Water bottle', 'Pink', 'Milton', 'Canteen', 'at_desk', 'Pink bottle, unicorn sticker, cracked cap', 2],
    [28, 'umbrella', 'Umbrella', 'Red', '', 'Admin Block', 'at_desk', 'Red umbrella with white polka dots, short handle', 3],
    [31, 'bottle', 'Water bottle', 'Black', 'Cello', 'Canteen', 'at_desk', 'Black bottle with a strap, no markings', 2],
    [33, 'book', 'Notebook', '', '', 'Library', 'at_desk', 'Rough notebook with physics problems, no name', 3],
    [34, 'charger', 'Charger', 'White', '', 'Back Gate', 'at_desk', 'White USB-C cable, frayed near the end', 2],
    [35, 'other', 'Lunch box', 'Steel', '', 'Canteen', 'donated', 'Three-tier steel lunch box', 2],
  ]
  rows.forEach(([days, category, title, colour, brand, location, status, hidden, finder], i) => {
    const id = 101 + i
    const found_at = at(days)
    const f = { id, finder_id: finder, category, title, colour, brand, serial: '', hidden_details: hidden, visible_marks: '', location, found_at, status, is_id_card: category === 'id_card', usn: category === 'id_card' ? '1BM23CV031' : null, has_photo: true, questions: [], created_at: found_at }
    f.questions = f.is_id_card ? [] : makeQuestions(hidden)
    d.found.push(f)
    const byStudent = user => d.users.find(u => u.id === user).role === 'student'
    ev(id, finder, 'logged', `${byStudent(finder) ? 'Reported by a student' : 'Logged at desk'} · ${location}`, found_at)
    if (byStudent(finder) && status !== 'awaiting_dropoff') ev(id, 2, 'dropoff_confirmed', 'Received at the desk by Ramesh Gowda', at(days - 0.1))
    if (status === 'donated') { ev(id, null, 'expired', '30 days at the desk with no approved claim', at(days - 30)); ev(id, 1, 'donated', 'Donated to NSS drive', at(days - 31)) }
  })

  // Claims: Rahul's 4 rejected guesses, handed-over returns, Priya's approved earbuds, Arjun's pending wallet claim.
  const C = (item_id, user_id, status, score, daysAgo, extra = {}) => {
    const f = d.found.find(x => x.id === item_id)
    const created_at = at(daysAgo), decided_at = at(daysAgo - 0.3)
    const good = status !== 'rejected'
    const { texts, verdicts, description, summary, ...rest } = extra
    const NOTE = { match: 'Matches the hidden detail.', partial: 'Some words match the hidden detail.', no: "Doesn't match the hidden detail." }
    const per_question = f.questions.map((q, i) => {
      const verdict = verdicts?.[i] || (good ? 'match' : 'no')
      return { question_id: q.id, q: q.q, expected: q.expected, answer: texts?.[i] || (good ? q.expected : "I don't remember exactly"), verdict, note: NOTE[verdict] }
    })
    const answers = per_question.map(p => ({ question_id: p.question_id, answer: p.answer }))
    const c = { id: nid(), item_id, user_id, description: description || (good ? f.hidden_details : `${f.colour || ''} ${label(f.category).toLowerCase()}, lost it around ${f.location}`.trim()), answers, vault_item_id: null, score, per_question, summary: summary || (good ? 'Answers match the hidden details.' : 'Answers are generic guesses.'), ai_source: 'mock', serial_match: null, status, handover_code: null, decided_by: status === 'pending' ? null : 2, decided_at: status === 'pending' ? null : decided_at, created_at, ...rest }
    d.claims.push(c)
    const u = d.users.find(x => x.id === user_id)
    ev(item_id, user_id, 'claim_submitted', `Claim #${c.id} by ${u.name}`, created_at)
    if (status === 'rejected') ev(item_id, 2, 'claim_rejected', `Claim #${c.id} rejected by Ramesh Gowda`, decided_at)
    if (status === 'approved' || status === 'handed_over') ev(item_id, 2, 'claim_approved', `Claim #${c.id} approved by Ramesh Gowda`, decided_at)
    if (status === 'handed_over') {
      f.returned_at = at(daysAgo - 0.6)
      ev(item_id, 2, 'handed_over', `Handed to ${u.name} (${u.usn}) · college ID checked`, f.returned_at)
    }
    return c
  }
  const owners = { 113: 7, 114: 10, 115: 11, 116: 8, 117: 9, 118: 6, 119: 11, 120: 7, 121: 9, 122: 6, 123: 8, 124: 9, 125: 10 }
  C(115, 5, 'rejected', 22, 9.5); C(117, 5, 'rejected', 12, 11.5); C(121, 5, 'rejected', 15, 16.5); C(124, 5, 'rejected', 19, 19.5)
  Object.entries(owners).forEach(([iid, uid]) => { const f = d.found.find(x => x.id === +iid); C(+iid, uid, 'handed_over', 72 + (iid * 7) % 24, daysSinceSeed(f.found_at) - 0.5 - (iid % 4) * 0.8) })
  C(111, 10, 'closed', 31, 6)
  C(111, 6, 'approved', 91, 5.5, { handover_code: '482913' })
  C(106, 9, 'pending', 41, 0.5, {
    description: 'Brown Woodland wallet with my metro card and some cash',
    texts: ['Nothing special, a bit worn out', 'Metro card and around 300 rupees', 'Canteen, Monday at lunch'],
    verdicts: ['no', 'partial', 'partial'],
    summary: 'Metro card and cash are right, but no mention of the dog photo. Could be the owner; ask about the photo at the desk.',
  })
  function daysSinceSeed(iso) { return (Date.now() - new Date(iso)) / DAY }

  // Lost reports (8). Ananya's phone report from yesterday is the demo match target.
  const L = (user_id, category, description, colour, brand, location, daysAgo, extra = {}) => { const l = { id: nid(), user_id, category, description, colour, brand, location, lost_at: at(daysAgo + 0.2), status: 'open', vault_item_id: null, has_photo: false, created_at: at(daysAgo), ...extra }; d.lost.push(l); return l }
  const lAnanya = L(4, 'phone', 'Black Samsung Galaxy S23 phone with a BTS wallpaper, in a black Spigen case. Lost near the main gate while leaving.', 'Black', 'Samsung', 'Main Gate', 1)
  const lSneha = L(8, 'bottle', 'Blue Milton bottle with my name Sneha under the base', 'Blue', 'Milton', 'Library', 0.1)
  L(6, 'earphones', 'White AirPods Pro in a blue cover', 'White', 'Apple', 'Library', 7, { status: 'closed' })
  const lKarthik = L(7, 'bag', 'Grey Wildcraft backpack with my physics lab record', 'Grey', 'Wildcraft', 'Auditorium', 5)
  const lArjun = L(9, 'wallet', 'Brown Woodland wallet with metro card and some cash', 'Brown', 'Woodland', 'Canteen', 3.2)
  L(10, 'umbrella', 'Purple umbrella, foldable', 'Purple', '', 'Library', 4)
  const lFaiz = L(11, 'keys', 'Bike keys with Royal Enfield keychain', 'Silver', '', 'Parking', 4.2)
  const lRahul = L(5, 'earphones', 'Black earphones', 'Black', '', 'Canteen', 1.2)
  const M = (lost, fid, score) => d.matches.push({ id: nid(), lost_id: lost.id, found_id: fid, score, reason: 'Same category, similar description', source: 'mock', created_at: lost.created_at })
  M(lSneha, 101, 88); M(lKarthik, 108, 91); M(lArjun, 106, 84); M(lFaiz, 107, 79); M(lRahul, 102, 62)

  // Vault (6) with QR tokens. Ananya's calculator uses the fixed demo token.
  const V = (user_id, name, category, serial, marks, qr_token, daysAgo) => { const v = { id: nid(), user_id, name, category, serial, marks, has_photo: true, qr_token, created_at: at(daysAgo) }; d.vault.push(v); return v }
  const vPhone = V(4, 'Samsung Galaxy S23', 'phone', '356938035643809', 'BTS wallpaper, black Spigen case', 'p3Hn8Wq2LmZa', 40)
  V(4, 'Casio fx-991ES Plus', 'calculator', 'CX991-2231', 'Blue tape on the lid, "A.S." under the battery cover', DEMO_QR_TOKEN, 40)
  const vLaptop = V(4, 'Lenovo IdeaPad Slim 3', 'laptop', 'PF3K2L9X', 'Sticker of a cat on the lid', 'Lp9Rt4Vx2NcQ', 38)
  const vKeys = V(7, 'Bike keys', 'keys', '', 'Yamaha key, red rubber cover', 'Ky7Wm3Bz8HdE', 30)
  V(6, 'AirPods Pro', 'earphones', 'GX7PQ2LM0C6J', 'Blue silicone cover, "P" inside the lid', 'Ap2Xn6Qs9TgF', 25)
  V(9, 'Wallet', 'wallet', '', 'Brown Woodland, photo of my dog inside', 'Wl4Hc8Jp3ZrK', 20)
  lAnanya.vault_item_id = vPhone.id

  // Message threads (2).
  const T = (vault, secret, daysAgo, msgs) => { const t = { id: nid(), vault_item_id: vault.id, finder_secret: secret, created_at: at(daysAgo) }; d.threads.push(t); msgs.forEach(([from_owner, body, h]) => d.messages.push({ id: nid(), thread_id: t.id, from_owner, body, created_at: at(daysAgo, h) })) }
  T(vLaptop, 'sQ8vN2kLm4Rx', 12, [[false, 'Hi, found a Lenovo laptop in the CSE Block seminar hall. Left it with the guard at the main gate.', 0], [true, 'Thank you so much! Collected it this evening.', 3]])
  T(vKeys, 'hT3wZ9pBc6Yu', 5, [[false, 'Found your bike keys near the parking shed.', 0], [true, 'Thanks a lot! Where can I collect them?', 1], [false, 'Gave them to the security desk at the main gate.', 2]])

  // Notifications.
  const N = (user_id, text, link, daysAgo, read = false) => d.notifications.push({ id: nid(), user_id, text, link, read, created_at: at(daysAgo) })
  N(6, `Your claim for Earbuds was approved. Show code 482913 at the ${DESK} with your college ID.`, '/claims', 5.4)
  N(8, alertText(d.found[0]), '/home', 0.1)
  N(9, alertText(d.found[5]), '/home', 3)
  N(5, 'Your claim for Calculator was not approved.', '/claims', 19.3, true)
  N(5, 'Your claim for Wallet was not approved.', '/claims', 16.3, true)
  N(5, alertText(d.found[1]), '/home', 1)
  N(2, 'New claim to review: Wallet', `/guard/claims/${d.claims.find(c => c.status === 'pending').id}`, 0.5)
  N(1, 'Rahul Verma has 4 rejected claims (flag at 5).', '/admin/fraud', 9.4)
  N(4, 'Welcome to TraceBackAI. Register your valuables in the Vault and print QR stickers.', '/vault', 40, true)

  d.seq = seq + 100
  return d
}

// Must come after every const above: seed() uses them.
let db = load()

// ---------- endpoints ----------
const claimAttempts = (u, f) => db.claims.filter(c => c.item_id === f.id && c.user_id === u.id && c.status !== 'closed')
const claimItem = f => ({ ...teaser(f), status: f.status })

const endpoints = {
  // Auth
  async signup({ name, email, usn, password }) {
    email = String(email || '').trim().toLowerCase()
    if (!/^[^@\s]+@bmsce\.ac\.in$/.test(email)) throw err(400, 'Use your @bmsce.ac.in college email.')
    if (!name?.trim()) throw err(400, 'Enter your name.')
    if (!/^1BM\d{2}[A-Z]{2,3}\d{3}$/i.test(usn || '')) throw err(400, 'Enter a valid USN, e.g. 1BM23CS024.')
    if (String(password || '').length < 8) throw err(400, 'Password must be at least 8 characters.')
    if (db.users.some(u => u.email === email)) throw err(409, 'An account with this email already exists.')
    if (db.users.some(u => u.usn === usn.toUpperCase())) throw err(409, 'This USN is already registered.')
    const u = { id: nextId(), name: name.trim(), email, usn: usn.toUpperCase(), role: 'student', password, flagged: false, rejected_claims: 0, active: true, created_at: nowIso() }
    db.users.push(u)
    const token = rand(32); db.sessions[token] = u.id; persist()
    return { token, user: pubUser(u) }
  },
  async login({ email, password }) {
    const u = db.users.find(x => x.email === String(email || '').trim().toLowerCase())
    if (!u || u.password !== password) throw err(401, 'Wrong email or password.')
    if (!u.active) throw err(403, 'This account is deactivated. Contact the admin.')
    const token = rand(32); db.sessions[token] = u.id; persist()
    return { token, user: pubUser(u) }
  },
  async logout() { delete db.sessions[localStorage.getItem(TOKEN_KEY)]; persist(); return { ok: true } },
  async me() { return pubUser(me()) },

  // Feed (teaser only)
  async feed({ category, location } = {}) { me(); sweepExpiry(); persist()
    return db.found.filter(f => f.status === 'at_desk' && !f.is_id_card && (!category || f.category === category) && (!location || f.location === location))
      .sort((a, b) => b.found_at.localeCompare(a.found_at)).map(teaser)
  },

  // Found items
  async demoPhoto() {
    return new File(['<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="#e2e8f0"/><rect x="100" y="40" width="100" height="220" rx="14" fill="#0f172a"/><text x="150" y="285" font-size="16" text-anchor="middle">demo image</text></svg>'], 'demo-phone.svg', { type: 'image/svg+xml' })
  },
  async extract(form) {
    me()
    const photo = form.get('photo')
    if (!photo || !photo.size) throw err(400, 'Add a photo first.')
    // Name a test file "offline.jpg" to see the no-AI path in mock mode.
    if (/offline/i.test(photo.name || '')) return form.get('mode') === 'usn' ? { usn: null, ai_source: 'unavailable' } : { category: null, title: null, colour: null, brand: null, visible_marks: null, ai_source: 'unavailable' }
    if (form.get('mode') === 'usn') return { usn: '1BM23CS056', ai_source: 'mock' }
    return { category: 'phone', title: 'Phone', colour: 'Black', brand: 'Samsung', visible_marks: 'Screen crack near the bottom-left corner', ai_source: 'mock' }
  },
  async logFound(form) {
    const photo = await readPhoto(form); db = load()
    const u = me(['student', 'guard', 'admin'])
    const b = formObj(form)
    if (!CAT_LABEL[b.category]) throw err(400, 'Pick a category.')
    if (!LOCATIONS.includes(b.location)) throw err(400, 'Pick where it was found.')
    const isId = b.category === 'id_card'
    if (!isId && (b.hidden_details || '').length < 5) throw err(400, 'Add hidden details only the owner would know.')
    if (isId && b.usn && !/^1BM\d{2}[A-Z]{2,3}\d{3}$/i.test(b.usn)) throw err(400, 'That USN does not look right, e.g. 1BM23CS024.')
    const f = {
      id: nextId(), finder_id: u.id, category: b.category, title: (b.category === 'other' && b.title) || label(b.category), colour: b.colour || '', brand: b.brand || '', serial: b.serial || '',
      hidden_details: b.hidden_details || '', visible_marks: b.visible_marks || '', location: b.location, found_at: nowIso(),
      status: u.role === 'student' ? 'awaiting_dropoff' : 'at_desk', is_id_card: isId, usn: isId ? (b.usn || '').toUpperCase() || null : null,
      has_photo: !!photo, questions: [], created_at: nowIso(),
    }
    if (photo) db.photos[`found:${f.id}`] = photo
    f.questions = isId ? [] : makeQuestions(f.hidden_details)
    db.found.push(f)
    event(f.id, u.id, 'logged', `${u.role === 'student' ? 'Reported by a student' : 'Logged at desk'} · ${f.location}`)
    let owner_notified = false, matches_notified = 0
    if (isId) owner_notified = routeIdCard(f, u)
    else matches_notified = matchFound(f)
    persist()
    return { ...(isStaff(u) ? { ...full(f), questions: f.questions } : { ...teaser(f), status: f.status }), matches_notified, owner_notified }
  },
  async found({ status, q } = {}) {
    me(['guard', 'admin']); sweepExpiry(); persist()
    const s = (q || '').toLowerCase()
    return db.found.filter(f => (!status || f.status === status) && (!s || [f.title, f.colour, f.brand, f.hidden_details, f.location, f.usn, label(f.category)].join(' ').toLowerCase().includes(s)))
      .sort((a, b) => b.found_at.localeCompare(a.found_at)).map(full)
  },
  async foundItem(id) {
    const u = me()
    const f = item(id)
    if (!isStaff(u)) { if (f.status !== 'at_desk' || f.is_id_card) throw err(404, 'Item not found.'); return teaser(f) }
    return {
      ...full(f), questions: f.questions,
      claims: db.claims.filter(c => c.item_id === f.id).map(c => ({ id: c.id, status: c.status, score: c.score, claimant: { id: c.user_id, name: user(c.user_id).name, usn: user(c.user_id).usn }, created_at: c.created_at })),
      events: db.events.filter(e => e.item_id === f.id).sort((a, b) => a.created_at.localeCompare(b.created_at)).map(e => ({ ...e, actor_name: e.actor_id ? user(e.actor_id)?.name : 'System', actor_role: e.actor_id ? user(e.actor_id)?.role : null })),
    }
  },
  async confirmDropoff(id) {
    const u = me(['guard', 'admin'])
    const f = item(id)
    if (f.status !== 'awaiting_dropoff') throw err(409, 'This item is not waiting for drop-off.')
    f.status = 'at_desk'; f.found_at_desk = nowIso()
    event(f.id, u.id, 'dropoff_confirmed', `Received at the desk by ${u.name}`)
    if (f.finder_id) notify(f.finder_id, `Thanks! The ${label(f.category).toLowerCase()} you found is now at the ${DESK}.`, '/home')
    db.matches.filter(m => m.found_id === f.id).forEach(m => { const l = db.lost.find(x => x.id === m.lost_id); if (l?.status === 'open') notify(l.user_id, alertText(f), '/home') })
    if (f.is_id_card) routeIdCard(f, u)
    else matchFound(f)
    persist()
    return full(f)
  },
  async dispose(id, action) {
    const u = me(['admin'])
    const f = item(id)
    if (!['donated', 'disposed'].includes(action)) throw err(400, 'Action must be donated or disposed.')
    sweepExpiry()
    if (f.status !== 'expired') throw err(409, 'Only expired items can be donated or disposed.')
    f.status = action; event(f.id, u.id, action, `Marked ${action} by ${u.name}`); persist()
    return full(f)
  },

  // Claims
  async questions(id) {
    const u = me(['student'])
    const f = item(id)
    if (f.is_id_card) throw err(404, 'Item not found.')
    const used = claimAttempts(u, f)
    let blocked_reason = null
    if (u.flagged) blocked_reason = 'flagged'
    else if (f.finder_id === u.id) blocked_reason = 'finder'
    else if (f.status !== 'at_desk') blocked_reason = 'unavailable'
    else if (used.some(c => c.status === 'pending')) blocked_reason = 'pending'
    else if (used.length >= MAX_ATTEMPTS) blocked_reason = 'attempts'
    return { item: teaser(f), questions: f.status === 'at_desk' ? f.questions.map(q => ({ id: q.id, q: q.q })) : [], attempts_used: used.length, attempts_left: Math.max(0, MAX_ATTEMPTS - used.length), can_claim: !blocked_reason, blocked_reason }
  },
  async submitClaim({ item_id, description, answers = [], vault_item_id = null }) {
    const u = me(['student'])
    if (u.flagged) throw err(403, `Your account is on hold after ${FLAG_AFTER_REJECTIONS} rejected claims. Please meet the campus admin with your college ID.`)
    const f = item(item_id)
    if (f.finder_id === u.id) throw err(403, 'You reported finding this item, so you cannot claim it.')
    if (f.status !== 'at_desk' || f.is_id_card) throw err(409, 'This item is not available to claim right now.')
    const used = claimAttempts(u, f)
    if (used.some(c => c.status === 'pending')) throw err(409, 'You already have a claim under review for this item.')
    if (used.length >= MAX_ATTEMPTS) throw err(409, `You have used all ${MAX_ATTEMPTS} attempts for this item.`)
    description = String(description || '').trim()
    if (description.length < 10) throw err(400, 'Describe the item in a few more words.')
    if (f.questions.some(q => !String(answers.find(a => a.question_id === q.id)?.answer || '').trim())) throw err(400, 'Answer every question.')
    const v = vault_item_id ? db.vault.find(x => x.id === Number(vault_item_id) && x.user_id === u.id) : null
    if (vault_item_id && !v) throw err(400, 'That Vault item is not yours.')
    const norm = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '')
    const serial_match = v && norm(v.serial).length >= 4 && (norm(f.serial) || norm(f.hidden_details)) ? (norm(f.serial) === norm(v.serial) || norm(f.hidden_details).includes(norm(v.serial))) : null
    const s = scoreClaim(f, description, answers)
    const c = { id: nextId(), item_id: f.id, user_id: u.id, description, answers: answers.map(a => ({ question_id: a.question_id, answer: String(a.answer).trim() })), vault_item_id: v?.id || null, score: s.score, per_question: s.per_question, summary: s.summary, ai_source: s.ai_source, serial_match, status: 'pending', handover_code: null, decided_by: null, decided_at: null, created_at: nowIso() }
    db.claims.push(c)
    event(f.id, u.id, 'claim_submitted', `Claim #${c.id} by ${u.name}`)
    notifyStaff(`New claim to review: ${f.title}`, `/guard/claims/${c.id}`)
    persist()
    return { id: c.id, status: 'pending', attempts_used: used.length + 1, attempts_left: MAX_ATTEMPTS - used.length - 1 }
  },
  async myClaims() {
    const u = me(['student'])
    return db.claims.filter(c => c.user_id === u.id).sort((a, b) => b.created_at.localeCompare(a.created_at)).map(c => {
      const f = item(c.item_id), used = claimAttempts(u, f)
      return { id: c.id, status: c.status, created_at: c.created_at, decided_at: c.decided_at, attempt_no: used.filter(x => x.created_at <= c.created_at).length || null, attempts_left: Math.max(0, MAX_ATTEMPTS - used.length), item: claimItem(f), handover_code: c.status === 'approved' ? c.handover_code : null, reject_reason: c.reject_reason || null }
    })
  },
  async claims({ status = 'pending' } = {}) {
    me(['guard', 'admin'])
    return db.claims.filter(c => !status || c.status === status).sort((a, b) => b.created_at.localeCompare(a.created_at)).map(c => {
      const f = item(c.item_id), cl = user(c.user_id)
      return { id: c.id, status: c.status, score: c.score, ai_source: c.ai_source, serial_match: c.serial_match, high_value: HIGH_VALUE.has(f.category), created_at: c.created_at, item: claimItem(f), claimant: { id: cl.id, name: cl.name, usn: cl.usn, flagged: cl.flagged, rejected_claims: cl.rejected_claims } }
    })
  },
  async claim(id) {
    me(['guard', 'admin'])
    const c = db.claims.find(x => x.id === Number(id)); if (!c) throw err(404, 'Claim not found.')
    const f = item(c.item_id), cl = user(c.user_id), v = c.vault_item_id && db.vault.find(x => x.id === c.vault_item_id)
    return {
      id: c.id, status: c.status, created_at: c.created_at, decided_at: c.decided_at, decided_by_name: c.decided_by ? user(c.decided_by)?.name : null, reject_reason: c.reject_reason || null,
      description: c.description, score: c.score, summary: c.summary, ai_source: c.ai_source, answers: c.per_question, serial_match: c.serial_match,
      vault_item: v ? vaultOut(v) : null,
      compare: v ? { same: 'unclear', reason: 'Compare the two photos by eye.', ai_source: 'unavailable' } : null,
      high_value: HIGH_VALUE.has(f.category),
      item: { ...full(f), questions: f.questions },
      claimant: {
        ...pubUser(cl), attempts_on_item: claimAttempts(cl, f).length,
        history: db.claims.filter(x => x.user_id === cl.id && x.id !== c.id).sort((a, b) => b.created_at.localeCompare(a.created_at)).map(x => ({ id: x.id, item_id: x.item_id, item_title: item(x.item_id).title, category: item(x.item_id).category, status: x.status, score: x.score, created_at: x.created_at })),
      },
    }
  },
  async approve(id) {
    const u = me(['guard', 'admin'])
    const c = db.claims.find(x => x.id === Number(id)); if (!c) throw err(404, 'Claim not found.')
    if (c.status !== 'pending') throw err(409, 'This claim was already decided.')
    const f = item(c.item_id)
    if (f.status !== 'at_desk') throw err(409, 'This item is no longer at the desk.')
    let code; do code = code6(); while (db.claims.some(x => x.handover_code === code && x.status === 'approved'))
    Object.assign(c, { status: 'approved', handover_code: code, decided_by: u.id, decided_at: nowIso() })
    f.status = 'reserved'
    event(f.id, u.id, 'claim_approved', `Claim #${c.id} approved by ${u.name}`)
    notify(c.user_id, `Your claim for ${f.title} was approved. Show code ${code} at the ${DESK} with your college ID.`, '/claims')
    db.claims.filter(x => x.item_id === f.id && x.status === 'pending').forEach(x => { x.status = 'closed'; notify(x.user_id, `Your claim for ${f.title} was closed: the item went to its verified owner. This does not count against you.`, '/claims') })
    persist()
    return { id: c.id, status: 'approved' }
  },
  async reject(id, reason = '') {
    const u = me(['guard', 'admin'])
    const c = db.claims.find(x => x.id === Number(id)); if (!c) throw err(404, 'Claim not found.')
    if (c.status !== 'pending') throw err(409, 'This claim was already decided.')
    const f = item(c.item_id), cl = user(c.user_id)
    Object.assign(c, { status: 'rejected', decided_by: u.id, decided_at: nowIso(), reject_reason: reason || null })
    cl.rejected_claims += 1
    event(f.id, u.id, 'claim_rejected', `Claim #${c.id} rejected by ${u.name}`)
    const left = MAX_ATTEMPTS - claimAttempts(cl, f).length
    notify(cl.id, `Your claim for ${f.title} was not approved. ${left > 0 ? `${left} attempt${left > 1 ? 's' : ''} left for this item.` : 'No attempts left for this item.'}`, '/claims')
    if (!cl.flagged && cl.rejected_claims >= FLAG_AFTER_REJECTIONS) {
      cl.flagged = true
      event(f.id, u.id, 'user_flagged', `${cl.name} flagged after ${cl.rejected_claims} rejected claims`)
      db.users.filter(x => x.role === 'admin').forEach(a => notify(a.id, `${cl.name} was flagged after ${cl.rejected_claims} rejected claims.`, '/admin/fraud'))
    }
    persist()
    return { id: c.id, status: 'rejected', claimant_rejected_claims: cl.rejected_claims, claimant_flagged: cl.flagged }
  },
  async handoverLookup(code) {
    me(['guard', 'admin'])
    const c = db.claims.find(x => x.handover_code === String(code).trim() && x.status === 'approved')
    if (!c) throw err(404, 'No approved claim with this code. Check the digits.')
    const f = item(c.item_id), cl = user(c.user_id)
    return { claim_id: c.id, code: c.handover_code, high_value: HIGH_VALUE.has(f.category), item: full(f), claimant: { id: cl.id, name: cl.name, usn: cl.usn, email: cl.email } }
  },
  async handover(code, id_checked) {
    const u = me(['guard', 'admin'])
    if (!id_checked) throw err(400, "Check the student's college ID first.")
    const c = db.claims.find(x => x.handover_code === String(code).trim() && x.status === 'approved')
    if (!c) throw err(404, 'No approved claim with this code. Check the digits.')
    const f = item(c.item_id), cl = user(c.user_id)
    c.status = 'handed_over'; f.status = 'returned'; f.returned_at = nowIso()
    event(f.id, u.id, 'handed_over', `Handed to ${cl.name} (${cl.usn}) by ${u.name} · college ID checked`)
    notify(cl.id, `You collected your ${f.title.toLowerCase()}. Glad it found its way back!`, '/claims')
    db.lost.filter(l => l.user_id === cl.id && l.status === 'open' && db.matches.some(m => m.lost_id === l.id && m.found_id === f.id)).forEach(l => { l.status = 'closed' })
    persist()
    return { ok: true, claim_id: c.id, item_id: f.id, status: 'returned' }
  },

  // Lost reports + matches
  async reportLost(form) {
    const photo = await readPhoto(form); db = load()
    const u = me(['student'])
    const b = formObj(form)
    if (!CAT_LABEL[b.category]) throw err(400, 'Pick a category.')
    if ((b.description || '').length < 10) throw err(400, 'Describe it in a few more words.')
    if (b.location && !LOCATIONS.includes(b.location)) throw err(400, 'Pick a place from the list.')
    const v = b.vault_item_id ? db.vault.find(x => x.id === Number(b.vault_item_id) && x.user_id === u.id) : null
    const l = { id: nextId(), user_id: u.id, category: b.category, description: b.description, colour: b.colour || '', brand: b.brand || '', location: b.location || '', lost_at: b.lost_at ? new Date(b.lost_at).toISOString() : nowIso(), status: 'open', vault_item_id: v?.id || null, has_photo: !!photo, created_at: nowIso() }
    if (photo) db.photos[`lost:${l.id}`] = photo
    db.lost.push(l)
    const matches_found = matchLost(l); persist()
    return { ...l, matches_found }
  },
  async myLost() {
    const u = me(['student'])
    return db.lost.filter(l => l.user_id === u.id).sort((a, b) => b.created_at.localeCompare(a.created_at)).map(l => ({
      ...l, photo_url: `/api/photos/lost/${l.id}`,
      matches: db.matches.filter(m => m.lost_id === l.id).map(m => ({ m, f: item(m.found_id) })).filter(({ f }) => ['at_desk', 'awaiting_dropoff'].includes(f.status))
        .map(({ m, f }) => ({ id: m.id, found_id: f.id, category: f.category, title: f.title, location: f.location, found_at: f.found_at, item_status: f.status, created_at: m.created_at })),
    }))
  },
  async closeLost(id) {
    const u = me(['student'])
    const l = db.lost.find(x => x.id === Number(id) && x.user_id === u.id); if (!l) throw err(404, 'Report not found.')
    l.status = 'closed'; persist(); return { id: l.id, status: 'closed' }
  },
  async myMatches() {
    const u = me(['student'])
    const mine = new Set(db.lost.filter(l => l.user_id === u.id && l.status === 'open').map(l => l.id))
    return db.matches.filter(m => mine.has(m.lost_id)).map(m => ({ m, f: item(m.found_id) })).filter(({ f }) => ['at_desk', 'awaiting_dropoff'].includes(f.status))
      .sort((a, b) => b.m.created_at.localeCompare(a.m.created_at))
      .map(({ m, f }) => ({ id: m.id, lost_id: m.lost_id, found_id: f.id, category: f.category, title: f.title, location: f.location, found_at: f.found_at, item_status: f.status, message: alertText(f), created_at: m.created_at }))
  },

  // Vault
  async vault() { const u = me(['student']); return db.vault.filter(v => v.user_id === u.id).map(vaultOut) },
  async addVault(form) {
    const photo = await readPhoto(form); db = load()
    const u = me(['student'])
    const b = formObj(form)
    if (!b.name) throw err(400, 'Give the item a name.')
    if (!CAT_LABEL[b.category]) throw err(400, 'Pick a category.')
    const v = { id: nextId(), user_id: u.id, name: b.name, category: b.category, serial: b.serial || '', marks: b.marks || '', has_photo: !!photo, qr_token: rand(12), created_at: nowIso() }
    if (photo) db.photos[`vault:${v.id}`] = photo
    db.vault.push(v); persist(); return vaultOut(v)
  },
  async deleteVault(id) {
    const u = me(['student'])
    const i = db.vault.findIndex(v => v.id === Number(id) && v.user_id === u.id); if (i < 0) throw err(404, 'Vault item not found.')
    db.vault.splice(i, 1); persist(); return { ok: true }
  },

  // QR finder (no login)
  async qr(token) { const v = db.vault.find(x => x.qr_token === token); if (!v) throw err(404, "This sticker isn't registered."); return { category: v.category } },
  async qrMessage(token, { body, secret }) {
    const v = db.vault.find(x => x.qr_token === token); if (!v) throw err(404, "This sticker isn't registered.")
    body = String(body || '').trim()
    if (body.length < 2 || body.length > 1000) throw err(400, 'Write a short message (up to 1000 characters).')
    const hourAgo = new Date(Date.now() - 3600e3).toISOString()
    const recent = db.messages.filter(m => !m.from_owner && m.created_at > hourAgo && db.threads.find(t => t.id === m.thread_id)?.vault_item_id === v.id).length
    if (recent >= 5) throw err(429, 'Too many messages. Please try again in an hour.')
    let t = secret && db.threads.find(x => x.vault_item_id === v.id && x.finder_secret === secret)
    if (secret && !t) throw err(404, 'This conversation link is not valid.')
    if (!t) { t = { id: nextId(), vault_item_id: v.id, finder_secret: rand(12), created_at: nowIso() }; db.threads.push(t) }
    db.messages.push({ id: nextId(), thread_id: t.id, from_owner: false, body, created_at: nowIso() })
    notify(v.user_id, `New message about your ${v.name}: "${body.slice(0, 60)}${body.length > 60 ? '…' : ''}"`, `/messages/${t.id}`)
    persist()
    return { secret: t.finder_secret }
  },
  async qrDropping(token) {
    const v = db.vault.find(x => x.qr_token === token); if (!v) throw err(404, "This sticker isn't registered.")
    notify(v.user_id, `Someone found your ${v.name} and is dropping it at the ${DESK}.`, '/vault')
    persist(); return { ok: true }
  },
  async qrThread(token, secret) {
    const v = db.vault.find(x => x.qr_token === token)
    const t = v && db.threads.find(x => x.vault_item_id === v.id && x.finder_secret === secret)
    if (!t) throw err(404, 'This conversation link is not valid.')
    return { category: v.category, messages: db.messages.filter(m => m.thread_id === t.id).map(({ id, from_owner, body, created_at }) => ({ id, from_owner, body, created_at })) }
  },

  // Messages (owner side)
  async threads() {
    const u = me(['student'])
    const mine = db.vault.filter(v => v.user_id === u.id)
    return db.threads.filter(t => mine.some(v => v.id === t.vault_item_id)).map(t => {
      const v = mine.find(x => x.id === t.vault_item_id), msgs = db.messages.filter(m => m.thread_id === t.id)
      const last = msgs[msgs.length - 1]
      return { id: t.id, vault_item: { id: v.id, name: v.name, category: v.category }, last_message: last ? { body: last.body, from_owner: last.from_owner, created_at: last.created_at } : null, message_count: msgs.length, created_at: t.created_at }
    }).sort((a, b) => (b.last_message?.created_at || b.created_at).localeCompare(a.last_message?.created_at || a.created_at))
  },
  async thread(id) {
    const u = me(['student'])
    const t = db.threads.find(x => x.id === Number(id)), v = t && db.vault.find(x => x.id === t.vault_item_id && x.user_id === u.id)
    if (!v) throw err(404, 'Conversation not found.')
    return { id: t.id, vault_item: { id: v.id, name: v.name, category: v.category }, messages: db.messages.filter(m => m.thread_id === t.id).map(({ id, from_owner, body, created_at }) => ({ id, from_owner, body, created_at })) }
  },
  async reply(id, body) {
    const u = me(['student'])
    const t = db.threads.find(x => x.id === Number(id)), v = t && db.vault.find(x => x.id === t.vault_item_id && x.user_id === u.id)
    if (!v) throw err(404, 'Conversation not found.')
    body = String(body || '').trim(); if (!body) throw err(400, 'Write a message.')
    const m = { id: nextId(), thread_id: t.id, from_owner: true, body, created_at: nowIso() }
    db.messages.push(m); persist()
    return { id: m.id, from_owner: true, body, created_at: m.created_at }
  },

  // Notifications
  async notifications() {
    const u = me()
    return db.notifications.filter(n => n.user_id === u.id).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 50).map(({ id, text, link, read, created_at }) => ({ id, text, link, read, created_at }))
  },
  async readNotifications() { const u = me(); db.notifications.forEach(n => { if (n.user_id === u.id) n.read = true }); persist(); return { ok: true } },

  // Photos: returns a URL usable in <img src>. Real API returns image bytes; api.js turns them into an object URL.
  async photo(kind, id) {
    const u = me()
    id = Number(id)
    if (kind === 'found') {
      const f = item(id)
      if (!isStaff(u)) throw err(403, 'Photos of found items are visible to staff only.')
      return db.photos[`found:${id}`] || svgPhoto(f.category, f.colour, f.title)
    }
    const rec = kind === 'vault' ? db.vault.find(v => v.id === id) : kind === 'lost' ? db.lost.find(l => l.id === id) : null
    if (!rec) throw err(404, 'Photo not found.')
    const reviewing = isStaff(u) && db.claims.some(c => c.user_id === rec.user_id)
    if (rec.user_id !== u.id && !reviewing) throw err(403, 'Not your photo.')
    return db.photos[`${kind}:${id}`] || (rec.has_photo ? svgPhoto(rec.category, kind === 'vault' ? rec.marks : rec.colour, rec.name || label(rec.category)) : null)
  },

  // Admin
  async users() {
    me(['admin'])
    return db.users.map(u => ({ ...pubUser(u), claims_total: db.claims.filter(c => c.user_id === u.id).length })).sort((a, b) => a.role.localeCompare(b.role) || a.name.localeCompare(b.name))
  },
  async createUser({ name, email, password, role = 'guard' }) {
    me(['admin'])
    email = String(email || '').trim().toLowerCase()
    if (!name?.trim()) throw err(400, 'Enter a name.')
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw err(400, 'Enter a valid email.')
    if (String(password || '').length < 8) throw err(400, 'Password must be at least 8 characters.')
    if (!['guard', 'admin'].includes(role)) throw err(400, 'Admins can create guard or admin accounts.')
    if (db.users.some(u => u.email === email)) throw err(409, 'An account with this email already exists.')
    const u = { id: nextId(), name: name.trim(), email, usn: null, role, password, flagged: false, rejected_claims: 0, active: true, created_at: nowIso() }
    db.users.push(u); persist(); return pubUser(u)
  },
  async updateUser(id, patch) {
    const a = me(['admin'])
    const u = user(Number(id)); if (!u) throw err(404, 'User not found.')
    if (u.id === a.id && (patch.active === false || (patch.role && patch.role !== 'admin'))) throw err(400, "You can't deactivate or demote yourself.")
    if (patch.role !== undefined) { if (!['student', 'guard', 'admin'].includes(patch.role)) throw err(400, 'Unknown role.'); u.role = patch.role }
    if (patch.flagged !== undefined) { u.flagged = !!patch.flagged; if (!u.flagged) u.rejected_claims = Math.min(u.rejected_claims, FLAG_AFTER_REJECTIONS - 1) }
    if (patch.active !== undefined) { u.active = !!patch.active; if (!u.active) Object.keys(db.sessions).forEach(t => { if (db.sessions[t] === u.id) delete db.sessions[t] }) }
    persist(); return pubUser(u)
  },
  async flagged() {
    me(['admin'])
    const withClaims = u => ({ user: pubUser(u), claims: db.claims.filter(c => c.user_id === u.id).sort((a, b) => b.created_at.localeCompare(a.created_at)).map(c => ({ id: c.id, item_id: c.item_id, item_title: item(c.item_id).title, category: item(c.item_id).category, status: c.status, score: c.score, created_at: c.created_at })) })
    return {
      flagged: db.users.filter(u => u.flagged).map(withClaims),
      watchlist: db.users.filter(u => !u.flagged && u.rejected_claims >= 3).map(withClaims),
    }
  },
  async stats() {
    me(['admin']); sweepExpiry(); persist()
    const heatmap = LOCATIONS.map(location => { const lost = db.lost.filter(l => l.location === location).length, found = db.found.filter(f => f.location === location).length; return { location, lost, found, total: lost + found } })
    const returned = db.found.filter(f => f.status === 'returned')
    const avg = returned.length ? returned.reduce((s, f) => s + (new Date(f.returned_at) - new Date(f.found_at)) / DAY, 0) / returned.length : 0
    const closedOut = db.found.filter(f => ['returned', 'expired', 'donated', 'disposed'].includes(f.status)).length
    return {
      heatmap,
      kpis: {
        items_logged: db.found.length, returned: returned.length, open: db.found.filter(f => ['at_desk', 'awaiting_dropoff', 'reserved'].includes(f.status)).length,
        return_rate: closedOut ? Math.round(100 * returned.length / closedOut) : 0, avg_days_to_return: Math.round(avg * 10) / 10,
        pending_claims: db.claims.filter(c => c.status === 'pending').length, flagged_users: db.users.filter(u => u.flagged).length,
        expiring: db.found.filter(f => f.status === 'expired' || (f.status === 'at_desk' && daysSince(f.found_at) >= 25)).length,
        rejected_claims: db.claims.filter(c => c.status === 'rejected').length,
      },
      by_category: CATEGORIES.map(c => ({ category: c.key, count: db.found.filter(f => f.category === c.key).length })).filter(c => c.count).sort((a, b) => b.count - a.count),
    }
  },
  async expiring() {
    me(['admin']); sweepExpiry(); persist()
    return db.found.filter(f => f.status === 'expired' || (f.status === 'at_desk' && daysSince(f.found_at) >= 25))
      .sort((a, b) => a.found_at.localeCompare(b.found_at)).map(f => ({ ...full(f), stage: f.status === 'expired' ? 'expired' : 'reminder' }))
  },
  async events({ item_id } = {}) {
    me(['admin'])
    return db.events.filter(e => !item_id || e.item_id === Number(item_id)).sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 300).map(e => {
      const f = db.found.find(x => x.id === e.item_id), a = e.actor_id && user(e.actor_id)
      return { id: e.id, item_id: e.item_id, item_title: f?.title, category: f?.category, actor_name: a ? a.name : 'System', actor_role: a ? a.role : null, action: e.action, note: e.note, created_at: e.created_at }
    })
  },
}

// Every call: fake network delay, then re-read state from localStorage so several tabs share one mock DB.
// Endpoints run synchronously after the reload (except the photo read), so tabs don't overwrite each other.
const DELAY = { extract: 1400, logFound: 600, submitClaim: 900, approve: 600, reject: 600, handover: 600, reportLost: 600, addVault: 600, qrMessage: 500, qrDropping: 500, notifications: 150, readNotifications: 100, me: 100, logout: 100, photo: 100, thread: 200, reply: 300 }
// ID cards go straight to the owner once the card is at the desk: an approved claim with a handover code, no questions.
function routeIdCard(f, u) {
  const owner = f.status === 'at_desk' && f.usn && db.users.find(x => x.usn === f.usn)
  if (!owner) return false
  const c = { id: nextId(), item_id: f.id, user_id: owner.id, description: 'ID card routed by USN', answers: [], vault_item_id: null, score: null, per_question: [], summary: 'Matched by USN on the card', ai_source: null, serial_match: null, status: 'approved', handover_code: code6(), decided_by: u.id, decided_at: nowIso(), created_at: nowIso() }
  db.claims.push(c)
  f.status = 'reserved'
  event(f.id, u.id, 'claim_approved', `ID card routed to ${owner.name} by USN`)
  notify(owner.id, `Your college ID card was found at ${f.location}. Collect it from the ${DESK} with code ${c.handover_code}.`, '/claims')
  return true
}

export const mock = Object.fromEntries(Object.entries(endpoints).map(([name, fn]) => [name, async (...args) => { await wait(DELAY[name] ?? 350); db = load(); return fn(...args) }]))
