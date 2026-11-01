// Walks the plan §8 demo script against the mock backend. Run: npm run check:mock
const store = {}
globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v) }, removeItem: k => { delete store[k] } }
globalThis.FileReader = class { readAsDataURL(b) { b.arrayBuffer().then(buf => { this.result = 'data:image/jpeg;base64,' + Buffer.from(buf).toString('base64'); this.onload() }) } }
const { mock } = await import('../node_modules/.cache/mock.bundle.mjs')
const assert = (c, m) => { if (!c) { console.error('FAIL', m); process.exitCode = 1 } else console.log('ok  ', m) }
const as = async email => { const r = await mock.login({ email, password: 'demo1234' }); localStorage.setItem('tb_token', r.token); return r.user }

// 1. Guard logs phone
await as('guard@bmsce.ac.in')
let fd = new FormData(); fd.append('photo', new File([new Uint8Array([1,2,3])], 'phone.jpg', { type: 'image/jpeg' })); fd.append('mode', 'item')
const ex = await mock.extract(fd)
assert(ex.category === 'phone' && ex.brand === 'Samsung', 'extract fills Phone/Black/Samsung')
fd = new FormData()
Object.entries({ category: 'phone', title: 'Phone', colour: 'Black', brand: 'Samsung', serial: '356938035643809', hidden_details: 'BTS wallpaper, cracked bottom-left', location: 'Main Gate', visible_marks: ex.visible_marks }).forEach(([k, v]) => fd.append(k, v))
fd.append('photo', new File([new Uint8Array([1,2,3])], 'phone.jpg', { type: 'image/jpeg' }))
const phone = await mock.logFound(fd)
assert(phone.status === 'at_desk' && phone.matches_notified >= 1, `phone saved at desk, matches_notified=${phone.matches_notified}`)
assert(phone.questions.length === 2 && phone.questions[0].expected === 'BTS', 'BTS questions generated')

// 2. Ananya sees match
await as('ananya@bmsce.ac.in')
const m = await mock.myMatches()
assert(m.some(x => x.found_id === phone.id), 'Ananya has match alert for phone')
const feed = await mock.feed({})
assert(feed.every(f => Object.keys(f).sort().join() === 'category,found_at,id,location,title'), 'feed is teaser-only')
const n = await mock.notifications()
assert(n[0].text.includes('may be yours'), 'Ananya notified: ' + n[0].text)

// 3. Rahul claims earphones with a guess
const rahul = await as('rahul@bmsce.ac.in')
assert(rahul.rejected_claims === 4, 'Rahul has 4 rejections')
const ear = (await mock.feed({ category: 'earphones' }))[0]
const qs = await mock.questions(ear.id)
assert(qs.can_claim && qs.questions.every(q => !('expected' in q)), 'questions without answers')
const rc = await mock.submitClaim({ item_id: ear.id, description: 'Black earphones I lost in the canteen', answers: qs.questions.map(q => ({ question_id: q.id, answer: 'not sure, a logo maybe' })) })
assert(rc.attempts_used === 1 && rc.attempts_left === 2, 'Rahul attempt 1/3')
const mine = await mock.myClaims()
assert(!('score' in mine[0]), 'student never sees score')
await as('guard@bmsce.ac.in')
const pend = await mock.claims({ status: 'pending' })
const rClaim = pend.find(c => c.claimant.name === 'Rahul Verma')
assert(rClaim.score === 18, 'Rahul score 18, got ' + rClaim.score)
const detail = await mock.claim(rClaim.id)
assert(detail.claimant.history.filter(h => h.status === 'rejected').length === 4, 'history shows 4 rejections')
const rej = await mock.reject(rClaim.id, 'answers do not match')
assert(rej.claimant_flagged && rej.claimant_rejected_claims === 5, 'Rahul flagged after 5th rejection')
await as('rahul@bmsce.ac.in')
try { await mock.submitClaim({ item_id: ear.id, description: 'black earphones again', answers: [] }); assert(false, 'flagged blocked') } catch (e) { assert(e.status === 403, 'flagged user blocked: ' + e.message) }

// 4. Ananya claims phone
await as('ananya@bmsce.ac.in')
const vault = await mock.vault()
const vPhone = vault.find(v => v.category === 'phone')
const pq = await mock.questions(phone.id)
const ac = await mock.submitClaim({ item_id: phone.id, description: 'Black Samsung Galaxy S23 with a BTS wallpaper, screen cracked at the bottom-left', answers: [{ question_id: pq.questions[0].id, answer: 'BTS' }, { question_id: pq.questions[1].id, answer: 'bottom-left corner' }], vault_item_id: vPhone.id })
await as('guard@bmsce.ac.in')
const aDetail = await mock.claim(ac.id)
assert(aDetail.score === 94 && aDetail.serial_match === true && aDetail.high_value, `Ananya score ${aDetail.score}, serial ${aDetail.serial_match}, high value`)
await mock.approve(ac.id)
await as('ananya@bmsce.ac.in')
const code = (await mock.myClaims()).find(c => c.id === ac.id).handover_code
assert(/^\d{6}$/.test(code), 'handover code ' + code)
await as('guard@bmsce.ac.in')
const look = await mock.handoverLookup(code)
assert(look.claimant.usn === '1BM23CS024', 'lookup shows Ananya USN')
await mock.handover(code, true)
const item = await mock.foundItem(phone.id)
assert(item.status === 'returned', 'phone returned')
console.log('     custody:', item.events.map(e => e.action).join(' > '))

// 5. QR thread
localStorage.removeItem('tb_token')
const qr = await mock.qr('c7Qm2xVb9TzR')
assert(qr.category === 'calculator' && !('name' in qr), 'QR page shows category only')
const { secret } = await mock.qrMessage('c7Qm2xVb9TzR', { body: 'Found your calculator in the library' })
await as('ananya@bmsce.ac.in')
const th = (await mock.threads()).find(t => t.vault_item.category === 'calculator')
await mock.reply(th.id, 'Thank you! Coming now.')
localStorage.removeItem('tb_token')
const fin = await mock.qrThread('c7Qm2xVb9TzR', secret)
assert(fin.messages.length === 2 && fin.messages[1].from_owner, 'finder sees reply')

// 6. Admin
await as('admin@bmsce.ac.in')
const st = await mock.stats()
const top = [...st.heatmap].sort((a, b) => b.total - a.total).slice(0, 2).map(h => h.location)
assert(top.includes('Library') && top.includes('Canteen'), 'heatmap hottest: ' + top)
const exp = await mock.expiring()
assert(exp.filter(e => e.stage === 'expired').length === 3, 'exactly 3 expired, reminders=' + exp.filter(e => e.stage === 'reminder').length)
const fr = await mock.flagged()
assert(fr.flagged.some(x => x.user.name === 'Rahul Verma'), 'Rahul in fraud panel')
console.log('     kpis', JSON.stringify(st.kpis))
const ev = await mock.events({})
assert(ev.length > 50, 'audit events ' + ev.length)

// Access checks
await as('ananya@bmsce.ac.in')
for (const fn of [() => mock.found({}), () => mock.claims({}), () => mock.claim(ac.id), () => mock.photo('found', phone.id), () => mock.stats()]) {
  try { await fn(); assert(false, 'student blocked') } catch (e) { assert(e.status === 403, 'student blocked: ' + e.message) }
}
const t = await mock.foundItem(ear.id)
assert(!('hidden_details' in t) && !('colour' in t), 'student foundItem is teaser')
// ID card route
await as('guard@bmsce.ac.in')
fd = new FormData(); Object.entries({ category: 'id_card', title: 'ID card', location: 'Library', usn: '1BM23CS056' }).forEach(([k, v]) => fd.append(k, v))
const idc = await mock.logFound(fd)
assert(idc.owner_notified && idc.status === 'reserved', 'ID card routed to Karthik')
