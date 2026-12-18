// School at home, phone page (2026-12-18). Salman: "syncs with a tutor app
// on my phone ... Phone should probably have a diff url like wander why."
//
// The laptop tutor (school_home.py) does all the planning and puts ONE doc
// up: users/<uid>/school/state (the week, every mini goal, today's live
// lesson, the report card). This page only reads that, and sends small
// edits back: {kind: "school", do: "big" | "mini" | "remake" | "start" |
// "pause"}. No AI key here.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
         collection, doc, onSnapshot, addDoc, setDoc }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "../firebase-config.js";
import { leftNow, clockText, phaseWords, resultBadge, goalLine, staleWords, dayTotals,
         subjectsWithoutBig } from "./school-logic.js";

const $ = (id) => document.getElementById(id);
function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}
let cloud = null;
let state = {};
let editing = null;          // the lesson row being edited
let tab = "today";

function toast(text) {
  const t = $("toast");
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { t.hidden = true; }, 3200);
}

function stamp(now) {
  const p = (x) => String(x).padStart(2, "0");
  return now.getFullYear() + "-" + p(now.getMonth() + 1) + "-" + p(now.getDate()) + " " +
         p(now.getHours()) + ":" + p(now.getMinutes()) + ":" + p(now.getSeconds());
}

async function sendEdit(edit) {
  if (!cloud) return false;
  const now = new Date();
  try {
    // offline: Firestore keeps it and sends it when there's signal
    addDoc(collection(cloud.db, cloud.base + "edits"),
           { kind: "school", at: stamp(now) + "." + String(now.getMilliseconds()).padStart(3, "0"), ...edit });
    setDoc(doc(cloud.db, cloud.base + "meta/inbox"), { changed: stamp(now) }, { merge: true });
    return true;
  } catch (e) {
    return false;
  }
}

// ---------------------------------------------------------------- drawing
function lessonRow(row, isNow) {
  if (row.kind !== "lesson") {
    const o = el("div", "other");
    o.append(el("span", "", row.from), el("span", "", row.kind === "namaz" ? row.subject + " namaz" : "Break"));
    return o;
  }
  const box = el("div", "lesson" + (isNow ? " current" : ""));
  box.append(el("span", "time", row.from + "\n" + row.to));
  const head = el("div", "subj", row.subject + " ");
  head.append(el("span", "room", row.room));
  box.append(head);
  const text = row.goal || row.mini;
  const mini = el("div", "mini" + (text ? "" : " empty"), text || "No goal yet. Tap to add one.");
  mini.title = "Tap to change this lesson's goal";
  mini.addEventListener("click", () => openEdit(row));
  box.append(mini);
  if (row.carry && !row.goal) box.append(el("div", "carry", "Plus, carried over: " + row.carry));
  const tags = el("div", "tags");
  if (row.of) tags.append(el("span", "tag", "Mini goal " + row.n + " of " + row.of));
  if (row.src === "me") tags.append(el("span", "tag", "Yours"));
  if (row.src === "ai") tags.append(el("span", "tag", "Planned by your tutor"));
  if (row.src === "claude") tags.append(el("span", "tag", "From your plan"));
  const badge = resultBadge(row);
  if (badge.text) tags.append(el("span", "tag " + badge.cls, badge.text));
  box.append(tags);
  return box;
}

function drawNow() {
  const live = state.live || {};
  const left = leftNow(live, state.at_ms, Date.now());
  const going = live.phase && live.phase !== "done";
  $("now-phase").textContent = going ? phaseWords(live) :
    live.phase === "done" ? "School's done for today" :
    state.school_today ? "School day. Starts " + (state.start || "") : "No school today";
  $("now-subject").textContent = going ? (live.phase === "break" ? (live.subject === "Break" ? "Break" : live.subject + " namaz") : live.subject) :
    live.line || "";
  $("now-clock").textContent = going && left !== null ? clockText(left) : "";
  $("now-goal").textContent = going && live.goal ? "Goal: " + live.goal : "";
  $("start").hidden = Boolean(going) || live.phase === "done";
  $("pause").hidden = !going;
  $("pause").textContent = live.paused ? "Carry on" : "Pause";
  $("stale").textContent = staleWords(state.updated, Date.now());
}

function drawToday() {
  drawNow();
  const day = (state.days || []).find((d) => d.date === state.today);
  const list = $("today-list");
  list.replaceChildren();
  const missing = subjectsWithoutBig(state.subjects);
  $("need-big").hidden = !missing.length;
  $("need-big").textContent = missing.length ? "No big goal yet for " + missing.join(", ") +
    ". Add them in Goals and every lesson gets a proper mini goal." : "";
  if (!day) { list.append(el("p", "muted", "Nothing planned today.")); return; }
  const card = el("div", "card");
  const liveId = (state.live || {}).id;
  day.slots.forEach((row) => card.append(lessonRow(row, row.id && row.id === liveId)));
  list.append(card);
}

function drawWeek() {
  const list = $("week-list");
  list.replaceChildren();
  (state.days || []).filter((d) => d.date >= (state.today || "")).forEach((day) => {
    const card = el("div", "card daybox");
    const t = dayTotals(day);
    const h = el("h3", "", day.date === state.today ? "Today, " + day.label : day.label);
    h.append(el("span", "muted small", t.done ? t.done + " of " + t.lessons + " done" : t.lessons + " lessons"));
    card.append(h);
    day.slots.forEach((row) => card.append(lessonRow(row, false)));
    list.append(card);
  });
  if (!list.children.length) list.append(el("p", "muted", "No school days planned. Set the dates in the tutor's Setup."));
}

function drawGoals() {
  const list = $("goals-list");
  if (list.contains(document.activeElement)) return;     // don't wipe what she's typing
  list.replaceChildren();
  (state.subjects || []).forEach((s) => {
    const card = el("div", "card goalbox");
    card.append(el("h3", "", s.name + " · " + s.mins + " min lessons"));
    const box = el("textarea");
    box.rows = 2;
    box.maxLength = 400;
    box.value = s.big || "";
    box.placeholder = "eg Circle theorems and algebraic proof, all of chapter 27 questions";
    card.append(box);
    const row = el("div", "row");
    const save = el("button", "primary", "Save");
    save.addEventListener("click", () => {
      sendEdit({ do: "big", subject: s.name, text: box.value.trim() });
      toast("Saved. Your laptop makes the mini goals in a few seconds.");
      box.blur();
    });
    const again = el("button", "ghost", "New mini goals");
    again.title = "Ask the tutor to plan this subject's lessons again";
    again.addEventListener("click", () => {
      sendEdit({ do: "remake", subject: s.name });
      toast("Asked for new mini goals for " + s.name + ".");
    });
    row.append(save, again);
    if (s.making) row.append(el("span", "muted small", "Making mini goals..."));
    card.append(row);
    list.append(card);
  });
}

function drawReport() {
  const box = $("report");
  box.replaceChildren();
  const w = state.week || {};
  const card = el("div", "card");
  card.append(el("h3", "", "This week · overall " + (w.overall || "-")));
  const stats = el("div", "stats");
  [[w.lessons || 0, "lessons"], [w.goals || 0, "goals done"], [w.beat || 0, "bells beaten"]].forEach(([n, t]) => {
    const c = el("div");
    c.append(el("b", "", String(n)), el("span", "muted small", t));
    stats.append(c);
  });
  card.append(stats);
  (w.awards || []).forEach((a) => card.append(el("span", "award", a)));
  const subs = Object.entries(w.subjects || {});
  if (subs.length) {
    const tbl = el("table");
    subs.forEach(([s, g]) => {
      const tr = el("tr");
      tr.append(el("td", "", s), el("td", "", g || "-"));
      tbl.append(tr);
    });
    card.append(tbl);
  }
  box.append(card);
  const days = (state.report || []).slice().reverse();
  if (days.length) {
    const c2 = el("div", "card");
    c2.append(el("h3", "", "Day by day"));
    const tbl = el("table");
    days.forEach((d) => {
      const tr = el("tr");
      tr.append(el("td", "", d.date), el("td", "muted", d.goals + "/" + d.lessons + " goals, " + d.points + " pts"),
                el("td", "", d.grade));
      tbl.append(tr);
    });
    c2.append(tbl);
    box.append(c2);
  } else {
    box.append(el("p", "muted", "Your first report card shows up after your first school day."));
  }
}

function draw() {
  drawToday();
  if (tab === "week") drawWeek();
  if (tab === "goals") drawGoals();
  if (tab === "report") drawReport();
}

function showTab(name) {
  tab = name;
  document.querySelectorAll("nav#tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === name));
  ["today", "week", "goals", "report"].forEach((t) => { $("tab-" + t).hidden = t !== name; });
  draw();
  window.scrollTo(0, 0);
}

// ---------------------------------------------------------------- editing a mini goal
function openEdit(row) {
  editing = row;
  $("edit-what").textContent = row.subject + ", " + row.from + " (" + row.mins + " min)";
  $("edit-text").value = goalLine(row);
  $("edit-reset").hidden = row.src !== "me";
  $("edit").hidden = false;
  $("edit-text").focus();
}
function closeEdit() { $("edit").hidden = true; editing = null; }

function start() {
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
  });
  let stop = null;
  $("signin-form").addEventListener("submit", (e) => {
    e.preventDefault();
    $("signin-error").textContent = "";
    signInWithEmailAndPassword(auth, $("email").value.trim(), $("password").value)
      .catch(() => { $("signin-error").textContent = "That email or password isn't right."; });
  });
  $("signout").addEventListener("click", () => signOut(auth));
  document.querySelectorAll("nav#tabs button").forEach((b) => b.addEventListener("click", () => showTab(b.dataset.tab)));
  $("start").addEventListener("click", () => {
    sendEdit({ do: "start" });
    toast("Starting school on your laptop...");
  });
  $("pause").addEventListener("click", () => {
    sendEdit({ do: "pause" });
    toast((state.live || {}).paused ? "Carrying on." : "Pausing. Your laptop asks why if it's a break.");
  });
  $("edit-save").addEventListener("click", () => {
    if (!editing) return;
    sendEdit({ do: "mini", id: editing.id, subject: editing.subject, text: $("edit-text").value.trim() });
    editing.mini = $("edit-text").value.trim();
    editing.src = "me";
    closeEdit();
    draw();
    toast("Saved. It'll be in the goal box when the bell goes.");
  });
  $("edit-reset").addEventListener("click", () => {
    if (!editing) return;
    sendEdit({ do: "mini", id: editing.id, subject: editing.subject, text: "" });
    closeEdit();
    toast("Back to the planned goal.");
  });
  $("edit-cancel").addEventListener("click", closeEdit);
  $("edit").addEventListener("click", (e) => { if (e.target === $("edit")) closeEdit(); });
  setInterval(drawNow, 1000);
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
  onAuthStateChanged(auth, (user) => {
    if (stop) stop();
    stop = null;
    cloud = null;
    $("signin").hidden = Boolean(user);
    $("app").hidden = !user;
    if (!user) return;
    const base = "users/" + user.uid + "/";
    cloud = { db, base };
    stop = onSnapshot(doc(db, base + "school/state"), (snap) => {
      state = snap.exists() ? snap.data() : {};
      draw();
    }, () => toast("Can't reach the cloud. Showing what's saved here."));
    // the laptop looks for edits more often while a page is open
    setDoc(doc(db, base + "meta/inbox"), { open: stamp(new Date()) }, { merge: true }).catch(() => {});
    showTab(tab);
  });
}

if (String(firebaseConfig.apiKey).includes("PASTE")) {
  $("signin").hidden = false;
  $("signin-error").textContent = "The tutor's Firebase isn't set up yet.";
} else {
  start();
}
