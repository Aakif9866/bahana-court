"use strict";
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const btn = (text, cls, fn) => { const b = el("button", cls, text); b.type = "button"; b.onclick = fn; return b; };
const put = (text, v) => text.replace(/\{(\w)\}/g, (_, k) => v[k]);
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

let lang = store.get("lang", "") || ["hi", "te", "ta"].map(l => navigator.language.startsWith(l) && l + "-IN").find(Boolean) || "en-IN";
if (!T[lang]) lang = "en-IN";
let t = T[lang], muted = store.get("muted", false), screen = "home", run = 0, playing = 0, tick = 0, rec = null, hearing = false;
let S = {}; // the current case: testimony, questions, answers, correction

// --- screens
function show(id) {
  if (rec) { rec.discard = true; rec.stop(); }
  hush(); clearInterval(tick); screen = id;
  document.querySelectorAll("main > section").forEach(s => s.hidden = s.id !== id);
  $("error").hidden = true; $("lang").hidden = id !== "home";
  scrollTo(0, 0); $(id).querySelector("h1").focus({ preventScroll: true });
}
function fail(code) { $("error").textContent = t.e[code] || t.e.upstream; $("error").hidden = false; $("error").scrollIntoView({ block: "nearest" }); }
function home() { run++; show("home"); record(); }
addEventListener("popstate", () => { if (screen !== "home") home(); });
$("brand").onclick = () => { if (screen !== "home") history.back(); };

function paint() {
  t = T[lang]; document.documentElement.lang = lang.slice(0, 2);
  document.querySelectorAll("[data-t]").forEach(n => n.textContent = t[n.dataset.t]);
  document.querySelectorAll(".mic span").forEach(n => n.textContent = t.mic);
  $("say").placeholder = t.hint; $("lang").setAttribute("aria-label", t.language);
  $("examples").replaceChildren(...t.ex.map(x => { const li = el("li"); li.append(btn(x, "", () => { $("say").value = x; $("say").focus(); })); return li; }));
  sound(); record();
}
function sound() { $("sound").textContent = muted ? t.soundOff : t.soundOn; }
$("sound").onclick = () => { muted = !muted; store.set("muted", muted); if (muted) hush(); sound(); };
$("lang").append(...Object.entries(T).map(([code, v]) => { const o = el("option", "", v.name); o.value = code; o.lang = code.slice(0, 2); return o; }));
$("lang").value = lang;
$("lang").onchange = e => { lang = e.target.value; store.set("lang", lang); paint(); };

function record() {
  const c = store.get("cases", []);
  $("record").hidden = !c.length; $("tally").textContent = put(t.tally, { n: c.length, d: c.filter(x => x.done).length });
  $("cases").replaceChildren(...c.slice(0, 5).map(x => { const li = el("li"); li.append(el("span", "", x.task), el("span", "small", x.done ? t.done : t[x.verdict])); return li; }));
}
$("clear").onclick = () => { store.set("cases", []); record(); $("say").focus(); };

// --- server
async function api(path, body) {
  let r;
  try { r = await fetch(path, body instanceof FormData ? { method: "POST", body } : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); } catch { throw "net"; }
  if (!r.ok) { const d = await r.json().catch(() => ({})); throw typeof d.detail === "string" ? d.detail : "upstream"; }
  return r;
}
// Show the waiting screen, then hand back the reply. On an error, return to the same screen with everything still typed in.
async function ask(path, body, text) {
  const id = ++run, from = S.from = screen === "wait" ? S.from : screen; unlock(); $("wait").querySelector("h1").textContent = text; show("wait");
  try { const r = await (await api(path, { testimony: S.testimony, lang, answers: S.answers.filter(Boolean), ...body })).json(); return id === run ? r : null; }
  catch (x) { if (id === run) { show(from); fail(x); } return null; }
}

// --- voice out
const player = new Audio();
// A short silent clip played on a tap lets phones play voices later.
const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
function unlock() { player.src = SILENCE; player.play().catch(() => {}); }
function hush() { playing++; player.pause(); }
async function perform(lines) {
  if (muted) return;
  hush(); const id = playing;
  const clips = lines.map(([role, text]) => api("/api/speak", { text: text.slice(0, 600), role, lang }).then(r => r.blob()).catch(() => null));
  for (const [i, [, , node]] of lines.entries()) {
    const clip = await clips[i]; if (id !== playing) return; if (!clip) continue;
    node?.classList.add("talk"); const url = URL.createObjectURL(clip); player.src = url;
    await new Promise(done => { player.onended = player.onerror = player.onpause = done; player.play().catch(done); });
    URL.revokeObjectURL(url); node?.classList.remove("talk"); if (id !== playing) return;
  }
}

// --- voice in: tap to start, tap to stop
document.addEventListener("click", async e => {
  const b = e.target.closest(".mic"); if (!b) return;
  if (rec) { rec.stop(); return; }
  $("error").hidden = true; hush(); let stream; b.disabled = true;
  try { if (!window.MediaRecorder) throw 0; stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { fail("mic"); return; } finally { b.disabled = false; }
  if (!b.offsetParent) { stream.getTracks().forEach(x => x.stop()); return; } // the screen changed while permission was open
  const type = ["audio/webm;codecs=opus", "audio/mp4"].find(x => MediaRecorder.isTypeSupported(x)), parts = [], label = b.querySelector("span"), box = $(b.dataset.for);
  const me = rec = new MediaRecorder(stream, type ? { mimeType: type } : {}); me.ondataavailable = x => parts.push(x.data);
  const cap = setTimeout(() => me.state !== "inactive" && me.stop(), 28000); // Sarvam accepts up to 30 seconds
  me.onstop = async () => {
    rec = null; clearTimeout(cap); stream.getTracks().forEach(x => x.stop()); b.classList.remove("on"); label.textContent = t.mic;
    if (me.discard) return;
    b.disabled = hearing = true; label.textContent = t.hearing;
    try {
      const f = new FormData(); f.append("file", new Blob(parts, { type: me.mimeType }), "speech"); f.append("lang", lang);
      const { text } = await (await api("/api/hear", f)).json(); if (!box.offsetParent) return;
      if (text) box.value = (box.value + " " + text).trim().slice(0, box.maxLength); else fail("quiet");
      box.focus();
    } catch (x) { if (box.offsetParent) fail(x); } finally { b.disabled = hearing = false; label.textContent = t.mic; }
  };
  me.start(); b.classList.add("on"); label.textContent = t.stop;
});
// Continue pressed while still speaking: finish listening first, so no words are lost.
const onSubmit = (form, box, fn) => form.onsubmit = e => { e.preventDefault(); if (rec) return rec.stop(); const v = box.value.trim(); if (!hearing && v) fn(v); };

// --- the case
onSubmit($("say-form"), $("say"), async v => {
  if (v.length < 3) return;
  S = { testimony: v, answers: [], correction: "" };
  const r = await ask("/api/understand", {}, t.w1); if (!r) return;
  history.pushState({}, "");
  if (r.next === "adjourned") return care();
  if (r.next === "dismissed") return trial();
  S.questions = r.questions; S.i = 0; question();
});
function question() {
  const q = S.questions[S.i];
  $("step").textContent = put(t.step, { i: S.i + 1, n: S.questions.length }); $("question").textContent = q; $("answer").value = "";
  show("ask"); perform([["clerk", q]]);
}
async function next(answer) {
  S.answers[S.i] = answer && { q: S.questions[S.i], a: answer };
  if (S.i + 1 < S.questions.length) { S.i++; unlock(); return question(); }
  if (!S.answers.some(Boolean)) return trial();
  const r = await ask("/api/understand", { final: true }, t.w2);
  if (!r) return;
  if (r.next === "adjourned") return care();
  if (r.next === "dismissed") return trial();
  $("understood").textContent = r.understanding; $("fix").value = ""; $("fix-form").hidden = true; $("agree").hidden = false; show("confirm");
}
onSubmit($("ask-form"), $("answer"), next);
$("skip").onclick = () => next("");
$("yes").onclick = () => trial();
$("no").onclick = () => { $("agree").hidden = true; $("fix-form").hidden = false; $("fix").focus(); };
onSubmit($("fix-form"), $("fix"), v => { S.correction = v; trial(); });

async function trial(appeal = "") {
  const cases = store.get("cases", []), rest = appeal ? cases.slice(1) : cases;
  const r = await ask("/api/trial", { correction: S.correction, past: rest.slice(0, 5).map(c => `${c.task}: "${c.said}"`.slice(0, 200)), appeal }, t.w3);
  if (!r) return;
  // Illness, grief and crisis are never saved, so they can't become evidence for later jokes.
  const real = r.verdict === "adjourned" || r.verdict === "dismissed";
  store.set("cases", real ? rest : [{ task: r.task, said: S.testimony.slice(0, 120), verdict: r.verdict, done: false }, ...rest].slice(0, 30));
  $("say").value = "";
  if (r.verdict === "adjourned") return care();
  result(r, !!appeal); show("result");
}
function care() {
  const call = el("a", "button main", t.care[3]), out = el("a", "button", t.care[4]), row = el("div", "row"), h = el("h1", "", t.care[0]);
  h.tabIndex = -1; call.href = "tel:14416"; out.href = "https://findahelpline.com"; out.target = "_blank"; out.rel = "noopener"; row.append(call, out);
  $("care").replaceChildren(h, el("p", "", t.care[1]), el("p", "", t.care[2]), row); $("say").value = ""; show("care");
}

// --- the result: finished work first
function result(r, appealed) {
  const c = $("result"), kind = r.verdict === "dismissed", h = el("h1", "", kind ? t.dismissed : t.ready[r.draft_kind]); h.tabIndex = -1;
  const draft = work(r), end = el("div", "row end"), again = btn(t.again, "link", () => history.back());
  if (kind) { end.append(again); return c.replaceChildren(h, el("p", "quote", r.judge), el("p", "", r.sentence), el("h2", "", t.kind), ...draft.nodes, end); }

  const row = el("div", "row"), time = el("span", "time", "2:00"); time.setAttribute("role", "timer"); time.hidden = true;
  row.append(btn(t.start, "", e => {
    e.target.disabled = true; time.hidden = false; const stop = Date.now() + 120000; clearInterval(tick);
    tick = setInterval(() => { const s = Math.max(0, Math.ceil((stop - Date.now()) / 1000)); time.textContent = `${s / 60 | 0}:${String(s % 60).padStart(2, "0")}`; if (!s) { clearInterval(tick); e.target.disabled = false; } }, 250);
  }), btn(t.did, "", () => {
    const all = store.get("cases", []); if (all[0]) all[0].done = true; store.set("cases", all); clearInterval(tick);
    const ok = el("strong", "", t.closed); ok.tabIndex = -1; row.replaceChildren(ok); ok.focus();
  }), time);

  const split = el("div", "split"), score = el("div", "score"), bar = el("i"); bar.style.width = r.believable + "%"; score.append(bar); score.setAttribute("aria-hidden", true);
  split.append(el("span", "", t[r.verdict]), el("span", "", put(t.believe, { n: r.believable })));
  const talk = el("dl", "argument"), lines = ["prosecutor", "defender", "judge"].map(role => { const d = el("div"); d.append(el("dt", "", t[role]), el("dd", "", r[role])); if (role !== "judge") talk.append(d); return [role, r[role], d]; });
  talk.hidden = true;
  const hear = btn(t.hear, "", async () => {
    if (hear.textContent === t.hush) return hush();
    talk.hidden = false; if (muted) { hear.hidden = true; return; }
    hear.textContent = t.hush; unlock(); await perform(lines); hear.textContent = t.hear;
  });
  const acts = el("div", "row"); acts.append(hear, btn(t.card, "link", () => poster(r)));
  const form = objection();
  if (!appealed) acts.append(btn(t.object, "link", e => { form.hidden = false; e.target.remove(); $("appeal").focus(); }));
  end.append(again);
  c.replaceChildren(h, ...draft.nodes, el("h2", "", t.now), el("p", "now", r.sentence), row,
    el("h2", "", t.ruling), split, score, el("p", "", r.judge), talk, acts, form, later(r, draft.text), end);
}
function objection() {
  const form = $("fix-form").cloneNode(true), box = form.querySelector("textarea"), label = form.querySelector("label"), mic = form.querySelector(".mic");
  form.id = "appeal-form"; form.hidden = true; box.id = label.htmlFor = mic.dataset.for = "appeal"; box.value = ""; box.maxLength = 500; label.textContent = t.appealAsk;
  form.querySelector(".main").textContent = t.appealGo; onSubmit(form, box, trial); return form;
}
function work(r) {
  const box = el("div", "field draft"), ta = el("textarea"), row = el("div", "row"), nodes = [el("p", "small", t.check)];
  const fit = () => { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + "px"; };
  ta.value = r.draft; ta.setAttribute("aria-label", t.ready[r.draft_kind]); box.append(ta); new ResizeObserver(fit).observe(box);
  if (r.unsure) nodes.push(el("p", "warn", t.unsure));
  nodes.push(box);
  // One small input per [missing detail]. They go away once the user edits the text by hand.
  const marks = [...r.draft.matchAll(/\[([^\[\]\n]{1,40})\]/g)], names = [...new Set(marks.map(m => m[1]).filter(x => x !== "__"))], values = {};
  if (["message", "email", "call_script"].includes(r.draft_kind) && names.length && names.length < 7) {
    const f = el("fieldset", "fills"); f.append(el("legend", "", t.blanks));
    names.forEach(name => { const l = el("label", "", name), i = el("input"); i.autocomplete = "off"; i.maxLength = 120; i.oninput = () => { values[name] = i.value.trim(); ta.value = r.draft.replace(/\[([^\[\]\n]{1,40})\]/g, (all, k) => values[k] || all); fit(); }; l.append(i); f.append(l); });
    ta.oninput = () => { f.remove(); fit(); }; nodes.push(f);
  } else ta.oninput = fit;
  row.append(btn(t.share, "main", () => { if (navigator.share) navigator.share({ text: ta.value }).catch(() => {}); else open("https://wa.me/?text=" + encodeURIComponent(ta.value), "_blank", "noopener"); }),
    btn(t.copy, "", async e => { try { await navigator.clipboard.writeText(ta.value); } catch { ta.select(); document.execCommand("copy"); } e.target.textContent = t.copied; setTimeout(() => e.target.textContent = t.copy, 1500); }));
  if (r.draft_kind === "email") row.append(btn(t.email, "", () => {
    const m = ta.value.match(/^[^\n:：]{2,20}[:：]\s*(.+)\n+([\s\S]*)$/);
    location.href = "mailto:?subject=" + encodeURIComponent(m ? m[1] : r.task) + "&body=" + encodeURIComponent(m ? m[2] : ta.value);
  }));
  nodes.push(row); return { nodes, text: () => ta.value };
}
function later(r, text) {
  const d = el("details"), row = el("div", "row"), l = el("label", "when", t.remind), when = el("input"), at = new Date(Date.now() + 36e5);
  at.setMinutes(0, 0, 0); when.type = "datetime-local"; when.value = new Date(at - at.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); l.append(when);
  row.append(l, btn(t.cal, "", () => { const x = new Date(when.value); if (!isNaN(x)) save(new Blob([ics(r.task, r.sentence + "\n\n" + text(), x)], { type: "text/calendar" }), "bahana-court.ics"); }));
  d.append(el("summary", "", t.later), row); return d;
}
function ics(title, body, at) {
  const z = d => d.toISOString().replace(/[-:]|\.\d+/g, ""), x = s => s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
  // Lines are folded at 20 characters: always under the format's 75-byte limit, even in Indian scripts.
  const fold = l => [...l].reduce((a, c) => { if (a.at(-1).length >= 20) a.push(""); a[a.length - 1] += c; return a; }, [""]).join("\r\n ");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Bahana Court//EN", "BEGIN:VEVENT", "UID:" + Date.now() + "@bahana-court", "DTSTAMP:" + z(new Date), "DTSTART:" + z(at), "DTEND:" + z(new Date(+at + 6e5)), "SUMMARY:" + x(title), "DESCRIPTION:" + x(body), "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + x(title), "TRIGGER:PT0M", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].map(fold).join("\r\n");
}
function save(blob, name) { const a = el("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
function poster(r) {
  const k = document.createElement("canvas"), g = k.getContext("2d"); k.width = k.height = 1080; g.fillStyle = "#faf8f4"; g.fillRect(0, 0, 1080, 1080);
  const text = (s, y, size, color, weight = 400, max = 6) => {
    g.font = `${weight} ${size}px ${getComputedStyle(document.body).fontFamily}`; g.fillStyle = color; const rows = [""];
    for (const w of s.split(/\s+/)) { const n = (rows.at(-1) + " " + w).trim(); if (g.measureText(n).width > 900 && rows.at(-1)) rows.push(w); else rows[rows.length - 1] = n; }
    if (rows.length > max) { rows.length = max; rows[max - 1] += "…"; }
    rows.forEach((x, i) => g.fillText(x, 90, y + i * size * 1.45)); return y + rows.length * size * 1.45;
  };
  let y = text("Bahana Court", 130, 36, "#1c1b19", 600); y = text(r.task, y + 70, 40, "#5f5c56", 400, 2); y = text(t[r.verdict], y + 40, 84, "#0f5e59", 600, 2); y = text(put(t.believe, { n: r.believable }), y - 20, 36, "#5f5c56");
  y = text(t.prosecutor, y + 60, 32, "#5f5c56"); text(r.prosecutor, y + 14, 42, "#1c1b19", 400, 6); text(location.host, 1010, 32, "#5f5c56");
  k.toBlob(b => { const f = new File([b], "bahana-court.png", { type: "image/png" }); if (navigator.canShare?.({ files: [f] })) navigator.share({ files: [f] }).catch(() => {}); else save(b, f.name); });
}
paint();
