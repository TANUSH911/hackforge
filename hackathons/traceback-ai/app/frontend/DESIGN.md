# TraceBackAI design
1. Direction: "Trust & Authority" (ui-ux-pro-max) + Mercury-style calm product UI. Light, white cards on a cool canvas, one blue action colour.
2. Colours: primary #0369A1 (security blue), primary-soft #E0F2FE, night #0B1726 (hero), canvas #F5F8FB, ink #0F172A, ink2 #334155, slate #64748B, line #E2E8F0.
3. Status colours: ok #15803D / #DCFCE7, warn #B45309 / #FEF3C7, bad #B91C1C / #FEE2E2. Score: >=75 green, 40-74 amber, <40 red.
4. Fonts: IBM Plex Sans (400/500/600/700) for everything; Noto Sans Kannada / Devanagari as fallbacks for guard-screen translations.
5. Type: body 16px min, labels 14px/600, page titles 26-30px/700, big numbers 44-64px/700 tabular.
6. Spacing: 4px grid; cards p-5, sections gap-6, page padding 16px mobile / 24px desktop, max width 1080px.
7. Radius: cards 16px, inputs and buttons 12px, chips full. Soft 1px line + low shadow, no heavy gradients.
8. Touch: buttons min 48px; guard screens use 56-64px buttons and 2-column big tiles on phones.
9. Icons: inline SVG line icons (Lucide-style, 1.8 stroke) from src/components/icons.jsx; no emoji.
10. Motion: 150-250ms transitions, score ring count-up, pop-in on success; respects prefers-reduced-motion.
