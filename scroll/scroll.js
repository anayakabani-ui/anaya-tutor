// Wanderwhy Scroll (2026-11-20f). "A vertical scroll feed, one card per
// screen, swipe up for the next, works on phone and laptop."
//
// The laptop tutor makes every card (scroll_feed.py) and puts each batch of
// 30 up as ONE document, scroll/b_<id>, with scroll/state saying which are
// newest. This page only reads those, plus scroll/replies (the cats'
// answers to her), and sends small `edits` back: "need more", her
// new-to-me / knew-it / likes (a few at a time), her replies, what
// surprised her, and the minutes she spent ("curious"). No AI key here,
// no notifications of any kind.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
         collection, doc, onSnapshot, addDoc, setDoc, getDoc }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "../firebase-config.js";
import { SCROLL_NAME } from "./scroll-config.js";
import { cardBody, takeTurns, picksWords, shareOut, isoDay, isoNow, clock12, cardTags, lessonLine, openWords, queueFrom, needMore,
         freshSession, minutesSoFar, visibleBatches, laterEntry, laterDue, schoolNight, nightDue, nightCount, nightSum, onBreak, dayWords, checkAnswer, commentsFor, foldWords, minutesBetween,
         counterWords, endWords, CAT_NAMES, REACT_FLUSH_AT, testWords, ytId, durWords, embedUrl, safeThumb,
         hookWords, RECALL_EVERY, recallKind, recallStart, recallNext, recallPick,
         wantStock, moreCount, mixQueue, stashTrim, rerunQueue, keepNext, keepsDue, glossFor, frPieces,
         shelvesFrom, shelfOf, stockWords, MORE_DEFAULT, STOCK_WANT,
         SESSION_MINS, sessionMins, sessionPlan, sessionSubjects, timeLeftWords, planWords,
         onlySubject, feedSubjects, plansSorted, whenWords, planState, noteLine, robotBases, addActive, MAKE_SUBJECTS, planNeed,
         linksOf, hardRead, weave, makingWords, MORE_MIN, MORE_MAX } from "./scroll-logic.js";

const $ = (id) => document.getElementById(id);
function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}
function button(text, title, cls) {
  const b = el("button", cls || "", text);
  b.type = "button";
  if (title) b.title = title;
  return b;
}

// ---------------------------------------------------------------- local copy
const KEY = "wanderwhy-scroll";
function load() {
  try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; }
}
export const local = Object.assign({ done: [], reacted: {}, liked: {}, pending: [], sent: [], askedFor: "",
                              session: null, batches: {}, revealed: {}, answered: {},
                              // 2026-12-16: offline cards, Keep, French words, re-scroll
                              keeps: {}, vocab: {}, tried: {}, rerun: false, rerunDone: [], askedAt: 0,
                              moreQueued: 0,
                              learn: null,     // 2026-12-16: a Learn session, while one runs
                              learnLast: { mins: 10, subject: "" },
                              feedPicks: [],       // the subjects being scrolled, none = everything
                              breaks: [],          // 2026-12-22: [{from, to}] school breaks she's told it about
                              nightCheck: null,    // {night, times, at}: the last school-night check
                              seed: "",
                              readLater: {},   // 2026-12-17: rabbit holes / articles saved for when there's wifi
                              notYet: {},
                              later: {},       // 2026-12-22: {card id: when it comes back}, "Later" on the side
                              recall: {},      // 2026-12-24: {card id: {step, due}}, "Remember this?"
                              notes: [],       // 2026-12-17: highlights and her own notes
                              thinks: {},      // 2026-12-22: her own link or argument, per card
                              chats: {},       // how far through each group chat
                              asks: [],        // highlights she's asked about
                              reports: [],     // feedback for Claude, F1, F2...
                              outbox: [],      // edits made offline, sent when back online
                              lastAsk: null,   // the last "make cards" {at, count, subject}
                              plans: [],
                              mpower: true }, load());   // 2026-12-17: mPower button on/off     // 2026-12-17: Learn sessions planned ahead     // 2026-12-17: "haven't covered this yet", id -> when it comes back
if (!local.seed) local.seed = Math.random().toString(36).slice(2, 10);   // this phone's shuffle
function save() {
  try {
    local.done = local.done.slice(-3000);
    local.rerunDone = (local.rerunDone || []).slice(-3000);
    // 2026-12-16: every batch lives in this device's own database (stash
    // below); the quick copy here only holds the newest two, for a fast start.
    const quick = Object.keys(local.batches).filter((id) => !id.startsWith("p")).sort().slice(-2);
    const copy = { ...local, batches: Object.fromEntries(quick.map((id) => [id, local.batches[id]])) };
    localStorage.setItem(KEY, JSON.stringify(copy));
  } catch (e) { /* storage full or blocked: the feed still works */ }
}

// ---------------------------------------------------------------- 2026-12-16: the stash
// Every batch the phone has ever been sent, in IndexedDB, so the Scroll
// works with no signal. Packs (written for her, saved with the site) too.
const STASH = "wanderwhy-stash";
let stashDb = null;
function openStash() {
  if (stashDb) return Promise.resolve(stashDb);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(STASH, 1);
      req.onupgradeneeded = () => { req.result.createObjectStore("batches", { keyPath: "id" }); };
      req.onsuccess = () => { stashDb = req.result; resolve(stashDb); };
      req.onerror = () => resolve(null);
    } catch (e) { resolve(null); }
  });
}
async function stashAll() {
  const db = await openStash();
  if (!db) return [];
  return new Promise((resolve) => {
    const req = db.transaction("batches").objectStore("batches").getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => resolve([]);
  });
}
async function stashPut(batch) {
  const db = await openStash();
  if (!db) return;
  try {
    const tx = db.transaction("batches", "readwrite");
    tx.objectStore("batches").put({ ...batch, got: Date.now() });
    const keep = new Set(stashTrim(Object.keys(local.batches)));
    Object.keys(local.batches).forEach((id) => {
      if (!keep.has(id)) { tx.objectStore("batches").delete(id); delete local.batches[id]; }
    });
  } catch (e) { /* full: the cards on screen still work */ }
}
async function loadStash() {
  (await stashAll()).forEach((b) => { if (b && b.id && !local.batches[b.id]) local.batches[b.id] = { id: b.id, v: b.v || 1, cards: b.cards || [] }; });
  cardIndex = null;    // 2026-12-17: stale index meant saved pack cards had no side buttons
}
function online() { return navigator.onLine !== false; }

let cloud = null;            // {db, base}
let state = {};              // scroll/state
let threads = {};            // scroll/replies
let drawnIds = [];           // card ids on the page, in order
let visibleSince = 0;        // for curious time

function toast(text) {
  const t = $("toast");
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { t.hidden = true; }, 3200);
}

// ---------------------------------------------------------------- to the laptop
async function sendEdit(edit) {
  if (!cloud) return false;
  try {
    const now = new Date();
    await addDoc(collection(cloud.db, cloud.base + "edits"),
                 { kind: "scroll", at: isoNow(now) + "." + String(now.getMilliseconds()).padStart(3, "0"), ...edit });
    // Only "changed": this page must not move the tutor website's address.
    await setDoc(doc(cloud.db, cloud.base + "meta/inbox"), { changed: isoNow(now) }, { merge: true });
    return true;
  } catch (e) {
    return false;
  }
}

// 2026-12-22: sent now, or kept and sent when there's signal.
async function sendOrKeep(edit) {
  if (online() && await sendEdit(edit)) return true;
  local.outbox = [...(local.outbox || []), edit].slice(-300);
  save();
  return false;
}

let beatAt = 0;
async function beat() {      // the laptop looks more often while this is open
  if (!cloud || document.visibilityState !== "visible" || Date.now() - beatAt < 29000) return;
  beatAt = Date.now();
  try { await setDoc(doc(cloud.db, cloud.base + "meta/inbox"), { open: isoNow(new Date()) }, { merge: true }); }
  catch (e) { beatAt = 0; }
}
setInterval(beat, 30000);

async function flushReactions(force) {
  if (!local.pending.length || (!force && local.pending.length < REACT_FLUSH_AT)) return;
  const items = local.pending.slice(0, 200);
  if (await sendEdit({ do: "react", items })) {
    local.pending = local.pending.slice(items.length);
    save();
  }
}

function react(card, what, comment) {
  local.pending.push({ card: card.id, what, comment: comment || "", at: isoNow(new Date()) });
  save();
  flushReactions(false);
}

// ---------------------------------------------------------------- the session
function sessionNow() {
  const was = local.session;
  local.session = freshSession(local.session, Date.now());
  if (local.session !== was) save();
  return local.session;
}

function logTime(force) {
  const s = local.session;
  if (!visibleSince || !s) return;
  const minutes = minutesBetween(visibleSince, Date.now());
  if (!force && minutes < 0.5) return;
  const from = new Date(visibleSince), to = new Date();
  visibleSince = document.visibilityState === "visible" ? Date.now() : 0;
  if (minutes >= 0.1) sendEdit({ do: "time", minutes, day: isoDay(from), from: isoNow(from), to: isoNow(to) });
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") { visibleSince = Date.now(); beatAt = 0; beat();
    if (packsAt && Date.now() - packsAt > 5 * 60000) loadPacks(); }   // 2026-12-22: reopened from the background gets fixes too
  else { logTime(true); flushReactions(true); }
});
window.addEventListener("pagehide", () => { logTime(true); flushReactions(true); });

// ---------------------------------------------------------------- drawing
// 2026-12-22: cards found to be wrong are listed in packs/index.json ("pulled")
// and disappear from every phone. "cleared" there hides everything older.
function batchesList() {
  return visibleBatches(Object.values(local.batches), local.pulled, local.cleared, [...Object.keys(local.keeps || {}), ...plannedIds(),
    ...Object.keys(local.later || {})], local.fixes);
}
let cardIndex = null;        // id -> card, rebuilt when a batch comes in
function cardsById() {
  if (!cardIndex) {
    cardIndex = new Map(queueFrom(batchesList(), []).map((c) => [c.id, c]));
    batchesList().forEach((b) => (b.cards || []).forEach((c) => {   // fun breaks too (Learn sessions)
      if (c && c.id && c.kind === "fun" && !cardIndex.has(c.id)) cardIndex.set(c.id, c);
    }));
  }
  return cardIndex;
}
function batchIn(batch) {
  local.batches[batch.id] = batch;
  cardIndex = null;
  if (!$("home").hidden) setTimeout(drawHome, 0);   // home page counts stay right
  stashPut(batch);
}

function cardNode(card) {
  const now = new Date();
  const box = el("article", "card " + (card.kind || ""));
  box.dataset.id = card.id;
  box.dataset.subject = shelfOf(card);            // 2026-12-22: each subject has its own colour
  const tags = el("div", "tags");
  cardTags(card, now).forEach((t, i) => {
    const tag = el("span", "tag" + (i === 0 ? " kind" : "") + (t.startsWith("test") ? " test" : ""), t);
    tag.title = i === 0 ? "What kind of card this is" : t.startsWith("test") ? "Your test, from the tutor"
      : t === card.code ? (card.kind === "question" ? "Course point " + card.code : "Spec point " + card.code + ": " + (card.spec_text || "")) : "Subject";
    tags.append(tag);
  });
  box.append(tags);
  if (local.later && local.later[card.id] && local.later[card.id].back) box.prepend(el("p", "back-again", "You said later. Here it is."));
  if (card.kind === "question") return questionNode(card, box);
  if (local.keeps[card.id] && keepsDue(local.keeps, Date.now()).includes(card.id)) {
    box.prepend(el("p", "back-again", "Back for another look. You kept this one."));
  }
  if (card.kind === "story") return storyNode(card, box);
  if (card.kind === "think") return thinkNode(card, box);
  if (card.kind === "convo") return convoNode(card, box);
  if (card.kind === "answer") return answerNode(card, box);
  const media = mediaNode(card);
  if (media) box.prepend(media);           // the picture sits on top, above the tags
  const line = lessonLine(card, now);
  if (line) box.append(el("p", "lesson-line", line));
  box.append(el("h2", "headline", card.title || card.headline || ""));
  const hook = hookWords(card);                  // "" when it only repeats the title
  if (hook) box.append(el("p", "hook", hook));
  if (card.kind === "learn") learnBits(card, box);
  if (card.plain) plainBits(card, box);
  const source = el("p", "source", card.source ? "From " + card.source : "");
  if (card.published) {
    const d = new Date(card.published);
    if (!isNaN(d)) source.textContent += ", " + d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  }
  box.append(source);
  if (card.link) {
    const open = el("a", "open", card.kind === "learn" ? "Down the rabbit hole" : openWords(card));
    open.href = card.link;
    open.target = "_blank";
    open.rel = "noopener noreferrer";
    open.title = "Opens " + (card.source || "the source") + " in a new tab";
    if (card.src_kind === "video") {
      // the laptop lets a Scroll video through without counting it as YouTube time
      open.addEventListener("click", () => sendEdit({ do: "watch", card: card.id, title: card.title || "" }));
    }
    const linkRow = el("div", "row");
    linkRow.append(open, laterButton(card));
    if (hardRead(card) && !card.plain) {          // 2026-12-22: a paper nobody's explained yet
      const explain = button("Explain it", "Asks for this one in plain English. It comes back as a card.");
      explain.addEventListener("click", () => {
        askAbout(card, card.title || "", "What is this paper about, in plain English?");
        explain.disabled = true;
        explain.textContent = "Asked";
      });
      linkRow.append(explain);
    }
    box.append(linkRow);
  }
  if (card.kind === "fun") return box;      // a fun break: just the video
  const react = el("div", "row react");
  const was = local.reacted[card.id];
  const isNew = button("New to me", "Didn't know this. Counts towards your new-to-me total.", was === "new" ? "on" : "");
  const knew = button("Knew it", "Already knew it. You won't get this angle again, and this spec point rests a week.",
                      was === "knew" ? "on" : "");
  isNew.addEventListener("click", () => setReaction(card, "new", isNew, knew));
  knew.addEventListener("click", () => setReaction(card, "knew", knew, isNew));
  react.append(isNew, knew);            // 2026-12-16: Save sits on the side rail now
  if (card.spec_text || (card.subject && card.kind === "learn")) react.append(notYetButton(card));
  box.append(react);
  if (card.spec_text) {
    const spec = el("p", "spec", (card.code ? card.code + ": " : "") + card.spec_text);
    spec.title = "The spec point this card is about";
    box.append(spec);
  }
  // 2026-12-16: comments open from the side rail, like YouTube
  return box;
}

// ---------------------------------------------------------------- 2026-12-22: new card types
function part(head, text, cls) {
  const box = el("div", "learn-part" + (cls ? " " + cls : ""));
  box.append(el("h3", "", head), el("p", "", text));
  return box;
}

function reactRow(card, yes, no) {
  const was = local.reacted[card.id];
  const row = el("div", "row react");
  const isNew = button(yes, "Counts towards your new-to-me total.", was === "new" ? "on" : "");
  const knew = button(no, "Already knew it", was === "knew" ? "on" : "");
  isNew.addEventListener("click", () => setReaction(card, "new", isNew, knew));
  knew.addEventListener("click", () => setReaction(card, "knew", knew, isNew));
  row.append(isNew, knew);
  return row;
}

// A paper from Nature and friends, said in normal words.
function plainBits(card, box) {
  const p = card.plain;
  box.append(part("In plain English", p.gist, "joins"));
  if ((p.words || []).length) {
    const words = el("dl", "words");
    p.words.forEach((w) => words.append(el("dt", "", w.w), el("dd", "", w.m)));
    box.append(words);
  }
  if (p.matters) box.append(part("Why anyone cares", p.matters));
  if (p.title_only) box.append(el("p", "hint left", "Worked out from the title. The paper's own summary wasn't available."));
}

const THINK_BOX = {
  hook: ["What does it remind you of? Your own link sticks best.", "Save my link", "My link", "Show me one"],
  scenario: ["Argue it. One thing from the book beats three opinions.", "Save and see both sides", "My argument"],
  poem: ["What do you notice?", "Save and compare", "What I noticed"],
};
// French out loud, with the phone's own voice.
function sayFrench(text) {
  try {
    const u = new SpeechSynthesisUtterance(String(text).replace(/\s*\/\s*/g, ", "));
    const voices = speechSynthesis.getVoices().filter((v) => /^fr/i.test(v.lang));
    u.voice = voices.find((v) => /fr.FR/i.test(v.lang)) || voices[0] || null;
    u.lang = "fr-FR";
    u.rate = 0.85;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } catch (e) { toast("This phone can't read it out."); }
}

function listenButton(text, label) {
  const b = button("Listen", label, "ghost listen");
  b.addEventListener("click", () => sayFrench(text));
  return b;
}

// 2026-12-23: "This should've been taught first, I never knew the word's meaning".
// Meaning, sound, sentence and spelling. The link comes after.
function teachWord(card) {
  const box = el("div", "teach");
  const parts = (card.reveal || []).filter((r) => r.h !== "One way to link it");
  const order = ["It means", "In a sentence", "Spelling"];
  parts.sort((a, b) => (order.indexOf(a.h) + 9) % 9 - (order.indexOf(b.h) + 9) % 9);
  parts.forEach((r) => {
    box.append(part(r.h, r.p, r.h === "It means" ? "means" : ""));
    if (r.h === "In a sentence" && window.speechSynthesis) box.append(listenButton((card.vocab || {}).line || r.p.split(" (")[0], "Hear the sentence in French"));
  });
  return box;
}

// Your idea first, then the reveal. What you write goes in My notes.
function thinkNode(card, box) {
  const [hint, saveWords, , skipWords] = THINK_BOX[card.form] || THINK_BOX.poem;
  const word = card.form === "hook";
  const kept = local.keeps[card.id];
  const mine = local.thinks[card.id] || { text: "", choice: "", open: false };
  const again = Boolean(kept && kept.due <= Date.now());             // back for a second look: have a go first
  const open = mine.open && !again;
  box.append(el("h2", "headline" + (word ? " fr-word" : ""), card.title || ""));
  if (word) {
    if (window.speechSynthesis) box.append(listenButton(card.title || "", "Hear the word in French"));
    if (again) {
      const b = button("Remember it? Check", "Shows what it means", "ghost");
      b.addEventListener("click", () => b.replaceWith(teachWord(card)));
      box.append(b);
    } else box.append(teachWord(card));
    box.append(el("h3", "stick", "Now make it stick"));
  }
  if (card.about) box.append(el("p", "source", card.about));
  if (card.scene) box.append(el("p", "hook", card.scene));
  if ((card.verse || []).length) {
    const verse = el("blockquote", "verse");
    card.verse.forEach((line) => verse.append(el("p", "", line)));
    box.append(verse);
  }
  box.append(el("p", "ask", card.ask || ""));
  let choice = mine.choice;
  if ((card.choices || []).length) {
    const row = el("div", "row chips");
    card.choices.forEach((c) => {
      const b = button(c, "Pick a side", "chip" + (c === choice ? " on" : ""));
      b.addEventListener("click", () => {
        choice = c;
        row.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
      });
      row.append(b);
    });
    box.append(row);
  }
  const area = el("textarea", "think-box");
  area.rows = 2;
  area.maxLength = 900;
  area.placeholder = word ? "My link" : "Type here";                 // short, so big text never cuts it off
  area.setAttribute("aria-label", hint);
  area.value = open || !kept ? mine.text : "";
  const reveal = el("div", "reveal");
  const show = () => {
    reveal.replaceChildren(...(card.reveal || []).filter((r) => !word || r.h === "One way to link it")
      .map((r) => part(r.h, r.p, word ? "joins" : "")));
    reveal.append(reactRow(card, "New to me", "Knew it"));
  };
  const go = button(saveWords, "Saves yours to Library > My notes", "primary");
  const skip = button(skipWords || "Just show me", "Skip straight to it", "ghost");
  go.addEventListener("click", () => {
    const text = area.value.trim();
    if (!text && !choice) { toast("Have a go first, even a silly one."); area.focus(); return; }
    keepThink(card, text, choice);
    show();
    skip.hidden = true;
    toast("Saved to My notes.");
  });
  skip.addEventListener("click", () => {
    local.thinks[card.id] = { text: area.value.trim(), choice, open: true };
    save();
    show();
    skip.hidden = true;
  });
  const row = el("div", "row");
  row.append(go, skip);
  box.append(el("p", "hint left think-hint", hint), area, row, reveal);
  if (open) { show(); skip.hidden = true; }
  return box;
}

function keepThink(card, text, choice) {
  local.thinks[card.id] = { text, choice, open: true };
  const label = (THINK_BOX[card.form] || THINK_BOX.poem)[2];
  const said = [choice, text].filter(Boolean).join(". ");
  local.notes = (local.notes || []).filter((n) => !(n.think && n.card === card.id));     // an edit replaces the old one
  addNote(card, card.form === "hook" ? card.title : card.ask, label + ": " + said, { think: true });
  if (card.vocab && card.vocab.fr) {                 // the word and her link sit together in My French words
    const fr = card.vocab.fr.toLowerCase();
    if (!local.vocab[fr]) saveWord(fr, card.vocab.en, card, card.vocab.line);
    local.vocab[fr].mine = text;
    save();
  }
}

// Texts between the cast. Tap for the next message.
const CAST_COLOUR = { Zayd: "c0", Noor: "c1", Lucas: "c2", Mamie: "c3" };
function convoNode(card, box) {
  const lines = card.lines || [];
  box.append(el("h2", "headline", card.title || ""));
  if (lines.some((ln) => ln.fr)) box.append(el("p", "hint left", "Tap a French word for what it means, or EN for the whole message."));
  const chat = el("div", "chat");
  const me = lines.length > 1 ? (lines.find((ln) => ln.who !== lines[0].who) || {}).who : "";   // the one who answers sits on the right
  let shown = Math.max(2, Math.min(lines.length, local.chats[card.id] || 2));
  const foot = el("div", "row chat-foot");
  const end = el("div");
  const bubble = (ln, i) => {
    const row = el("div", "msg " + (CAST_COLOUR[ln.who] || "c0") + (ln.who === me ? " mine" : ""));
    if (!i || lines[i - 1].who !== ln.who) row.append(el("span", "speaker", ln.who));
    if (!ln.fr) { row.append(el("p", "", ln.text)); return row; }
    // 2026-12-22: French messages. Tap a word for its meaning, EN for the line.
    const p = frLine(ln.text, card, card.glossary);
    if (ln.en) {
      const en = el("span", "en", ln.en);
      en.hidden = true;
      const eye = button("EN", "Show this message in English", "ghost eye");
      eye.addEventListener("click", (e) => { e.stopPropagation(); en.hidden = !en.hidden; eye.classList.toggle("on", !en.hidden); });
      p.append(eye, en);
    }
    row.append(p);
    return row;
  };
  const finish = () => {
    foot.replaceChildren();
    end.replaceChildren(part("The actual fact", card.point || "", "joins"), reactRow(card, "New to me", "Knew it"));
  };
  const next = (all) => {
    const to = all ? lines.length : Math.min(lines.length, shown + 1);
    for (; shown < to; shown++) chat.append(bubble(lines[shown], shown));
    local.chats[card.id] = shown;
    save();
    if (shown >= lines.length) finish();
    box.scrollTo({ top: box.scrollHeight, behavior: "smooth" });
  };
  lines.slice(0, shown).forEach((ln, i) => chat.append(bubble(ln, i)));
  if (shown < lines.length) {
    const more = button("Next message", "Or tap the chat", "primary");
    more.addEventListener("click", () => next(false));
    const all = button("Show it all", "Every message at once", "ghost");
    all.addEventListener("click", () => next(true));
    foot.append(more, all);
    chat.addEventListener("click", () => {
      const sel = document.getSelection();
      if (shown < lines.length && (!sel || sel.isCollapsed)) next(false);
    });
  } else finish();
  box.append(chat, foot, end);
  return box;
}

function answerNode(card, box) {
  box.append(el("h2", "headline", card.title || ""));
  if (card.quote) box.append(el("blockquote", "verse", "\u201c" + card.quote + "\u201d"));
  if (card.asked) box.append(el("p", "source", "You asked: " + card.asked));
  box.append(part("The answer", card.core || ""));
  if (card.joins) box.append(part("How it works", card.joins, "joins"));
  if (card.example) box.append(part("For example", card.example));
  const from = card.from_card && cardById(card.from_card);
  const row = reactRow(card, "Makes sense", "Knew it");
  if (from) {
    const back = button("The card it came from", "Opens it in the Library", "ghost");
    back.addEventListener("click", () => openCard(from));
    row.append(back);
  }
  box.append(row);
  return box;
}

function openCard(card, back) {
  openLibrary(back || shelfOf(card));
  $("library-body").replaceChildren(cardNode(card));
  $("library-back").onclick = () => openLibrary(back || shelfOf(card));
}

// ---------------------------------------------------------------- 2026-12-16: Learn cards
function learnBits(card, box) {
  [["Why you should care", "why"], ["The idea", "core"], ["How it all links up", "joins"], ["Real life", "example"]].forEach(([label, key]) => {
    if (!card[key]) return;
    const part = el("div", "learn-part" + (key === "joins" ? " joins" : ""));   // 2026-12-18: the step that ties it together
    part.append(el("h3", "", label), el("p", "", card[key]));
    box.append(part);
  });
  if (card.try || card.practice) {
    const part = el("div", "learn-part try");
    if (card.try) part.append(el("h3", "", "Try this"), el("p", "", card.try));
    if (card.practice) part.append(el("h3", "", "Practise it"), el("p", "", card.practice));
    const row = el("div", "row");
    const tried = (local.tried[card.id] || []);
    const note = el("p", "hint left", tried.length ? triedWords(tried) : "");
    const ok = button("Tried it, it worked", "Counts as a win. It'll come back less often.");
    const flop = button("Tried it, it flopped", "That's fine. Failure is real, and it still taught you something.", "ghost");
    const mark = (how) => {
      local.tried[card.id] = [...(local.tried[card.id] || []), how].slice(-10);
      react(card, how === "ok" ? "tried_ok" : "tried_flop");
      if (how === "ok" && local.keeps[card.id]) local.keeps[card.id].step = (local.keeps[card.id].step || 0) + 1;
      save();
      note.textContent = triedWords(local.tried[card.id]);
      toast(how === "ok" ? "Nice. That's one in the bank." : "Fair. Not everything works every time. Try it once more another day.");
    };
    ok.addEventListener("click", () => mark("ok"));
    flop.addEventListener("click", () => mark("flop"));
    row.append(ok, flop);
    part.append(row, note);
    box.append(part);
  }
  if (card.keyword) {
    const k = el("p", "spec", "Key idea: " + card.keyword);
    box.append(k);
  }
  alsoRow(card, box);
}

// "link it to biology, see like this linked across subjects"
function alsoRow(card, box) {
  const also = linksOf(card);
  if (!also.length) return;
  if (card.also_why) {                 // 2026-12-22: a link has to say why
    also.forEach((sub) => box.append(part("Also in " + sub, card.also_why[sub])));
    return;
  }
  const row = el("div", "row also");
  row.append(el("span", "muted small", "Also links to"));
  also.forEach((sub) => {
    const b = button(sub, "See " + sub + " in your Library, this card included", "chip");
    b.addEventListener("click", () => openLibrary(sub));
    row.append(b);
  });
  box.append(row);
}

// "save the link part so I can go down the rabbit hole later when I have wifi"
function laterButton(card) {
  const on = () => Boolean(local.readLater[card.id]);
  const b = button(on() ? "Saved for later" : "Save for later", "Keeps the link in Library > Read later, for when you've got wifi", on() ? "on" : "ghost");
  b.addEventListener("click", () => {
    if (on()) { delete local.readLater[card.id]; toast("Taken out of Read later."); }
    else {
      local.readLater[card.id] = { at: Date.now(), title: card.title || card.headline || "", link: card.link,
                                   subject: card.subject || (card.kind === "story" ? "French" : ""), also: linksOf(card),
                                   what: card.kind === "learn" ? "Rabbit hole: " + (card.rabbit || card.keyword || "") : (card.source || "Article") };
      react(card, "later");
      floatUp(b, "Saved");
      toast(online() ? "Saved to Read later." : "Saved. Open it from Library > Read later when you've got wifi.");
    }
    b.textContent = on() ? "Saved for later" : "Save for later";
    b.className = on() ? "on" : "ghost";
    save();
  });
  return b;
}

// "I haven't covered this in maths yet. Should be able to say learn it again"
const NOT_YET_DAYS = 14;
function notYetButton(card) {
  const b = button("Not covered yet", "Hides it for now. It comes back in " + NOT_YET_DAYS + " days, and your laptop leaves this topic alone till then.", "ghost");
  b.addEventListener("click", () => {
    local.notYet[card.id] = Date.now() + NOT_YET_DAYS * 86400000;
    if (!local.done.includes(card.id)) local.done.push(card.id);
    react(card, "notyet");
    save();
    toast("Got it. It'll come back in two weeks, once you've had the lesson.");
    const sl = b.closest(".slot");
    const feed = $("feed");
    if (sl && sl.nextElementSibling) feed.scrollTo({ top: sl.nextElementSibling.offsetTop, behavior: "smooth" });
  });
  return b;
}
function triedWords(list) {
  const ok = list.filter((x) => x === "ok").length, flop = list.length - ok;
  return "Tried " + list.length + (list.length === 1 ? " time" : " times") + ": " + ok + " worked, " + flop + " flopped.";
}

function keepButton(card) {
  const kept = Boolean(local.keeps[card.id]);
  const b = button(kept ? "Kept" : "Keep", "Keep it: it comes back to you after 1, 3, 7, 21 and 60 days, and it's in your Library.",
                   kept ? "on" : "");
  b.addEventListener("click", () => {
    if (local.keeps[card.id]) {
      delete local.keeps[card.id];
      react(card, "unkeep");
      b.textContent = "Keep";
      b.classList.remove("on");
      toast("Taken out of Kept.");
    } else {
      local.keeps[card.id] = { at: Date.now(), step: 0, due: keepNext(0, Date.now()) };
      react(card, "keep");
      b.textContent = "Kept";
      b.classList.add("on");
      floatUp(b, "Kept");
      toast("Kept. It'll come back tomorrow, then less and less.");
    }
    save();
  });
  return b;
}

// ---------------------------------------------------------------- 2026-12-16: French stories
// "like a classic duolingo story": speech bubbles, tap (or hover) any word
// for its meaning, save the good ones.
let wordPop = null;
function closeWordPop() { if (wordPop) { wordPop.remove(); wordPop = null; } }
document.addEventListener("click", (e) => { if (wordPop && !e.target.closest(".word, .word-pop")) closeWordPop(); });

function showWord(span, word, meaning, card, line) {
  closeWordPop();
  const pop = el("div", "word-pop");
  pop.append(el("strong", "", word), el("span", "", meaning || "No meaning saved for this one."));
  if (meaning) {
    const key = word.toLowerCase().replace(/\u2019/g, "'");
    const has = Boolean(local.vocab[key]);
    const save1 = button(has ? "Saved" : "Save word", "Adds it to My French words in your Library", has ? "on" : "primary");
    save1.addEventListener("click", (e) => {
      e.stopPropagation();
      saveWord(key, meaning, card, line);
      save1.textContent = "Saved";
      save1.className = "on";
    });
    pop.append(save1);
  }
  document.body.append(pop);
  const r = span.getBoundingClientRect();
  const w = Math.min(260, window.innerWidth - 20);
  pop.style.width = w + "px";
  pop.style.left = Math.max(10, Math.min(window.innerWidth - w - 10, r.left + r.width / 2 - w / 2)) + "px";
  pop.style.top = (r.bottom + 8 + pop.offsetHeight > window.innerHeight ? r.top - pop.offsetHeight - 8 : r.bottom + 8) + "px";
  wordPop = pop;
}

function saveWord(fr, en, card, line) {
  if (local.vocab[fr]) return;
  local.vocab[fr] = { en, card: card ? card.id : "", line: line || "", at: isoNow(new Date()) };
  save();
  sendEdit({ do: "vocab", fr, en, card: card ? card.id : "", line: line || "" }).then((ok) => {
    if (!ok) { local.vocabQueue = [...(local.vocabQueue || []), fr]; save(); }
  });
  toast("Saved to My French words.");
}

function frLine(text, card, glossary) {
  const p = el("p", "fr");
  frPieces(text).forEach((piece) => {
    if (!piece.word) { p.append(document.createTextNode(piece.text)); return; }
    const meaning = glossFor(piece.text, glossary);
    const w = el("span", "word" + (meaning ? "" : " plain"), piece.text);
    if (meaning) {
      w.tabIndex = 0;
      w.title = meaning;
      w.addEventListener("click", (e) => { e.stopPropagation(); showWord(w, piece.text, meaning, card, text); });
      w.addEventListener("keydown", (e) => { if (e.key === "Enter") showWord(w, piece.text, meaning, card, text); });
    }
    p.append(w);
  });
  return p;
}

function storyNode(card, box) {
  box.append(el("h2", "headline", card.title || "Une histoire"));
  if (card.title_en) box.append(el("p", "source", card.title_en + (card.unit ? ". " + card.unit : "")));
  box.append(el("p", "hint left", "Tap any word for what it means. Tap EN to see a line in English."));
  const cast = {};
  (card.lines || []).forEach((ln) => {
    const who = ln.who || "";
    if (who && !(who in cast)) cast[who] = Object.keys(cast).length % 3;
    const row = el("div", "bubble-row" + (who ? " c" + cast[who] : " narrate"));
    if (who) row.append(el("span", "face", who.slice(0, 1).toUpperCase()));
    const bubble = el("div", "bubble");
    if (who) bubble.append(el("span", "speaker", who));
    bubble.append(frLine(ln.fr, card, card.glossary));
    const en = el("p", "en", ln.en || "");
    en.hidden = true;
    const eye = button("EN", "Show this line in English", "ghost eye");
    eye.addEventListener("click", () => { en.hidden = !en.hidden; eye.classList.toggle("on", !en.hidden); });
    bubble.append(en);
    row.append(bubble, eye);
    box.append(row);
  });
  if ((card.phrases || []).length) {
    const part = el("div", "learn-part");
    part.append(el("h3", "", "Steal these for speaking and writing"));
    card.phrases.forEach((ph) => {
      const r = el("div", "phrase");
      r.append(el("strong", "", ph.fr), el("span", "", " " + ph.en + (ph.why ? ". " + ph.why : "")));
      const key = String(ph.fr || "").toLowerCase();
      const sv = button(local.vocab[key] ? "Saved" : "Save", "Adds it to My French words", local.vocab[key] ? "on" : "ghost");
      sv.addEventListener("click", () => { saveWord(key, ph.en, card, ph.fr); sv.textContent = "Saved"; sv.className = "on"; });
      r.append(sv);
      part.append(r);
    });
    box.append(part);
  }
  if (card.question) {
    const part = el("div", "learn-part");
    part.append(el("h3", "", "Quick check"), el("p", "", card.question));
    const ans = el("p", "answer", card.answer || "");
    ans.hidden = !local.revealed[card.id];
    const show = button(ans.hidden ? "Show answer" : "Hide answer", "Have a go first", "ghost");
    show.addEventListener("click", () => {
      local.revealed[card.id] = !local.revealed[card.id];
      ans.hidden = !local.revealed[card.id];
      show.textContent = ans.hidden ? "Show answer" : "Hide answer";
      save();
    });
    part.append(show, ans);
    box.append(part);
  }
  const react1 = el("div", "row react");
  const was = local.reacted[card.id];
  const isNew = button("Learnt something", "New words for you. Counts towards your new-to-me total.", was === "new" ? "on" : "");
  const knew = button("Too easy", "Knew all of it", was === "knew" ? "on" : "");
  isNew.addEventListener("click", () => setReaction(card, "new", isNew, knew));
  knew.addEventListener("click", () => setReaction(card, "knew", knew, isNew));
  react1.append(isNew, knew);
  box.append(react1);
  return box;
}

// 2026-11-30: a proper picture on top. A video plays right here.
function mediaNode(card) {
  const thumb = safeThumb(card.thumb);
  if (!thumb) return null;
  const video = card.src_kind === "video" && ytId(card.link);
  const box = el(video ? "button" : "a", "media" + (video ? " video" : ""));
  const img = el("img");
  img.src = thumb;
  img.alt = "";
  img.loading = "lazy";
  img.referrerPolicy = "no-referrer";
  img.addEventListener("error", () => box.remove());
  box.append(img);
  if (video) {
    box.type = "button";
    box.title = "Play it here";
    box.setAttribute("aria-label", "Play " + (card.title || "the video"));
    box.append(el("span", "play", "\u25B6"));
    const dur = durWords(card.dur);
    if (dur) box.append(el("span", "dur", dur));
    box.addEventListener("click", () => {
      const frame = el("iframe", "player");
      frame.src = embedUrl(card.link);
      frame.title = card.title || "Video";
      frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      box.replaceWith(frame);
    });
  } else {
    box.href = card.link;
    box.target = "_blank";
    box.rel = "noopener noreferrer";
    box.title = "Opens " + (card.source || "the source") + " in a new tab";
  }
  return box;
}

// A little "+1" that floats up off the button (the Highlit touch).
function floatUp(from, text) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const r = from.getBoundingClientRect();
  const f = el("span", "float-up", text);
  f.style.left = (r.left + r.width / 2) + "px";
  f.style.top = r.top + "px";
  document.body.append(f);
  setTimeout(() => f.remove(), 900);
}

function setReaction(card, what, on, off) {
  if (local.reacted[card.id] === what) return;
  local.reacted[card.id] = what;
  on.classList.add("on");
  off.classList.remove("on");
  react(card, what);
  if (what === "new") {
    state.new_count = (Number(state.new_count) || 0) + 1;
    drawCounter();
    floatUp(on, "+1 new");
  }
  toast(what === "new" ? "Nice. Added to your new-to-me total." : "Got it. That angle won't come back.");
}

function questionNode(card, box) {
  box.append(el("h2", "headline", card.question || card.headline || ""));
  const was = local.answered[card.id];
  const form = el("form", "qbox");
  const input = el("input");
  input.placeholder = "Your answer";
  input.title = "Words or numbers. Spelling doesn't count.";
  input.value = was || "";
  const go = button("Check", "See the book's answer", "primary");
  go.type = "submit";
  form.append(input, go);
  const out = el("div");
  const show = (given) => {
    const got = checkAnswer(given, card.answer);
    if (!got.ok) { toast("Type a bit more, then check."); return false; }
    out.replaceChildren();
    const model = el("div", "model");
    model.append(el("strong", "", got.close ? "Spot on. The book says:" : "Here's the book's answer:"));
    model.append(el("span", "", card.answer || ""));
    out.append(model);
    // 2026-12-19: the course point can give the answer away, so it shows only after
    if (card.spec_text && !out.querySelector(".spec")) out.append(el("p", "spec", (card.code ? card.code + ": " : "") + card.spec_text));
    return true;
  };
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (show(input.value)) { local.answered[card.id] = input.value.slice(0, 200); save(); }
  });
  box.append(form, out);
  if (was) show(was);
  if (card.code) box.append(el("p", "spec", "From " + card.code));   // which module, never the wording
  if (card.spec_text || card.subject) { const r = el("div", "row react"); r.append(notYetButton(card)); box.append(r); }
  return box;
}

function commentsNode(card) {
  const wrap = el("section", "comments");
  const mine = local.sent.filter((s) => s.card === card.id);
  const merged = { ...threads };
  if (mine.length) {
    merged[card.id] = [...(threads[card.id] || [])];
    mine.forEach((m) => {
      if (!merged[card.id].some((r) => r.who === "anaya" && r.text === m.text)) {
        merged[card.id].push({ id: m.id, parent: m.comment, who: "anaya", text: m.text, at: m.at, queued: true });
      }
    });
  }
  const list = commentsFor(card, merged);
  if (!list.length) return wrap;
  list.forEach((c) => wrap.append(commentNode(card, c)));
  return wrap;
}

function whoName(who) { return who === "anaya" ? "You" : CAT_NAMES[who] || who; }

function commentNode(card, c) {
  const node = el("div", "comment");
  const head = el("div");
  head.append(el("span", "who", whoName(c.who)));
  if (c.pinned) {
    const pin = el("span", "pin", "Pinned");
    pin.title = "Jayfeather's challenge";
    head.append(pin);
  }
  node.append(head, el("p", "", c.text));
  if (c.answer) {
    const key = c.id;
    const reveal = button(local.revealed[key] ? "Hide answer" : "Show answer", "Tap when you've had a go", "");
    const answer = el("p", "answer", c.answer);
    answer.hidden = !local.revealed[key];
    reveal.addEventListener("click", () => {
      local.revealed[key] = !local.revealed[key];
      answer.hidden = !local.revealed[key];
      reveal.textContent = local.revealed[key] ? "Hide answer" : "Show answer";
      save();
    });
    node.append(answer);
    node.append(toolsRow(card, c, reveal));
  } else {
    node.append(toolsRow(card, c));
  }
  const replies = el("div");
  const drawReplies = (all) => {
    replies.replaceChildren();
    (all ? c.replies : c.shown).forEach((r) => {
      const rn = el("div", "comment reply" + (r.who === "anaya" ? " mine" : ""));
      rn.append(el("span", "who", whoName(r.who)), el("p", "", r.text));
      if (r.queued) rn.append(el("span", "queued", "Sent. Your laptop answers on its next look."));
      replies.append(rn);
    });
    if (!all && c.folded) {
      const more = button(foldWords(c.folded), "Show the rest of the replies", "ghost");
      more.addEventListener("click", () => drawReplies(true));
      replies.append(more);
    }
  };
  drawReplies(false);
  node.append(replies);
  return node;
}

function toolsRow(card, c, extra) {
  const tools = el("div", "tools");
  const key = card.id + "|" + c.id;
  const like = button(local.liked[key] ? "Liked" : "Like", "Like this comment", local.liked[key] ? "liked" : "");
  like.addEventListener("click", () => {
    local.liked[key] = !local.liked[key];
    like.textContent = local.liked[key] ? "Liked" : "Like";
    like.classList.toggle("liked", local.liked[key]);
    react(card, local.liked[key] ? "like" : "unlike", c.id);
  });
  const reply = button("Reply", "Reply to " + whoName(c.who) + ". They answer when your laptop next looks.");
  reply.addEventListener("click", () => {
    if (tools.nextSibling && tools.nextSibling.classList && tools.nextSibling.classList.contains("reply-box")) return;
    const box = el("form", "reply-box");
    const input = el("input");
    input.placeholder = "Reply to " + whoName(c.who);
    input.maxLength = 400;
    const send = button("Send", "Send your reply", "primary");
    send.type = "submit";
    box.append(input, send);
    box.addEventListener("submit", async (e) => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      const item = { id: "me-" + Date.now(), card: card.id, comment: c.id, text, at: isoNow(new Date()) };
      if (await sendEdit({ do: "reply", card: card.id, comment: c.id, text })) {
        local.sent.push(item);
        local.sent = local.sent.slice(-60);
        save();
        redrawCard(card);
      } else {
        toast("Couldn't send that. Are you online?");
      }
    });
    tools.after(box);
    input.focus();
  });
  tools.append(like, reply);
  if (extra) tools.prepend(extra);
  return tools;
}

function redrawCard(card) {
  if (sheetCard && sheetCard.id === card.id && !$("comments-sheet").hidden) openComments(card);
  const old = document.querySelector('.card[data-id="' + CSS.escape(card.id) + '"]');
  if (!old) return;
  const fresh = cardNode(card);
  fresh.scrollTop = old.scrollTop;
  if (old.classList.contains("has-rail")) fresh.classList.add("has-rail");   // 2026-12-22: or the side buttons sit on the words
  old.replaceWith(fresh);
  if (observer) observer.observe(fresh);
}

function slot(child) {
  const s = el("section", "slot");
  s.append(child);
  const card = child.dataset && child.dataset.id ? cardById(child.dataset.id) : null;
  if (card) { s.append(railNode(card)); child.classList.add("has-rail"); }
  return s;
}

// ---------------------------------------------------------------- 2026-12-16: the side rail
// "emulate the actual comments and likes thing of youtube, on the right hand
// side, including save and a star for rating"
const ICONS = {     // 2026-12-17: solid icons, like YouTube Shorts
  like: "M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z",
  talk: "M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2z",
  save: "M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z",
  rate: "M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z",
  share: "M14 9V5l7 7-7 7v-4.1c-5 0-8.5 1.6-11 5.1 1-5 4-10 11-11z",
  later: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 11.4 4.2 2.5-.9 1.5L11 14.3V6.5h2v6.9z",
  note: "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z",
};
function railButton(icon, label, title, cls) {
  const b = el("button", "rail-btn" + (cls ? " " + cls : ""));
  b.type = "button";
  b.title = title;
  b.setAttribute("aria-label", title);
  const i = el("span", "rail-icon");
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  const path = document.createElementNS(NS, "path");
  path.setAttribute("d", ICONS[icon]);
  svg.append(path);
  i.append(svg);
  i.setAttribute("aria-hidden", "true");
  b.append(i, el("span", "rail-label", label));
  b.setLabel = (t) => { b.querySelector(".rail-label").textContent = t; };
  return b;
}

function commentList(card) {
  const mine = local.sent.filter((x) => x.card === card.id);
  const merged = { ...threads };
  if (mine.length) {
    merged[card.id] = [...(threads[card.id] || [])];
    mine.forEach((m) => {
      if (!merged[card.id].some((r) => r.who === "anaya" && r.text === m.text)) {
        merged[card.id].push({ id: m.id, parent: m.comment, who: "anaya", text: m.text, at: m.at, queued: true });
      }
    });
  }
  return commentsFor(card, merged);
}

function countWords(n) { return n >= 1000 ? (n / 1000).toFixed(1).replace(".0", "") + "K" : String(n); }

function railNode(card) {
  const rail = el("div", "rail");
  const likeKey = card.id + "|";
  const liked = () => Boolean(local.liked[likeKey]);
  const like = railButton("like", liked() ? "Liked" : "Like", "Like this card", "like" + (liked() ? " on" : ""));
  like.addEventListener("click", () => {
    local.liked[likeKey] = !liked();
    like.classList.toggle("on", liked());
    like.setLabel(liked() ? "Liked" : "Like");
    react(card, liked() ? "like" : "unlike");
    if (liked()) floatUp(like, "\u2665");
    save();
  });
  const n = commentList(card).length;
  const talk = railButton("talk", n ? countWords(n) : "Comment", "Comments: Green, Blue and Gray, and yours");
  talk.addEventListener("click", () => openComments(card));
  const kept = () => Boolean(local.keeps[card.id]);
  const keep = railButton("save", kept() ? "Saved" : "Save",
                          "Save it: it comes back after 1, 3, 7, 21 and 60 days, and it's in your Library", kept() ? "on" : "");
  keep.addEventListener("click", () => {
    if (kept()) {
      delete local.keeps[card.id];
      react(card, "unkeep");
      toast("Taken out of Saved.");
    } else {
      local.keeps[card.id] = { at: Date.now(), step: 0, due: keepNext(0, Date.now()) };
      react(card, "keep");
      floatUp(keep, "Saved");
      toast("Saved. It'll come back tomorrow, then less and less.");
    }
    keep.classList.toggle("on", kept());
    keep.setLabel(kept() ? "Saved" : "Save");
    save();
  });
  local.rated = local.rated || {};
  const stars = () => local.rated[card.id] || 0;
  const rate = railButton("rate", stars() ? stars() + "/5" : "Rate", "Rate this card out of 5", "rate" + (stars() ? " on" : ""));
  rate.addEventListener("click", () => openStars(card, rate));
  const share = railButton("share", "Share", "Share the link");
  share.addEventListener("click", async () => {
    const url = card.link || location.href;
    try {
      if (navigator.share) await navigator.share({ title: card.title || card.headline || "Wanderwhy", url });
      else { await navigator.clipboard.writeText(url); toast("Link copied."); }
    } catch (e) { /* she closed the share sheet */ }
  });
  const noteB = railButton("note", (local.notes || []).some((x) => x.card === card.id) ? "Noted" : "Note", "Add a note to this card. Or highlight any text to save it.");
  noteB.addEventListener("click", () => noteBox(card, "", noteB.getBoundingClientRect()));
  const later = railButton("later", "Later", "Skip it for now. It comes back once, later on.");
  later.addEventListener("click", () => sendLater(card, later));
  rail.append(like, talk, keep, later, rate, noteB, share);
  return rail;
}

// 2026-12-22: "Later": on to the next card, and this one comes back once.
function sendLater(card, btn) {
  local.later = local.later || {};
  local.later[card.id] = laterEntry(local.done.length, Date.now());
  save();
  toast("Okay, it'll come back later.");
  const sl = btn.closest(".slot");
  const next = sl && sl.nextElementSibling;
  if (next) next.scrollIntoView({ behavior: "smooth" });
  if (!next || local.learn) return;
  setTimeout(() => {                       // out of the page, so it can go back in further down
    const feed = $("feed");
    if (local.learn || !sl.isConnected || currentId() === card.id) return;
    const at = feed.scrollTop - sl.offsetHeight;
    sl.remove();
    feed.scrollTo({ top: Math.max(0, at), behavior: "instant" });
    page = page.filter((id) => id !== card.id);
  }, 900);
}
// Cards whose "later" has come go in just after the one she's on.
function bringBack() {
  if (local.learn || pageSession !== "feed") return;
  const only = picks();
  const cards = onlySubject(laterDue(local.later, local.done.length, Date.now()).map(cardById).filter(Boolean), only)
    .filter((c) => !page.includes(c.id) && (online() || !needsNet(c)));
  if (!cards.length) return;
  const here = $("feed").querySelector('.card[data-id="' + currentId() + '"]');
  if (!here) return;
  const card = cards[0];
  local.later[card.id].back = true;
  const sl = slot(cardNode(card));
  here.parentElement.after(sl);
  ensureObserver().observe(sl.firstChild);
  page.splice(page.indexOf(here.dataset.id) + 1, 0, card.id);
  save();
}

let starPop = null;
function openStars(card, btn) {
  if (starPop) { starPop.remove(); starPop = null; return; }
  const pop = el("div", "star-pop");
  pop.setAttribute("role", "group");
  pop.setAttribute("aria-label", "Rate out of 5");
  for (let n = 1; n <= 5; n++) {
    const b = button("\u2605", n + " out of 5", (local.rated[card.id] || 0) >= n ? "on" : "");
    b.addEventListener("click", () => {
      local.rated[card.id] = n;
      react(card, "rate" + n);
      save();
      btn.classList.add("on");
      btn.setLabel(n + "/5");
      floatUp(btn, n + "\u2605");
      pop.remove();
      starPop = null;
    });
    pop.append(b);
  }
  btn.parentElement.append(pop);
  starPop = pop;
}

let sheetCard = null;
function openComments(card) {
  closeWordPop();
  sheetCard = card;
  const sheet = $("comments-sheet");
  const list = $("comments-list");
  list.replaceChildren();
  const got = commentsNode(card);
  if (!got.childNodes.length) list.append(el("p", "muted", "No comments yet. Say something and one of the voices will answer."));
  else list.append(got);
  $("comments-title").textContent = "Comments" + (commentList(card).length ? " \u00b7 " + commentList(card).length : "");
  sheet.hidden = false;
}
function closeComments() { $("comments-sheet").hidden = true; sheetCard = null; }
async function addComment(e) {
  e.preventDefault();
  const input = $("comment-input");
  const text = input.value.trim();
  if (!text || !sheetCard) return;
  const card = sheetCard;
  const item = { id: "me-" + Date.now(), card: card.id, comment: "", text, at: isoNow(new Date()) };
  if (await sendEdit({ do: "reply", card: card.id, comment: "", text })) {
    local.sent.push(item);
    local.sent = local.sent.slice(-60);
    save();
    input.value = "";
    openComments(card);
    toast("Sent. They answer when your laptop next looks.");
  } else {
    toast("Couldn't send that. Are you online?");
  }
}

// 2026-12-22: one subject or several. feedSubject was the old single one.
if (local.feedSubject) local.feedPicks = [local.feedSubject];
delete local.feedSubject;
const picks = () => (Array.isArray(local.feedPicks) ? local.feedPicks : []);

function endNode() {
  const box = el("article", "card end");
  box.append(el("h2", "headline", local.rerun ? "That's every saved card, round again"
    : picks().length ? "That's all the " + picksWords(picks(), 3) + " cards saved" : "You're all caught up"));
  if (picks().length) {
    const all = button("Scroll everything", "Back to cards from every subject", "primary");
    all.addEventListener("click", () => { local.feedPicks = []; save(); drawSubjectPill(); redrawFeed(); });
    box.append(all);
  }
  box.append(el("p", "hook", online() ? endWords(state, Date.now())
    : "You're offline, so new ones can't come in yet. Everything you've seen is still saved here."));
  const row = el("div", "row");
  if (local.done.length) {
    const again = button(local.rerun ? "Start the round again" : "Re-scroll saved cards",
                         "Goes back through cards you've seen, oldest first, without the ones you knew", "primary");
    again.addEventListener("click", () => {
      local.rerun = true;
      if (!rerunQueue(batchesList(), local.done, local.reacted, local.rerunDone).length) local.rerunDone = [];
      save();
      redrawFeed();
    });
    row.append(again);
  }
  const subj = picks().filter((x) => MAKE_SUBJECTS.includes(x));   // 2026-12-19
  const more = button("Make " + MORE_DEFAULT + " more" + (subj.length ? " " + picksWords(subj, 1) : ""), "Asks your laptop for new cards. If you're offline it asks as soon as you're back online.");
  more.addEventListener("click", () => makeFor(MORE_DEFAULT, subj));
  row.append(more);
  const lib = button("Library", "Everything you've seen, by subject", "ghost");
  lib.addEventListener("click", () => openLibrary());
  const learn = button("Learn session", "Pick how many minutes you've got and it teaches you, with fun breaks", "ghost");
  learn.addEventListener("click", () => openLearnPick());
  row.append(lib, learn);
  box.append(row);
  box.dataset.end = "1";
  return box;
}

function redrawFeed() {
  page = [];
  sinceRecall = RECALL_EVERY - 5;
  $("feed").replaceChildren();
  draw();
  $("feed").scrollTo({ top: 0 });
}

function surpriseNode() {
  const s = sessionNow();
  const box = el("article", "card surprise");
  box.dataset.surprise = "1";
  const tags = el("div", "tags");
  tags.append(el("span", "tag kind", "Wonder log"));
  box.append(tags);
  box.append(el("h2", "headline", "What surprised you?"));
  const text = el("textarea");
  text.placeholder = "One thing you didn't know before...";
  text.title = "Saved to your Wonder log with today's trail";
  const go = button("Save to Wonder log", "Saves your answer and the cards you saw", "primary");
  const note = el("p", "hint", "");
  go.addEventListener("click", async () => {
    const trail = (s.trail || []).map((id) => {
      const card = cardsById().get(id) || {};
      return { id, headline: card.title || card.headline || "", link: card.link || "",
               how: local.reacted[id] || "" };
    });
    go.disabled = true;
    await flushReactions(true);
    const ok = await sendEdit({ do: "surprise", text: text.value.trim().slice(0, 600), trail,
                                started: isoNow(new Date(s.started)), ended: isoNow(new Date()), cards: s.cards });
    if (!ok) { go.disabled = false; toast("Couldn't save. Are you online?"); return; }
    logTime(true);
    s.trail = [];                       // the next one starts from here
    save();
    note.textContent = "Saved to your Wonder log. Keep scrolling if you like.";
    go.hidden = true;
    text.readOnly = true;
    flushReactions(true);
  });
  box.append(text, go, note);
  return box;
}

// 2026-12-22: the school-night check. It covers the feed until the questions
// are right, then lets her carry on. It never locks her out.
let nightQs = [];
function nightCheck() {
  const night = schoolNight(new Date(), local.breaks);
  const box = $("night");
  if (!night || local.learn || !$("home").hidden) { box.hidden = true; return; }
  if (!box.hidden) return;
  if (!nightDue(local.nightCheck, night, minutesSoFar(sessionNow()))) return;
  const times = local.nightCheck && local.nightCheck.night === night ? local.nightCheck.times || 0 : 0;
  const n = nightCount(times);
  nightQs = Array.from({ length: n }, () => nightSum());
  const mins = minutesSoFar(sessionNow());
  $("night-title").textContent = "It's a school night";
  $("night-text").textContent = "It's " + clock12(new Date()) + (mins ? " and you've been on for " + mins + " minutes" : "") +
    ". Still want to scroll? Get these " + n + " right first.";
  drawNightQ();
  box.hidden = false;
}
function drawNightQ() {
  const q = nightQs[0];
  $("night-q").textContent = q.q + " = ?";
  $("night-left").textContent = nightQs.length > 1 ? nightQs.length + " to go" : "Last one";
  $("night-hint").textContent = "";
  $("night-answer").value = "";
}
function answerNight(e) {
  e.preventDefault();
  const said = $("night-answer").value.trim();
  if (!said) return;
  if (Number(said) !== nightQs[0].answer) {
    nightQs[0] = nightSum();
    drawNightQ();
    $("night-hint").textContent = "Not quite. Here's another one.";
    return;
  }
  nightQs.shift();
  if (nightQs.length) { drawNightQ(); $("night-answer").focus(); return; }
  const night = schoolNight(new Date(), local.breaks);
  const was = local.nightCheck;
  local.nightCheck = { night, times: was && was.night === night ? (was.times || 0) + 1 : 1, at: minutesSoFar(sessionNow()) };
  save();
  $("night").hidden = true;
}
function drawBreaks() {
  const today = isoDay(new Date());
  local.breaks = (local.breaks || []).filter((b) => b && b.to >= today);
  const b = onBreak(today, local.breaks) || local.breaks[0];
  document.querySelectorAll(".break-box").forEach((box) => {
    const said = box.querySelector(".break-said");
    said.textContent = b ? "School break: " + dayWords(b.from) + " to " + dayWords(b.to) + ". No school-night checks." : "";
    box.querySelector(".break-off").hidden = !b;
    if (b) { box.querySelector(".break-from").value = b.from; box.querySelector(".break-to").value = b.to; }
    else if (!box.querySelector(".break-from").value) box.querySelector(".break-from").value = today;
  });
}
function saveBreak(box) {
  const from = box.querySelector(".break-from").value, to = box.querySelector(".break-to").value;
  if (!from || !to) { toast("Pick both dates."); return; }
  if (to < from) { toast("The last day is before the first one."); return; }
  if (to < isoDay(new Date())) { toast("That break's already over."); return; }
  local.breaks = [{ from, to }];
  save();
  drawBreaks();
  nightCheck();
  if (!schoolNight(new Date(), local.breaks)) $("night").hidden = true;
  toast("Saved. Enjoy the break.");
}

let observer = null;
let page = [];               // card ids on the page, in order, never shuffled under her
let pageSession = "";        // "feed", or which Learn session the page was built for

function ensureObserver() {
  if (!observer) observer = new IntersectionObserver(seen, { root: $("feed"), threshold: 0.6 });
  return observer;
}

function cardById(id) { return cardsById().get(id); }

// 2026-12-17: a card that's really just a link (article or video) is no use
// with no signal. It waits in the queue until she's back online.
function needsNet(card) {
  return ["wow", "lesson", "whimsy", "fun"].includes(card.kind) && card.src_kind !== "wiki";
}

// What the feed offers next: kept cards that are due, then new cards (or,
// re-scrolling, the ones she's seen before).
function nextCards() {
  const due = keepsDue(local.keeps, Date.now()).map(cardById).filter(Boolean);
  const main = local.rerun
    ? rerunQueue(batchesList(), local.done, local.reacted, local.rerunDone)
    : weave(mixQueue(queueFrom(batchesList(), [...local.done, ...Object.keys(local.later || {})]), local.seed), local.seed);
  const back = Object.entries(local.notYet || {}).filter(([, t]) => t <= Date.now()).map(([id]) => cardById(id)).filter(Boolean);
  const only = picks();
  const answers = only.length ? main.filter((c) => c.kind === "answer" && !only.includes(shelfOf(c))) : [];
  const waiting = laterDue(local.later, local.done.length, Date.now(),
    onlySubject(main, only).every((c) => page.includes(c.id))).map(cardById).filter(Boolean);
  const all = [...answers, ...onlySubject([...waiting, ...due, ...back], only), ...takeTurns(onlySubject(main, only), only)];
  return online() ? all : all.filter((c) => !needsNet(c));   // offline: no "read the article" cards
}

// ---------------------------------------------------------------- 2026-12-23: SPEAK
// Speaking practice (speak.js, the same file mPower uses). Here it's Lucas,
// Mamie and friends, full screen, plus a "Say it" card now and then in the feed.
const SPEAK_CAST = { friend: ["Lucas", 0.9], waiter: ["Le serveur", 0.8], stranger: ["Mamie", 1.1], shop: ["La vendeuse", 1.2], pharm: ["Le pharmacien", 0.85] };
const speakHost = {
  who: (k) => ({ n: SPEAK_CAST[k][0], pitch: SPEAK_CAST[k][1] }),
  scroller: () => $("speak"),
  exit: () => { $("speak").hidden = true; }
};
function openSpeak(lesson) {
  if (!window.SPEAK) { toast("Speaking didn't load. Close Wanderwhy and open it again."); return; }
  closeWordPop();
  $("menu").hidden = true;
  $("speak").hidden = false;
  window.SPEAK.show($("speak-body"), speakHost, typeof lesson === "string" ? lesson : "");
}
const SPEAK_EVERY = 8;
let sinceSpeak = 0;
// A little lesson she hasn't done yet (nous y allons, saying how you feel...).
function lessonCard(l) {
  const box = el("article", "card say"), tags = el("div", "tags"), row = el("div", "row");
  box.dataset.subject = "French";
  box.dataset.lesson = l.id;
  tags.append(el("span", "tag kind", "Little lesson"), el("span", "tag", "French"));
  const go = button("Teach me", "Short cards first, then you say it out loud", "primary");
  go.addEventListener("click", () => openSpeak(l.id));
  row.append(go);
  box.append(tags, el("h2", "headline", l.n), el("p", "hook", l.tease), row);
  return box;
}
function speakCard() {
  const l = window.SPEAK.newLesson && window.SPEAK.newLesson();
  if (l && !$("feed").querySelector("[data-lesson]")) return lessonCard(l);
  const box = el("article", "card say");
  box.dataset.subject = "French";
  const fill = () => {
    const tags = el("div", "tags"), body = el("div");
    tags.append(el("span", "tag kind", "Say it out loud"), el("span", "tag", "French"));
    box.replaceChildren(tags, body);
    window.SPEAK.mount(body, { ...speakHost, mini: true, done: () => {
      const row = el("div", "row"), more = button("Another one", "One more line to say", "primary"), all = button("Open speaking practice", "Tenses, conversations and phrases");
      more.addEventListener("click", fill);
      all.addEventListener("click", openSpeak);
      row.append(more, all);
      body.replaceChildren(el("p", "headline", "Nice. That's one more said out loud."), row);
    } }).one();
  };
  fill();
  return box;
}

// ---------------------------------------------------------------- 2026-12-24: "Remember this?"
let sinceRecall = RECALL_EVERY - 5;             // the first one comes five cards in
function nextRecall() {
  const here = [...$("feed").querySelectorAll("[data-recall]")].map((e) => e.dataset.recall);
  const knew = Object.keys(local.reacted).filter((id) => local.reacted[id] === "knew");
  const skip = [...here, ...knew, ...Object.keys(local.keeps || {}), ...Object.keys(local.notYet || {}), ...Object.keys(local.later || {})];
  const been = onlySubject([...new Set(local.done)].map(cardById).filter(Boolean), picks());
  return recallPick(been, local.recall, skip, Date.now(), local.seed);
}
function recallCard(card) {
  const word = recallKind(card) === "word";
  const box = el("article", "card recall"), tags = el("div", "tags"), out = el("div", "reveal");
  box.dataset.recall = card.id;
  box.dataset.subject = shelfOf(card);
  tags.append(el("span", "tag kind", "Remember this?"), el("span", "tag", card.subject || "Big ideas"));
  box.append(tags, el("h2", "headline" + (word ? " fr-word" : ""), card.title || ""));
  if (word && window.speechSynthesis) box.append(listenButton(card.title || "", "Hear the word in French"));
  box.append(el("p", "ask", word ? "You've had this one before. What does it mean?" : "You've had this one before. What was the main idea?"));
  box.append(el("p", "hint", "Say it in your head first, then check."));
  const check = button("Check", "Shows what the card said", "primary");
  check.addEventListener("click", () => {
    check.remove();
    if (word) {
      out.append(teachWord(card));
      const mine = ((local.thinks[card.id] || {}).text || "").trim();
      const link = mine || ((card.reveal || []).find((r) => r.h === "One way to link it") || {}).p;
      if (link) out.append(part(mine ? "Your link" : "One way to link it", link, "joins"));
    } else {
      out.append(part("The idea", card.core));
      if (card.joins) out.append(part("How it all links up", card.joins, "joins"));
    }
    const row = el("div", "row react"), said = el("p", "hint", "");
    [["got", "Got it", "See you in a while."], ["nearly", "Nearly", "It'll be back soon."], ["forgot", "Forgot it", "That's fine. It'll be back tomorrow."]].forEach(([how, label, tell]) => {
      const b = button(label, "Decides when this one comes back", "");
      b.addEventListener("click", () => {
        local.recall[card.id] = recallNext(was, how, Date.now());
        save();
        row.querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b));
        said.textContent = local.recall[card.id].learned ? "That's five times now. You know this one." : tell;
      });
      row.append(b);
    });
    out.append(row, said);
  });
  const was = local.recall[card.id] || { step: 0, due: 0 };
  box.append(check, out);
  return box;
}

// The page: the next AHEAD cards, then the end card. 2026-12-22: "remove session
// limits". Nothing stops the feed any more, more cards go on as she nears the end.
const AHEAD = 30, REFILL_AT = 10, TELL_MIN = 20;
function ahead() {
  const been = new Set(local.rerun ? local.rerunDone : local.done);
  return page.filter((id) => !been.has(id)).length;
}
function draw() {
  if (local.learn) { drawLearn(); return; }   // 2026-12-16: a Learn session has the feed
  const feed = $("feed");
  if (pageSession !== "feed") {              // coming from a Learn session: start clean
    pageSession = "feed";
    page = [];
    feed.replaceChildren();
  }
  let room = Math.max(0, AHEAD - ahead());
  const trailer = feed.querySelector(".slot.trailer");
  if (trailer) trailer.remove();
  if (room > 0) {
    nextCards().forEach((card) => {
      if (room <= 0 || page.includes(card.id)) return;
      if (local.later && local.later[card.id]) local.later[card.id].back = true;
      const sl = slot(cardNode(card));
      feed.append(sl);
      ensureObserver().observe(sl.firstChild);
      page.push(card.id);
      room -= 1;
      sinceSpeak += 1;
      sinceRecall += 1;
      const old = sinceRecall >= RECALL_EVERY && !local.rerun ? nextRecall() : null;
      if (old) {
        sinceRecall = 0;
        const rs = slot(recallCard(old));
        feed.append(rs);
        ensureObserver().observe(rs.firstChild);
        return;
      }
      if (window.SPEAK && sinceSpeak >= SPEAK_EVERY && !local.rerun && (!picks().length || picks().includes("French"))) {
        sinceSpeak = 0;
        feed.append(slot(speakCard()));
      }
    });
  }
  const last = slot(endNode());
  last.classList.add("trailer");
  feed.append(last);
  ensureObserver().observe(last.firstChild);
  drawnIds = [...page];
}

function currentId() {
  const feed = $("feed");
  const top = feed.scrollTop;
  const slots = [...feed.querySelectorAll(".slot")];
  const here = slots.find((s) => Math.abs(s.offsetTop - top) < s.clientHeight / 2);
  const card = here && here.querySelector(".card[data-id]");
  return card ? card.dataset.id : "";
}

// A card counts once it's been on screen: the session goes up by one, it
// joins the trail, and it won't come back.
function seen(entries) {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    const id = entry.target.dataset.id;
    if (entry.target.dataset.surprise) return;
    const rec = entry.target.dataset.recall;
    if (rec) {                                    // scrolled past: not again today, unless she answers it
      const e = local.recall[rec] || { step: 0, due: 0 };
      if (e.due <= Date.now() && !e.learned) { local.recall[rec] = { step: e.step, due: Date.now() + 8 * 3600000 }; save(); }
      return;
    }
    if (entry.target.dataset.summary) { endLearn(false); return; }
    if (entry.target.dataset.end) {
      if (!local.learn && Object.keys(local.later || {}).length) setTimeout(draw, 400);   // nothing else left: the "later" ones
      // really out of cards (every batch the laptop listed is here): ask
      const loaded = (state.batches || []).every((b) => local.batches[b]);
      if (loaded && !queueFrom(batchesList(), local.done).length && !local.rerun) askForMore(true);
      return;
    }
    if (!id) return;
    const kept = local.keeps[id];
    if (kept && kept.due <= Date.now()) {          // a kept card came back: next time is further off
      kept.step = (kept.step || 0) + 1;
      kept.due = keepNext(kept.step, Date.now());
      save();
    }
    if (local.notYet && local.notYet[id] && local.notYet[id] <= Date.now()) { delete local.notYet[id]; save(); }
    if (local.later && local.later[id] && local.later[id].back) { delete local.later[id]; save(); }
    if (local.learn) { learnSeen(id); return; }
    setTimeout(bringBack, 500);
    if (local.done.includes(id)) {
      if (local.rerun && !local.rerunDone.includes(id)) {
        local.rerunDone.push(id);
        const s2 = sessionNow();
        s2.cards += 1;
        addActive(s2, Date.now());
        s2.lastAt = Date.now();
        save();
        if (ahead() < REFILL_AT) setTimeout(draw, 400);
      }
      return;
    }
    if (recallKind(cardById(id)) && !local.recall[id]) local.recall[id] = recallStart(Date.now());
    const s = sessionNow();
    if (!visibleSince) visibleSince = Date.now();
    s.cards += 1;
    addActive(s, Date.now());
    s.lastAt = Date.now();
    s.trail = [...(s.trail || []), id].slice(-60);
    local.done.push(id);
    save();
    const left = queueFrom(batchesList(), local.done).length;
    if (needMore(left, state.newest, local.askedFor) || wantStock(left, state.newest, local.askedFor, local.askedAt, Date.now())) askForMore(false);
    const mins = minutesSoFar(s);
    if (mins - (s.told || 0) >= TELL_MIN) { s.told = mins; save(); toast("That's " + mins + " minutes so far."); }
    if (ahead() < REFILL_AT) setTimeout(draw, 400);
    nightCheck();
  });
}
setInterval(() => nightCheck(), 60000);       // 8:30 can come round mid-scroll



// ---------------------------------------------------------------- 2026-12-16: Scroll home
// "the menu should have like a scroll homepage before i can start scrolling"
// and "i should be able to pick scroll on a specific subject".
let homePicks = [];      // 2026-12-22: as many as you like, none = everything
function openHome() {
  closeWordPop();
  $("menu").hidden = true;
  $("library").hidden = true;
  $("learn-pick").hidden = true;
  homePicks = [...picks()];
  drawHome();
  $("home").hidden = false;
  $("night").hidden = true;
}

function drawHome() {
  const all = queueFrom(batchesList(), []).length;
  const unseen = queueFrom(batchesList(), local.done).length;
  $("home-stock").textContent = stockWords(unseen, all, {}, online());
  const box = $("home-subjects");
  box.replaceChildren();
  const got = feedSubjects(batchesList(), local.done);
  const count = (name) => (got.find((x) => x.name === name) || { n: 0 }).n;
  // 2026-12-22: every subject has a tile, even with nothing in it yet
  const names = [...MAKE_SUBJECTS, ...got.map((x) => x.name).filter((x) => !MAKE_SUBJECTS.includes(x))];
  homePicks = homePicks.filter((x) => names.includes(x));
  const isOn = (name) => (name ? homePicks.includes(name) : !homePicks.length);
  [{ name: "", n: unseen }, ...names.map((name) => ({ name, n: count(name) }))].forEach((x) => {
    const b = button("", x.name ? "Only " + x.name + " cards" : "Cards from every subject", "tile" + (x.name ? "" : " wide"));
    b.dataset.subject = x.name;
    b.setAttribute("aria-pressed", String(isOn(x.name)));
    b.append(el("strong", "", x.name === "Design Technology" ? "Design Tech" : x.name || "Everything"), el("span", "", x.n ? x.n + " new" : "None yet"));
    b.classList.toggle("on", isOn(x.name));
    b.addEventListener("click", () => {
      homePicks = !x.name ? [] : homePicks.includes(x.name) ? homePicks.filter((y) => y !== x.name) : [...homePicks, x.name];
      drawHome();
    });
    box.append(b);
  });
  $("home-go").textContent = homePicks.length ? "Scroll " + picksWords(homePicks, 2) : "Start scrolling";
  fillMakeSubjects($("home-more-subject"), homePicks);
  drawHomeMore();
  drawPlansHome();
  drawMaking();
}

function drawHomeMore() {
  const v = $("home-more-subject").value;
  const n = moreCount($("home-more-count").value);
  const many = v === PICKED ? homePicks.filter((x) => MAKE_SUBJECTS.includes(x)) : [];
  $("home-more").textContent = many.length ? "Make " + shareOut(n, many) + " of each" : "Make " + n;
  $("home-more").title = "Asks your laptop for new " + (many.length ? many.join(", ") + " " : v ? v + " " : "") + "cards";
}

// 2026-12-22: "an indicator while cards are being generated on the laptop"
function drawMaking() {
  const m = makingWords(state, local.lastAsk, Date.now());
  document.querySelectorAll(".making").forEach((bar) => {
    bar.hidden = !m || (bar.id === "making-feed" && Boolean(local.learn));
    if (!m) return;
    bar.classList.toggle("busy", m.busy);
    bar.querySelector("span").textContent = m.text;
    bar.querySelector("i").style.width = m.goal ? Math.round(100 * m.done / m.goal) + "%" : m.busy ? "15%" : "0";
    bar.querySelector(".bar").hidden = !m.busy;
  });
}
setInterval(drawMaking, 20000);

function drawSubjectPill() {
  const pill = $("feed-subject");
  pill.hidden = !picks().length || Boolean(local.learn);
  pill.textContent = picksWords(picks(), 1) + " ✕";
  pill.title = "Scrolling " + picks().join(", ") + ". Tap to scroll everything.";
}


// ---------------------------------------------------------------- 2026-12-17: planned sessions
function planSession() {
  const when = $("learn-when").value ? new Date($("learn-when").value).getTime() : NaN;
  if (!Number.isFinite(when)) { toast("Pick a day and time first."); return; }
  const plan = planFor(learnPick.mins, learnPick.subject, plannedIds());
  const p = { id: "plan-" + Date.now(), at: when, mins: learnPick.mins, subject: learnPick.subject,
              ids: plan.cards.filter((c) => c.kind !== "breather" && c.kind !== "fun").map((c) => c.id), made: Date.now() };
  local.plans = plansSorted([...(local.plans || []), p]);
  save();
  // 2026-12-19: planning makes the cards for it, on its subject, while there's time
  const need = planNeed(learnPick.mins, plan.taught);
  if (need) makeMore(need, MAKE_SUBJECTS.includes(learnPick.subject) ? learnPick.subject : "", true);
  toast("Planned for " + whenWords(when, Date.now()) + ". " + (need
    ? "Making " + need + " " + (learnPick.subject || "") + " cards for it now. They save on this phone, so it works offline."
    : "Its cards are saved on this phone, so it works offline."));
  drawLearnPick();
  drawPlansHome();
}

function drawPlans(box) {
  if (!box) return;
  box.replaceChildren();
  const plans = plansSorted(local.plans);
  if (!plans.length) return;
  box.append(el("h3", "", "Planned"));
  plans.forEach((p) => {
    const st = planState(p, Date.now());
    const r = el("div", "vocab-row plan-row" + (st === "now" ? " ready" : ""));
    r.append(el("strong", "", whenWords(p.at, Date.now())),
             el("span", "", p.mins + " min" + (p.subject ? ", " + p.subject : ", any subject")),
             el("span", "muted small", st === "now" ? "Ready now" : st === "missed" ? "Missed, start it anyway?" : ""));
    const go = button("Start", "Start this session now", st === "later" ? "ghost" : "primary");
    go.addEventListener("click", () => { $("home").hidden = true; $("learn-pick").hidden = true; local.learn = null; startLearn(p.mins, p.subject, p); drawPlansHome(); });
    const out = button("Remove", "Cancel this plan", "ghost");
    out.addEventListener("click", () => { local.plans = local.plans.filter((x) => x.id !== p.id); save(); drawPlans(box); drawPlansHome(); });
    r.append(go, out);
    box.append(r);
  });
}
function drawPlansHome() { drawPlans($("home-plans")); }

// ---------------------------------------------------------------- 2026-12-17: highlights and notes
// "add any notes ... highlight and save that"
let hlPop = null;
function closeHl() { if (hlPop) { hlPop.remove(); hlPop = null; } }

function cardOf(node) {
  const box = node && (node.nodeType === 1 ? node : node.parentElement);
  const c = box && box.closest(".card[data-id]");
  return c ? cardById(c.dataset.id) : null;
}

function addNote(card, text, note, extra) {
  local.notes = [...(local.notes || []), Object.assign({ id: "n" + Date.now(), card: card ? card.id : "",
    title: card ? (card.title || card.headline || card.question || "") : "", subject: card ? shelfOf(card) : "",
    text: (text || "").slice(0, 500), note: (note || "").slice(0, 1000), at: isoNow(new Date()) }, extra || {})].slice(-500);
  save();
  sendOrKeep({ do: "note", card: card ? card.id : "", text: (text || "").slice(0, 500), note: (note || "").slice(0, 1000) });
}

// 2026-12-22: "when highlighting something be able to ask it, and it'll
// reappear in my feed as how does xyz do abc"
async function askAbout(card, text, question) {
  const ask = { id: "ask-" + Date.now(), card: card ? card.id : "", title: card ? (card.title || card.headline || "") : "",
                subject: card ? card.subject || "" : "", text: (text || "").slice(0, 500), question: (question || "").slice(0, 400) };
  local.asks = [...(local.asks || []), { ...ask, at: Date.now() }].slice(-200);
  save();
  const sent = await sendOrKeep({ do: "ask", ...ask, body: cardBody(card) });
  toast(sent ? "Asked. The answer turns up in your feed." : "Saved. It asks when you're back online.");
}

// "highlight to report feedback that Claude can read ... I can refer to it"
const REPORT_WHY = ["Wrong", "Makes no sense", "Seen it before", "Too hard", "Boring", "Looks broken"];
async function report(card, text, why, note) {
  const n = Math.max(0, Number(state.feedback_n) || 0, ...(local.reports || []).map((x) => x.n)) + 1;
  const row = { id: "fb-" + Date.now(), n, card: card ? card.id : "", title: card ? (card.title || card.headline || card.question || "") : "",
                why, text: (text || "").slice(0, 500), note: (note || "").slice(0, 1000) };
  local.reports = [...(local.reports || []), { ...row, at: isoNow(new Date()) }].slice(-300);
  save();
  await sendOrKeep({ do: "feedback", ...row });
  toast("Reported as F" + n + ". Tell Claude \u201cfix F" + n + "\u201d any time.");
}

// One box, three things to do with it: keep a note, ask, or report.
function noteBox(card, text, anchor, mode) {
  closeHl();
  const pop = el("div", "word-pop hl-pop");
  if (text) pop.append(el("em", "", "\u201c" + text + "\u201d"));
  const area = el("textarea");
  area.placeholder = mode === "ask" ? "What do you want to know? Leave it empty to just get it explained."
    : mode === "report" ? "What's wrong with it? (optional)" : text ? "Your note (optional)" : "Write a note, a question or a complaint...";
  area.rows = 3;
  let why = "";
  const reasons = el("div", "row chips");
  REPORT_WHY.forEach((x) => {
    const b = button(x, "", "chip");
    b.addEventListener("click", () => { why = x; reasons.querySelectorAll("button").forEach((y) => y.classList.toggle("on", y === b)); });
    reasons.append(b);
  });
  reasons.hidden = mode !== "report";
  const act = (label, title, run) => {
    const b = button(label, title, "");
    b.addEventListener("click", (e) => { e.stopPropagation(); if (run(area.value.trim()) !== false) closeHl(); });
    return b;
  };
  const saveB = act("Save note", "Saved to Library > My notes", (said) => {
    if (!text && !said) { toast("Write something first."); return false; }
    addNote(card, text, said);
    if (/\?\s*$/.test(said)) askAbout(card, text, said);       // a note that's a question gets an answer too
    else toast("Saved to My notes.");
    return true;
  });
  const askB = act("Ask", "The answer comes back as a card in your feed", (said) => {
    if (!text && !said) { toast("Type your question first."); return false; }
    askAbout(card, text, said);
    return true;
  });
  const reportB = act("Report", "Tells Claude something's off with this card", (said) => {
    if (reasons.hidden) { reasons.hidden = false; return false; }
    if (!why && !said) { toast("Pick what's wrong, or type it."); return false; }
    report(card, text, why || "Other", said);
    return true;
  });
  const row = el("div", "row");
  const order = mode === "ask" ? [askB, saveB, reportB] : mode === "report" ? [reportB, askB, saveB] : [saveB, askB, reportB];
  order[0].className = "primary";
  row.append(...order);
  pop.append(reasons, area, row);
  placePop(pop, anchor);
  if (mode !== "report") area.focus();
}

function placePop(pop, r) {
  document.body.append(pop);
  const w = Math.min(330, window.innerWidth - 20);
  pop.style.width = w + "px";
  pop.style.left = Math.max(10, Math.min(window.innerWidth - w - 10, r.left + r.width / 2 - w / 2)) + "px";
  // below the selection, so the phone's own copy menu above it stays usable
  // a box you type in stays in the top half, clear of the keyboard
  const lowest = pop.querySelector("textarea") ? window.innerHeight * 0.52 - pop.offsetHeight : window.innerHeight - pop.offsetHeight - 10;
  pop.style.top = Math.max(60, Math.min(lowest, r.bottom + 12)) + "px";
  hlPop = pop;
}

function onSelection() {
  const sel = document.getSelection();
  if (!sel || sel.isCollapsed || !sel.rangeCount) return;
  const text = sel.toString().replace(/\s+/g, " ").trim();
  if (text.length < 2) return;
  const card = cardOf(sel.anchorNode);
  if (!card || (hlPop && hlPop.contains(sel.anchorNode))) return;
  const r = sel.getRangeAt(0).getBoundingClientRect();
  closeHl();
  closeWordPop();
  const pop = el("div", "word-pop hl-pop");
  const an = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement;
  const frEl = an && an.closest(".fr");
  if (card.kind === "story" && frEl && text.length <= 60) {
    // a French phrase: straight into My French words, with the line's English
    const enEl = frEl.parentElement.querySelector(".en");
    const en = enEl ? enEl.textContent : "";
    const b = button("Save phrase", "Adds it to My French words", "primary");
    b.addEventListener("mousedown", (e) => e.preventDefault());
    b.addEventListener("click", () => {
      saveWord(text.toLowerCase().replace(/\u2019/g, "'"), en ? "in: " + en : "(a phrase you saved)", card, frEl.textContent);
      addNote(card, text, "", { fr: true });
      closeHl();
    });
    pop.append(b);
  } else {
    const b = button("Save", "Saved to Library > My notes", "primary");
    b.addEventListener("mousedown", (e) => e.preventDefault());
    b.addEventListener("click", () => { addNote(card, text, ""); closeHl(); toast("Saved to My notes."); });
    pop.append(b);
  }
  const n = button("Note", "Save it with a note of your own");
  n.addEventListener("mousedown", (e) => e.preventDefault());
  n.addEventListener("click", () => noteBox(card, text, r));
  const ask = button("Ask", "Ask about this. The answer comes back in your feed.");
  ask.addEventListener("mousedown", (e) => e.preventDefault());
  ask.addEventListener("click", () => noteBox(card, text, r, "ask"));
  const rep = button("Report", "Tell Claude something's off with this bit");
  rep.addEventListener("mousedown", (e) => e.preventDefault());
  rep.addEventListener("click", () => noteBox(card, text, r, "report"));
  pop.append(n, ask, rep);
  pop.style.flexDirection = "row";
  placePop(pop, r);
}
let selTimer = 0;
document.addEventListener("selectionchange", () => { clearTimeout(selTimer); selTimer = setTimeout(onSelection, 450); });
document.addEventListener("pointerdown", (e) => { if (hlPop && !hlPop.contains(e.target)) setTimeout(() => { const s2 = document.getSelection(); if (!s2 || s2.isCollapsed) closeHl(); }, 50); });

// ---------------------------------------------------------------- 2026-12-16: Learn sessions
// "pick x amount of mins i have and itll just basically teach me and in
// between itll find those shorts of harry potter". The plan comes from
// cards saved on this phone, so it works offline too (videos need signal).
const BREATHERS = [
  ["Say it back", "Say the last idea out loud, like you're explaining it to a friend. That's what makes it stick."],
  ["Quick breather", "Stand up and stretch for 20 seconds. Then carry on."],
  ["Eyes off the screen", "Look at something far away for 20 seconds. Your eyes will thank you."],
];
let learnPick = { mins: 10, subject: "" };

function openLearnPick() {
  closeWordPop();
  $("menu").hidden = true;
  learnPick = Object.assign({ mins: 10, subject: "" }, local.learnLast || {});
  const subj = $("learn-subject");
  subj.replaceChildren();
  const any = el("option", "", "Any subject");
  any.value = "";
  subj.append(any);
  sessionSubjects(batchesList()).forEach((x) => {
    const o = el("option", "", x.name + " (" + x.n + ")");
    o.value = x.name;
    subj.append(o);
  });
  subj.value = [...subj.options].some((o) => o.value === learnPick.subject) ? learnPick.subject : "";
  learnPick.subject = subj.value;
  const chips = $("learn-chips");
  chips.replaceChildren();
  SESSION_MINS.forEach((m) => {
    const b = button(m + " min", "A " + m + " minute session", "chip");
    b.dataset.mins = m;
    b.addEventListener("click", () => { learnPick.mins = m; $("learn-mins").value = m; drawLearnPick(); });
    chips.append(b);
  });
  $("learn-mins").value = learnPick.mins;
  $("learn-pick").hidden = false;
  drawLearnPick();
}

function drawLearnPick() {
  learnPick.mins = sessionMins($("learn-mins").value || learnPick.mins);
  learnPick.subject = $("learn-subject").value;
  $("learn-chips").querySelectorAll("button").forEach((b) => b.classList.toggle("on", Number(b.dataset.mins) === learnPick.mins));
  const plan = sessionPlan(batchesList(), { mins: learnPick.mins, subject: learnPick.subject, done: local.done, seed: local.seed,
                                            offline: !online(), skip: plannedIds(),
                                            keeps: local.keeps, reacted: local.reacted, now: Date.now() });
  $("learn-plan").textContent = planWords(plan, learnPick.mins);
  $("learn-start").disabled = !plan.taught;
  $("learn-plan-it").disabled = !plan.taught;
  if (!online()) $("learn-plan").textContent += " You're offline, so no videos this time, just quick breaks.";
  drawPlans($("learn-plans"));
  return plan;
}

function planFor(mins, subject, skip) {
  return sessionPlan(batchesList(), { mins, subject, done: local.done, keeps: local.keeps, seed: local.seed,
                                      reacted: local.reacted, now: Date.now(), offline: !online(), skip: skip || [] });
}
function plannedIds() { return (local.plans || []).flatMap((p) => p.ids || []); }

function startLearn(mins, subject, planned) {
  let plan = planFor(mins, subject, plannedIds());
  if (planned) {
    // the cards picked when she planned it, minus any she's seen since or
    // that need wifi she hasn't got; topped up with fresh ones
    const done = new Set(local.done);
    const kept = (planned.ids || []).map(cardById)
      .filter((c) => c && !done.has(c.id) && (online() || !needsNet(c)));
    if (kept.length) {
      const rest = planFor(mins, subject, [...plannedIds(), ...kept.map((c) => c.id)]);
      const cards = [];
      let taught = 0;
      [...kept, ...rest.cards.filter((c) => c.kind !== "breather" && c.kind !== "fun")].forEach((c) => {
        if (taught >= Math.max(kept.length, rest.taught)) return;
        cards.push(c); taught += 1;
        if (taught % 3 === 0) cards.push({ id: "breather-" + taught, kind: "breather" });
      });
      plan = { cards, taught };
    }
    local.plans = (local.plans || []).filter((p) => p.id !== planned.id);
  }
  if (!plan.taught) { toast("Nothing saved to learn on that yet."); return; }
  const now = Date.now();
  local.learnLast = { mins: sessionMins(mins), subject: subject || "" };
  local.learn = { started: now, ends: now + sessionMins(mins) * 60000, mins: sessionMins(mins), subject: subject || "",
                  ids: plan.cards.map((c) => c.id), breathers: {}, seen: [], over: false };
  plan.cards.forEach((c, i) => { if (c.kind === "breather") local.learn.breathers[c.id] = i % BREATHERS.length; });
  save();
  $("learn-pick").hidden = true;
  redrawFeed();
  toast(sessionMins(mins) + " minutes. Swipe up to start.");
}

function breatherNode(id) {
  const [head, text] = BREATHERS[(local.learn && local.learn.breathers[id]) || 0];
  const box = el("article", "card breather");
  box.dataset.breather = id;
  const tags = el("div", "tags");
  tags.append(el("span", "tag kind", "Break"));
  box.append(tags, el("h2", "headline", head), el("p", "hook", text));
  return box;
}

function learnSeen(id) {
  const L = local.learn;
  if (!local.done.includes(id)) local.done.push(id);
  if (!L.seen.includes(id)) L.seen.push(id);
  save();
  const left = queueFrom(batchesList(), local.done).length;
  if (wantStock(left, state.newest, local.askedFor, local.askedAt, Date.now())) askForMore(false);
}

function learnSummary() {
  const L = local.learn;
  const box = el("article", "card end learn-summary");
  box.dataset.summary = "1";
  const mins = Math.max(1, Math.round((Math.min(Date.now(), L.ends) - L.started) / 60000));
  const learnt = L.seen.map(cardById).filter((c) => c && c.kind !== "fun");
  box.append(el("h2", "headline", Date.now() >= L.ends ? "Time's up. Nice one." : "Session done"));
  box.append(el("p", "hook", learnt.length
    ? "You went through " + learnt.length + " card" + (learnt.length === 1 ? "" : "s") + " in about " + mins
      + " minute" + (mins === 1 ? "" : "s") + ". Keep the ones you want to see again."
    : "Nothing learnt this time. Want another go?"));
  const list = el("div", "learn-list");
  learnt.forEach((c) => {
    const rowEl = el("div", "learn-row");
    rowEl.append(el("span", "", (c.subject ? c.subject + ": " : c.kind === "story" ? "French: " : "") + (c.title || c.headline || "")));
    rowEl.append(keepButton(c));
    list.append(rowEl);
  });
  box.append(list);
  const row = el("div", "row");
  const again = button("Another " + Math.min(10, L.mins) + " minutes", "Same subject, new cards", "primary");
  again.addEventListener("click", () => { const sub = L.subject, m = Math.min(10, L.mins); local.learn = null; startLearn(m, sub); });
  const pick = button("Pick again", "Choose a different time or subject");
  pick.addEventListener("click", () => openLearnPick());
  const back = button("Back to the feed", "Your normal scroll", "ghost");
  back.addEventListener("click", () => { local.learn = null; save(); drawLearnBar(); redrawFeed(); });
  row.append(again, pick, back);
  box.append(row);
  return box;
}

// Time's up, or she reached the end: no more cards past the one she's on.
function endLearn(byTime) {
  const L = local.learn;
  if (!L || L.over) return;
  L.over = true;
  save();
  if (byTime) {
    const feed = $("feed");
    const here = currentId();
    let past = false;
    [...feed.querySelectorAll(".slot")].forEach((sl) => {
      const c = sl.firstChild;
      if (past && c && !c.dataset.summary) sl.remove();
      if (c && c.dataset.id && c.dataset.id === here) past = true;
    });
    toast("Time's up. Nice work.");
  }
  logTime(true);
  drawLearnBar();
}

function drawLearn() {
  const feed = $("feed");
  const L = local.learn;
  if (pageSession !== "L" + L.started) {
    pageSession = "L" + L.started;
    page = [];
    feed.replaceChildren();
  }
  if (!L.over && Date.now() >= L.ends) endLearn(true);
  if (!L.over) {
    L.ids.forEach((id) => {
      if (page.includes(id)) return;
      let node = null;
      if (id.startsWith("breather")) node = breatherNode(id);
      else { const c = cardById(id); if (c) node = cardNode(c); }
      if (!node) return;
      const sl = slot(node);
      feed.append(sl);
      if (node.dataset.id) ensureObserver().observe(node);
      page.push(id);
    });
  }
  const trailer = feed.querySelector(".slot.trailer");
  if (trailer) trailer.remove();
  const last = slot(learnSummary());
  last.classList.add("trailer");
  feed.append(last);
  ensureObserver().observe(last.firstChild);
  drawnIds = [...page];
  drawLearnBar();
}

function drawLearnBar() {
  const L = local.learn;
  drawSubjectPill();
  const bar = $("learn-bar");
  bar.hidden = !L;
  if (!L) return;
  const total = L.ends - L.started;
  const gone = Math.min(total, Date.now() - L.started);
  $("learn-fill").style.width = (L.over ? 100 : Math.round(100 * gone / total)) + "%";
  $("learn-left").textContent = L.over ? "Session done" : timeLeftWords(L.ends, Date.now())
    + (L.subject ? " · " + L.subject : "");
  $("learn-end").textContent = L.over ? "Close" : "End";
}
setInterval(() => {
  if (!local.learn || local.learn.over) return;
  if (Date.now() >= local.learn.ends) { endLearn(true); drawLearn(); } else drawLearnBar();
}, 1000);

const AUTO_GAP_MIN = 60, SUBJECT_LOW = 10;
async function askForMore(fromEnd) {
  if (!cloud || !state.laptop_at) return;          // nothing heard from the laptop yet
  // 2026-12-22: "one subject seems to do the same as all". Every few cards
  // that landed used to set off another mixed top-up behind it. Now nothing's
  // asked for while cards are being made, or for an hour after an ask.
  if (state.building || Number(state.want) > 0 || Object.keys(state.want_subjects || {}).length) return;
  if (local.askedAt && Date.now() - local.askedAt < AUTO_GAP_MIN * 60000) return;
  const only = picks().filter((x) => MAKE_SUBJECTS.includes(x));
  if (only.length) {                                // scrolling some subjects: top up the ones running low
    const unseen = queueFrom(batchesList(), local.done);
    const low = only.filter((x) => onlySubject(unseen, x).length < SUBJECT_LOW);
    if (!low.length) return;
    local.askedAt = Date.now();
    save();
    let sent = 0;
    for (const subject of low) {
      if (await sendEdit({ do: "more", count: shareOut(MORE_DEFAULT, low), force: true, auto: true, subject })) sent += 1;
    }
    if (sent && fromEnd) toast("Asked your laptop for more " + picksWords(low, 3) + ".");
    return;
  }
  const newest = state.newest || "none";
  const left = queueFrom(batchesList(), local.done).length;
  if (!wantStock(left, newest, local.askedFor, local.askedAt, Date.now())) return;
  local.askedFor = newest;
  local.askedAt = Date.now();
  save();
  await flushReactions(true);
  const count = Math.min(150, Math.max(MORE_DEFAULT, STOCK_WANT - left));   // 2026-12-18: fill right up
  if (!(await sendEdit({ do: "more", count, force: true, auto: true, have: left }))) { local.askedFor = ""; save(); }
  else if (fromEnd) toast("Asked your laptop for more.");
}

// "i can force-create and itll create x amount of new ones": straight to
// the laptop, or held until this device is back online.
async function makeMore(n, subject, quiet) {
  const count = moreCount(n);
  const what = subject ? count + " " + subject + " cards" : count + " more";
  const edit = { do: "more", count, force: true, have: queueFrom(batchesList(), local.done).length };
  if (subject) edit.subject = subject;               // 2026-12-19: just one subject or language
  if (cloud && online() && await sendEdit(edit)) {
    local.askedAt = Date.now();
    local.lastAsk = { at: Date.now(), count, subject: subject || "" };
    save();
    if (!quiet) toast("Asked for " + what + ". They land here a few at a time.");
  } else if (subject) {
    local.moreQueuedFor = local.moreQueuedFor || {};
    local.moreQueuedFor[subject] = Math.min(150, (Number(local.moreQueuedFor[subject]) || 0) + count);
    save();
    if (!quiet) toast("You're offline. I'll ask for " + what + " as soon as you're back online.");
  } else {
    local.moreQueued = Math.min(150, (Number(local.moreQueued) || 0) + count);
    save();
    if (!quiet) toast("You're offline. I'll ask for " + local.moreQueued + " as soon as you're back online.");
  }
  drawStock();
  drawMaking();
}

// Several subjects: the number's shared between them, one ask each.
async function makeFor(n, subjects) {
  if (subjects.length < 2) { await makeMore(n, subjects[0] || ""); return; }
  const each = shareOut(n, subjects);
  for (const s of subjects) await makeMore(each, s, true);
  toast(online() ? "Asked for " + each + " of each: " + subjects.join(", ") + "." : "You're offline. I'll ask for them as soon as you're back online.");
}

const PICKED = "+picked";
function fillMakeSubjects(sel, pick) {
  if (!sel) return;
  const many = [].concat(pick || []).filter((x) => MAKE_SUBJECTS.includes(x));
  const keep = pick === undefined ? sel.value : many.length > 1 ? PICKED : many[0] || "";
  sel.replaceChildren();
  [["", "Everything"], ...(many.length > 1 ? [[PICKED, "The " + many.length + " you picked"]] : []), ...MAKE_SUBJECTS.map((x) => [x, x])].forEach(([v, t]) => {
    const o = el("option", "", t);
    o.value = v;
    sel.append(o);
  });
  sel.value = MAKE_SUBJECTS.includes(keep) || keep === PICKED ? keep : "";
}
async function sendQueued() {
  if (!cloud || !online()) return;
  if (local.moreQueued > 0 && await sendEdit({ do: "more", count: moreCount(local.moreQueued), force: true })) {
    toast("Back online. Asked your laptop for " + local.moreQueued + " more.");
    local.moreQueued = 0;
    save();
  }
  for (const [subject, n] of Object.entries(local.moreQueuedFor || {})) {   // 2026-12-19
    if (n > 0 && await sendEdit({ do: "more", count: moreCount(n), force: true, subject })) {
      delete local.moreQueuedFor[subject];
      save();
    }
  }
  while ((local.outbox || []).length && await sendEdit(local.outbox[0])) {      // 2026-12-22
    local.outbox = local.outbox.slice(1);
    save();
  }
  const words = [...(local.vocabQueue || [])];
  local.vocabQueue = [];
  for (const fr of words) {
    const v = local.vocab[fr];
    if (v && !(await sendEdit({ do: "vocab", fr, en: v.en, card: v.card, line: v.line }))) local.vocabQueue.push(fr);
  }
  save();
}
window.addEventListener("online", () => { sendQueued(); flushReactions(true); toast("Back online."); drawStock(); });
window.addEventListener("offline", () => { toast("Offline. Your saved cards still work."); drawStock(); });

function drawStock() {
  const node = $("stock");
  if (!node) return;
  $("new-cards").hidden = !local.rerun;
  const all = queueFrom(batchesList(), []).length;
  const unseen = queueFrom(batchesList(), local.done).length;
  node.textContent = stockWords(unseen, all, state, online()) +
    (local.moreQueued ? " " + local.moreQueued + " asked for, sent when you're online." : "");
}

// ---------------------------------------------------------------- 2026-12-16: packs
// Cards written for her and saved with the website (packs/), so they work
// the first time she opens it, even offline once they've loaded.
let packsAt = 0;
async function loadPacks() {
  if (!online()) return;
  packsAt = Date.now();
  try {
    const res = await fetch("packs/index.json", { cache: "no-cache" });
    if (!res.ok) return;
    const list = await res.json();
    const told = (x) => JSON.stringify([x.pulled || [], x.cleared || "", x.fixes || {}]);
    if (told(list) !== told(local)) {
      local.pulled = list.pulled || [];
      local.cleared = list.cleared || "";
      local.fixes = list.fixes || {};
      cardIndex = null;
      if (!$("home").hidden) setTimeout(drawHome, 0);
      page.filter((id) => !cardById(id)).forEach((id) => {
        const n = $("feed").querySelector('.card[data-id="' + id + '"]');
        if (n && id !== currentId()) n.parentElement.remove();
      });
    }
    for (const p of list.packs || []) {
      const have = local.batches[p.id];
      if (!p || !p.id || !p.file || (have && (have.v || 1) >= (p.v || 1))) continue;   // 2026-12-17: newer pack versions replace old
      const got = await fetch("packs/" + p.file, { cache: "no-cache" });
      if (!got.ok) continue;
      const data = await got.json();
      batchIn({ id: p.id, v: p.v || 1, cards: data.cards || [] });
    }
  } catch (e) { /* offline or not there yet: nothing lost */ }
  await loadRobotPacks();   // 2026-12-18
  save();
  draw();
  drawStock();
}

// 2026-12-18: cards the GitHub robot makes while the laptop is off. Straight
// from the repo (fresh within minutes), else from this site once it's rebuilt.
async function loadRobotPacks() {
  const bases = robotBases(location.hostname, location.pathname);
  for (const base of bases) {
    try {
      const res = await fetch(base + "index.json", { cache: "no-cache" });
      if (!res.ok) continue;
      const list = await res.json();
      for (const p of list.packs || []) {
        if (!p || !p.id || !p.file || local.batches[p.id] || (local.robotGot || []).includes(p.id)) continue;
        const got = await fetch(base + p.file, { cache: "no-cache" });
        if (!got.ok) continue;
        const data = await got.json();
        batchIn({ id: p.id, v: p.v || 1, cards: data.cards || [] });
        local.robotGot = [...(local.robotGot || []), p.id].slice(-200);
      }
      return;
    } catch (e) { /* try the next place */ }
  }
}

// ---------------------------------------------------------------- 2026-12-16: the Library
// "storage by subject automatically, itll just show the history"
function openLibrary(shelfName) {
  closeWordPop();
  $("menu").hidden = true;
  const lib = $("library");
  const body = $("library-body");
  body.replaceChildren();
  lib.hidden = false;
  $("library-title").textContent = shelfName || "Library";
  $("library-back").hidden = !shelfName;
  $("library-back").onclick = () => openLibrary();      // 2026-12-22: Back did nothing in My French words
  if (!shelfName) {
    const list = el("div", "shelves");
    const kept = Object.keys(local.keeps).map(cardById).filter(Boolean);
    const words = Object.keys(local.vocab);
    const add = (name, count, sub, go) => {
      const b = button("", "Open " + name, "shelf");
      b.append(el("strong", "", name), el("span", "muted small", count + (sub ? " " + sub : "")));
      b.addEventListener("click", go);
      list.append(b);
    };
    add("Kept", kept.length, kept.length === 1 ? "card" : "cards", () => openLibrary("Kept"));
    add("My French words", words.length, words.length === 1 ? "word" : "words", () => openLibrary("My French words"));
    const nn = (local.notes || []).length;
    add("My notes", nn, nn === 1 ? "note" : "notes", () => openLibrary("My notes"));
    const qs = (local.asks || []).length;
    if (qs) add("My questions", qs, "asked", () => openLibrary("My questions"));
    const fb = (local.reports || []).length;
    if (fb) add("Reported", fb, fb === 1 ? "report" : "reports", () => openLibrary("Reported"));
    const rl = Object.keys(local.readLater || {}).length;
    add("Read later", rl, rl === 1 ? "link" : "links", () => openLibrary("Read later"));
    shelvesFrom(batchesList(), local.done).forEach((sh) => {
      add(sh.name, sh.seen.length, "seen" + (sh.later ? ", " + sh.later + " to come" : ""), () => openLibrary(sh.name));
    });
    body.append(list);
    return;
  }
  if (shelfName === "My French words") {
    const words = Object.entries(local.vocab).sort((a, b) => String(b[1].at).localeCompare(String(a[1].at)));
    if (!words.length) body.append(el("p", "muted", "Tap a word in a French story and save it. It shows up here."));
    words.forEach(([fr, v]) => {
      const r = el("div", "vocab-row");
      r.append(el("strong", "", fr), el("span", "", v.en));
      if (v.mine) r.append(el("span", "my-link", "My link: " + v.mine));
      if (v.line && v.line.toLowerCase() !== fr) r.append(el("em", "muted small", v.line));
      const out = button("Remove", "Take it out of My French words", "ghost");
      out.addEventListener("click", () => {
        delete local.vocab[fr];
        save();
        sendEdit({ do: "vocab", fr, remove: true });
        r.remove();
      });
      r.append(out);
      body.append(r);
    });
    return;
  }
  if (shelfName === "My notes") {
    const items = [...(local.notes || [])].reverse();
    if (!items.length) body.append(el("p", "muted", "Highlight any text on a card, or tap Note on the side, and it lands here."));
    items.forEach((n) => {
      const r = el("div", "vocab-row");
      r.append(el("span", "tag kind", n.subject || "Note"), el("span", "", noteLine(n)));
      if (n.title) r.append(el("em", "muted small", n.title));
      const c = n.card ? cardById(n.card) : null;
      if (c) {
        const open = button("Card", "Open the card this came from", "ghost");
        open.addEventListener("click", () => { body.replaceChildren(cardNode(c)); $("library-back").onclick = () => openLibrary("My notes"); });
        r.append(open);
      }
      const out = button("Remove", "Delete this note", "ghost");
      out.addEventListener("click", () => { local.notes = local.notes.filter((x) => x.id !== n.id); save(); r.remove(); });
      r.append(out);
      body.append(r);
    });
    $("library-back").onclick = () => openLibrary();
    return;
  }
  if (shelfName === "My questions") {
    const answers = new Map([...cardsById().values()].filter((c) => c.ask_id).map((c) => [c.ask_id, c]));
    [...(local.asks || [])].reverse().forEach((q) => {
      const r = el("div", "vocab-row");
      const got = answers.get(q.id);
      r.append(el("span", "", q.question || "Explain this"));
      if (q.text) r.append(el("em", "muted small", "\u201c" + q.text + "\u201d"));
      if (got) {
        const open = button("Answer", "Open the answer", "primary");
        open.addEventListener("click", () => openCard(got, "My questions"));
        r.append(open);
      } else r.append(el("span", "muted small", "Waiting for your laptop"));
      body.append(r);
    });
    $("library-back").onclick = () => openLibrary();
    return;
  }
  if (shelfName === "Reported") {
    body.append(el("p", "muted", "Claude can read these. Say the number, like \u201cfix F3\u201d."));
    [...(local.reports || [])].reverse().forEach((x) => {
      const r = el("div", "vocab-row");
      r.append(el("strong", "", "F" + x.n), el("span", "", [x.why, x.note].filter(Boolean).join(". ")));
      r.append(el("em", "muted small", x.text ? "\u201c" + x.text + "\u201d" : x.title));
      body.append(r);
    });
    $("library-back").onclick = () => openLibrary();
    return;
  }
  if (shelfName === "Read later") {
    const items = Object.entries(local.readLater || {}).sort((a, b) => b[1].at - a[1].at);
    if (!items.length) body.append(el("p", "muted", "Tap Save for later next to a rabbit hole or article. It waits here till you've got wifi."));
    if (items.length && !online()) body.append(el("p", "muted small", "You're offline. These open once you're back on wifi."));
    items.forEach(([id, v]) => {
      const r = el("div", "vocab-row");
      const tags = [v.subject, ...(v.also || [])].filter(Boolean).join(", ");
      r.append(el("strong", "", v.title), el("span", "muted small", v.what + (tags ? " \u00b7 " + tags : "")));
      const go = el("a", "open small-open", "Open");
      go.href = v.link; go.target = "_blank"; go.rel = "noopener noreferrer";
      go.addEventListener("click", (e) => { if (!online()) { e.preventDefault(); toast("No wifi yet. It'll be here when you're back."); } });
      const out = button("Done", "Take it off the list", "ghost");
      out.addEventListener("click", () => { delete local.readLater[id]; save(); r.remove(); });
      r.append(go, out);
      body.append(r);
    });
    $("library-back").onclick = () => openLibrary();
    return;
  }
  const linked = shelfName === "Kept" ? [] : queueFrom(batchesList(), []).filter((c) =>
    linksOf(c).includes(shelfName) && shelfOf(c) !== shelfName);
  const cards = shelfName === "Kept"
    ? Object.entries(local.keeps).sort((a, b) => b[1].at - a[1].at).map(([id]) => cardById(id)).filter(Boolean)
    : (shelvesFrom(batchesList(), local.done).find((s) => s.name === shelfName) || { seen: [] }).seen;
  if (!cards.length && !linked.length) body.append(el("p", "muted", shelfName === "Kept" ? "Tap Save on a card you want back later." : "Nothing here yet."));
  linked.forEach((c) => {
    const item = button("", "Open this card", "lib-item");
    item.append(el("span", "tag kind", "From " + shelfOf(c)), el("strong", "", c.title || c.headline || ""));
    item.addEventListener("click", () => {
      body.replaceChildren(cardNode(c));
      $("library-back").hidden = false;
      $("library-back").onclick = () => openLibrary(shelfName);
    });
    body.append(item);
  });
  cards.forEach((c) => {
    const item = button("", "Open this card", "lib-item");
    item.append(el("span", "tag kind", cardTags(c, new Date())[0]),
                el("strong", "", c.title || c.headline || c.question || ""));
    item.addEventListener("click", () => {
      body.replaceChildren(cardNode(c));
      $("library-back").hidden = false;
      $("library-back").onclick = () => openLibrary(shelfName);
    });
    body.append(item);
  });
  $("library-back").onclick = () => openLibrary();
}

function drawCounter() {
  $("counter").textContent = counterWords(state.new_count || 0);
}

// ---------------------------------------------------------------- cloud
async function getBatch(id) {
  if (local.batches[id]) return;
  try {
    const snap = await getDoc(doc(cloud.db, cloud.base + "scroll/b_" + id));
    if (snap.exists()) {
      const data = snap.data();
      batchIn({ id, cards: data.cards || [] });
      save();
      draw();
      drawStock();
    }
  } catch (e) { /* offline: the saved copy carries on */ }
}

function attach(db, base) {
  const stops = [];
  stops.push(onSnapshot(doc(db, base + "scroll/state"), (snap) => {
    state = snap.exists() ? snap.data() : {};
    if (state.name) document.querySelectorAll(".app-name").forEach((n) => { n.textContent = state.name; });
    drawCounter();
    drawMaking();
    (state.batches || []).forEach(getBatch);
    draw();
    drawStock();
  }, () => toast("Can't reach the cloud. Showing what's saved here.")));
  // 2026-12-16: Kept cards and saved French words, the same on every device
  stops.push(onSnapshot(doc(db, base + "scroll/library"), (snap) => {
    if (!snap.exists()) return;
    const data = snap.data();
    (data.vocab || []).forEach((v) => { if (v && v.fr && !local.vocab[v.fr]) local.vocab[v.fr] = { en: v.en, card: v.card, line: v.line, at: v.at }; });
    if (!(local.notes || []).length && (data.notes || []).length) {   // 2026-12-17: a new phone gets her notes back
      local.notes = data.notes.slice().reverse().map((n, i) => {
        const c = cardById(n.card);
        return { id: "n-cloud-" + i, card: n.card, text: n.text, note: n.note, at: n.at,
                 title: c ? (c.title || c.headline || "") : "", subject: c ? shelfOf(c) : "" };
      });
    }
    (data.keeps || []).forEach((k) => {
      if (k && k.card && !local.keeps[k.card]) {
        const at = Date.parse(k.at) || Date.now();
        local.keeps[k.card] = { at, step: 0, due: keepNext(0, at) };
      }
    });
    Object.entries(data.tried || {}).forEach(([id, list]) => {
      if (!local.tried[id] || local.tried[id].length < list.length) local.tried[id] = list;
    });
    save();
  }, () => {}));
  stops.push(onSnapshot(doc(db, base + "scroll/replies"), (snap) => {
    threads = snap.exists() ? (snap.data().threads || {}) : {};
    local.sent = local.sent.filter((m) => !(threads[m.card] || []).some((r) => r.who === "anaya" && r.text === m.text));
    save();
    drawnIds.forEach((id) => {
      const card = cardById(id);
      if (card) redrawCard(card);
    });
  }, () => {}));
  return stops;
}

function start() {
  document.title = SCROLL_NAME;
  document.querySelectorAll(".app-name").forEach((n) => { n.textContent = SCROLL_NAME; });
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
  });
  let stops = [];
  $("signin-form").addEventListener("submit", (e) => {
    e.preventDefault();
    $("signin-error").textContent = "";
    signInWithEmailAndPassword(auth, $("email").value.trim(), $("password").value)
      .catch(() => { $("signin-error").textContent = "That email or password isn't right."; });
  });
  $("signout").addEventListener("click", () => signOut(auth));
  $("menu-button").addEventListener("click", () => { $("menu").hidden = !$("menu").hidden; drawStock(); });
  fillMakeSubjects($("more-subject"), "");
  $("make-more").addEventListener("click", () => { makeMore($("more-count").value, $("more-subject").value); $("menu").hidden = true; });
  $("open-library").addEventListener("click", () => openLibrary());
  $("open-learn").addEventListener("click", () => openLearnPick());
  $("open-home").addEventListener("click", () => openHome());
  const drawMpower = () => {
    $("mpower-on").checked = local.mpower !== false;
    $("to-mpower").hidden = $("home-mpower").hidden = local.mpower === false;
  };
  $("mpower-on").addEventListener("change", () => {
    local.mpower = $("mpower-on").checked;
    save();
    drawMpower();
    toast(local.mpower ? "mPower is on. It's on the home page and in this menu." : "mPower is hidden on this phone.");
  });
  drawMpower();
  window.addEventListener("offline", () => { if (!local.learn) { toast("Offline. Showing cards that work without wifi."); redrawFeed(); } });
  window.addEventListener("online", () => { if (!local.learn) redrawFeed(); });
  $("comments-close").addEventListener("click", closeComments);
  $("comment-form").addEventListener("submit", addComment);
  $("home-go").addEventListener("click", () => {
    local.feedPicks = [...homePicks];
    local.rerun = false;
    save();
    $("home").hidden = true;
    drawSubjectPill();
    redrawFeed();
    $("feed").focus();
    nightCheck();
  });
  $("home-learn").addEventListener("click", () => { $("home").hidden = true; openLearnPick(); });
  $("home-speak").addEventListener("click", openSpeak);
  $("open-speak").addEventListener("click", openSpeak);
  $("home-library").addEventListener("click", () => { $("home").hidden = true; openLibrary(); });
  $("home-more").addEventListener("click", () => {
    $("home-more-count").value = moreCount($("home-more-count").value);
    local.makeCount = Number($("home-more-count").value);      // remembered for next time
    const v = $("home-more-subject").value;
    makeFor(local.makeCount, v === PICKED ? homePicks.filter((x) => MAKE_SUBJECTS.includes(x)) : v ? [v] : []);
  });
  $("home-more-count").min = MORE_MIN;
  $("home-more-count").max = MORE_MAX;
  $("home-more-count").value = local.makeCount || MORE_DEFAULT;
  $("home-more-count").addEventListener("input", drawHomeMore);
  document.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => {
    $("home-more-count").value = moreCount(Math.max(MORE_MIN, Number($("home-more-count").value) + Number(b.dataset.step)));
    drawHomeMore();
  }));
  $("home-more-subject").addEventListener("change", () => drawHomeMore());
  $("feed-subject").addEventListener("click", () => { local.feedPicks = []; save(); drawSubjectPill(); redrawFeed(); toast("Back to every subject."); });
  $("learn-close").addEventListener("click", () => { $("learn-pick").hidden = true; });
  $("learn-mins").addEventListener("input", () => drawLearnPick());
  $("learn-subject").addEventListener("change", () => drawLearnPick());
  $("learn-plan-it").addEventListener("click", planSession);
  $("learn-start").addEventListener("click", () => { const p = drawLearnPick(); if (p.taught) { local.learn = null; startLearn(learnPick.mins, learnPick.subject); } });
  $("learn-end").addEventListener("click", () => {
    if (!local.learn) return;
    if (!local.learn.over) {
      endLearn(false);
      drawLearn();
      const last = $("feed").querySelector(".learn-summary");
      if (last) last.parentElement.scrollIntoView({ behavior: "smooth" });
    } else { local.learn = null; save(); drawLearnBar(); redrawFeed(); }
  });
  $("library-close").addEventListener("click", () => { $("library").hidden = true; });
  $("new-cards").addEventListener("click", () => {
    local.rerun = false;
    save();
    $("menu").hidden = true;
    redrawFeed();
  });
  $("night-form").addEventListener("submit", answerNight);
  $("night-done").addEventListener("click", () => { $("night").hidden = true; openHome(); });
  document.querySelectorAll(".break-box").forEach((box) => {
    box.querySelector(".break-save").addEventListener("click", () => saveBreak(box));
    box.querySelector(".break-off").addEventListener("click", () => {
      local.breaks = [];
      box.querySelector(".break-to").value = "";
      save();
      drawBreaks();
      toast("Break taken off. School nights are back on.");
    });
  });
  drawBreaks();
  // "What surprised you?" is only there if she asks for it. It never stops the feed.
  $("end-now").addEventListener("click", () => {
    $("menu").hidden = true;
    if (!sessionNow().cards) { toast("Nothing to save yet. Have a scroll first."); return; }
    const feed = $("feed");
    feed.querySelectorAll(".card.surprise").forEach((n) => n.parentElement.remove());
    const sl = slot(surpriseNode());
    const here = feed.querySelector('.card[data-id="' + currentId() + '"]');
    if (here) here.parentElement.after(sl); else feed.prepend(sl);
    sl.scrollIntoView({ behavior: "smooth" });
  });
  document.addEventListener("keydown", (e) => {
    const feed = $("feed");
    if (e.target.closest && e.target.closest("input, textarea")) return;
    if (["ArrowDown", "PageDown", "j"].includes(e.key)) { feed.scrollBy({ top: feed.clientHeight, behavior: "smooth" }); e.preventDefault(); }
    if (["ArrowUp", "PageUp", "k"].includes(e.key)) { feed.scrollBy({ top: -feed.clientHeight, behavior: "smooth" }); e.preventDefault(); }
  });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  draw();                                   // the saved batch, straight away
  loadStash().then(() => { draw(); drawStock(); loadPacks(); });   // 2026-12-16: then everything saved
  onAuthStateChanged(auth, (user) => {
    stops.forEach((s) => s());
    stops = [];
    cloud = null;
    $("signin").hidden = Boolean(user);
    $("app").hidden = !user;
    if (!user) return;
    const base = "users/" + user.uid + "/";
    cloud = { db, base };
    visibleSince = document.visibilityState === "visible" ? Date.now() : 0;
    stops = attach(db, base);
    beat();
    flushReactions(true);
    sendQueued();
    $("feed").focus();
    if (!local.learn) openHome();             // 2026-12-16: start on the home page
    drawSubjectPill();
  });
}

if (String(firebaseConfig.apiKey).includes("PASTE")) {
  $("signin").hidden = false;
  $("signin-error").textContent = "The tutor's Firebase isn't set up yet.";
} else {
  start();
}

// Shown on the page so a card that's been open a while still says "test
// tomorrow" right (the date can roll over while it's open).
setInterval(() => {
  document.querySelectorAll(".tag.test").forEach((t) => {
    const card = t.closest(".card");
    const data = card && cardById(card.dataset.id);
    if (data) t.textContent = testWords(data.test_date, new Date()) || t.textContent;
  });
}, 600000);

export { clock12 };
