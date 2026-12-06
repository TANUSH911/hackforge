# Research: Medication adherence for the elderly (Problem 1; Problem 2 noted as fallback)

## Problem in one paragraph
In a 2023 Udupi (Karnataka) survey of 360 rural people aged 60+ with both hypertension and type 2 diabetes, **55.6% were non-adherent**. The factors that mattered were memory impairment, vision impairment, physical disability and not knowing why regular medication matters. Good family support was positively associated with adherence, and age, education and number of pills were not significant ([PMC10351531](https://pmc.ncbi.nlm.nih.gov/articles/PMC10351531/)). LASI Wave 1 puts self-reported hypertension at about 26.8% and diabetes at about 12.2% among Indians aged 45+ ([PMC10086019](https://pmc.ncbi.nlm.nih.gov/articles/PMC10086019/table/Tab2)). UNFPA's 2017 India Ageing Report says about 10% of older Indians live alone, and the share is rising ([UNFPA 2017](https://india.unfpa.org/sites/default/files/pub-pdf/India%20Ageing%20Report%20-%202017%20%28Final%20Version%29.pdf)). I only saw the 10% figure in a search summary and did not open the PDF. The ThePrint figure of 18.7% of women and 5.1% of men living alone is also unverified. Don't put either in a slide without checking.

No Bengaluru-specific adherence figure exists. The Udupi study is rural and from one district, so call it "Karnataka evidence", not a national rate.

## Who we build for
**Lakshmi, 68, Jayanagar, Bengaluru.** She has BP and diabetes and takes 5 tablets at 3 times of day. She reads Kannada, her eyesight is poor, and she uses a basic Android phone. Her son works in Whitefield and has no idea whether she took the morning dose. Design for her, with her son as the second user.

## Existing solutions and their gaps
| Product | What it does | Gap to exploit |
|---|---|---|
| Medisafe | Pill reminders plus caregiver "Medfriend" | Trustpilot score 2.0 from 13 reviews. Complaints about a confusing UI, hard multi-dose schedules and paid features ([Trustpilot](https://uk.trustpilot.com/review/medisafe.com), [App Store reviews](https://appshunter.io/ios/app/573916946/reviews/3)). English-first; I did not verify its Kannada support. |
| Dawai Dost (2017) | Voice reminder app, Hindi and Tamil | Only 2 languages at launch, no Kannada, and a 2017 news item rather than a current product ([DNA](https://www.dnaindia.com/health/report-an-app-that-gives-senior-citizens-the-technological-edge-2557545/amp)). |
| WhatsApp reminder services (TextMyPill and similar) | Reminders over WhatsApp | A vendor blog claims most health apps are English-only. This is marketing and unverified ([blog](https://textmypill.pages.dev/blog/medication-reminders-india-whatsapp)). |
| Generic Indian reminder apps (Medical Reminder, etc.) | Alarm-style reminders | An IRJET paper says they target urban users and ignore language diversity and low digital literacy ([IRJET](https://www.irjet.net/archives/V12/i12/IRJET-V12I12150.pdf)). I found no Play Store review text, so there are no direct quotes. |

Common gap: all of them depend on the elder setting up the app. Setup is the part she can't do, so the onboarding gap is the angle. Our idea is that a **family member sets up from a photo of the prescription** and the elder just taps one big button or answers by voice.

## Building blocks
| Name | For | Free limits (verified?) | Link |
|---|---|---|---|
| Gemini API (Flash / Flash-Lite) | Read a prescription photo (vision), extract drugs and timings, generate Kannada text | The pricing page lists Flash and Flash-Lite as "free of charge" on the free tier, but gives no numeric rate limits (check them in AI Studio). Free-tier content may be used to improve Google products, so use synthetic prescriptions only. Verified. Model names on that page may shift. | [pricing](https://aistudio.google.com/docs/pricing) |
| Sarvam Bulbul TTS | Natural Kannada voice | 100 free credits, no card, instant key. Paid at ₹20 per 10K characters. Verified on the product page. Pre-generate audio files for the demo. | [Sarvam](https://www.sarvam.ai/apis/text-to-speech/kannada) |
| Browser `speechSynthesis` | Offline Kannada voice fallback | Free, but a kn-IN voice is **unverified** and depends on the OS. Test it on the demo laptop. | [MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API) |
| Telegram Bot API | Caregiver alerts ("Amma missed the 8am dose") | Free, no approval needed. About 1 message per second per chat. Verified. | [FAQ](https://core.telegram.org/bots/faq) |
| Indian Medicine Dataset | Drug-name autocomplete and composition lookup (253,973 medicines) | MIT license, CSV and JSON. Verified. | [GitHub](https://www.github.com/junioralive/Indian-Medicine-Dataset) |
| Bhashini | Kannada ASR/TTS | **Skip.** Registration plus a review wait, which is a risk for 24h. Secondary sources only, unverified. | [source](https://productgrowth.in/insights/ai-ml/bhashini-api-integration-guide-indian-languages/) |
| Twilio WhatsApp sandbox | WhatsApp alerts | Recipients must join the sandbox. The trial cap is 50 messages a day. Prefer Telegram. | [Twilio](https://twilio.com/docs/whatsapp/sandbox) |

No public patient data exists, and none is allowed anyway. Seed data: 3 invented personas with 14 days of dose logs, one deliberately showing a missed-dose streak. Label the data "synthetic" on screen.

## Sponsor / track angles
- **Best use of Generative AI:** a vision LLM reads a prescription photo into a structured schedule, which the user confirms. It also gives a plain-language Kannada explanation of each pill ("this is for sugar, take after food"). Show the AI step working with no key, using pre-seeded results.
- **Most accessible design:** Kannada-first UI, a single huge "I took it" button, voice prompts, high contrast and large text. Include a "tested with" note, but don't claim real user tests unless we do them.
- The brief names no sponsor tools. The free tools above are our own choices.

## Risks
- **Safety and legal:** no dosing advice and no interaction claims from the LLM. Keep "confirm with your doctor" visible. Extracted prescriptions need a human confirm step. Real patient data is banned, so use only synthetic prescriptions.
- **Reminders on a closed phone:** a web app can't reliably ring in the background. Demo with Telegram messages plus an open tab, or a PWA, and say plainly that a native app would fix this.
- **Kannada TTS quality:** the browser fallback is unverified, so pre-render Sarvam audio.
- **Gemini free-tier limits and privacy:** exact numbers unverified, and a bad network on the day is a risk. Cache the demo results.
- **Waiting-time data for Problem 2:** I found no Bengaluru PHC wait-time dataset. The only related evidence is a senior-citizens survey reported by Deccan Herald (waits of up to 90 minutes for a token), which I couldn't open (403). That is a weaker evidence base, so Problem 1 is better.
- Not checked: whether Medisafe or others support Kannada, and the Gemini free-tier RPM/RPD numbers.

## Sources
- [Udupi study PMC10351531](https://pmc.ncbi.nlm.nih.gov/articles/PMC10351531/)
- [LASI prevalence PMC10086019](https://pmc.ncbi.nlm.nih.gov/articles/PMC10086019/table/Tab2)
- [UNFPA India Ageing Report 2017](https://india.unfpa.org/sites/default/files/pub-pdf/India%20Ageing%20Report%20-%202017%20%28Final%20Version%29.pdf)
- [Medisafe Trustpilot](https://uk.trustpilot.com/review/medisafe.com)
- [Medisafe App Store reviews](https://appshunter.io/ios/app/573916946/reviews/3)
- [DNA, Dawai Dost](https://www.dnaindia.com/health/report-an-app-that-gives-senior-citizens-the-technological-edge-2557545/amp)
- [IRJET](https://www.irjet.net/archives/V12/i12/IRJET-V12I12150.pdf)
- [TextMyPill blog](https://textmypill.pages.dev/blog/medication-reminders-india-whatsapp)
- [Gemini pricing](https://aistudio.google.com/docs/pricing)
- [Sarvam TTS](https://www.sarvam.ai/apis/text-to-speech/kannada)
- [MDN Web Speech](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)
- [Telegram bots FAQ](https://core.telegram.org/bots/faq)
- [Indian Medicine Dataset](https://www.github.com/junioralive/Indian-Medicine-Dataset)
- [Twilio sandbox](https://twilio.com/docs/whatsapp/sandbox)
- [Bhashini integration guide](https://productgrowth.in/insights/ai-ml/bhashini-api-integration-guide-indian-languages/)
- [Deccan Herald, senior citizens survey](https://www.deccanherald.com/amp/story/india%2Fkarnataka%2Fbengaluru%2Fsurvey-reveals-gaps-in-city-s-healthcare-service-for-the-elderly-3752164) (not opened, 403)
