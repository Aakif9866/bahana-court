# Bahana Court

**Tell it what you're putting off. It finds out why, then does the hard first part with you.**

*Bahana* (बहाना) means "excuse". Say what you're avoiding. The app asks what's really in the way, then hands you the finished message, email or call script. A small AI court also rules on your excuse, for a smile.

**Try it:** https://bahana-court.vercel.app

Built for the Sarvam Year-End Hackathon 2026 · Track: **Stop Procrastinating** · English, हिन्दी, తెలుగు, தமிழ்

## Why
To-do apps nag, and nagging is easy to ignore. Starting is the hard part, and the first reason we give is often not the real one. A good question finds the real one, and finished work removes the blank page.

## How it works
1. **Say it** by voice or text.
2. **It asks one or two short questions,** aloud, about what's really stopping you. You can skip them.
3. **It tells you what it understood.** You confirm or correct it.
4. **You get the finished work first,** with boxes for missing details, ready to share, copy or email. Then one two-minute action.
5. **The ruling:** how convincing your excuse was. You can hear the lawyers argue it, and disagree once.

## Built with Sarvam

| Part | Product | Model |
|---|---|---|
| Hearing you | Saaras | `saaras:v4` |
| Judging and checking | Sarvam Prism | `sarvam-prism` |
| Questions, drafts and arguments | Sarvam 105B | `sarvam-105b-conversations`, with `sarvam-105b` as backup |
| Sixteen voices | Bulbul | `bulbul:v4-flash` |

## It knows when not to joke
- **The verdict is plain code**, using Prism's probabilities. The writing model can't overrule it.
- **Illness, grief or exhaustion:** no questions and no jokes. You get a kind reply, with a message asking for more time. It never becomes evidence later.
- **Signs of crisis:** everything stops, and no model writes the reply. A fixed page points to people who can help.
- **Made-up numbers** are caught by comparing the draft with what you said. The server retries, then leaves a blank.
- **Swapped roles and added claims** are checked by Prism. A draft that swaps who owes whom is rejected, and one that may add something you didn't say carries a warning.
- **The lawyers never see your answers,** only the excuse you gave, so they can't joke about your worries.
- **You press send.** The app never contacts anyone.

What you say goes to Sarvam to prepare your answer. The server doesn't save it, and your case history stays in your browser.

## Run it
You need [uv](https://docs.astral.sh/uv/) and a [Sarvam API key](https://indus.sarvam.ai/key-management).

```bash
echo "SARVAM_API_KEY=your_key" > .env
uv sync
uv run --env-file .env uvicorn app:app --port 8000
```

Open http://localhost:8000. Run the tests, which make no API calls, with `uv run pytest`. To read 20 real cases (this uses credits), run `uv run --env-file .env python evals/interview.py`.

## Limits
- The jokes and drafts are written by AI and can miss. Read a draft before you send it.
- No native speaker has checked the Hindi, Telugu and Tamil wording yet.
- The crisis check can miss things. It is not a substitute for help from a person.
- The request limit is per server instance, which is enough for a demo but not for heavy abuse.
- Voice clips are capped at 28 seconds.

## Code
`app.py` is the server, `public/` is the page (plain HTML, CSS and JavaScript), `test_app.py` covers the rules above, and `evals/` holds the real cases.
