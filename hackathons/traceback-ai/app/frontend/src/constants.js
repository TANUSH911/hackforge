// Single source for campus constants. The backend must use the same keys.

// PLACEHOLDER names. TODO(Tanush): confirm the real BMSCE block names before the demo, then update here + backend.
export const LOCATIONS = [
  'Main Gate', 'Library', 'Canteen', 'Admin Block', 'CSE Block', 'Mechanical Block',
  'Hostel', 'Sports Ground', 'Auditorium', 'Parking', 'Labs Block', 'Back Gate',
]

export const DESK = 'Main Gate security desk'

export const CATEGORIES = [
  { key: 'phone', label: 'Phone' },
  { key: 'laptop', label: 'Laptop' },
  { key: 'earphones', label: 'Earphones' },
  { key: 'bottle', label: 'Water bottle' },
  { key: 'wallet', label: 'Wallet' },
  { key: 'id_card', label: 'ID card' },
  { key: 'bag', label: 'Bag' },
  { key: 'keys', label: 'Keys' },
  { key: 'calculator', label: 'Calculator' },
  { key: 'charger', label: 'Charger' },
  { key: 'umbrella', label: 'Umbrella' },
  { key: 'book', label: 'Book' },
  { key: 'jewellery', label: 'Jewellery' },
  { key: 'other', label: 'Other' },
]
export const CAT_LABEL = Object.fromEntries(CATEGORIES.map(c => [c.key, c.label]))

// Shown with a "check ID carefully" banner at review and handover.
export const HIGH_VALUE = new Set(['phone', 'laptop', 'wallet', 'jewellery'])

export const MAX_ATTEMPTS = 3
export const FLAG_AFTER_REJECTIONS = 5

export const TOKEN_KEY = 'tb_token'
export const USER_KEY = 'tb_user'

// Seeded demo QR sticker (Ananya's calculator). Backend seed must use the same token.
export const DEMO_QR_TOKEN = 'c7Qm2xVb9TzR'

// Demo step 1 details. Backend seed pre-caches AI questions for exactly this hidden text.
export const DEMO_PHONE = { hidden_details: 'BTS wallpaper, cracked bottom-left', serial: '356938035643809' }
