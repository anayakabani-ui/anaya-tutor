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
import { isoDay, isoNow, clock12, cardTags, lessonLine, openWords, queueFrom, needMore, capFor,
         freshSession, sessionOver, overWords, checkAnswer, commentsFor, foldWords, minutesBetween,
         counterWords, endWords, CAT_NAMES, REACT_FLUSH_AT, testWords, ytId, durWords, embedUrl, safeThumb } from "./scroll-logic.js";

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
                              session: null, batches: {}, revealed: {}, answered: {} }, load());
function save() {
  try {
    local.done = local.done.slice(-400);
    const ids = Object.keys(local.batches).sort().slice(-2);   // the last batch works offline
    local.batches = Object.fromEntries(ids.map((id) => [id, local.batches[id]]));
    localStorage.setItem(KEY, JSON.stringify(local));
  } catch (e) { /* storage full or blocked: the feed still works */ }
}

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
function settings() { return Object.assign({ cap_cards: 30, cap_minutes: 20 }, state.settings || {}, local.settings || {}); }
function cap() { return capFor(settings(), new Date(), state.school_nights, state.night_cap, state.night_from); }

function sessionNow() {
  const was = local.session;
  local.session = freshSession(local.session, Date.now());
  if (local.session !== was) save();
  return local.session;
}

function logTime(force) {
  const s = local.session;
  if (!visibleSince || !s || s.closed) return;
  const minutes = minutesBetween(visibleSince, Date.now());
  if (!force && minutes < 0.5) return;
  const from = new Date(visibleSince), to = new Date();
  visibleSince = document.visibilityState === "visible" ? Date.now() : 0;
  if (minutes >= 0.1) sendEdit({ do: "time", minutes, day: isoDay(from), from: isoNow(from), to: isoNow(to) });
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") { visibleSince = Date.now(); beatAt = 0; beat(); }
  else { logTime(true); flushReactions(true); }
});
window.addEventListener("pagehide", () => { logTime(true); flushReactions(true); });

// ---------------------------------------------------------------- drawing
function batchesList() { return Object.values(local.batches); }

function cardNode(card) {
  const now = new Date();
  const box = el("article", "card " + (card.kind || ""));
  box.dataset.id = card.id;
  const tags = el("div", "tags");
  cardTags(card, now).forEach((t, i) => {
    const tag = el("span", "tag" + (i === 0 ? " kind" : "") + (t.startsWith("test") ? " test" : ""), t);
    tag.title = i === 0 ? "What kind of card this is" : t.startsWith("test") ? "Your test, from the tutor"
      : t === card.code ? "Spec point " + card.code + ": " + (card.spec_text || "") : "Subject";
    tags.append(tag);
  });
  box.append(tags);
  if (card.kind === "question") return questionNode(card, box);
  const media = mediaNode(card);
  if (media) box.prepend(media);           // the picture sits on top, above the tags
  const line = lessonLine(card, now);
  if (line) box.append(el("p", "lesson-line", line));
  box.append(el("h2", "headline", card.title || card.headline || ""));
  box.append(el("p", "hook", card.hook || ""));
  const source = el("p", "source", card.source ? "From " + card.source : "");
  if (card.published) {
    const d = new Date(card.published);
    if (!isNaN(d)) source.textContent += ", " + d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  }
  box.append(source);
  if (card.link) {
    const open = el("a", "open", openWords(card));
    open.href = card.link;
    open.target = "_blank";
    open.rel = "noopener noreferrer";
    open.title = "Opens " + (card.source || "the source") + " in a new tab";
    if (card.src_kind === "video") {
      // the laptop lets a Scroll video through without counting it as YouTube time
      open.addEventListener("click", () => sendEdit({ do: "watch", card: card.id, title: card.title || "" }));
    }
    box.append(open);
  }
  const react = el("div", "row react");
  const was = local.reacted[card.id];
  const isNew = button("New to me", "Didn't know this. Counts towards your new-to-me total.", was === "new" ? "on" : "");
  const knew = button("Knew it", "Already knew it. You won't get this angle again, and this spec point rests a week.",
                      was === "knew" ? "on" : "");
  isNew.addEventListener("click", () => setReaction(card, "new", isNew, knew));
  knew.addEventListener("click", () => setReaction(card, "knew", knew, isNew));
  react.append(isNew, knew);
  box.append(react);
  if (card.spec_text) {
    const spec = el("p", "spec", (card.code ? card.code + ": " : "") + card.spec_text);
    spec.title = "The spec point this card is about";
    box.append(spec);
  }
  box.append(commentsNode(card));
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
  input.placeholder = "Your answer, a few words";
  input.title = "Type anything over 2 letters. Spelling doesn't count.";
  input.value = was || "";
  const go = button("Check", "See the book's answer", "primary");
  go.type = "submit";
  form.append(input, go);
  const out = el("div");
  const show = (given) => {
    const got = checkAnswer(given, card.answer);
    if (!got.ok) { toast("A few letters more, then check."); return false; }
    out.replaceChildren();
    const model = el("div", "model");
    model.append(el("strong", "", got.close ? "Spot on. The book says:" : "Here's the book's answer:"));
    model.append(el("span", "", card.answer || ""));
    out.append(model);
    return true;
  };
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (show(input.value)) { local.answered[card.id] = input.value.slice(0, 200); save(); }
  });
  box.append(form, out);
  if (was) show(was);
  if (card.spec_text) box.append(el("p", "spec", (card.code ? card.code + ": " : "") + card.spec_text));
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
  const old = document.querySelector('.card[data-id="' + CSS.escape(card.id) + '"]');
  if (!old) return;
  const fresh = cardNode(card);
  fresh.scrollTop = old.scrollTop;
  old.replaceWith(fresh);
  if (observer) observer.observe(fresh);
}

function slot(child) {
  const s = el("section", "slot");
  s.append(child);
  return s;
}

function endNode() {
  const box = el("article", "card end");
  box.append(el("h2", "headline", "You're all caught up"));
  box.append(el("p", "hook", endWords(state, Date.now())));
  box.dataset.end = "1";
  return box;
}

function surpriseNode(why) {
  const s = sessionNow();
  const box = el("article", "card surprise");
  box.dataset.surprise = "1";
  const tags = el("div", "tags");
  tags.append(el("span", "tag kind", overWords(why, cap(), settings()) || "Wrapping up"));
  box.append(tags);
  box.append(el("h2", "headline", "What surprised you?"));
  const text = el("textarea");
  text.placeholder = "One thing you didn't know before...";
  text.title = "Saved to your Wonder log with today's trail";
  const go = button("Save to Wonder log", "Saves your answer and the cards you saw", "primary");
  const note = el("p", "hint", "");
  go.addEventListener("click", async () => {
    const trail = (s.trail || []).map((id) => {
      const card = queueFrom(batchesList(), []).find((c) => c.id === id) || {};
      return { id, headline: card.title || card.headline || "", link: card.link || "",
               how: local.reacted[id] || "" };
    });
    go.disabled = true;
    await flushReactions(true);
    const ok = await sendEdit({ do: "surprise", text: text.value.trim().slice(0, 600), trail,
                                started: isoNow(new Date(s.started)), ended: isoNow(new Date()), cards: s.cards });
    if (!ok) { go.disabled = false; toast("Couldn't save. Are you online?"); return; }
    logTime(true);
    s.closed = true;
    s.closedAt = Date.now();
    save();
    note.textContent = "Saved. Come back in a while for more.";
    go.hidden = true;
    text.readOnly = true;
    flushReactions(true);
  });
  box.append(text, go, note);
  return box;
}

let observer = null;
let page = [];               // card ids on the page, in order, never shuffled under her
let pageSession = 0;         // which session the page was built for

function ensureObserver() {
  if (!observer) observer = new IntersectionObserver(seen, { root: $("feed"), threshold: 0.6 });
  return observer;
}

function cardById(id) { return queueFrom(batchesList(), []).find((c) => c.id === id); }

// The page: the cards she's allowed this session, then one last slot (the
// end card, or "what surprised you?" once the cap's reached).
function draw() {
  const feed = $("feed");
  const s = sessionNow();
  if (pageSession !== s.started) {           // a new session: start clean
    pageSession = s.started;
    page = [];
    feed.replaceChildren();
  }
  if (s.closed) {
    feed.replaceChildren();
    page = [];
    const box = el("article", "card end");
    box.dataset.end = "1";
    box.append(el("h2", "headline", "That's your session"));
    box.append(el("p", "hook", "Saved to your Wonder log. A new session opens after a 30 minute break."));
    feed.append(slot(box));
    return;
  }
  const why = sessionOver(s, settings(), Date.now(), cap());
  const done = new Set(local.done);
  if (why === "time") {                      // time's up: no more new cards past this one
    const here = currentId();
    let past = false;
    [...feed.querySelectorAll(".slot")].forEach((sl) => {
      const c = sl.querySelector(".card[data-id]");
      if (past && c && !done.has(c.dataset.id)) { sl.remove(); page = page.filter((id) => id !== c.dataset.id); }
      if (c && c.dataset.id === here) past = true;
    });
  }
  const unseen = page.filter((id) => !done.has(id)).length;
  let room = why ? 0 : Math.max(0, cap() - s.cards - unseen);
  const trailer = feed.querySelector(".slot.trailer");
  if (trailer) trailer.remove();
  if (room > 0) {
    queueFrom(batchesList(), local.done).forEach((card) => {
      if (room <= 0 || page.includes(card.id)) return;
      const sl = slot(cardNode(card));
      feed.append(sl);
      ensureObserver().observe(sl.firstChild);
      page.push(card.id);
      room -= 1;
    });
  }
  const left = page.filter((id) => !done.has(id)).length;
  const capped = why || s.cards + left >= cap();
  const last = slot(capped ? surpriseNode(why || "cards") : endNode());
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
    if (entry.target.dataset.end) {
      // really out of cards (every batch the laptop listed is here): ask
      const loaded = (state.batches || []).every((b) => local.batches[b]);
      if (loaded && !queueFrom(batchesList(), local.done).length) askForMore(true);
      return;
    }
    if (!id || local.done.includes(id)) return;
    const s = sessionNow();
    if (!visibleSince) visibleSince = Date.now();
    s.cards += 1;
    s.lastAt = Date.now();
    s.trail = [...(s.trail || []), id].slice(-60);
    local.done.push(id);
    save();
    const left = queueFrom(batchesList(), local.done).length;
    if (needMore(left, state.newest, local.askedFor)) askForMore(false);
    if (sessionOver(s, settings(), Date.now(), cap())) setTimeout(draw, 400);
  });
}
setInterval(() => { if (cloud && sessionOver(local.session, settings(), Date.now(), cap()) === "time") draw(); }, 30000);

async function askForMore(fromEnd) {
  if (!cloud || !state.laptop_at) return;          // nothing heard from the laptop yet
  const newest = state.newest || "none";
  if (local.askedFor === newest) return;
  local.askedFor = newest;
  save();
  await flushReactions(true);
  if (!(await sendEdit({ do: "more" }))) { local.askedFor = ""; save(); }
  else if (fromEnd) toast("Asked your laptop for more.");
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
      local.batches[id] = { id, cards: data.cards || [] };
      save();
      draw();
    }
  } catch (e) { /* offline: the saved copy carries on */ }
}

function attach(db, base) {
  const stops = [];
  stops.push(onSnapshot(doc(db, base + "scroll/state"), (snap) => {
    state = snap.exists() ? snap.data() : {};
    if (state.name) document.querySelectorAll(".app-name").forEach((n) => { n.textContent = state.name; });
    drawCounter();
    fillSettings();
    (state.batches || []).forEach(getBatch);
    draw();
  }, () => toast("Can't reach the cloud. Showing what's saved here.")));
  stops.push(onSnapshot(doc(db, base + "scroll/replies"), (snap) => {
    threads = snap.exists() ? (snap.data().threads || {}) : {};
    local.sent = local.sent.filter((m) => !(threads[m.card] || []).some((r) => r.who === "anaya" && r.text === m.text));
    save();
    drawnIds.forEach((id) => {
      const card = queueFrom(batchesList(), []).find((c) => c.id === id);
      if (card) redrawCard(card);
    });
  }, () => {}));
  return stops;
}

function fillSettings() {
  const s = settings();
  $("cap-cards").value = s.cap_cards;
  $("cap-minutes").value = s.cap_minutes;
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
  $("menu-button").addEventListener("click", () => { $("menu").hidden = !$("menu").hidden; });
  $("save-settings").addEventListener("click", async () => {
    const cards = Math.max(5, Math.min(200, Number($("cap-cards").value) || 30));
    const minutes = Math.max(5, Math.min(240, Number($("cap-minutes").value) || 20));
    local.settings = { cap_cards: cards, cap_minutes: minutes };
    save();
    await sendEdit({ do: "settings", cap_cards: cards, cap_minutes: minutes });
    $("menu").hidden = true;
    draw();
    toast("Saved. " + cards + " cards or " + minutes + " minutes a session.");
  });
  $("end-now").addEventListener("click", () => {
    const s = sessionNow();
    $("menu").hidden = true;
    if (!s.cards) { toast("Nothing to save yet. Have a scroll first."); return; }
    s.started = Date.now() - 24 * 3600000;   // over by time: the surprise card comes up
    save();
    pageSession = s.started;                 // same session, just over
    draw();
    const last = $("feed").querySelector(".surprise");
    if (last) last.parentElement.scrollIntoView({ behavior: "smooth" });
  });
  document.addEventListener("keydown", (e) => {
    const feed = $("feed");
    if (e.target.closest && e.target.closest("input, textarea")) return;
    if (["ArrowDown", "PageDown", "j"].includes(e.key)) { feed.scrollBy({ top: feed.clientHeight, behavior: "smooth" }); e.preventDefault(); }
    if (["ArrowUp", "PageUp", "k"].includes(e.key)) { feed.scrollBy({ top: -feed.clientHeight, behavior: "smooth" }); e.preventDefault(); }
  });
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  draw();                                   // the saved batch, straight away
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
    $("feed").focus();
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
    const data = card && queueFrom(batchesList(), []).find((c) => c.id === card.dataset.id);
    if (data) t.textContent = testWords(data.test_date, new Date()) || t.textContent;
  });
}, 600000);

export { clock12 };
