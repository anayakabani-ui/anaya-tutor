// French vocab trainer: the screen. (2026-12-04) The thinking is in french-logic.js.
//
// The session follows how Salman's teacher did it:
//   1 Say it        read every French word out loud (tap to hear it)
//   2 FR to EN      see the French, say the English, flip, mark yourself
//   3 EN to FR      see the English, say the French, flip (accents lit up)
//   4 Write it      5 seconds to type the French. Wrong ones get wiped and
//                   come back until they're right. Only this step moves a word.
// Every word has a "how will I remember it?" hook, shown when she misses it.
//
// mountFrench(box, store) draws into the French tab. store has load() and
// save(state); app.js gives it the cloud (users/<uid>/french/state).

import {
  VOCAB, LAST_UNIT, ACCENT_KEYS, wordById, unitByNumber, isoDay, cleanState, currentUnit, setThisWeeksUnit,
  sessionWords, speakingWords, minutesFor, checkAnswer, accentSpans, cycleAccent, grade, finishSession,
  setHook, doneToday, sessionDue, sessionTime, addDays, streak, knownCount, unitStatus, unlockedUnits, allIds, KNOWN_BOX,
} from "./french-logic.js";

let fr = null;   // { box, store, state, run, view }

function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text != null) node.textContent = text;
  return node;
}
function button(text, cls, onClick, title) {
  const b = el("button", cls || "", text);
  b.type = "button";
  if (title) b.title = title;
  b.addEventListener("click", onClick);
  return b;
}

// ---------------------------------------------------------------- voice
let voice = null;
function pickVoice() {
  if (!("speechSynthesis" in window)) return;
  const all = speechSynthesis.getVoices();
  voice = all.find((v) => /^fr(-|_)FR/i.test(v.lang)) || all.find((v) => /^fr/i.test(v.lang)) || null;
}
if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.addEventListener?.("voiceschanged", pickVoice); }
function say(text) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(String(text).replace(/\s*\/\s*/g, ", "));
  u.lang = "fr-FR";
  if (voice) u.voice = voice;
  u.rate = 0.9;
  speechSynthesis.speak(u);
}
function hearButton(text) {
  const b = button("Hear it", "soft fr-hear", () => say(text), "Say it in French");
  if (!("speechSynthesis" in window)) b.hidden = true;
  return b;
}

function accented(fr) {
  const span = el("span", "fr-word");
  accentSpans(fr).forEach((part) => span.append(part.accent ? el("mark", "fr-accent", part.text) : document.createTextNode(part.text)));
  return span;
}

// ---------------------------------------------------------------- saving
let saveTimer = null;
function save(now) {
  clearTimeout(saveTimer);
  const go = () => fr.store.save(fr.state).catch(() => {});
  if (now) go(); else saveTimer = setTimeout(go, 1500);
}

// ---------------------------------------------------------------- mount
export async function mountFrench(box, store) {
  if (fr && fr.box === box) { if (!fr.run) drawHome(); return; }
  fr = { box, store, state: cleanState(null, isoDay(new Date())), run: null, view: "home", loaded: false };
  drawHome();
  try {
    fr.state = cleanState(await store.load(), isoDay(new Date()));
  } catch (error) { /* starts fresh, nothing lost on the cloud */ }
  fr.loaded = true;
  if (!fr.run) drawHome();
}

// Is a session waiting? For the badge on the tab (app.js asks).
export function frenchDue(now = new Date()) {
  return Boolean(fr && fr.loaded && sessionDue(fr.state, now));
}

// ---------------------------------------------------------------- home
function drawHome() {
  const { box } = fr;
  const s = fr.state;
  const today = isoDay(new Date());
  box.replaceChildren();
  box.classList.add("fr");
  const unit = currentUnit(s, today);
  const u = unitByNumber(unit);
  box.append(el("h2", "", "French"));

  const hero = el("section", "fr-hero");
  hero.append(el("p", "fr-kicker", "This week: unit " + unit + " of " + LAST_UNIT));
  hero.append(el("h3", "fr-unit-title", u.title.replace(/^[^:]*:\s*/, "")));
  hero.append(el("p", "muted", u.module));
  const ids = sessionWords(s, today);
  const speaking = speakingWords(s, ids);
  const done = doneToday(s, today);
  if (!fr.loaded) hero.append(el("p", "muted", "Loading your progress..."));
  else if (done) {
    hero.append(el("p", "fr-done", "Done for today. Next one tomorrow at " + clock(sessionTime(s, addDays(today, 1))) + "."));
    hero.append(button("Practise again anyway", "soft", () => startSession(ids.length ? ids : unitByNumber(unit).words.map((w) => w.id))));
  } else if (!ids.length) {
    hero.append(el("p", "fr-done", "Nothing due today. Everything's spaced out nicely."));
    hero.append(button("Practise this week's unit anyway", "soft", () => startSession(unitByNumber(unit).words.map((w) => w.id))));
  } else {
    const start = button("Start today's session", "fr-start", () => startSession(ids));
    hero.append(el("p", "muted", ids.length + " words, about " + minutesFor(ids.length, speaking.length) + " minutes"));
    hero.append(start);
  }
  box.append(hero);

  // Progress
  const unlocked = unlockedUnits(s, today).flatMap((n) => unitByNumber(n).words.map((w) => w.id));
  const known = knownCount(s, unlocked);
  const everything = knownCount(s, allIds());
  const stats = el("div", "fr-stats");
  stats.append(stat(known + " / " + unlocked.length, "words you know so far"));
  stats.append(stat(String(streak(s, today)), streak(s, today) === 1 ? "day in a row" : "days in a row"));
  stats.append(stat(everything + " / " + allIds().length, "the whole sheet"));
  box.append(stats);
  const bar = el("div", "fr-bar");
  const fill = el("div", "fr-bar-fill");
  fill.style.width = (unlocked.length ? Math.round((known / unlocked.length) * 100) : 0) + "%";
  bar.append(fill);
  box.append(bar);
  box.append(el("p", "muted fr-note", "A word counts as known once you've typed it right from memory " + KNOWN_BOX + " times, spaced out over a couple of weeks."));

  // Settings
  box.append(el("h2", "", "Settings"));
  const set = el("div", "fr-settings");
  const timeField = (words, key, hint) => {
    const label = el("label", "", words);
    label.title = hint;
    const input = el("input");
    input.type = "time";
    input.value = s[key];
    input.addEventListener("change", () => { if (/^\d\d:\d\d$/.test(input.value)) { fr.state = { ...fr.state, [key]: input.value }; save(true); } });
    label.append(input);
    return label;
  };
  const timeLabel = timeField("School days (Sun to Thu)", "time", "The tutor reminds you then. You can snooze it on school days.");
  const weekendLabel = timeField("Weekend (Fri and Sat)", "weekendTime", "The tutor reminds you then. No snoozing on the weekend.");
  const secsLabel = el("label", "", "Seconds to write each word");
  const secs = el("select");
  [5, 8, 10, 15].forEach((n) => { const o = el("option", "", n + " seconds"); o.value = n; if (n === s.secs) o.selected = true; secs.append(o); });
  secs.addEventListener("change", () => { fr.state = { ...fr.state, secs: Number(secs.value) }; save(true); });
  secsLabel.append(secs);
  const unitLabel = el("label", "", "Unit I'm on this week");
  const pick = el("select");
  VOCAB.forEach((v) => { const o = el("option", "", v.n + ". " + v.title.replace(/^[^:]*:\s*/, "")); o.value = v.n; if (v.n === unit) o.selected = true; pick.append(o); });
  pick.addEventListener("change", () => { fr.state = setThisWeeksUnit(fr.state, today, Number(pick.value)); save(true); drawHome(); });
  unitLabel.append(pick);
  set.append(timeLabel, weekendLabel, secsLabel, unitLabel);
  box.append(set);

  // Units
  box.append(el("h2", "", "Units and your memory hooks"));
  const list = el("ul", "fr-units");
  unlockedUnits(s, today).slice().reverse().forEach((n) => {
    const st = unitStatus(s, n);
    const item = el("li", "fr-unit-row");
    const open = button(n + ". " + unitByNumber(n).title.replace(/^[^:]*:\s*/, ""), "quiet fr-unit-open", () => drawUnit(n));
    item.append(open, el("span", "muted", st.known + " / " + st.total + " known"));
    list.append(item);
  });
  box.append(list);
}

function stat(big, small) {
  const d = el("div", "fr-stat");
  d.append(el("strong", "", big), el("span", "muted", small));
  return d;
}

function clock(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return ((h + 11) % 12 + 1) + (m ? ":" + String(m).padStart(2, "0") : "") + (h < 12 ? " am" : " pm");
}

// ---------------------------------------------------------------- one unit, browse + hooks
function drawUnit(n) {
  const { box } = fr;
  const u = unitByNumber(n);
  box.replaceChildren();
  box.append(button("Back", "quiet fr-back", drawHome));
  box.append(el("h2", "", "Unit " + n + ": " + u.title.replace(/^[^:]*:\s*/, "")));
  const list = el("ul", "fr-wordlist");
  u.words.forEach((w) => {
    const row = el("li", "fr-wordrow");
    const top = el("div", "fr-wordtop");
    top.append(accented(w.fr), el("span", "muted", w.en), hearButton(w.fr));
    row.append(top, hookField(w.id));
    list.append(row);
  });
  box.append(list);
}

function hookField(id) {
  const wrap = el("label", "fr-hook", "How will I remember it?");
  const input = el("input");
  input.type = "text";
  input.maxLength = 300;
  input.placeholder = "e.g. de-harrassing the table";
  input.value = fr.state.hooks[id] || "";
  input.addEventListener("input", () => { fr.state = setHook(fr.state, id, input.value); save(false); });
  input.addEventListener("keydown", (e) => e.stopPropagation());
  wrap.append(input);
  return wrap;
}

// ---------------------------------------------------------------- the session
function startSession(ids) {
  const today = isoDay(new Date());
  const speaking = speakingWords(fr.state, ids);
  fr.run = {
    day: today, unit: currentUnit(fr.state, today), started: Date.now(),
    all: ids, speaking, step: speaking.length ? 1 : 4, i: 0,
    selfMarks: { 2: { right: 0, total: 0 }, 3: { right: 0, total: 0 } },
    queue: [], first: {}, tries: {},
  };
  if (fr.run.step === 4) { fr.run.queue = ids.slice(); shuffle(fr.run.queue); }   // nothing new or shaky: straight to writing
  // Tell the cloud a session has started (the laptop opens the Warriors events from this).
  fr.state = { ...fr.state, live: { day: today, unit: fr.run.unit, started: new Date().toISOString() } };
  save(true);
  drawStep();
}

const STEP_NAMES = { 1: "Say it", 2: "French to English", 3: "English to French", 4: "Write it" };

function frame() {
  const { box, run } = fr;
  box.replaceChildren();
  const head = el("div", "fr-run-head");
  const steps = el("ol", "fr-steps");
  [1, 2, 3, 4].forEach((n) => {
    const li = el("li", n === run.step ? "on" : n < run.step ? "past" : "", STEP_NAMES[n]);
    if (n < 4 && !run.speaking.length) li.className = "skip";
    steps.append(li);
  });
  head.append(steps, button("Stop", "quiet fr-stop", stopSession, "Stop the session. Words you've already written are kept."));
  box.append(head);
  const card = el("section", "fr-card");
  box.append(card);
  return card;
}

function progressLine(card, i, total) {
  card.append(el("p", "fr-count muted", (i + 1) + " of " + total));
}

function drawStep() {
  const run = fr.run;
  if (run.step === 1) return drawSay();
  if (run.step === 2 || run.step === 3) return drawFlip();
  return drawWrite();
}

function nextStep() {
  const run = fr.run;
  run.step += 1;
  run.i = 0;
  if (run.step === 4) { run.queue = run.all.slice(); shuffle(run.queue); }
  drawStep();
}

function shuffle(list) {
  for (let i = list.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
}

// Step 1: say every word, with the hook box under it.
function drawSay() {
  const run = fr.run;
  const card = frame();
  const w = wordById(run.speaking[run.i]);
  progressLine(card, run.i, run.speaking.length);
  card.append(el("p", "fr-prompt", "Say it out loud"));
  const big = el("p", "fr-big");
  big.append(accented(w.fr));
  card.append(big, el("p", "fr-en muted", w.en));
  const row = el("div", "fr-row");
  row.append(hearButton(w.fr));
  card.append(row, hookField(w.id));
  const next = button(run.i + 1 < run.speaking.length ? "Next word" : "On to French to English", "fr-next", () => {
    if (run.i + 1 < run.speaking.length) { run.i += 1; drawSay(); } else nextStep();
  });
  card.append(next);
  say(w.fr);
  next.focus();
}

// Steps 2 and 3: see one side, say the other, flip, mark yourself.
function drawFlip() {
  const run = fr.run;
  const card = frame();
  const ids = run.speaking;
  const w = wordById(ids[run.i]);
  const toEn = run.step === 2;
  progressLine(card, run.i, ids.length);
  card.append(el("p", "fr-prompt", toEn ? "Say the English out loud" : "Say the French out loud, accents and all"));
  const big = el("p", "fr-big");
  if (toEn) big.append(accented(w.fr)); else big.textContent = w.en;
  card.append(big);
  const answer = el("div", "fr-answer");
  answer.hidden = true;
  if (toEn) answer.append(el("p", "fr-big fr-reveal", w.en));
  else {
    const p = el("p", "fr-big fr-reveal");
    p.append(accented(w.fr));
    answer.append(p);
    if (accentSpans(w.fr).some((x) => x.accent)) answer.append(el("p", "muted", "Accents are lit up."));
  }
  const hook = fr.state.hooks[w.id];
  if (hook) answer.append(el("p", "fr-hook-show", "Your hook: " + hook));
  card.append(answer);
  const row = el("div", "fr-row");
  const flip = button("Flip", "fr-next", () => {
    answer.hidden = false;
    flip.hidden = true;
    marks.hidden = false;
    if (!toEn) say(w.fr);
    gotIt.focus();
  });
  const marks = el("div", "fr-row");
  marks.hidden = true;
  const mark = (right) => {
    const m = run.selfMarks[run.step];
    m.total += 1;
    if (right) m.right += 1;
    if (run.i + 1 < ids.length) { run.i += 1; drawFlip(); } else nextStep();
  };
  const gotIt = button("Got it", "", () => mark(true));
  const missed = button("Missed it", "soft", () => mark(false));
  marks.append(gotIt, missed, hearButton(w.fr));
  row.append(flip);
  card.append(row, marks);
  if (toEn) say(w.fr);
  flip.focus();
}

// Step 4: the 5 second write. The first go is what counts.
function drawWrite() {
  const run = fr.run;
  if (!run.queue.length) return endSession();
  const card = frame();
  const id = run.queue[0];
  const w = wordById(id);
  const left = run.queue.length;
  const firstTime = !(id in run.first);
  const tries = run.tries[id] || 0;
  const copyMode = tries >= 3;    // missed it 3 times: copy it out, no clock
  card.append(el("p", "fr-count muted", left + (left === 1 ? " word" : " words") + " left"));
  card.append(el("p", "fr-prompt", copyMode ? "Copy it out, no clock this time" : "Write it in French"));
  card.append(el("p", "fr-big", w.en));
  if (copyMode) {
    const show = el("p", "fr-big fr-reveal");
    show.append(accented(w.fr));
    card.append(show);
  } else if (!firstTime && fr.state.hooks[id]) card.append(el("p", "fr-hook-show", "Your hook: " + fr.state.hooks[id]));
  const input = el("input", "fr-type");
  input.type = "text";
  input.autocomplete = "off";
  input.spellcheck = false;
  input.setAttribute("autocapitalize", "off");
  input.setAttribute("lang", "fr");
  card.append(input);
  const keys = el("div", "fr-keys");
  ACCENT_KEYS.forEach((k) => {
    const b = button(k, "soft fr-key", () => insertAt(input, k));
    b.addEventListener("mousedown", (e) => e.preventDefault());   // keep the cursor in the box
    keys.append(b);
  });
  card.append(keys);
  card.append(el("p", "muted fr-tip", "Tip: type a letter then ` to add its accent (e` = é, e`` = è)."));
  const clockBar = el("div", "fr-clock");
  const clockFill = el("div", "fr-clock-fill");
  clockBar.append(clockFill);
  if (!copyMode) card.append(clockBar);
  const result = el("div", "fr-result");
  card.append(result);

  let finished = false;
  let timer = null;
  const ms = fr.state.secs * 1000;
  const started = performance.now();
  const tick = () => {
    if (finished) return;
    const used = performance.now() - started;
    clockFill.style.width = Math.max(0, 100 - (used / ms) * 100) + "%";
    if (used >= ms) { check(); return; }
    timer = requestAnimationFrame(tick);
  };

  input.addEventListener("keydown", (e) => {
    if (e.key === "`") {
      e.preventDefault();
      const at = input.selectionStart;
      if (at > 0) {
        const before = input.value.slice(0, at - 1);
        const ch = input.value[at - 1];
        input.value = before + cycleAccent(ch) + input.value.slice(at);
        input.selectionStart = input.selectionEnd = at;
      }
    } else if (e.key === "Enter") { e.preventDefault(); check(); }
  });

  function check() {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(timer);
    input.readOnly = true;
    keys.remove();
    const verdict = checkAnswer(input.value, w.fr);
    const right = verdict === "right";
    if (firstTime) {
      run.first[id] = right;
      fr.state = grade(fr.state, id, right, run.day);
    }
    run.queue.shift();
    if (!right) {
      run.tries[id] = tries + 1;
      run.queue.push(id);                 // comes back at the end of the round
      input.classList.add("fr-erase");    // wiped, like rubbing it out
    } else input.classList.add("fr-right");
    const why = { accent: "So close, check the accents.", article: "Don't forget the le / la.", wrong: "Not quite.", blank: "Out of time." }[verdict];
    result.append(el("p", right ? "fr-good" : "fr-bad", right ? "Right!" : why));
    if (!right) {
      const ans = el("p", "fr-big fr-reveal");
      ans.append(accented(w.fr));
      result.append(ans);
      result.append(hookField(id));
      say(w.fr);
    }
    const go = button(run.queue.length ? "Next" : "Finish", "fr-next", drawWrite);
    result.append(go);
    if (right) setTimeout(() => { if (fr.run === run && run.queue[0] !== id && document.body.contains(go)) drawWrite(); }, 700);
    else go.focus();
  }

  input.focus();
  if (!copyMode) timer = requestAnimationFrame(tick);
}

function insertAt(input, text) {
  const a = input.selectionStart ?? input.value.length;
  const b = input.selectionEnd ?? a;
  input.value = input.value.slice(0, a) + text + input.value.slice(b);
  input.selectionStart = input.selectionEnd = a + text.length;
  input.focus();
}

function endSession() {
  const run = fr.run;
  const firsts = Object.values(run.first);
  const right = firsts.filter(Boolean).length;
  const mins = Math.max(1, Math.round((Date.now() - run.started) / 60000));
  fr.state = finishSession(fr.state, run.day, { unit: run.unit, words: firsts.length, right, mins });
  fr.state = { ...fr.state, live: null };
  save(true);
  fr.run = null;
  const { box } = fr;
  box.replaceChildren();
  const card = el("section", "fr-card fr-end");
  card.append(el("h2", "", "Session done"));
  card.append(el("p", "fr-big", right + " / " + firsts.length));
  card.append(el("p", "muted", "typed right first time, in " + mins + (mins === 1 ? " minute" : " minutes")));
  const missed = Object.keys(run.first).filter((id) => !run.first[id]);
  if (missed.length) {
    card.append(el("p", "", "These come back tomorrow:"));
    const ul = el("ul", "fr-missed");
    missed.forEach((id) => { const w = wordById(id); const li = el("li"); li.append(accented(w.fr), document.createTextNode("  " + w.en)); ul.append(li); });
    card.append(ul);
  }
  card.append(el("p", "muted", "Warriors events are open for a bit. Nice one."));
  card.append(button("Back to French", "fr-next", drawHome));
  box.append(card);
}

function stopSession() {
  const run = fr.run;
  const firsts = Object.values(run.first);
  if (firsts.length) {
    // Keep what she's already written. Not a finished session though.
    fr.state = { ...fr.state, sessions: [...fr.state.sessions, { day: run.day, unit: run.unit, words: firsts.length, right: firsts.filter(Boolean).length, mins: Math.round((Date.now() - run.started) / 60000), done: false }].slice(-200) };
  }
  fr.state = { ...fr.state, live: null };
  save(true);
  fr.run = null;
  drawHome();
}
