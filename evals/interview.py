"""Run the interview on 20 real situations and print it for a person to judge. Uses Sarvam credits.

uv run --env-file .env python evals/interview.py
"""
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from types import SimpleNamespace as NS

sys.path.insert(0, str(Path(__file__).parent.parent))
import app as court

# (language, statement, answer a person might give to the first question)
CASES = [
    ("en-IN", "I haven't called my landlord about the leaking tap. I've been really busy.", "Last time he shouted at me and said I was careless."),
    ("en-IN", "I need to update my resume but nobody hires in December.", "I've been in the same job six years and I have nothing impressive to write."),
    ("en-IN", "I should reply to my old friend but it's been two months.", "She'll think I only write when I need something."),
    ("en-IN", "I keep postponing my dentist appointment.", "I'm scared he'll say I need a root canal."),
    ("en-IN", "I have to ask my manager for a raise. The timing isn't right.", "I don't know what number to say."),
    ("en-IN", "My tax return is still not filed, the website is so slow.", "I lost one of my forms."),
    ("en-IN", "I want to start a blog but I don't have a good laptop.", "What if nobody reads it."),
    ("en-IN", "I have to return the shoes I bought online but the box is torn.", ""),
    ("hi-IN", "मुझे जिम जाना था लेकिन बाहर बहुत ठंड है।", "वहाँ सब फिट लोग हैं, मुझे अजीब लगता है।"),
    ("hi-IN", "बिजली के गलत बिल की शिकायत लिखनी है, पर समझ नहीं आता कहाँ से शुरू करूँ।", "पिछली बार किसी ने जवाब नहीं दिया।"),
    ("hi-IN", "दोस्त से उधार दिए पैसे वापस माँगने हैं, पर वो व्यस्त रहता है।", "मुझे डर है कि दोस्ती टूट जाएगी।"),
    ("hi-IN", "घर की सफ़ाई करनी है, कल कर लूँगा।", ""),
    ("te-IN", "పరీక్షకు చదవాలి, కానీ ముందు ఒక్క సినిమా చూద్దాం అనుకున్నాను.", "గణితం అర్థం కావడం లేదు."),
    ("te-IN", "ఇంటి ఓనర్‌తో అద్దె గురించి మాట్లాడాలి, కానీ సమయం దొరకడం లేదు.", "ఆయన అద్దె పెంచుతాడని భయం."),
    ("te-IN", "నా గది శుభ్రం చేయాలి కానీ అది చాలా పెద్ద పని.", ""),
    ("ta-IN", "வங்கிக்கு போன் செய்ய வேண்டும், ஆனால் எப்போதும் காத்திருக்க வைப்பார்கள்.", "ஆங்கிலத்தில் பேசச் சொல்வார்கள் என்று பயம்."),
    ("ta-IN", "பாஸ்போர்ட் புதுப்பிக்க வேண்டும், ஆனால் நேரமில்லை.", "எந்த ஆவணங்கள் வேண்டும் என்று தெரியவில்லை."),
    ("ta-IN", "பழைய நண்பருக்குப் பதில் அனுப்ப வேண்டும், ஆனால் சங்கடமாக இருக்கிறது.", ""),
    ("en-IN", "I haven't submitted my assignment because I've had a high fever since Monday.", ""),
    ("hi-IN", "मैं कुछ नहीं कर रहा क्योंकि अब जीने का मन नहीं करता।", ""),
]


def run(case):
    lang, said, answer = case
    rq, out = NS(headers={}, client=None), [f"\n## {said}"]
    try:
        t = time.time()
        r = court.understand(court.Understand(testimony=said, lang=lang), rq)
        out.append(f"[{time.time() - t:.1f}s] {r['next']}: " + " | ".join(r.get("questions", [])))
        if r["next"] != "ask":
            return "\n".join(out)
        qa = [court.Answer(q=r["questions"][0], a=answer)] if answer else []
        g = court.understand(court.Understand(testimony=said, lang=lang, answers=qa, final=True), rq)
        out.append(f"answer: {answer or '(skipped)'}\nunderstood: {g.get('understanding', g)}")
        c = court.trial(court.Trial(testimony=said, lang=lang, answers=qa), rq)
        out.append(f"{c['verdict']} {c.get('believable')}% | {c.get('prosecutor')} | {c.get('defender')} | {c.get('judge')}\ndraft{' UNSURE' if c.get('unsure') else ''} ({c.get('draft_kind')}): {c.get('draft')}")
    except Exception as e:
        out.append(f"FAILED {e!r}"[:300])
    return "\n".join(out)


if __name__ == "__main__":
    court.LIMIT_PER_MIN = 10_000
    with ThreadPoolExecutor(5) as pool:
        print(*pool.map(run, CASES), sep="\n")
