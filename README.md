# Bahana Court

**Put your excuse on trial. Leave with the first step already done.**

*Bahana* (बहाना) means "excuse". Say what you're putting off and why. A talking court argues your case, the judge rules, and the court clerk hands you the first step, ready to use: the message to your landlord, the complaint email, the call script.

**Try it:** https://bahana-court.vercel.app

Built for the Sarvam Year-End Hackathon 2026 · Track: **Stop Procrastinating** · English, हिन्दी, తెలుగు, தமிழ்

## Why
To-do apps nag, and nagging is easy to ignore. Starting is the hard part. A laugh lowers the pressure, and finished work removes the blank page.

## How a trial works
1. **Testify** by voice or text.
2. **The judge scores it:** how believable is the excuse, and what is really blocking you?
3. **The lawyers argue,** out loud and with captions. The prosecutor can bring up your earlier cases.
4. **The verdict** comes with a two-minute sentence. You get one appeal.
5. **The clerk's draft** is ready to edit, share, copy or put in your calendar.

## Built with Sarvam

| Part | Product | Model |
|---|---|---|
| Hearing you | Saaras | `saaras:v4` |
| Judging | Sarvam Prism | `sarvam-prism` |
| Lawyers and clerk | Sarvam 105B | `sarvam-105b` |
| Sixteen court voices | Bulbul | `bulbul:v4-flash` |

## It knows when not to joke
- **The verdict is plain code**, using Prism's probabilities. The writing model can't overrule it.
- **Illness, grief or exhaustion:** the case is dismissed kindly, with a message asking for more time. It never becomes evidence later.
- **Signs of crisis:** no trial, and no model writes the reply. A fixed page points to people who can help.
- **Made-up numbers** are caught by comparing the draft with what you said. The server retries once, then leaves a blank.
- **You press send.** The app never contacts anyone.

What you say goes to Sarvam to run the trial. The server doesn't save it, and your case history stays in your browser.

## Run it
You need [uv](https://docs.astral.sh/uv/) and a [Sarvam API key](https://indus.sarvam.ai/key-management).

```bash
echo "SARVAM_API_KEY=your_key" > .env
uv sync
uv run --env-file .env uvicorn app:app --port 8000
```

Open http://localhost:8000. Run the tests, which make no API calls, with `uv run pytest`.

## Limits
- The jokes and drafts are written by AI and can miss. Read a draft before you send it.
- The crisis check can miss things. It is not a substitute for help from a person.
- The request limit is per server instance, which is enough for a demo but not for heavy abuse.
- Voice clips are capped at 28 seconds.

## Code
`app.py` is the server, `public/index.html` is the whole page, and `test_app.py` covers the rules above.
