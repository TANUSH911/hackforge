import { useRef, useState } from 'react'
import { api, DEMO_MODE } from '../api.js'
import { CAT_LABEL, CATEGORIES, DEMO_PHONE, LOCATIONS } from '../constants.js'
import { AI_SOURCE, resizeImage } from '../lib.js'
import { Icon } from './icons.jsx'
import { Field, Notice } from './ui.jsx'

const EMPTY = { category: '', title: '', colour: '', brand: '', serial: '', hidden_details: '', visible_marks: '', location: '', usn: '' }

// Photo-first found-item form. Used by guards (big targets, translated) and by students reporting a find.
export default function FoundForm({ t, idCard = false, student = false, onSaved }) {
  const fileRef = useRef()
  const [photo, setPhoto] = useState(null)
  const [preview, setPreview] = useState(null)
  const [ai, setAi] = useState(null) // null | {state: 'loading'|'done'|'offline', source}
  const [aiKeys, setAiKeys] = useState([])
  const [f, setF] = useState({ ...EMPTY, category: idCard ? 'id_card' : '', title: idCard ? 'ID card' : '', location: student ? '' : 'Main Gate' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const set = (k, v) => { setF(p => ({ ...p, [k]: v })); setAiKeys(a => a.filter(x => x !== k)) }
  const isId = f.category === 'id_card'

  async function pick(file) {
    if (!file) return
    setError(null)
    try {
      const small = await resizeImage(file)
      setPhoto(small); setPreview(URL.createObjectURL(small))
      if (!idCard) autofill(small)
    } catch (e) { setError(e.message) }
  }
  async function useDemoPhoto() {
    setError(null)
    try {
      const file = await api.demoPhoto()
      setPhoto(file); setPreview(URL.createObjectURL(file))
      setF(p => ({ ...p, ...DEMO_PHONE }))
      autofill(file)
    } catch (e) { setError(e.message) }
  }
  async function extract(file, mode) {
    const fd = new FormData(); fd.append('photo', file); fd.append('mode', mode)
    return api.extract(fd)
  }
  async function autofill(file) {
    setAi({ state: 'loading' })
    try {
      const r = await extract(file, 'item')
      if (r.ai_source === 'unavailable' || !r.category) return setAi({ state: 'offline' })
      const got = Object.entries({ category: r.category, title: r.title, colour: r.colour, brand: r.brand, visible_marks: r.visible_marks }).filter(([, v]) => v)
      setF(p => ({ ...p, ...Object.fromEntries(got) }))
      setAiKeys(got.map(([k]) => k))
      setAi({ state: 'done', source: r.ai_source })
    } catch { setAi({ state: 'offline' }) }
  }
  async function readUsn() {
    if (!photo) return fileRef.current?.click()
    setAi({ state: 'loading' })
    try {
      const r = await extract(photo, 'usn')
      if (!r.usn) return setAi({ state: 'offline' })
      setF(p => ({ ...p, usn: r.usn })); setAiKeys(['usn']); setAi({ state: 'done', source: r.ai_source })
    } catch { setAi({ state: 'offline' }) }
  }
  async function submit(e) {
    e.preventDefault(); setError(null)
    if (!f.category) return setError('Pick a category.')
    if (!f.location) return setError('Pick where it was found.')
    if (!isId && f.hidden_details.trim().length < 5) return setError('Add hidden details only the owner would know.')
    setBusy(true)
    const fd = new FormData()
    Object.entries(f).forEach(([k, v]) => fd.append(k, v))
    if (photo) fd.append('photo', photo)
    try { onSaved(await api.logFound(fd)) } catch (er) { setError(er.message) } finally { setBusy(false) }
  }
  const cls = k => `input ${aiKeys.includes(k) ? 'ai' : ''} ${student ? '' : 'min-h-14 text-[17px]'}`

  return (
    <form onSubmit={submit} className="space-y-5">
      {/* 1. Photo */}
      <div className="card p-4 sm:p-5">
        <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={e => pick(e.target.files[0])} />
        {preview ? (
          <div className="flex gap-4 items-center">
            <img src={preview} alt="Item photo" className="w-28 h-28 sm:w-36 sm:h-36 rounded-xl object-cover bg-white/5" />
            <div className="flex-1 min-w-0 space-y-3">
              {ai?.state === 'loading' && <p className="flex items-center gap-2 font-semibold text-primary"><span className="w-4 h-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />{t('ai_reading')}</p>}
              {ai?.state === 'done' && <div><p className="flex items-center gap-2 font-semibold text-primary-dark"><Icon name="sparkle" size={18} className="shrink-0" />{t('ai_filled')}</p><p className="text-xs font-semibold text-slate mt-0.5">{AI_SOURCE[ai.source] || ai.source}</p></div>}
              {ai?.state === 'offline' && <p className="flex items-center gap-2 font-semibold text-warn"><Icon name="alert" size={18} />{t('ai_offline')}</p>}
              <button type="button" className="btn btn-ghost" onClick={() => fileRef.current.click()}><Icon name="camera" size={18} />{t('retake')}</button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => fileRef.current.click()} className="w-full rounded-2xl border-2 border-dashed border-primary/50 bg-primary-soft/50 hover:bg-primary-soft py-10 flex flex-col items-center gap-2 text-primary-dark transition">
            <span className="w-16 h-16 rounded-2xl bg-primary text-night grid place-items-center"><Icon name="camera" size={30} /></span>
            <span className="text-xl font-bold mt-2">{t('take_photo')}</span>
            <span className="text-slate">{idCard ? 'Optional. Lets AI read the USN.' : t('photo_hint')}</span>
          </button>
        )}
      </div>

      {DEMO_MODE && !idCard && !student && !preview && <button type="button" className="btn btn-ghost w-full" onClick={useDemoPhoto}><Icon name="sparkle" size={18} />Use demo photo and details</button>}

      {/* 2. What is it */}
      <div className="card p-4 sm:p-5 space-y-5">
        {!idCard && (
          <Field label={t('category')}>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {CATEGORIES.map(c => (
                <button type="button" key={c.key} onClick={() => { set('category', c.key); if (!f.title || f.title === CAT_LABEL[f.category]) set('title', CAT_LABEL[c.key]) }} aria-pressed={f.category === c.key}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl border min-h-[76px] px-1 text-sm font-semibold transition ${f.category === c.key ? 'border-primary bg-primary-soft text-primary-dark ring-2 ring-primary/20' : 'border-line bg-white/5 text-ink2 hover:border-primary/60'}`}>
                  <Icon name={c.key} size={22} /><span className="text-center leading-tight">{t('cat_' + c.key)}</span>
                </button>
              ))}
            </div>
          </Field>
        )}
        {isId ? (
          <Field label={t('usn')} hint="If a student with this USN exists, they are notified directly.">
            <div className="flex gap-2">
              <input className={cls('usn') + ' uppercase tracking-wider'} placeholder="1BM23CS024" name="usn" value={f.usn} onChange={e => set('usn', e.target.value.toUpperCase())} />
              <button type="button" className="btn btn-soft shrink-0" onClick={readUsn} disabled={ai?.state === 'loading'}><Icon name="sparkle" size={18} />{t('read_ai')}</button>
            </div>
            <p className="text-sm text-slate mt-1.5">"Read with AI" sends the card photo to the AI service (Claude or Gemini). Typing the USN keeps it on our server.</p>
          </Field>
        ) : (
          <>
            {/* Public title stays English: students read it in the feed. */}
            {f.category === 'other' && <Field label={t('title')} hint={t('title_hint')}><input className={cls('title')} name="title" value={f.title} onChange={e => set('title', e.target.value)} placeholder="Lunch box" maxLength={40} /></Field>}
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label={t('colour')}><input className={cls('colour')} name="colour" value={f.colour} onChange={e => set('colour', e.target.value)} placeholder="Black" /></Field>
              <Field label={t('brand')}><input className={cls('brand')} name="brand" value={f.brand} onChange={e => set('brand', e.target.value)} placeholder="Samsung" /></Field>
            </div>
            {f.visible_marks && <p className="text-sm text-ink2 -mt-1"><b>AI noticed:</b> {f.visible_marks}</p>}
            <Field label={t('hidden')} hint={t('hidden_hint')}>
              <textarea className={cls('hidden_details')} name="hidden_details" value={f.hidden_details} onChange={e => set('hidden_details', e.target.value)} placeholder="BTS wallpaper, cracked bottom-left corner" required />
            </Field>
            <Field label={t('serial')} hint="Phones: dial *#06# from the emergency dialer to see the IMEI. Never shown to students.">
              <input className={cls('serial')} name="serial" value={f.serial} onChange={e => set('serial', e.target.value)} inputMode="text" />
            </Field>
          </>
        )}
        <Field label={t('location')}>
          <select className={cls('location')} name="location" value={f.location} onChange={e => set('location', e.target.value)} required>
            <option value="">Choose a place</option>
            {LOCATIONS.map(l => <option key={l}>{l}</option>)}
          </select>
        </Field>
      </div>

      {!isId && <Notice icon="eyeoff">Students only see the category, short name, place and date. Colour, brand, photo and hidden details stay private and become secret questions.</Notice>}
      {error && <p className="text-bad font-semibold" role="alert">{error}</p>}
      <button className={`btn btn-primary w-full ${student ? '' : 'btn-lg'}`} disabled={busy || ai?.state === 'loading'}><Icon name="check" />{busy ? t('saving') : student ? 'Submit found item' : t('save')}</button>
    </form>
  )
}
