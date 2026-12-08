// Mock backend that follows brief/contract.md (same shapes, maths and fixed copy).
// mock-data.json is generated from app/backend/db/seed.py constants (dishes, IFCT values, swaps, the synthetic week,
// demo photos and the demo AI answers). shortcut: regenerate it if seed.py changes.
import D from './mock-data.json'

const wait = (ms = 350) => new Promise(r => setTimeout(r, ms))
const fail = (status, detail) => { throw Object.assign(new Error(detail), { status }) }
const r1 = x => Math.round(x * 10) / 10
const TARGET = r1(29 / 3) // RDA_IRON_MG / 3 = 9.7
const SOURCE_NOTE_EN = 'Iron values are approximate, from IFCT 2017 (NIN-ICMR) and standard home recipes.'
const SOURCE_NOTE_KN = 'ಅಂದಾಜು ಮೌಲ್ಯಗಳು, IFCT 2017 (NIN-ICMR) ಮತ್ತು ಸಾಮಾನ್ಯ ಮನೆ ಅಡುಗೆ ಆಧಾರಿತ.'
const TIPS = {
  tea: { key: 'tea', text_en: 'Tea and coffee block iron. Have them 1 hour before or after meals, not with them.', text_kn: 'ಟೀ, ಕಾಫಿ ಕಬ್ಬಿಣಾಂಶ ಹೀರಿಕೊಳ್ಳುವುದನ್ನು ತಡೆಯುತ್ತವೆ. ಊಟಕ್ಕೆ ಒಂದು ಗಂಟೆ ಮುಂಚೆ ಅಥವಾ ನಂತರ ಕುಡಿಯಿರಿ.', source: 'ICMR-NIN Dietary Guidelines for Indians, 2024' },
  vitc: { key: 'vitc', text_en: 'Add lemon, amla, guava or tomato. Vitamin C helps your body take in iron.', text_kn: 'ನಿಂಬೆ, ನೆಲ್ಲಿಕಾಯಿ, ಸೀಬೆ ಅಥವಾ ಟೊಮೇಟೊ ಸೇರಿಸಿ. ವಿಟಮಿನ್ ಸಿ ಕಬ್ಬಿಣಾಂಶ ಹೀರಿಕೊಳ್ಳಲು ಸಹಾಯ ಮಾಡುತ್ತದೆ.', source: 'General nutrition guidance' },
}
const dish = Object.fromEntries(D.dishes.map(d => [d.id, d]))
const iron = D.iron // unrounded mg per serving
const level = pct => pct < 50 ? 'low' : pct < 90 ? 'fair' : 'good'
const nowIST = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 19) + '+05:30'

// Meals live in localStorage so a refresh mid-demo keeps them (blob photo URLs don't survive a reload).
const KEY = 'ironplate-mock-meals'
const fresh = () => structuredClone(D.meals)
let meals = JSON.parse(localStorage.getItem(KEY) || 'null') || fresh()
const save = () => localStorage.setItem(KEY, JSON.stringify(meals))

function merge(items) { // duplicates: sum servings (cap 3), keep the max confidence
  const by = new Map()
  for (const i of items) {
    const o = by.get(i.dish_id)
    by.set(i.dish_id, o ? { ...o, servings: Math.min(3, o.servings + i.servings), confidence: Math.max(o.confidence ?? 0, i.confidence ?? 0) || null } : { ...i })
  }
  return [...by.values()]
}

function mealOut(m) {
  const items = [...m.items].sort((a, b) => a.dish_id - b.dish_id)
  const total = items.reduce((s, i) => s + iron[i.dish_id] * i.servings, 0)
  const pct = Math.round(100 * total / TARGET)
  const have = new Map(items.map(i => [i.dish_id, i.servings]))
  const cands = D.swaps.flatMap(s => s.kind === 'replace'
    ? (have.has(s.from_dish_id) ? [{ ...s, gain: (iron[s.to_dish_id] - iron[s.from_dish_id]) * have.get(s.from_dish_id) }] : [])
    : (!have.has(s.to_dish_id) ? [{ ...s, gain: iron[s.to_dish_id] }] : []))
    .filter(s => s.gain >= 1.0).sort((a, b) => b.gain - a.gain || a.id - b.id)
  const used = new Set(), swaps = []
  for (const { gain, ...s } of cands) {
    if (swaps.length === 3) break
    if (s.kind === 'replace') { if (used.has(s.from_dish_id)) continue; used.add(s.from_dish_id) }
    swaps.push({ ...s, gain_mg: r1(gain) })
  }
  const tips = !items.length ? [] : [...(m.had_tea_coffee ? [TIPS.tea] : []), TIPS.vitc]
  return {
    id: m.id, person_id: 1, created_at: m.created_at, meal_type: m.meal_type, photo_url: m.photo_url,
    items: items.map(i => { const d = dish[i.dish_id]; return { dish_id: d.id, name_en: d.name_en, name_kn: d.name_kn, servings: i.servings, serving_en: d.serving_en, serving_kn: d.serving_kn, iron_mg: r1(iron[d.id] * i.servings), confidence: i.confidence } }),
    unknown: m.unknown, had_tea_coffee: m.had_tea_coffee,
    iron_mg: r1(total), target_mg: TARGET, pct, level: level(pct),
    swaps: items.length ? swaps : [], tips, ai_source: m.ai_source, confirmed: m.confirmed,
    source_note_en: SOURCE_NOTE_EN, source_note_kn: SOURCE_NOTE_KN,
  }
}

function week() {
  const rows = meals.filter(m => m.items.length).map(mealOut)
    .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id).slice(0, 7)
  const n = rows.filter(m => m.level === 'low').length, t = rows.length
  return {
    person: D.person,
    meals: rows.map(m => ({ meal_id: m.id, created_at: m.created_at, meal_type: m.meal_type, iron_mg: m.iron_mg, level: m.level })),
    low_count: n, total: t,
    summary_en: t ? `${n} of your last ${t} meals were low in iron` : 'No meals logged yet',
    summary_kn: t ? `ನಿಮ್ಮ ಕೊನೆಯ ${t} ಊಟಗಳ ಪೈಕಿ ${n} ಊಟಗಳಲ್ಲಿ ಕಬ್ಬಿಣಾಂಶ ಕಡಿಮೆ ಇತ್ತು` : 'ಇನ್ನೂ ಯಾವುದೇ ಊಟ ದಾಖಲಾಗಿಲ್ಲ',
  }
}

const findMeal = id => meals.find(m => m.id === Number(id)) || fail(404, 'Meal not found.')

export const mock = {
  dishes: async () => (await wait(), D.dishes),
  demoPhotos: async () => (await wait(), D.photos),
  meal: async id => (await wait(), mealOut(findMeal(id))),
  week: async () => (await wait(), week()),
  reset: async () => { await wait(); meals = fresh(); save(); return { ok: true } },

  createMeal: async fd => {
    const photo = fd.get('photo'), key = fd.get('demo_photo'), mealType = fd.get('meal_type') || 'lunch'
    if (!photo === !key) fail(422, 'Send exactly one of photo or demo_photo.')
    if (!['breakfast', 'lunch', 'dinner'].includes(mealType)) fail(422, 'meal_type must be breakfast, lunch or dinner.')
    if (key && !D.answers[key]) fail(404, 'Unknown demo photo.')
    if (photo && photo.size > 4 * 1024 * 1024) fail(413, 'Photo is too large (max 4 MB).')
    await wait(1400) // feels like the real AI round trip
    const a = key ? D.answers[key] : null // mock has no AI: uploads come back "unavailable", like the API with no key
    const drinkListed = a?.items.some(i => dish[i.dish_id].kind === 'drink')
    const m = {
      id: Math.max(0, ...meals.map(x => x.id)) + 1, person_id: 1, created_at: nowIST(), meal_type: mealType,
      photo_url: key ? `/api/demo-photos/${key}.jpg` : URL.createObjectURL(photo),
      items: a ? merge(a.items.filter(i => dish[i.dish_id].kind !== 'drink')) : [],
      unknown: a?.unknown ?? [], had_tea_coffee: a && (drinkListed || ['tea', 'coffee'].includes(a.drink)) ? true : null,
      ai_source: a ? 'cache' : 'unavailable', confirmed: false,
    }
    meals.push(m); save()
    return mealOut(m)
  },

  updateMeal: async (id, body) => {
    await wait()
    const m = findMeal(id)
    if (body.items) {
      for (const i of body.items) {
        if (!dish[i.dish_id]) fail(422, `Unknown dish id: ${i.dish_id}.`)
        if (!(i.servings >= 0.5 && i.servings <= 3 && Number.isInteger(i.servings * 2))) fail(422, 'Servings must be 0.5 to 3 in steps of 0.5.')
        if (dish[i.dish_id].kind === 'drink') fail(422, 'Tea and coffee go in had_tea_coffee, not items.')
      }
      m.items = merge(body.items.map(i => ({ dish_id: i.dish_id, servings: i.servings,
        confidence: m.items.find(o => o.dish_id === i.dish_id && o.servings === i.servings)?.confidence ?? null })))
    }
    m.had_tea_coffee = body.had_tea_coffee ?? null
    m.confirmed = true
    if (m.ai_source === 'unavailable') m.ai_source = 'manual'
    save()
    return mealOut(m)
  },

  hbCheck: async ({ tired, breathless, heavy_periods }) => {
    await wait(600)
    const w = week(), n = w.low_count, t = w.total
    const rows = [
      [n >= 3, `${n} of your last ${t} meals were low in iron (IronPlate estimate)`, `ಕೊನೆಯ ${t} ಊಟಗಳ ಪೈಕಿ ${n} ಊಟಗಳಲ್ಲಿ ಕಬ್ಬಿಣಾಂಶ ಕಡಿಮೆ (IronPlate ಅಂದಾಜು)`],
      [tired, 'Tired most days', 'ಹೆಚ್ಚಿನ ದಿನ ಸುಸ್ತು'],
      [breathless, 'Breathless on stairs', 'ಮೆಟ್ಟಿಲು ಹತ್ತುವಾಗ ಉಸಿರು ಕಟ್ಟುತ್ತದೆ'],
      [heavy_periods, 'Heavy periods', 'ಮುಟ್ಟಿನಲ್ಲಿ ಹೆಚ್ಚು ರಕ್ತಸ್ರಾವ'],
    ].filter(r => r[0])
    const yes = [tired, breathless, heavy_periods].filter(Boolean).length
    const strong = yes >= 2 || (n >= 3 && yes >= 1)
    const en = rows.map(r => r[1]), kn = rows.map(r => r[2])
    return {
      level: strong ? 'strongly_suggest' : 'suggest',
      title_en: strong ? 'Get a haemoglobin (Hb) test soon' : 'A haemoglobin (Hb) test is worth doing',
      title_kn: strong ? 'ಬೇಗ ಹಿಮೋಗ್ಲೋಬಿನ್ (Hb) ಪರೀಕ್ಷೆ ಮಾಡಿಸಿಕೊಳ್ಳಿ' : 'ಹಿಮೋಗ್ಲೋಬಿನ್ (Hb) ಪರೀಕ್ಷೆ ಮಾಡಿಸಿಕೊಳ್ಳುವುದು ಒಳ್ಳೆಯದು',
      body_en: 'Your meals may be low in iron. Tiredness has many causes, and only a blood test can tell if your iron is low. Hb tests are free at government health centres. This app does not diagnose.',
      body_kn: 'ನಿಮ್ಮ ಊಟದಲ್ಲಿ ಕಬ್ಬಿಣಾಂಶ ಕಡಿಮೆ ಇರಬಹುದು. ಸುಸ್ತಿಗೆ ಹಲವು ಕಾರಣಗಳಿವೆ; ರಕ್ತ ಪರೀಕ್ಷೆಯಿಂದ ಮಾತ್ರ ತಿಳಿಯುತ್ತದೆ. ಸರ್ಕಾರಿ ಆರೋಗ್ಯ ಕೇಂದ್ರಗಳಲ್ಲಿ Hb ಪರೀಕ್ಷೆ ಉಚಿತ. ಈ ಆ್ಯಪ್ ರೋಗ ನಿರ್ಣಯ ಮಾಡುವುದಿಲ್ಲ.',
      reasons_en: en, reasons_kn: kn,
      nurse_card: {
        lines_en: [`Name: ${D.person.name} (synthetic demo persona)`, 'Asking for: haemoglobin (Hb) test',
          en.length ? `Why: ${en.join('; ')}` : 'Why: routine check', 'From the IronPlate app. Not a diagnosis.'],
        lines_kn: [`ಹೆಸರು: ${D.person.name_kn} (ಕಾಲ್ಪನಿಕ ಡೆಮೊ ವ್ಯಕ್ತಿ)`, 'ಬೇಕಾಗಿರುವುದು: ಹಿಮೋಗ್ಲೋಬಿನ್ (Hb) ಪರೀಕ್ಷೆ',
          kn.length ? `ಕಾರಣ: ${kn.join('; ')}` : 'ಕಾರಣ: ಸಾಮಾನ್ಯ ತಪಾಸಣೆ', 'IronPlate ಆ್ಯಪ್ ಮೂಲಕ. ಇದು ರೋಗ ನಿರ್ಣಯವಲ್ಲ.'],
      },
    }
  },
}
