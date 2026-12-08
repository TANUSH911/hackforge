# IronPlate frontend

React 18 + Vite 6 + Tailwind 4. Screens in demo order: Home `/` → Meal `/meal/:id` (swaps kept in `?s=1,6`) → Week `/week` (Hb answers in `?a=110`, nurse card `&nurse=1`). Every screen survives a refresh.

## Run
```bash
npm install
cp .env.example .env.local      # VITE_API_URL=http://localhost:8011, VITE_USE_MOCK=false
npm run dev                      # http://localhost:5173
```
No backend yet? Run on mock data (same shapes and maths as `brief/contract.md`):
```bash
VITE_USE_MOCK=true npm run dev
```
If `npm run dev` fails with EPERM, run Vite directly on a free port: `node node_modules/vite/bin/vite.js --port 5191`.

Build: `npm run build` (output in `dist/`). Deploy on Vercel with root `app/frontend`, `VITE_API_URL` = the Render URL (no `/api`), `VITE_USE_MOCK=false`.

## Files
- `src/api.js` one function per contract endpoint, `photoUrl()` prefixes API paths. `src/mock.js` the mock backend.
- `src/mock-data.json` generated from `app/backend/db/seed.py` constants (dishes, IFCT values, swaps, synthetic week, demo answers). Regenerate if the seed changes.
- `public/api/demo-photos/*.jpg` copies of the 3 CC BY-SA demo photos, so mock mode shows them at the same paths.
- `src/App.jsx` shell, phone frame, header, footer with Reset demo. `src/Home.jsx`, `src/Meal.jsx`, `src/Week.jsx` the screens. `src/i18n.jsx` bilingual labels. `src/ui.jsx` router, `useApi`, shared bits. `src/image.js` 1024 px JPEG downscale.

## Honest labels
- Cached AI answers show "Saved demo answer" (they were hand-written). "Gemini" shows only when the API returns `ai_source: "gemini"`.
- The persona, the week and the mock mode are labelled on screen. Photo credits come from the API.
