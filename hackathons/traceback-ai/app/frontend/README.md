# TraceBackAI frontend

React 18 + Vite 6 + Tailwind v4. Only extra dependency: `qrcode` (QR stickers and handover codes).

## Run

```bash
cd app/frontend
npm install
npm run dev            # http://localhost:5173 (use: npx vite --port 5181 if 5173 is busy)
npm run build          # must pass with zero errors
npm run check:mock     # walks the plan §8 demo script against the mock backend
```

Env (`.env.local`, see `.env.example`):

| Var | Default | Meaning |
|---|---|---|
| `VITE_USE_MOCK` | `false` | Set `true` to run on the in-browser fake backend (`src/mock.js`) with no server. |
| `VITE_API_URL` | `http://localhost:8000` | Real backend; the app calls `${VITE_API_URL}/api/...` |
| `VITE_DEMO_MODE` | `true` | One-click demo logins + "Demo data" badge. Always on in mock mode. |

Mock state lives in `localStorage` (refresh keeps your place). "Reset demo data" on the login page re-seeds it.
To see the "AI offline" path in mock mode, upload a photo whose file name contains `offline`.

## Demo script (plan §8)

1. Log in as **Ramesh (guard)** → Log item → **Use demo photo and details** (a phone-camera photo gives "AI offline" with no key) → AI fills Phone · Black · Samsung, hidden details `BTS wallpaper, cracked bottom-left`, Serial `356938035643809` → Save item.
2. Log in as **Ananya** → blue match alert on Home.
3. Log in as **Rahul** → Earphones → description `Black earphones I lost in the canteen`, both answers `not sure, a logo maybe` → guard reviews: score 18, 4 past rejections → Reject → "flagged".
4. **Ananya** claims the phone: description `Black Samsung Galaxy S23 with a BTS wallpaper, screen cracked at the bottom-left`, answers `BTS`, `bottom-left corner`, Vault item "Samsung Galaxy S23" → guard sees 94 + "serial matches" → Approve → Ananya's My claims shows the code + QR → guard Handover → type code → tick ID check → Handed over → custody log.
5. Login page → "Stranger view: scan a QR sticker" → send a message → Ananya replies in Messages.
6. **Kavitha (admin)** → Analytics heatmap (Library, Canteen hottest), Expiring (3 expired), Fraud (Rahul).

## Layout

- `src/constants.js`: LOCATIONS (placeholders, confirm real BMSCE names), CATEGORIES, HIGH_VALUE
- `src/api.js`: one function per endpoint in `brief/contract.md`; `src/mock.js` implements the same names
- `src/i18n.js`: English / Kannada / Hindi labels for guard screens only
- `src/lib.js`: router (`usePath`, `go`), `useApi`, `usePoll`, auth session, image resize
- `src/components/`: layout, shared UI, icons, photo-first found-item form
- `src/pages/{public,student,guard,admin}/`: one file per screen group
