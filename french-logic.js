// French vocab trainer: the thinking, no screen. (2026-12-04)
//
// Salman: "something that encourages me to type stuff from memory and
// schedules regular sessions". One iGCSE unit a week. A word only moves
// further out when it's TYPED right from memory, first go, in the 5 second
// write. Saying it out loud is practice, it doesn't move anything.
//
// The state is one small object (saved as users/<uid>/french/state):
//   startDay   the day the plan started (ISO), startUnit the unit that week
//   words      { id: { b: box 0-6, due: ISO day, right: n, miss: n } }
//   hooks      { id: "how I'll remember it" }
//   sessions   [{ day, unit, words, right, mins, done }]  (last 200)
//   time       "17:00" when the session is due on school days (Sun to Thu)
//   weekendTime "13:00" on Friday and Saturday (2026-12-04c)
//   secs       seconds for the write step (5 by default)

import { VOCAB } from "./french-vocab.js";
export { VOCAB };

export const LAST_UNIT = VOCAB.length;
// Days until a word comes back, by box. Box 0 = never typed right yet.
export const INTERVALS = [0, 1, 3, 7, 14, 30, 60];
export const KNOWN_BOX = 4;          // typed right 4 times spaced out = "you know it"
export const FOCUS_BOX = 3;          // this week's words stay in every session below this
export const MAX_REVIEWS = 25;       // older words due, per session at most
// Until she picks one: unit 7 (Les tâches ménagères), where her l'armoire and
// débarrasser la table come from.
export const DEFAULT_UNIT = 7;
export const ACCENT_CYCLE = {
  a: "aàâä", e: "eéèêë", i: "iîï", o: "oôö", u: "uùûü", c: "cç", y: "yÿ",
  A: "AÀÂÄ", E: "EÉÈÊË", I: "IÎÏ", O: "OÔÖ", U: "UÙÛÜ", C: "CÇ",
};
export const ACCENT_KEYS = ["é", "è", "ê", "à", "â", "ç", "ô", "î", "ï", "ù", "û", "ë", "œ"];

const WORDS = new Map();
VOCAB.forEach((unit) => unit.words.forEach((w) => WORDS.set(w.id, { ...w, unit: unit.n })));
export function wordById(id) { return WORDS.get(id) || null; }
export function unitByNumber(n) { return VOCAB.find((u) => u.n === n) || null; }

// ---------------------------------------------------------------- days
export function isoDay(date) {
  const d = new Date(date);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
function parseDay(day) { const [y, m, d] = day.split("-").map(Number); return new Date(y, m - 1, d, 12); }
export function addDays(day, n) { const d = parseDay(day); d.setDate(d.getDate() + n); return isoDay(d); }
export function daysBetween(a, b) { return Math.round((parseDay(b) - parseDay(a)) / 86400000); }
export function monday(day) { const d = parseDay(day); const back = (d.getDay() + 6) % 7; return addDays(day, -back); }

// ---------------------------------------------------------------- state
export function freshState(today, startUnit = 1) {
  return { v: 1, startDay: today, startUnit, words: {}, hooks: {}, sessions: [], time: "17:00", weekendTime: "13:00", secs: 5 };
}

export function cleanState(raw, today) {
  const s = raw && typeof raw === "object" ? raw : {};
  const base = freshState(today);
  return {
    v: 1,
    startDay: typeof s.startDay === "string" ? s.startDay : base.startDay,
    startUnit: clampUnit(s.startUnit || DEFAULT_UNIT),
    words: s.words && typeof s.words === "object" ? s.words : {},
    hooks: s.hooks && typeof s.hooks === "object" ? s.hooks : {},
    sessions: Array.isArray(s.sessions) ? s.sessions.slice(-200) : [],
    time: /^\d\d:\d\d$/.test(s.time || "") ? s.time : base.time,
    weekendTime: /^\d\d:\d\d$/.test(s.weekendTime || "") ? s.weekendTime : base.weekendTime,
    secs: [5, 8, 10, 15].includes(s.secs) ? s.secs : 5,
  };
}

function clampUnit(n) { return Math.max(1, Math.min(LAST_UNIT, Math.round(Number(n) || 1))); }

// The unit for the week "today" is in. A new one every Monday.
export function currentUnit(state, today) {
  const weeks = Math.floor(daysBetween(monday(state.startDay), monday(today)) / 7);
  return clampUnit(state.startUnit + Math.max(0, weeks));
}

// "I'm on unit 9 this week": move the plan so this week is that unit.
export function setThisWeeksUnit(state, today, unit) {
  return { ...state, startDay: monday(today), startUnit: clampUnit(unit) };
}

export function unlockedUnits(state, today) {
  const out = [];
  for (let n = state.startUnit; n <= currentUnit(state, today); n += 1) out.push(n);
  return out;
}

// ---------------------------------------------------------------- what's in today's session
// This week's unit, every word not solid yet (so all 20 on Monday), then
// older words that are due, the most overdue first.
export function sessionWords(state, today) {
  const unit = currentUnit(state, today);
  const focus = unitByNumber(unit).words
    .filter((w) => (state.words[w.id]?.b || 0) < FOCUS_BOX)
    .map((w) => w.id);
  const reviews = [];
  unlockedUnits(state, today).forEach((n) => unitByNumber(n).words.forEach((w) => {
    if (focus.includes(w.id)) return;
    const e = state.words[w.id];
    if (n !== unit && !e) { reviews.push({ id: w.id, due: "0000" }); return; }   // a past week she never got to
    if (e && e.due <= today) reviews.push({ id: w.id, due: e.due });
  }));
  reviews.sort((a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0));
  return [...focus, ...reviews.slice(0, MAX_REVIEWS).map((r) => r.id)];
}

// The say-it / out-loud steps are for words still new or shaky.
export function speakingWords(state, ids) {
  return ids.filter((id) => (state.words[id]?.b || 0) <= 1);
}

export function minutesFor(count, speaking) {
  return Math.max(3, Math.round(count * 0.25 + speaking * 0.35));
}

// ---------------------------------------------------------------- checking a typed answer
function squash(s) {
  return String(s || "").normalize("NFC").toLowerCase()
    .replace(/[’‘`´]/g, "'").replace(/œ/g, "oe").replace(/æ/g, "ae")
    .replace(/\.\.\.|…/g, " ").replace(/[?!.]/g, " ")
    .replace(/\s*'\s*/g, "'").replace(/\s*\/\s*/g, " / ").replace(/\s+/g, " ").trim();
}
export function stripAccents(s) { return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, ""); }
const ARTICLE = /^(le|la|les|l'|un|une|des|du|de la|de l'|se|s')\s*/;

// Every way the answer can be written that counts as right: the whole line,
// or one side of a slash ("grand / grande" takes "grand"), and the bits
// that read like one word ("le copain / la copine" takes either).
export function acceptedForms(fr) {
  const full = squash(fr);
  const parts = full.split(" / ").map((p) => p.trim()).filter(Boolean);
  return [...new Set([full, ...parts])];
}

// right | accent (letters right, accents wrong) | article (forgot le/la...) | wrong | blank
export function checkAnswer(typed, fr) {
  const t = squash(typed);
  if (!t) return "blank";
  const forms = acceptedForms(fr);
  if (forms.includes(t)) return "right";
  if (forms.some((f) => stripAccents(f) === stripAccents(t))) return "accent";
  if (forms.some((f) => ARTICLE.test(f) && f.replace(ARTICLE, "") === t)) return "article";
  return "wrong";
}

// Which letters of the answer carry an accent, for highlighting them.
export function accentSpans(fr) {
  const out = [];
  let plain = "";
  for (const ch of String(fr)) {
    const marked = stripAccents(ch) !== ch || ch === "œ" || ch === "Œ";
    if (marked) { if (plain) out.push({ text: plain, accent: false }); plain = ""; out.push({ text: ch, accent: true }); }
    else plain += ch;
  }
  if (plain) out.push({ text: plain, accent: false });
  return out;
}

// Backtick after a letter cycles its accents: e` = é, e`` = è ...
export function cycleAccent(ch) {
  const plain = stripAccents(ch);
  const set = ACCENT_CYCLE[plain] || (ch === "œ" ? "oœ" : null);
  if (!set) return ch;
  const chars = [...set];
  const at = chars.indexOf(ch);
  return chars[(at + 1) % chars.length];
}

// ---------------------------------------------------------------- marking
// Only the first go in the write step counts. Right: one box further out.
// Wrong: back to box 1, due tomorrow.
export function grade(state, id, rightFirstTime, today) {
  const old = state.words[id] || { b: 0, due: today, right: 0, miss: 0 };
  if (old.last === today) return state;   // only the first go of the day counts, so extra practice can't rush the spacing
  const b = rightFirstTime ? Math.min(old.b + 1, INTERVALS.length - 1) : 1;
  const next = {
    b, due: addDays(today, rightFirstTime ? INTERVALS[b] : 1),
    right: old.right + (rightFirstTime ? 1 : 0), miss: old.miss + (rightFirstTime ? 0 : 1), last: today,
  };
  return { ...state, words: { ...state.words, [id]: next } };
}

export function finishSession(state, today, summary) {
  const sessions = [...state.sessions, { day: today, done: true, ...summary }].slice(-200);
  return { ...state, sessions };
}

export function setHook(state, id, text) {
  const hooks = { ...state.hooks };
  const clean = String(text || "").trim().slice(0, 300);
  if (clean) hooks[id] = clean; else delete hooks[id];
  return { ...state, hooks };
}

// ---------------------------------------------------------------- the schedule
export function doneToday(state, today) { return state.sessions.some((s) => s.day === today && s.done); }

// Her weekend is Friday and Saturday. "weekends 1pm, and weekdays 5pm".
export function isWeekend(day) { const d = parseDay(day).getDay(); return d === 5 || d === 6; }
export function sessionTime(state, day) { return isWeekend(day) ? state.weekendTime : state.time; }

// Due once it's past her session time and there's no finished one today.
export function sessionDue(state, now) {
  const today = isoDay(now);
  if (doneToday(state, today)) return false;
  const [h, m] = sessionTime(state, today).split(":").map(Number);
  return now.getHours() * 60 + now.getMinutes() >= h * 60 + m;
}

export function streak(state, today) {
  const days = new Set(state.sessions.filter((s) => s.done).map((s) => s.day));
  let n = 0;
  let day = days.has(today) ? today : addDays(today, -1);
  while (days.has(day)) { n += 1; day = addDays(day, -1); }
  return n;
}

export function knownCount(state, ids) { return ids.filter((id) => (state.words[id]?.b || 0) >= KNOWN_BOX).length; }

export function unitStatus(state, n) {
  const ids = unitByNumber(n).words.map((w) => w.id);
  const seen = ids.filter((id) => state.words[id]).length;
  return { known: knownCount(state, ids), seen, total: ids.length };
}

export function allIds() { return [...WORDS.keys()]; }
