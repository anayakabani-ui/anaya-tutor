// Wanderwhy Scroll, the parts with no page in them (2026-11-20f), so they
// can be tested with node (test_pwa_logic.mjs). scroll.js draws.

export const NEED_MORE_AT = 5;            // "When I'm 5 cards from the end"
export const QUESTION_MIN_LETTERS = 3;    // "short answers over 2 letters accepted"
export const SESSION_GAP_MIN = 30;        // away this long and it's a new session
export const REACT_FLUSH_AT = 8;          // reactions sent up in one edit

export const KIND_WORDS = {
  wow: "Wow story", lesson: "Lesson link", question: "Quick question", whimsy: "Whimsy"
};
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
  tags.push(KIND_WORDS[card.kind] || "Card");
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
export function queueFrom(batches, doneIds) {
  const done = new Set(doneIds || []);
  const seenLinks = new Set();
  const out = [];
  [...(batches || [])].sort((a, b) => String(a.id).localeCompare(String(b.id))).forEach((batch) => {
    (batch.cards || []).forEach((card) => {
      if (!card || !card.id || done.has(card.id)) return;
      if (card.link && seenLinks.has(card.link)) return;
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

// Is it a school night after 8:30pm? Then the cap is 10.
export function capFor(settings, now, schoolNights, nightCap, nightFrom) {
  const base = Math.max(1, Number((settings || {}).cap_cards) || 30);
  const [h, m] = String(nightFrom || "20:30").split(":").map(Number);
  const late = now.getHours() > h || (now.getHours() === h && now.getMinutes() >= (m || 0));
  if (late && (schoolNights || []).includes(isoDay(now))) return Math.min(base, Number(nightCap) || 10);
  return base;
}

// The session: {started, cards, lastAt}. A long gap starts a fresh one.
// Once she's said what surprised her, the session stays shut for a 30
// minute break.
export function freshSession(session, nowMs) {
  const gap = SESSION_GAP_MIN * 60000;
  const fresh = () => ({ started: nowMs, cards: 0, lastAt: nowMs, trail: [], closed: false });
  if (!session) return fresh();
  if (session.closed) return nowMs - (session.closedAt || 0) > gap ? fresh() : session;
  if (!session.lastAt || nowMs - session.lastAt > gap) return fresh();
  return session;
}

// Why the session stops, or "" while she can carry on.
export function sessionOver(session, settings, nowMs, cap) {
  if (!session) return "";
  if (session.cards >= cap) return "cards";
  const minutes = Math.max(1, Number((settings || {}).cap_minutes) || 20);
  if (nowMs - session.started >= minutes * 60000) return "time";
  return "";
}

export function overWords(why, cap, settings) {
  if (why === "cards") return "That's " + cap + " cards for now.";
  if (why === "time") return "That's " + ((settings || {}).cap_minutes || 20) + " minutes for now.";
  return "";
}

// A quick question: anything over 2 letters is an answer. Spelling is never
// marked. "close" when it shares a real word with the model answer.
const STOP = new Set(("the a an and or of to in on for with is are was be it its that this by as at from " +
  "so do does which what when how why").split(" "));
export function wordsOf(text) {
  return String(text || "").toLowerCase().match(/[a-z0-9]+/g) || [];
}
export function checkAnswer(given, model) {
  const letters = (String(given || "").match(/[a-z]/gi) || []).length;
  if (letters < QUESTION_MIN_LETTERS) return { ok: false, close: false };
  const want = new Set(wordsOf(model).filter((w) => w.length > 3 && !STOP.has(w)).map((w) => w.slice(0, 5)));
  const got = wordsOf(given).filter((w) => w.length > 3).map((w) => w.slice(0, 5));
  const close = got.some((w) => want.has(w));
  return { ok: true, close };
}

// The comments under a card, with her replies and the cats' answers to
// them folded in. The first reply shows; the rest fold behind "N more
// replies". threads: {cardId: [{id, parent, who, text, at}]}.
export function commentsFor(card, threads) {
  const extra = (threads || {})[card.id] || [];
  return (card.comments || []).map((c) => {
    const own = [...(c.replies || [])];
    const ids = new Set([c.id, ...own.map((r) => r.id)]);
    // her replies, and the cats' answers to them, always show; the cats'
    // own back-and-forth past the first folds behind "N more replies"
    const talk = [];
    extra.forEach((r) => { if (ids.has(r.parent)) { talk.push(r); ids.add(r.id); } });
    const shown = [...own.slice(0, 1), ...talk];
    return { ...c, replies: [...own, ...talk], shown, folded: Math.max(0, own.length - 1) };
  }).sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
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
