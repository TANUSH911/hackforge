# Problem: TraceBackAI (FSD course project, compete mode)

## Problem
At BMS College of Engineering, lost items are posted in big department WhatsApp groups. Anyone can see the photo and say "that's mine", so false claims are common and there is no way to check who the real owner is. Many items are found by security guards, and students who don't know about any website go to the guards for help.

## The idea (from Tanush)
- Found items are **not** shown in full to students. To get an item, the owner describes it, and AI checks that description against the hidden details.
- Roles: **admin** (sees everything), **security guard** (holds and logs found items), **student** (reports lost items, logs found items, claims items).
- AI matching uses a free API key.

## Features agreed (2026-10-29)
All features from the review are in, **except the WhatsApp share button** (dropped by Tanush):
secret details + AI questions, item vault (pre-registration), claim-attempt limits + fraud flag, two-way lost↔found matching with alerts, teaser feed, QR stickers + anonymous finder messages, ID-card auto-routing, guard mode (photo autofill, Kannada/Hindi), handover code + custody log, campus loss heatmap, item expiry + reminders, `@bmsce.ac.in`-only sign-up.

## Constraints
- Solo build, beginner, as fast as possible.
- Must work in a demo/viva with no API key or Wi-Fi.
- Deadline, required course stack and evaluation rubric: **not given yet** (see plan.md → Open questions).
