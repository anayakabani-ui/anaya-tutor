// Wanderwhy Scroll, the parts with no page in them (2026-11-20f), so they
// can be tested with node (test_pwa_logic.mjs). scroll.js draws.

export const NEED_MORE_AT = 5;            // "When I'm 5 cards from the end"
export const QUESTION_MIN_LETTERS = 3;    // "short answers over 2 letters accepted"
export const SESSION_GAP_MIN = 30;        // away this long and it's a new session
export const REACT_FLUSH_AT = 8;          // reactions sent up in one edit

export const KIND_WORDS = {
  wow: "Wow story", lesson: "Lesson link", question: "Quick question", whimsy: "Whimsy",
  learn: "Learn", story: "French story",           // 2026-12-16
  fun: "Fun break",
  think: "Have a think", convo: "Group chat", answer: "You asked"      // 2026-12-22
};
const FORM_WORDS = { hook: "Link the word", scenario: "Would they?", poem: "Pick it apart" };
export function kindWord(card) {
  if (card.curious) return "Curious";
  return FORM_WORDS[card.form] || KIND_WORDS[card.kind] || "Card";
}
export const CAT_NAMES = { jayfeather: "Jayfeather", graystripe: "Graystripe", firestar: "Firestar" };

export function pad2(n) { return String(n).padStart(2, "0"); }
export function isoDay(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
export function isoNow(d) {
  return isoDay(d) + "T" + pad2(d.getHours()) + ":" + pad2(d.getMinutes()) + ":" + pad2(d.getSeconds());
}

// 5:42 pm, never 17:42.
export function clock12(d) {
  const h = d.getHours() % 12 || 12;
  return h + ":" + pad2(d.getMinutes()) + " " + (d.getHours() < 12 ? "am" : "pm");
}

export function daysBetween(fromDay, toDay) {
  const a = new Date(fromDay + "T12:00:00"), b = new Date(toDay + "T12:00:00");
  if (isNaN(a) || isNaN(b)) return null;
  return Math.round((b - a) / 86400000);
}

// "test tomorrow", "test in 5 days", "" when there's no test.
export function testWords(testDate, now) {
  if (!testDate) return "";
  const n = daysBetween(isoDay(now), String(testDate).slice(0, 10));
  if (n === null || n < 0) return "";
  if (n === 0) return "test today";
  if (n === 1) return "test tomorrow";
  return "test in " + n + " days";
}

// The small line at the top of a card: subject, spec code, test.
export function cardTags(card, now) {
  const tags = [];
  tags.push(kindWord(card));
  if (card.subject) tags.push(card.subject);
  if (card.code) tags.push(card.code);
  const t = testWords(card.test_date, now);
  if (t) tags.push(t);
  return tags;
}

// The lesson card's line: "You had Geography, here's where it shows up".
export function lessonLine(card, now) {
  if (card.kind !== "lesson" || !card.lesson) return "";
  let when = "";
  if (card.lesson_day === "today") when = " today";
  else if (card.lesson_day === "tomorrow") return "You've got " + card.lesson + " tomorrow. Here's where it shows up in real life.";
  else if (/^\d{4}-\d{2}-\d{2}$/.test(card.lesson_day || "")) {
    const n = daysBetween(card.lesson_day, isoDay(now));
    when = n === 0 ? " today" : n === 1 ? " yesterday" : n !== null && n < 7 ? " this week" : "";
  }
  return "You had " + card.lesson + when + ". Here's where it shows up in real life.";
}

// 2026-11-30: short curiosity videos and proper thumbnails.
export function ytId(link) {
  const m = /(?:[?&]v=|youtu\.be\/|\/shorts\/|\/embed\/)([A-Za-z0-9_-]{11})/.exec(link || "");
  return m ? m[1] : "";
}
export function durWords(seconds) {
  const n = Math.floor(Number(seconds) || 0);
  return n > 0 ? Math.floor(n / 60) + ":" + pad2(n % 60) : "";
}
// The player that stays inside the Scroll (no YouTube tab, no autoplay of
// anything else after it).
export function embedUrl(link) {
  const id = ytId(link);
  return id ? "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0&modestbranding=1&playsinline=1" : "";
}
// Only pictures from places the laptop picked them from.
export function safeThumb(url) {
  return /^https:\/\/(i\.ytimg\.com|upload\.wikimedia\.org|[a-z0-9.-]+)\//i.test(url || "") && !/["'<>\s]/.test(url) ? url : "";
}

export function openWords(card) {
  if (card.src_kind === "video") return "Watch on YouTube";
  if (card.src_kind === "wiki") return "Read on Wikipedia";
  return "Read the article";
}

// Every card from the batches she has, newest batch last, minus the ones
// she's already been through. Batches come as {id, cards}.
export function titleKey(card) {
  return String(card.title || card.headline || card.question || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
// 2026-12-19: "how is English French?" Cards already on the phone that link a
// course for learning English, or a French link card from the old way, stay hidden.
const LANGUAGE_COURSE = /\b(learning english|6 minute english|six minute english|learn english|english vocabulary|esl\b|ielts|toefl|english lesson)/i;
const JUNK_TITLE = /^(communications \w+|scientific reports|nature \w+)$|_\w+_\d+|\b\d+\.\.\d+\b|\| topics\b/i;
export function badSource(card) {
  if (!card || ["learn", "story", "question", "think", "convo", "answer"].includes(card.kind)) return false;
  if (JUNK_TITLE.test(String(card.title || "").trim())) return true;      // 2026-12-22: a journal's name, not an article
  if (LANGUAGE_COURSE.test([card.title, card.headline, card.source].join(" "))) return true;
  return card.subject === "French" && (card.kind === "lesson" || card.kind === "wow");
}

// 2026-12-24: cards nobody would stop for: a news site's front page, a
// conference listing, a paper about nothing on her course, grim crime. The
// laptop has the same rule (scroll_more.dull); this hides the ones already here.
const NOT_ARTICLE = /^bbc home|^home\b|\bnews \||\bannual report\b|\bhow to apply\b|\|\s*breaking news|\bnews written by\b|\|[^|]*\|[^|]*\||\bsymposium\b|\bproceedings of\b|\bvolume \d+|\border of play\b|\bschedule and results\b|\bcoffee mornings?\b|\bunification bout\b/i;
const GRIM = /\b(murder(s|ed|er|ers)?|serial killer|killer confessed|stabb(ed|ing)|rap(e|ed|ist)|sexual(ly)? (assault|abuse|harass)\w*|allegations of abuse|terror attack|counter-terror|fbi used at waco)\b/i;
export function dull(card) {
  if (!card || !["wow", "lesson", "whimsy"].includes(card.kind)) return false;
  const title = String(card.title || card.headline || "").trim();
  if (NOT_ARTICLE.test(title) || GRIM.test(title)) return true;
  // three words from Google News is a section of a website ("Early careers")
  if (/news\.google\.com/.test(String(card.link || "")) && title.split(/\s+/).length <= 3 && !/[?!\d]/.test(title)) return true;
  if (card.kind !== "whimsy") return false;
  // off her topics, and nobody could say a word about it: a bare link
  if ((/news\.google\.com/.test(String(card.link || "")) || card.src_kind === "wiki") && !hookWords(card)) return true;
  return hardRead(card) && !card.plain;
}

// The line under the title, or "" when it only says the title again.
export function hookWords(card) {
  const hook = String((card || {}).hook || "").trim();
  if (hook.split(/\s+/).length < 3 || /\bclick here\b/i.test(hook) || /^(full (video|episode)\b|from [\w .()]+$|subscribe\b|https?:)/i.test(hook)) return "";
  const bare = (t) => String(t || "").toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, " ").replace(/\s+/g, " ").trim();
  const title = bare(card.title || card.headline);
  let left = bare(hook);
  if (!title || !left.startsWith(title.slice(0, 60))) return hook;
  left = left.split(title).join(" ");
  const src = bare(card.source);
  if (src) left = left.split(src).join(" ");
  return left.trim().split(/\s+/).filter(Boolean).length < 3 ? "" : hook;
}

// ---------------------------------------------------------------- 2026-12-24: "Remember this?"
// Words and Learn cards she's already been through come back as a question,
// further apart each time she gets them. Made here, so it works offline, and
// it can only ever ask about something a card has already taught her.
export const RECALL_EVERY = 10, RECALL_STEPS = [1, 3, 7, 21, 60];
export function recallKind(card) {
  if (!card) return "";
  if (card.kind === "think" && card.form === "hook" && (card.reveal || []).some((r) => r && r.h === "It means" && r.p)) return "word";
  return card.kind === "learn" && card.title && card.core ? "idea" : "";
}
// First sight of a card: ask about it from tomorrow on.
export function recallStart(nowMs) { return { step: 0, due: nowMs + 20 * 3600000 }; }
// how: "got", "nearly" or "forgot". Past the last step it's learned, no more asking.
export function recallNext(entry, how, nowMs) {
  const step = Number((entry || {}).step) || 0;
  const next = how === "got" ? step + 1 : how === "nearly" ? step : 0;
  if (next > RECALL_STEPS.length) return { step: next, due: 0, learned: true };
  return { step: next, due: nowMs + RECALL_STEPS[Math.max(0, next - 1)] * 86400000 };
}
// The next one to ask, or null. Ones that are due come first, then cards
// from before this existed, shuffled. skip: ids not to ask (saved, knew it, on the page).
export function recallPick(seenCards, recall, skip, nowMs, seed) {
  const log = recall || {}, no = new Set(skip || []);
  const can = (seenCards || []).filter((c) => recallKind(c) && !no.has(c.id) && !(log[c.id] && (log[c.id].learned || log[c.id].due > nowMs)));
  const at = (c) => (log[c.id] ? log[c.id].due : Infinity);
  return can.sort((a, b) => (at(a) === at(b) ? 0 : at(a) - at(b)) || cardHash(a.id, seed) - cardHash(b.id, seed))[0] || null;
}

// 2026-12-22: a question can be answered again when the first answer was
// wrong. Only the newest answer to each question counts.
export function staleAnswers(batches) {
  const newest = new Map();
  const stale = new Set();
  (batches || []).forEach((b) => (b.cards || []).forEach((c) => {
    if (!c || c.kind !== "answer" || !c.ask_id) return;
    const had = newest.get(c.ask_id);
    if (had && had !== c.id) stale.add(String(had) < String(c.id) ? had : c.id);
    if (!had || String(had) < String(c.id)) newest.set(c.ask_id, c.id);
  }));
  return stale;
}

// Everything written on a card, so a question can be answered from the whole
// thing. Same bits as card_text in scroll_more.py.
export function cardBody(card) {
  if (!card) return "";
  const out = ["title", "title_en", "hook", "why", "core", "joins", "example", "try", "practice", "question", "answer", "point", "about", "scene", "ask"]
    .filter((k) => typeof card[k] === "string" && card[k].trim()).map((k) => k + ": " + card[k].trim());
  if (card.vocab) out.push("word: " + card.vocab.fr + " = " + card.vocab.en + ". " + (card.vocab.line || ""));
  if (Array.isArray(card.verse)) out.push("lines: " + card.verse.join(" / "));
  (Array.isArray(card.reveal) ? card.reveal : []).forEach((r) => { if (r) out.push((r.h || "then") + ": " + (r.p || "")); });
  (Array.isArray(card.lines) ? card.lines : []).forEach((l) => {
    const said = l && (l.fr || l.text);
    if (said) out.push((l.who || "Narrator") + ": " + said + (l.en ? " (= " + l.en + ")" : ""));
  });
  return out.join("\n").slice(0, 4000);
}

export function queueFrom(batches, doneIds) {
  const done = new Set(doneIds || []);
  const stale = staleAnswers(batches);
  const seenLinks = new Set();
  const seenTitles = new Set();
  const out = [];
  [...(batches || [])].sort((a, b) => String(a.id).localeCompare(String(b.id))).forEach((batch) => {
    (batch.cards || []).forEach((card) => {
      if (!card || !card.id || stale.has(card.id)) return;
      if (done.has(card.id)) { const t0 = titleKey(card); if (t0) seenTitles.add(t0); return; }
      if (card.kind === "fun") return;          // 2026-12-16: fun breaks only show in Learn sessions
      if (badSource(card)) return;               // 2026-12-19: English courses on French cards
      if (card.link && seenLinks.has(card.link)) return;
      // 2026-12-18: "some things get repeated twice": same title = same card
      const t = titleKey(card);
      if (t && seenTitles.has(t)) return;
      if (t) seenTitles.add(t);
      if (card.link) seenLinks.add(card.link);
      out.push(card);
    });
  });
  return out;
}

// Time to ask for more: 5 or fewer left, and not asked since the newest
// batch came in.
export function needMore(left, newestId, askedFor) {
  return left <= NEED_MORE_AT && askedFor !== (newestId || "none");
}

// The session: {started, cards, lastAt}. A long gap starts a fresh one.
// 2026-12-22: "remove session limits". It only counts minutes and keeps the
// trail for the Wonder log. Nothing here shuts the feed.
export function freshSession(session, nowMs) {
  const gap = SESSION_GAP_MIN * 60000;
  const fresh = () => ({ started: nowMs, cards: 0, lastAt: nowMs, active: 0, trail: [] });
  if (!session || session.closed) return fresh();      // closed: left by the old version
  if (!session.lastAt || nowMs - session.lastAt > gap) return fresh();
  return session;
}

// 2026-12-19: time on cards. The gap since the last card counts, but never
// more than ACTIVE_STEP_MS, so a long pause or the home screen adds little.
export const ACTIVE_STEP_MS = 3 * 60000;
export function addActive(session, nowMs) {
  if (!session) return session;
  const gap = Math.max(0, nowMs - (Number(session.lastAt) || nowMs));
  session.active = (Number(session.active) || 0) + Math.min(gap, ACTIVE_STEP_MS);
  return session;
}

// 2026-12-22: "nighttime it should ask more questions and say it's a school
// night, unless I say it's winter break from x to y". From 8:30pm to 5am on
// the evening before a school day. After midnight it's still last night.
export const NIGHT_FROM_MIN = 20 * 60 + 30, NIGHT_TO_MIN = 5 * 60, NIGHT_EVERY_MIN = 10, NIGHT_QS_MAX = 5;
export function nightOf(now) {
  const m = now.getHours() * 60 + now.getMinutes();
  if (m >= NIGHT_FROM_MIN) return isoDay(now);
  if (m < NIGHT_TO_MIN) { const d = new Date(now); d.setDate(d.getDate() - 1); return isoDay(d); }
  return "";
}
export function onBreak(day, breaks) {
  return (breaks || []).find((b) => b && b.from && b.to && b.from <= day && day <= b.to) || null;
}
// The night before school: tomorrow is Sunday to Thursday and not in a break.
// The last night of a break counts, because school's back the next morning.
export function schoolNight(now, breaks) {
  const night = nightOf(now);
  if (!night) return "";
  const next = new Date(night + "T12:00:00");
  next.setDate(next.getDate() + 1);
  return next.getDay() <= 4 && !onBreak(isoDay(next), breaks) ? night : "";
}
// Two questions the first time, one more each time after that.
export function nightCount(times) { return Math.min(NIGHT_QS_MAX, 2 + (Number(times) || 0)); }
export function nightSum(rng) {
  const r = rng || Math.random;
  const pick = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  if (r() < 0.5) { const a = pick(3, 9), b = pick(3, 9); return { q: a + " × " + b, answer: a * b }; }
  const a = pick(12, 49), b = pick(7, 38);
  return { q: a + " + " + b, answer: a + b };
}
// Is a check due? First card of the night, then every ten minutes on cards.
export function nightDue(check, night, minutes) {
  if (!night) return false;
  if (!check || check.night !== night) return true;
  return minutes < (check.at || 0) || minutes - (check.at || 0) >= NIGHT_EVERY_MIN;
}
export function dayWords(iso) {
  return new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

// Minutes on cards so far, for the little "20 minutes so far" note.
export function minutesSoFar(session) {
  return Math.floor((Number((session || {}).active) || 0) / 60000);
}

// A quick question: anything over 2 letters is an answer. Spelling is never
// marked. "close" when it shares a real word with the model answer.
const STOP = new Set(("the a an and or of to in on for with is are was be it its that this by as at from " +
  "so do does which what when how why").split(" "));
export function wordsOf(text) {
  return String(text || "").toLowerCase().match(/[a-z0-9]+/g) || [];
}
// 2026-12-22: "in qs numbers don't count??" They do. So does a short answer
// that's a word of the book's answer (CO2, Fe, no).
function numbersIn(text) {
  return (String(text || "").replace(/(\d),(?=\d{3}\b)/g, "$1").match(/\d+(?:\.\d+)?/g) || []).map(Number);
}
export function checkAnswer(given, model) {
  const letters = (String(given || "").match(/[a-z]/gi) || []).length;
  const nums = numbersIn(given);
  const modelWords = new Set(wordsOf(model));
  const short = wordsOf(given).some((w) => modelWords.has(w));
  if (letters < QUESTION_MIN_LETTERS && !nums.length && !short) return { ok: false, close: false };
  const want = new Set(wordsOf(model).filter((w) => w.length > 3 && !STOP.has(w)).map((w) => w.slice(0, 5)));
  const got = wordsOf(given).filter((w) => w.length > 3).map((w) => w.slice(0, 5));
  const wantNums = numbersIn(model);
  const close = got.some((w) => want.has(w)) || nums.some((n) => wantNums.includes(n)) || (letters < QUESTION_MIN_LETTERS && short);
  return { ok: true, close };
}

// The comments under a card, with her replies and the cats' answers to
// them folded in. The first reply shows; the rest fold behind "N more
// replies". threads: {cardId: [{id, parent, who, text, at}]}.
export function commentsFor(card, threads) {
  const extra = (threads || {})[card.id] || [];
  const base = (card.comments || []).map((c) => {
    const own = [...(c.replies || [])];
    const ids = new Set([c.id, ...own.map((r) => r.id)]);
    // her replies, and the cats' answers to them, always show; the cats'
    // own back-and-forth past the first folds behind "N more replies"
    const talk = [];
    extra.forEach((r) => { if (ids.has(r.parent)) { talk.push(r); ids.add(r.id); } });
    const shown = [...own.slice(0, 1), ...talk];
    return { ...c, replies: [...own, ...talk], shown, folded: Math.max(0, own.length - 1) };
  });
  // 2026-12-16: her own new comments (no parent), with the answers under them
  const tops = extra.filter((r) => !r.parent).map((r) => {
    const ids = new Set([r.id]);
    const talk = [];
    extra.forEach((x) => { if (x.parent && ids.has(x.parent)) { talk.push(x); ids.add(x.id); } });
    return { id: r.id, who: r.who, text: r.text, at: r.at, queued: r.queued, replies: talk, shown: talk, folded: 0 };
  });
  return [...tops, ...base].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
}

export function foldWords(n) {
  if (!n) return "";
  return n === 1 ? "1 more reply" : n + " more replies";
}

// Minutes between two times, for "curious" time.
export function minutesBetween(fromMs, toMs) {
  return Math.max(0, Math.round((toMs - fromMs) / 6000) / 10);
}

// "new to me" counter shown at the top.
export function counterWords(n) {
  n = Number(n) || 0;
  return n + " new to you";
}

// What the end card says when there's nothing left.
export function endWords(state, nowMs) {
  const laptop = state && state.laptop_at ? new Date(state.laptop_at).getTime() : 0;
  const awake = laptop && nowMs - laptop < 15 * 60000;
  if (state && state.building) return "More cards are being made on your laptop. They'll be here in a minute or two.";
  if (awake) return "Asked your laptop for more. They'll show up here soon.";
  return "That's all for now. More comes when your laptop's back on.";
}


// ---------------------------------------------------------------- 2026-12-16
// Offline cards. "ability to have some offline cards available (generate
// when online automatically. and i can force-create and itll create x
// amount of new ones when im online, storing it locally so i can always
// scroll useful knowledge)". Plus Learn cards, French stories, the Library.

export const STOCK_WANT = 150;            // fewer unseen than this on the phone: ask for more (2026-12-18: was 60, so the laptop can be off for days)
export const ASK_AGAIN_MIN = 180;         // asked and nothing came: ask again after 3 hours
export const MORE_MIN = 5, MORE_MAX = 150, MORE_DEFAULT = 30;
// 2026-12-19: subjects and languages she can ask cards for
export const MAKE_SUBJECTS = ["Biology", "Chemistry", "Physics", "Maths", "Design Technology", "Business",
                              "Geography", "French", "English"];

// 2026-12-19: a planned session makes its own cards: how many to ask for.
// About one card a minute plus a bit spare, minus what's already saved.
export function planNeed(mins, taught) {
  const want = Math.ceil((Number(mins) || 10) * 1.2);
  const short = want - (Number(taught) || 0);
  if (short <= 0) return 0;
  return Math.min(MORE_MAX, Math.max(10, Math.ceil(short / 10) * 10));
}
export const STASH_BATCHES = 80;          // batches kept on the phone (about 2,400 cards)
export const KEEP_STEPS = [1, 3, 7, 21, 60];   // days before a kept card comes back

// Ask the laptop to top the phone up? Below the stock, once per newest
// batch, but again if a few hours went by and nothing turned up (a build
// that failed used to leave the phone waiting for ever).
export function wantStock(left, newestId, askedFor, askedAtMs, nowMs) {
  if (left >= STOCK_WANT) return false;
  if (askedFor !== (newestId || "none")) return true;
  return !askedAtMs || nowMs - askedAtMs > ASK_AGAIN_MIN * 60000;
}

export function moreCount(n) {
  const v = Math.round(Number(n));
  if (!isFinite(v) || v <= 0) return MORE_DEFAULT;
  return Math.max(MORE_MIN, Math.min(MORE_MAX, v));
}

// Pack cards (written for her, saved with the site) mixed in with the
// laptop's: one in three while both last.
// A steady "random" number per card: the order looks shuffled but doesn't
// jump about under her between redraws. seed changes it per phone.
export function cardHash(id, seed) {
  let h = 2166136261;
  const str = String(seed || "") + "|" + String(id);
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;   // mix well
  return h >>> 0;
}

// 2026-12-16: "not randomized if its bio". Shuffle, then take turns round
// the subjects so the same subject doesn't come three times running.
export function spreadCards(cards, seed) {
  const sorted = [...(cards || [])].sort((a, b) => cardHash(a.id, seed) - cardHash(b.id, seed));
  const by = new Map();
  sorted.forEach((c) => { const k = shelfOf(c); if (!by.has(k)) by.set(k, []); by.get(k).push(c); });
  const keys = [...by.keys()].sort((a, b) => cardHash(a, seed) - cardHash(b, seed));
  const out = [];
  while (keys.length) {
    for (let i = 0; i < keys.length; i++) {
      const q = by.get(keys[i]);
      out.push(q.shift());
      if (!q.length) { keys.splice(i, 1); i--; }
    }
  }
  return out;
}

// Only one subject's cards ("" = everything). Same names as the Library.
// subject: one name, a list of names (2026-12-22), or nothing for everything
export function onlySubject(cards, subject) {
  const picks = [].concat(subject || []).filter(Boolean);
  return picks.length ? (cards || []).filter((c) => picks.includes(shelfOf(c))) : (cards || []);
}

// 2026-12-22: "would also like to be able to scroll several topics". One from
// each in turn, so ten Maths in a row don't come before the first French.
export function takeTurns(cards, picks) {
  const names = [].concat(picks || []).filter(Boolean);
  if (names.length < 2) return cards || [];
  const piles = names.map((n) => (cards || []).filter((c) => shelfOf(c) === n));
  const out = [];
  for (let i = 0; piles.some((p) => i < p.length); i++) piles.forEach((p) => { if (i < p.length) out.push(p[i]); });
  return out;
}
export function picksWords(picks, most) {
  const short = (picks || []).map((x) => (x === "Design Technology" ? "Design Tech" : x));
  return short.length > (most || 2) ? short.length + " subjects" : short.join(" + ");
}
// How many each when a number's shared out. Never under the least the laptop makes.
export function shareOut(n, picks) {
  return Math.max(MORE_MIN, Math.ceil(moreCount(n) / Math.max(1, (picks || []).length)));
}

// The subjects she can scroll, with how many new cards each has saved.
export function feedSubjects(batches, doneIds) {
  const n = {};
  queueFrom(batches, doneIds).forEach((c) => { const k = shelfOf(c); n[k] = (n[k] || 0) + 1; });
  const order = (x) => { const i = SHELF_ORDER.indexOf(x); return i < 0 ? 50 + (x === "Big ideas" ? 0 : 1) : i; };
  return Object.keys(n).sort((a, b) => order(a) - order(b)).map((name) => ({ name, n: n[name] }));
}

export function mixQueue(queue, seed) {
  const isPack = (c) => String(c.id).startsWith("p");
  const packs = spreadCards(queue.filter(isPack), seed), rest = queue.filter((c) => !isPack(c));
  const out = [];
  while (packs.length || rest.length) {
    if (rest.length && (out.length % 3 !== 1 || !packs.length)) out.push(rest.shift());
    else out.push(packs.shift());
  }
  return out;
}

// 2026-12-22: "a button on the side for later, and it'll appear once later".
// Back after ten more cards or three hours, whichever's first.
export const LATER_CARDS = 10, LATER_MS = 3 * 3600000;
export function laterEntry(seen, nowMs) { return { n: seen + LATER_CARDS, t: nowMs + LATER_MS }; }
export function laterDue(later, seen, nowMs, all) {
  return Object.entries(later || {}).filter(([, e]) => e && (all || e.back || seen >= e.n || nowMs >= e.t))
    .sort((a, b) => a[1].t - b[1].t).map(([id]) => id);
}

// 2026-12-22: "clear all except for the saved ones". Cards from before a set
// moment are hidden, not deleted. A batch's id starts with when it was made.
export function isCleared(batchId, before) {
  const m = /^(?:pr|p)?(\d{8,14})/.exec(String(batchId || ""));
  return Boolean(before && m && m[1].padEnd(14, "0") < String(before));
}
// The batches without wrong or cleared cards. keep: ids that stay anyway
// (saved, or in a planned session). Answers to her own questions stay too.
export function visibleBatches(batches, pulled, before, keep, fixes) {
  const gone = new Set(pulled || []);
  const saved = new Set(keep || []);
  const fix = fixes || {};                 // {card id: the parts put right}
  if (!gone.size && !before && !Object.keys(fix).length && !(batches || []).some((b) => (b.cards || []).some(dull))) return batches;
  return batches.map((b) => {
    const old = isCleared(b.id, before);
    const cards = (b.cards || []).filter((c) => !c || !(gone.has(c.id) || (dull(c) && !saved.has(c.id)) || (old && c.kind !== "answer" && !saved.has(c.id))));
    const mended = cards.map((c) => (c && fix[c.id] ? { ...c, ...fix[c.id] } : c));
    return cards.length === (b.cards || []).length && mended.every((c, i) => c === cards[i]) ? b : { ...b, cards: mended };
  });
}

// Which batches the phone keeps: every pack, and the newest laptop ones.
export function stashTrim(ids, max) {
  const packs = ids.filter((id) => String(id).startsWith("p"));
  const fixed = packs.filter((id) => !String(id).startsWith("pr"));   // 2026-12-18: robot packs don't crowd out laptop ones
  const rest = ids.filter((id) => !String(id).startsWith("p")).sort();
  return [...packs, ...rest.slice(-Math.max(1, (max || STASH_BATCHES) - fixed.length))];
}

// 2026-12-18: where the GitHub robot's cards are. On GitHub Pages
// (owner.github.io/repo/scroll/) the repo's raw files come first.
export function robotBases(hostname, pathname) {
  const out = [];
  const m = /^([a-z0-9-]+)\.github\.io$/i.exec(String(hostname || ""));
  const repo = String(pathname || "").split("/").filter(Boolean)[0];
  if (m && repo && repo !== "scroll") {
    out.push("https://raw.githubusercontent.com/" + m[1] + "/" + repo + "/main/scroll/robot/out/");
  }
  out.push("robot/out/");
  return out;
}

// Out of new cards (offline, say): go round the ones she's seen again,
// oldest first, without the ones she said she knew.
export function rerunQueue(batches, doneIds, reacted, rerunDone) {
  const all = new Map(queueFrom(batches, []).map((c) => [c.id, c]));
  const skip = new Set(rerunDone || []);
  const out = [];
  (doneIds || []).forEach((id) => {
    const c = all.get(id);
    if (c && !skip.has(id) && (reacted || {})[id] !== "knew" && c.kind !== "question") out.push(c);
  });
  return out;
}

// Keep it: it comes back after 1, 3, 7, 21 then 60 days.
export function keepNext(step, nowMs) {
  const i = Math.max(0, Math.min(KEEP_STEPS.length - 1, Number(step) || 0));
  return nowMs + KEEP_STEPS[i] * 86400000;
}
export function keepsDue(keeps, nowMs) {
  return Object.entries(keeps || {}).filter(([, k]) => k && k.due && k.due <= nowMs)
    .sort((a, b) => a[1].due - b[1].due).map(([id]) => id);
}

// French words: the word, or the word without its l' / d' (same rule as
// the laptop's scroll_learn.gloss_for).
const ELIDE = /^(l|d|j|qu|n|s|c|m|t|jusqu|lorsqu|puisqu)'/i;
export function glossFor(word, glossary) {
  const g = glossary || {};
  const w = String(word || "").toLowerCase().replace(/’/g, "'");
  if (g[w]) return g[w];
  const bare = w.replace(ELIDE, "");
  if (g[bare]) return g[bare];
  const head = ELIDE.exec(w);
  return head && g[head[0].toLowerCase()] ? g[head[0].toLowerCase()] : "";
}
// A line cut into words and the bits between them, so each word can be tapped.
export function frPieces(line) {
  const out = [];
  const re = /[A-Za-zÀ-ſŒœ]+(?:['’][A-Za-zÀ-ſŒœ]+)?/g;
  let at = 0, m;
  const text = String(line || "");
  while ((m = re.exec(text))) {
    if (m.index > at) out.push({ text: text.slice(at, m.index), word: false });
    out.push({ text: m[0], word: true });
    at = m.index + m[0].length;
  }
  if (at < text.length) out.push({ text: text.slice(at), word: false });
  return out;
}

// The Library: shelves by subject, newest first. Only cards she's been
// through count as history; the rest are "still to come".
export const SHELF_ORDER = ["Biology", "Chemistry", "Physics", "Design Technology", "Business", "Maths",
  "Geography", "French", "English"];
export function shelfOf(card) {
  if (card.kind === "story") return "French";
  if (card.subject) return card.subject;
  if (card.curious || card.kind === "convo" || card.kind === "answer") return "Curious";
  if (card.kind === "learn") return "Big ideas";
  return "Wonders";
}

// ---------------------------------------------------------------- 2026-12-22
// "linking french grammar with math? seriously?!" A link to another subject
// shows only with its reason, and never from a language. Cards written with
// the site (packs) were checked by hand, so theirs stay.
export function linksOf(card) {
  if (!card || card.subject === "French" || card.subject === "English" || card.kind === "story") return [];
  const list = (card.also || []).filter((x) => x && x !== card.subject && x !== "French" && x !== "English");
  if (card.also_why) return list.filter((x) => card.also_why[x]);
  const id = String(card.id);
  return id.startsWith("p") && !id.startsWith("pr") ? list : [];
}

// A paper written for scientists, so it needs explaining. BBC and friends don't.
const HARD_SITES = /(^|\.)(nature\.com|science\.org|cell\.com|sciencedirect\.com|pnas\.org|arxiv\.org|springer\.com|wiley\.com|thelancet\.com|plos\.org|mdpi\.com|frontiersin\.org)$/i;
export function hardRead(card) {
  return Boolean(card) && card.src_kind !== "video" && HARD_SITES.test(String(card.site || ""));
}

// The cards worth stopping for (word links, arguments, chats) come up every
// third card, instead of sitting behind a week of older ones. Papers nobody
// has explained yet go to the back.
export function weave(cards, seed) {
  const isTreat = (c) => c.kind === "think" || c.kind === "convo" || c.curious;
  const first = cards.filter((c) => c.kind === "answer");
  const treats = spreadKinds(cards.filter((c) => c.kind !== "answer" && isTreat(c)), seed);
  const last = cards.filter((c) => hardRead(c) && !c.plain);
  const back = new Set(last);
  const plain = cards.filter((c) => c.kind !== "answer" && !isTreat(c) && !back.has(c));
  const out = [...first];
  let n = 1;
  while (treats.length || plain.length) {
    out.push(treats.length && (n % 3 === 1 || !plain.length) ? treats.shift() : plain.shift());
    n += 1;
  }
  return [...out, ...last];
}
// Shuffled, then turns round the kinds, so it isn't four word links running.
function spreadKinds(cards, seed) {
  const by = new Map();
  [...cards].sort((a, b) => cardHash(a.id, seed) - cardHash(b.id, seed)).forEach((c) => {
    const k = kindWord(c);
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(c);
  });
  const out = [];
  while (by.size) for (const [k, q] of [...by]) { out.push(q.shift()); if (!q.length) by.delete(k); }
  return out;
}

// What the laptop is up to, for the bar on the phone. asked: this phone's
// last ask {at, count, subject}. Returns {text, done, goal, busy} or null.
const BUILD_STALE_MIN = 15, NOTE_MIN = 3;
export function makingWords(state, asked, nowMs) {
  const st = state || {};
  const seenAt = st.laptop_at ? new Date(st.laptop_at).getTime() : 0;
  const p = st.progress || {};
  if (st.building && nowMs - seenAt < BUILD_STALE_MIN * 60000) {
    if (!p.goal) return { text: "Your laptop is making cards", done: 0, goal: 0, busy: true };
    return { text: "Making " + (p.subject || "mixed") + " cards, " + (p.done || 0) + " of " + p.goal,
             done: Number(p.done) || 0, goal: Number(p.goal), busy: true };
  }
  if (asked && asked.at > seenAt && nowMs - asked.at < 86400000) {
    return { text: "Asked for " + asked.count + (asked.subject ? " " + asked.subject : "") + " cards. Waiting for your laptop.",
             done: 0, goal: 0, busy: false };
  }
  if (st.note && nowMs - seenAt < NOTE_MIN * 60000) return { text: st.note, done: 0, goal: 0, busy: false };
  return null;
}
export function shelvesFrom(batches, doneIds) {
  const seen = new Set(doneIds || []);
  const shelves = {};
  queueFrom(batches, []).forEach((c) => {
    const name = shelfOf(c);
    const s = shelves[name] || (shelves[name] = { name, seen: [], later: 0 });
    if (seen.has(c.id)) s.seen.push(c); else s.later += 1;
  });
  const order = (n) => { const i = SHELF_ORDER.indexOf(n); return i < 0 ? 50 + (n === "Big ideas" ? 0 : 1) : i; };
  return Object.values(shelves).sort((a, b) => order(a.name) - order(b.name) || a.name.localeCompare(b.name))
    .map((s) => ({ ...s, seen: s.seen.sort((a, b) => String(b.id).localeCompare(String(a.id))) }));
}

export function stockWords(unseen, total, state, online) {
  const bits = [unseen + " new card" + (unseen === 1 ? "" : "s") + " saved on this device"];
  if (total > unseen) bits.push((total - unseen) + " seen");
  let tail = online ? "" : " You're offline: scrolling what's saved.";
  if (state && state.building) tail = " Your laptop is making more right now.";
  else if (state && Number(state.want) > 0) tail = " " + state.want + " more on the way when your laptop's online.";
  return bits.join(", ") + "." + tail;
}


// ---------------------------------------------------------------- 2026-12-16: Learn sessions
// "card sessions where i can pick x amount of mins i have and itll just
// basically teach me and in between itll find those shorts of harry potter"
export const SESSION_MINS = [5, 10, 15, 20, 30];
export const SESSION_MIN = 2, SESSION_MAX = 90;
export const FUN_EVERY = 3;                  // a fun break after every 3 teaching cards
const SECS = { learn: 90, story: 150, think: 90, convo: 60, answer: 45, question: 30, lesson: 45, wow: 40, whimsy: 35 };

export function sessionMins(v) {
  const n = Math.round(Number(v));
  if (!Number.isFinite(n)) return 10;
  return Math.max(SESSION_MIN, Math.min(SESSION_MAX, n));
}

// Rough reading time for one card, in seconds.
export function cardSecs(card) {
  if (!card) return 0;
  if (card.kind === "fun") return Math.max(20, Math.min(180, Number(card.dur) || 60));
  if (card.kind === "breather") return 20;
  return SECS[card.kind] || 45;
}

function subjectOf(card) {
  if (card.kind === "story") return "French";
  return card.subject || (["learn", "convo", "answer"].includes(card.kind) ? shelfOf(card) : "");
}

// Every card a session could teach, with link repeats taken out.
function allCards(batches) {
  const out = [], ids = new Set(), links = new Set();
  [...(batches || [])].sort((a, b) => String(a.id).localeCompare(String(b.id))).forEach((b) => {
    (b.cards || []).forEach((c) => {
      if (!c || !c.id || ids.has(c.id)) return;
      if (c.link && links.has(c.link)) return;
      ids.add(c.id);
      if (c.link) links.add(c.link);
      out.push(c);
    });
  });
  return out;
}

// The subjects a session can be about, with how many teaching cards each has.
export function sessionSubjects(batches) {
  const n = {};
  allCards(batches).forEach((c) => {
    if (!["learn", "story", "question", "lesson", "think", "convo", "answer"].includes(c.kind)) return;
    const s = subjectOf(c);
    if (s) n[s] = (n[s] || 0) + 1;
  });
  const order = (x) => { const i = SHELF_ORDER.indexOf(x); return i < 0 ? 60 : i; };
  return Object.keys(n).sort((a, b) => order(a) - order(b) || a.localeCompare(b)).map((name) => ({ name, n: n[name] }));
}

// The session plan: teaching cards she hasn't seen first (Learn and French
// stories, then quick questions and lesson links), then kept cards that are
// due, then older Learn cards for a second look. A fun break after every
// FUN_EVERY teaching cards. Runs until the minutes are filled.
// Returns {cards, secs, fun}. A "breather" stands in when no fun is saved.
export function sessionPlan(batches, opts) {
  const o = Object.assign({ mins: 10, subject: "", done: [], keeps: {}, reacted: {}, now: Date.now(), seed: "",
                            offline: false, skip: [] }, opts || {});
  const budget = sessionMins(o.mins) * 60;
  const done = new Set(o.done || []);
  const skip = new Set(o.skip || []);   // saved for a planned session already
  // 2026-12-17: offline, only cards that work with no signal (no videos, no article links)
  const all = allCards(batches).filter((c) => !skip.has(c.id) && (!o.offline || !["fun", "lesson", "wow", "whimsy"].includes(c.kind)));
  const fits = (c) => !o.subject || subjectOf(c) === o.subject;
  const fresh = (kinds) => all.filter((c) => kinds.includes(c.kind) && !done.has(c.id) && fits(c));
  const due = new Set(keepsDue(o.keeps || {}, o.now));
  // Any subject: take turns round the subjects, so it isn't six Biology in a row
  const turns = (list) => {
    if (o.subject) return [...list].sort((a, b) => cardHash(a.id, o.seed) - cardHash(b.id, o.seed));
    const by = new Map();
    list.forEach((c) => { const k = subjectOf(c) || "?"; if (!by.has(k)) by.set(k, []); by.get(k).push(c); });
    const out = [];
    while (by.size) for (const [k, q] of [...by]) { out.push(q.shift()); if (!q.length) by.delete(k); }
    return out;
  };
  const teach = [
    ...turns(mixQueue(fresh(["learn", "story", "think", "convo", "answer"]), o.seed)),
    ...fresh(["question"]),
    ...fresh(["lesson"]),
    ...all.filter((c) => due.has(c.id) && fits(c) && c.kind !== "fun"),
    ...all.filter((c) => (c.kind === "learn" || c.kind === "story") && done.has(c.id) && !due.has(c.id)
                  && (o.reacted || {})[c.id] !== "knew" && fits(c)),
  ];
  const seenIds = new Set();
  const fun = all.filter((c) => c.kind === "fun" && !done.has(c.id));
  const out = [];
  let secs = 0, taught = 0, funN = 0, breathers = 0;
  for (const c of teach) {
    if (secs >= budget) break;
    if (seenIds.has(c.id)) continue;
    seenIds.add(c.id);
    out.push(c);
    secs += cardSecs(c);
    taught += 1;
    if (taught % FUN_EVERY === 0 && secs < budget) {
      const f = fun.shift();
      const brk = f || { id: "breather-" + (++breathers), kind: "breather" };
      out.push(brk);
      secs += cardSecs(brk);
      if (f) funN += 1;
    }
  }
  if (out.length && out[out.length - 1].kind !== "fun" && out[out.length - 1].kind !== "breather" && fun.length && taught >= 2) {
    out.push(fun.shift());          // finish on a fun one
    funN += 1;
    secs += cardSecs(out[out.length - 1]);
  }
  return { cards: out, secs, fun: funN, taught };
}

// "7:32 left"
export function timeLeftWords(endMs, nowMs) {
  const left = Math.max(0, Math.round((endMs - nowMs) / 1000));
  if (!left) return "Time's up";
  const m = Math.floor(left / 60), s = left % 60;
  return m + ":" + String(s).padStart(2, "0") + " left";
}

export function planWords(plan, mins) {
  if (!plan || !plan.taught) return "Nothing saved to learn on this yet. Try Any subject, or Make more.";
  const short = plan.secs < sessionMins(mins) * 60 * 0.8;
  return "About " + plan.taught + " card" + (plan.taught === 1 ? "" : "s") + " to learn"
    + (plan.fun ? ", " + plan.fun + " fun break" + (plan.fun === 1 ? "" : "s") : "")
    + "." + (short ? " That's everything saved for now, so it may finish early." : "");
}


// ---------------------------------------------------------------- 2026-12-17: planned sessions
// "learning sessions available offline and I can plan in advance"
export function plansSorted(plans) {
  return [...(plans || [])].sort((a, b) => a.at - b.at);
}
// "Today 5:00 pm", "Tomorrow 1:00 pm", "Sat 20 Dec, 4:30 pm"
export function whenWords(ms, nowMs) {
  const d = new Date(ms), n = new Date(nowMs);
  const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(d) - day(n)) / 86400000);
  let h = d.getHours(); const m = d.getMinutes(); const pm = h >= 12; h = h % 12 || 12;
  const t = h + ":" + String(m).padStart(2, "0") + (pm ? " pm" : " am");
  if (diff === 0) return "Today " + t;
  if (diff === 1) return "Tomorrow " + t;
  if (diff === -1) return "Yesterday " + t;
  return d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }) + ", " + t;
}
// due: from 15 minutes before its time until 6 hours after
export function planState(plan, nowMs) {
  if (nowMs < plan.at - 15 * 60000) return "later";
  if (nowMs <= plan.at + 6 * 3600000) return "now";
  return "missed";
}
// a short summary of a note or highlight for lists
export function noteLine(n) {
  const bits = [];
  if (n.text) bits.push("\u201c" + n.text + "\u201d");
  if (n.note) bits.push(n.note);
  return bits.join(": ");
}
