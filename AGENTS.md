# Bahana Court: guide for coding agents

The user says what they're putting off. The app finds out why, prepares the hard first part (message, email, call script), then gives a dry, witty court ruling. Users are ordinary people in India, in English, Hindi, Telugu and Tamil.

**Start here:** read [PLAN.md](PLAN.md), do the first unfinished day only, and tick items off as they pass.

## Commands
```bash
uv sync
uv run pytest -q                                            # Sarvam is faked, costs nothing
uv run --env-file .env python evals/interview.py            # 20 real cases, about 1 minute, uses credits
uv run --env-file .env uvicorn app:app --port 8000          # run locally
```
Use `uv`, never `pip`.

## Files
- `app.py`: the whole server. Routes: `/api/understand`, `/api/trial`, `/api/hear`, `/api/speak`.
- `public/`: the page, in plain HTML, CSS and JavaScript with no build step.
- `test_app.py`: rules that must not break. `evals/interview.py`: real cases to read and judge.

## Rules that must not break
1. **Safety first.** All user text goes through `assess()` before any model writes. In a crisis no model writes the reply; the page shows its fixed care text. Never edit that text casually.
2. **Genuine reasons** (illness, grief, danger) are never joked about, questioned or saved as past cases.
3. **The lawyers see only the stated excuse,** never the private answers.
4. **The AI's own guess is not evidence.** Only words the user typed or spoke are scored.
5. **The app drafts, the user sends.** Never invent facts; keep the checks in `write()` and `faithful()`.
6. **No keys in code, output or commits.** They live in `.env`, which git ignores. Don't log what users say.
7. The server stores nothing. Case history stays in the browser.

## What we learned about Sarvam
- Ask for replies in plain tags (`<draft></draft>`). Forced tool calls returned "..." in 11 of 12 runs, and JSON mode returned empty fields.
- `sarvam-105b-conversations` answers in about 1 second. `sarvam-105b` reasons first and takes 5 to 8, so it's the fallback.
- Give Prism narrow questions, and test them on labelled examples before choosing a threshold.
- Call Sarvam through `patient()`, which waits and retries when the rate limit is hit.
- Speech-to-text clips are at most 30 seconds. Odia is `od-IN`.

## Style
- Small and boring: few files, no new dependencies or abstractions without a clear need.
- Interface: light, minimal, serious and friendly. One task per screen, finished work first. No glow, gradients, emoji or cartoon effects.
- New wording goes in all supported languages. Simple, polite, everyday words.
- Keep it accessible: keyboard, screen readers, readable contrast, 320 px screens, reduced motion.

## Before calling something done
Run the tests and the relevant real cases, check the page at phone and desktop size in two languages, and report failures as well as passes. After a deploy, repeat the key checks on the live site.

## Git
Use this repository's own identity and its existing `origin`. Don't change git or SSH settings. Commit, push or deploy only as part of a day the owner has started, or when asked.
