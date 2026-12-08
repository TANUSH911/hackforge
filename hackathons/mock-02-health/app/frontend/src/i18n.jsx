import { createContext, useContext, useState } from 'react'

// Bilingual labels: the primary language large, the other small underneath. lang lives in localStorage.
const Ctx = createContext({ lang: 'kn', setLang: () => {} })
export function LangProvider({ children }) {
  const [lang, set] = useState(() => localStorage.getItem('lang') || 'kn')
  const setLang = l => { localStorage.setItem('lang', l); set(l) }
  return <Ctx.Provider value={{ lang, setLang }}>{children}</Ctx.Provider>
}
export const useLang = () => useContext(Ctx)

// <T kn="..." en="..." /> or <T {...S.snap} />. `sub` styles the secondary line; `one` shows only the primary.
export function T({ kn, en, sub = '', one = false }) {
  const { lang } = useLang()
  const [a, b, la, lb] = lang === 'kn' ? [kn, en, 'kn', 'en'] : [en, kn, 'en', 'kn']
  if (one) return <span lang={la}>{a}</span>
  return (
    <span className="block">
      <span lang={la} className="block">{a}</span>
      {b && <span lang={lb} className={`block font-sans font-normal text-[0.78em] leading-snug opacity-80 ${sub}`}>{b}</span>}
    </span>
  )
}
// Plain string in the primary language, for alt text and aria labels.
export const useT = () => { const { lang } = useLang(); return o => lang === 'kn' ? o.kn : o.en }

// Kannada for app chrome. The contract's fixed copy (levels, tips, Hb, week) comes from the API or LEVEL below.
// Needs a native-speaker check before the demo.
export const S = {
  tagline: { en: 'Cheap iron swaps for everyday meals.', kn: 'ದಿನದ ಊಟಕ್ಕೆ ಕಡಿಮೆ ಖರ್ಚಿನ ಕಬ್ಬಿಣಾಂಶ ಬದಲಾವಣೆಗಳು.' },
  hero: { en: 'Just tired? Check your plate.', kn: 'ಸುಸ್ತೇ? ನಿಮ್ಮ ತಟ್ಟೆ ನೋಡಿ.' },
  honest: { en: 'Synthetic persona · demo photos credited · iron values approximate (IFCT 2017)', kn: 'ಕಾಲ್ಪನಿಕ ವ್ಯಕ್ತಿ · ಡೆಮೊ ಫೋಟೋಗಳು (ಕೃಪೆ ಸಹಿತ) · ಅಂದಾಜು ಕಬ್ಬಿಣಾಂಶ (IFCT 2017)' },
  stat: { en: 'of women aged 15–49 in India are anaemic', kn: 'ಭಾರತದಲ್ಲಿ 15–49 ವಯಸ್ಸಿನ ಮಹಿಳೆಯರಲ್ಲಿ ರಕ್ತಹೀನತೆ ಇದೆ' },
  syntheticPersona: { en: 'Synthetic demo persona', kn: 'ಕಾಲ್ಪನಿಕ ಡೆಮೊ ವ್ಯಕ್ತಿ' },
  snap: { en: 'Snap your meal', kn: 'ಊಟದ ಫೋಟೋ ತೆಗೆಯಿರಿ' },
  snapHint: { en: 'Camera or gallery', kn: 'ಕ್ಯಾಮೆರಾ ಅಥವಾ ಗ್ಯಾಲರಿ' },
  tryDemo: { en: 'Or try a demo photo', kn: 'ಅಥವಾ ಡೆಮೊ ಫೋಟೋ ಆರಿಸಿ' },
  reading: { en: 'Reading your plate…', kn: 'ನಿಮ್ಮ ತಟ್ಟೆಯನ್ನು ಓದುತ್ತಿದೆ…' },
  thisWeek: { en: 'This week', kn: 'ಈ ವಾರ' },
  seeWeek: { en: 'See your week', kn: 'ನಿಮ್ಮ ವಾರ ನೋಡಿ' },
  back: { en: 'Back', kn: 'ಹಿಂದೆ' },
  ironIn: { en: 'Iron in this meal', kn: 'ಈ ಊಟದಲ್ಲಿ ಕಬ್ಬಿಣಾಂಶ' },
  withSwaps: { en: 'With your swaps', kn: 'ನಿಮ್ಮ ಬದಲಾವಣೆಗಳೊಂದಿಗೆ' },
  onPlate: { en: 'On your plate', kn: 'ನಿಮ್ಮ ತಟ್ಟೆಯಲ್ಲಿ' },
  tapFix: { en: 'Tap a dish to fix it', kn: 'ಸರಿಪಡಿಸಲು ಖಾದ್ಯದ ಮೇಲೆ ಒತ್ತಿ' },
  notCounted: { en: 'Not counted', kn: 'ಲೆಕ್ಕಕ್ಕೆ ಸೇರಿಲ್ಲ' },
  addDish: { en: 'Add dish', kn: 'ಖಾದ್ಯ ಸೇರಿಸಿ' },
  looksRight: { en: 'Looks right', kn: 'ಸರಿಯಾಗಿದೆ' },
  checked: { en: 'Checked by you', kn: 'ನೀವು ಪರಿಶೀಲಿಸಿದ್ದೀರಿ' },
  teaQ: { en: 'Tea or coffee with this meal?', kn: 'ಊಟದ ಜೊತೆ ಟೀ/ಕಾಫಿ ಕುಡಿದಿರಾ?' },
  yes: { en: 'Yes', kn: 'ಹೌದು' },
  no: { en: 'No', kn: 'ಇಲ್ಲ' },
  swapsTitle: { en: 'Cheap swaps', kn: 'ಕಡಿಮೆ ಖರ್ಚಿನ ಬದಲಾವಣೆಗಳು' },
  swapsHint: { en: 'Tap to try. Nothing is saved.', kn: 'ಪ್ರಯತ್ನಿಸಲು ಒತ್ತಿ. ಏನೂ ಉಳಿಸುವುದಿಲ್ಲ.' },
  tips: { en: 'Tips', kn: 'ಸಲಹೆಗಳು' },
  how: { en: 'How we counted', kn: 'ನಾವು ಹೇಗೆ ಲೆಕ್ಕ ಹಾಕಿದೆವು' },
  aiOnly: { en: 'AI only names the dishes. The iron numbers come from IFCT 2017, India’s national food tables.', kn: 'AI ಖಾದ್ಯಗಳ ಹೆಸರನ್ನು ಮಾತ್ರ ಹೇಳುತ್ತದೆ. ಕಬ್ಬಿಣಾಂಶ ಸಂಖ್ಯೆಗಳು IFCT 2017 ರಾಷ್ಟ್ರೀಯ ಆಹಾರ ಕೋಷ್ಟಕದಿಂದ.' },
  unavailable: { en: "Couldn't read the photo automatically. Pick what's on your plate.", kn: 'ಫೋಟೋವನ್ನು ತಾನಾಗಿ ಓದಲಾಗಲಿಲ್ಲ. ನಿಮ್ಮ ತಟ್ಟೆಯಲ್ಲಿರುವುದನ್ನು ಆರಿಸಿ.' },
  pickDishes: { en: 'Pick dishes', kn: 'ಖಾದ್ಯಗಳನ್ನು ಆರಿಸಿ' },
  done: { en: 'Done', kn: 'ಆಯಿತು' },
  save: { en: 'Save', kn: 'ಉಳಿಸಿ' },
  remove: { en: 'Remove', kn: 'ತೆಗೆದುಹಾಕಿ' },
  close: { en: 'Close', kn: 'ಮುಚ್ಚಿ' },
  noItems: { en: 'No dishes yet. Add what is on your plate.', kn: 'ಇನ್ನೂ ಖಾದ್ಯಗಳಿಲ್ಲ. ತಟ್ಟೆಯಲ್ಲಿರುವುದನ್ನು ಸೇರಿಸಿ.' },
  handEntered: { en: 'Entered by hand, no photo', kn: 'ಕೈಯಾರೆ ದಾಖಲಿಸಿದ್ದು, ಫೋಟೋ ಇಲ್ಲ' },
  syntheticWeek: { en: 'Synthetic demo week', kn: 'ಕಾಲ್ಪನಿಕ ಡೆಮೊ ವಾರ' },
  hbIntro: { en: 'Three quick questions', kn: 'ಮೂರು ಸಣ್ಣ ಪ್ರಶ್ನೆಗಳು' },
  tiredQ: { en: 'Tired most days?', kn: 'ಹೆಚ್ಚಿನ ದಿನ ಸುಸ್ತು ಆಗುತ್ತದೆಯೇ?' },
  breathQ: { en: 'Breathless on stairs?', kn: 'ಮೆಟ್ಟಿಲು ಹತ್ತುವಾಗ ಉಸಿರು ಕಟ್ಟುತ್ತದೆಯೇ?' },
  periodsQ: { en: 'Heavy periods?', kn: 'ಮುಟ್ಟಿನಲ್ಲಿ ಹೆಚ್ಚು ರಕ್ತಸ್ರಾವ ಆಗುತ್ತದೆಯೇ?' },
  check: { en: 'Check', kn: 'ಪರಿಶೀಲಿಸಿ' },
  showNurse: { en: 'Show this to the nurse', kn: 'ಇದನ್ನು ನರ್ಸ್‌ಗೆ ತೋರಿಸಿ' },
  footer: { en: 'This app does not diagnose. Iron values are approximate.', kn: 'ಈ ಆ್ಯಪ್ ರೋಗ ನಿರ್ಣಯ ಮಾಡುವುದಿಲ್ಲ. ಕಬ್ಬಿಣಾಂಶ ಮೌಲ್ಯಗಳು ಅಂದಾಜು.' },
  reset: { en: 'Reset demo', kn: 'ಡೆಮೊ ಮರುಹೊಂದಿಸಿ' },
  wrong: { en: 'Something went wrong', kn: 'ಏನೋ ತಪ್ಪಾಗಿದೆ' },
  retry: { en: 'Try again', kn: 'ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ' },
  // ai_source labels, exactly as the contract's "AI source labels" table. Only a live call says Gemini.
  aiGemini: { en: 'AI: Gemini', kn: 'AI: Gemini' },
  aiDemo: { en: 'Saved demo answer', kn: 'ಉಳಿಸಿದ ಡೆಮೊ ಉತ್ತರ' },
  aiHand: { en: 'Picked by hand', kn: 'ಕೈಯಿಂದ ಆಯ್ಕೆ ಮಾಡಲಾಗಿದೆ' },
  breakfast: { en: 'Breakfast', kn: 'ತಿಂಡಿ' },
  lunch: { en: 'Lunch', kn: 'ಮಧ್ಯಾಹ್ನದ ಊಟ' },
  dinner: { en: 'Dinner', kn: 'ರಾತ್ರಿ ಊಟ' },
}

// Level labels and colours, fixed by the contract.
export const LEVEL = {
  low: { en: 'Low', kn: 'ಕಡಿಮೆ', bg: 'bg-low', text: 'text-white', fg: 'text-low' },
  fair: { en: 'Fair', kn: 'ಪರವಾಗಿಲ್ಲ', bg: 'bg-fair', text: 'text-ink', fg: 'text-gold' },
  good: { en: 'Good', kn: 'ಒಳ್ಳೆಯದು', bg: 'bg-good', text: 'text-white', fg: 'text-good' },
}
