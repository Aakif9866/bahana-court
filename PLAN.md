# Plan: Dec 25 to 29, 2026

**Goal:** tell it what you're putting off. It finds out why, then does the hard first part with you.
**Submit by 8 PM IST on Dec 29.** Do one day at a time.

## Dec 25: done
- [x] Version 1 live: https://bahana-court.vercel.app
- [x] Server asks one or two questions and states what it understood (live since Dec 26)

## Day 1, Dec 26: new design: done
- [x] Judge never calls a worry small or silly (one prompt line in `JUDGE`)
- [x] Split the page into `index.html`, `style.css`, `app.js`, `strings.js`, reusing the tested recording, audio, calendar and share code
- [x] Screens: say it → questions (spoken, can skip) → "Is this right?" → result → care page when needed
- [x] Result order: finished work, "Do this now", ruling, optional "Hear the argument", reminder
- [x] Send `correction` only when the user types one; show a warning when the reply has `unsure`
- [x] Look: background `#faf8f4`, text `#1c1b19`, one accent `#0f5e59`, Geist and Noto Sans
- [x] README updated, then deploy, live check, commit and push

**Done when:** a full case works on the live site in all four languages, on phone and desktop.

## Day 2, Dec 27: real work for more people
- [ ] Photo of a bill or letter, read by Document AI (`/api/exhibit`), with a privacy notice before upload
- [ ] Send in the other person's language (`/api/translate`), with a warning if a number or name changes
- [ ] Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi, marked "new"
- [ ] Speakers check Hindi, Telugu and Tamil, starting with the care page

**Done when:** a bill photo leads to a correct message in a second language.

## Day 3, Dec 28: rehearse, then harden
- [ ] Rehearse the call (`/api/rehearse`): the AI plays the other person, up to 6 turns, then two tips and a better opening line
- [ ] Every rehearsal turn goes through the safety check
- [ ] Time limits, slow network, no microphone, daily usage cap, security headers
- [ ] Quality report of about 40 real cases in the README, failures included
- [ ] Watch 3 people use it without help

**Done when:** rehearsal replies start within 4 seconds and no case ends in a dead screen.

## Day 4, Dec 29: polish and submit
- [ ] Fixes from testers only; no new features after 12 noon
- [ ] README screenshots and diagram, demo script, submission text
- [ ] 2 PM: record the 60 to 90 second demo
- [ ] By 8 PM: submit

**If time runs short, cut in this order:** the seven languages, the photo, the size of the report. Never cut the questions, redesign, rehearsal or safety.

## Known problems
- A draft can still add something the user didn't say. One Hindi message added an apology and a need for money, and the check missed it.
- Sarvam's per-minute limit: 20 cases in a minute gave one failure even with retries. Matters if many people use it at once.
- Our own limit is 40 requests a minute per address, about 3 full cases. People sharing one network could hit it.
- When a draft fails its checks and is rewritten, the result can take up to 10 seconds instead of about 1.
- The defender sometimes mixes up who owes whom.
- Not yet tested on a real phone, and no native speaker has checked the translations.
