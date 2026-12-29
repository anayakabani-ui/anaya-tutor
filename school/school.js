// School at home, phone page (2026-12-18). Salman: "syncs with a tutor app
// on my phone ... Phone should probably have a diff url like wander why."
//
// The laptop tutor (school_home.py) does all the planning and puts ONE doc
// up: users/<uid>/school/state (the week, every mini goal, today's live
// lesson, the report card). This page only reads that, and sends small
// edits back: {kind: "school", do: "big" | "mini" | "remake" | "ratio" |
// "hw_add" | "hw_at" | "hw_stage" | "hw_remove" | "start" | "pause" |
// "warm_done" | "kit" | "desk_photo" | "task" | "task_tick" | "work_on"}.
// No AI key here.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
         collection, doc, onSnapshot, addDoc, setDoc }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "../firebase-config.js";
import { leftNow, clockText, phaseWords, resultBadge, goalLine, staleWords, dayTotals,
         subjectsWithoutBig, parseRatio, afterStep, afterMark, readyWords, photoSize, versionNews, slotName } from "./school-logic.js";

// Every change to this page gets the next number, here AND in version.json.
const PIN = "108";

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
const openRoads = new Set();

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
    setDoc(doc(cloud.db, cloud.base + "meta/inbox"), { changed: stamp(now), open: stamp(now) }, { merge: true });
    return true;
  } catch (e) {
    return false;
  }
}

// ---------------------------------------------------------------- drawing
function lessonRow(row, isNow) {
  if (row.kind !== "lesson") {
    const o = el("div", "other");
    o.append(el("span", "", row.from), el("span", "", slotName(row)));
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
  if (row.id && !isNow && !row.result && laterToday(row)) {   // 2026-12-29
    var go = el("button", "ghost small do-now", "Do this now");
    go.addEventListener("click", (e) => {
      e.stopPropagation();
      if (sendEdit({ do: "work_on", id: row.id })) toast("Sent. It starts on your laptop.");
    });
  }
  const tags = el("div", "tags");
  if (row.of) tags.append(el("span", "tag", "Mini goal " + row.n + " of " + row.of));
  if (row.src === "me") tags.append(el("span", "tag", "Yours"));
  if (row.src === "ai") tags.append(el("span", "tag", "Planned by your tutor"));
  if (row.src === "claude") tags.append(el("span", "tag", "From your plan"));
  const badge = resultBadge(row);
  if (badge.text) tags.append(el("span", "tag " + badge.cls, badge.text));
  box.append(tags);
  if (typeof go !== "undefined") box.append(go);
  return box;
}

function drawNow() {
  const live = state.live || {};
  const left = leftNow(live, state.at_ms, Date.now());
  const going = live.phase && live.phase !== "done";
  $("now-phase").textContent = going ? phaseWords(live) :
    live.phase === "done" ? "School's done for today" :
    state.school_today ? "Nothing starts until you tap Ready" : "No school today";
  $("now-subject").textContent = going ? (live.phase === "break" ? slotName(live) : live.subject) :
    live.line || (state.school_today ? "Today's plan is below" : "");
  $("now-clock").textContent = going && left !== null ? clockText(left) : "";
  $("now-goal").textContent = going && live.goal ? "Goal: " + live.goal : "";
  $("start").hidden = Boolean(going) || live.phase === "done";
  $("start").textContent = state.school_today ? "Ready" : "Start school now";
  $("pause").hidden = !going;
  $("pause").textContent = live.paused ? "Carry on" : "Pause";
  $("stale").textContent = staleWords(state.updated, Date.now());
}

// The start of a lesson (2026-12-22): warm-up, checklist, a photo of the desk.
let photoFor = "";             // the lesson whose photo has been sent
let kitDrawn = "";
function drawReady() {
  const live = state.live || {};
  const words = readyWords(live);
  $("ready").hidden = !words;
  if (!words) return;
  const ready = live.stage === "ready";
  $("ready-title").textContent = words.title;
  $("ready-say").textContent = words.say;
  $("warm-row").hidden = ready;
  $("kit").hidden = !ready;
  $("photo-pick").hidden = !ready || live.photo || photoFor === live.id;
  $("photo-say").hidden = !ready;
  if (live.photo) $("photo-say").textContent = "Your laptop has the photo.";
  else if (photoFor !== live.id && $("photo-say").dataset.id !== live.id) $("photo-say").textContent = "";
  const now = JSON.stringify([live.id, live.kit]);
  if (now === kitDrawn) return;
  kitDrawn = now;
  $("kit").replaceChildren(...(live.kit || []).map((x, k) => {
    const line = el("label", "check kit");
    const box = el("input");
    box.type = "checkbox";
    box.checked = Boolean(x.ok);
    box.addEventListener("change", () => {
      x.ok = box.checked;
      sendEdit({ do: "kit", id: live.id, k, on: box.checked });
      drawReady();
    });
    line.append(box, document.createTextNode(x.t));
    return line;
  }));
}

async function shrink(file) {
  // small enough for one Firestore document (1 MB), still clear
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((yes, no) => { img.onload = yes; img.onerror = no; img.src = url; });
    for (const [most, q] of [[1280, 0.72], [1024, 0.6], [800, 0.5], [640, 0.4]]) {
      const [w, h] = photoSize(img.naturalWidth, img.naturalHeight, most);
      const c = document.createElement("canvas");
      c.width = w; c.height = h;
      c.getContext("2d").drawImage(img, 0, 0, w, h);
      const text = c.toDataURL("image/jpeg", q);
      if (text.length < 700000) return text;
    }
  } finally { URL.revokeObjectURL(url); }
  throw new Error("too big");
}

async function sendPhoto(file) {
  const id = (state.live || {}).id;
  if (!file || !id || !cloud) return;
  const say = $("photo-say");
  say.dataset.id = id;
  say.textContent = "Sending...";
  try {
    const img = await shrink(file);
    if (!await sendEdit({ do: "desk_photo", id, img })) throw new Error("not sent");
    photoFor = id;
    say.textContent = "Sent. Your laptop gets it in a few seconds.";
    setTimeout(() => {                 // it never got there: another go
      if (photoFor === id && !(state.live || {}).photo) {
        photoFor = "";
        say.textContent = "Your laptop hasn't got it yet. Send it again, or use the laptop camera.";
        drawReady();
      }
    }, 60000);
  } catch (e) {
    say.textContent = "That photo didn't work. Try again, or use the laptop camera.";
  }
  drawReady();
}

// Homework (2026-12-22): where each one is. Moving the question number makes
// the laptop deal out the rest again.
let stepTimer = null, sliding = false;
function slideRow(word, value, top, total, done) {
  const box = el("label", "slide");
  const words = (v) => word + ": " + (v >= total ? "all " + total : v ? "up to Q" + v + " of " + total : "none yet");
  const say = el("span", "muted small", words(value));
  const bar = el("input");
  bar.type = "range"; bar.min = 0; bar.max = Math.max(1, top); bar.step = 1;
  bar.value = value; bar.disabled = top < 1;
  bar.addEventListener("input", () => { sliding = true; say.textContent = words(Number(bar.value)); });
  bar.addEventListener("change", () => { sliding = false; done(Number(bar.value)); });
  box.append(say, bar);
  return box;
}

function wrongPick(hw, k) {
  const box = el("div", "wrongs");
  const picked = new Set();
  box.append(el("p", "small", "All marked! Tap the ones you got wrong."));
  const grid = el("div", "qgrid");
  for (let q = 1; q <= hw.total; q++) {
    const b = el("button", "q", String(q));
    b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => {
      if (!picked.delete(q)) picked.add(q);
      b.setAttribute("aria-pressed", String(picked.has(q)));
    });
    grid.append(b);
  }
  const ok = el("button", "small", "That's all of them");
  ok.addEventListener("click", () => {
    const wrong = [...picked].sort((a, b) => a - b);
    sendEdit({ do: "hw_wrong", id: hw.id, wrong });
    state.homework[k] = { ...hw, stage: wrong.length ? "fix" : "done", share: wrong.length ? 90 : 100,
                          line: wrong.length ? "marked, now redo Q" + wrong.join(", Q") : "all done" };
    drawHomework();
  });
  box.append(grid, ok);
  return box;
}

function homeworkCard(hw, k) {
  const card = el("div", "card hwbox" + (hw.stage === "done" ? " over" : ""));
  const head = el("div", "hwhead");
  head.append(el("b", "", hw.name), el("span", "muted small", hw.subject));
  const bar = el("div", "bar");
  const fill = el("i");
  fill.style.width = Math.max(3, hw.share || 0) + "%";
  bar.append(fill);
  card.append(head, bar);
  const row = el("div", "hwrow");
  const say = el("span", "", hw.line);
  const slides = [];
  if (hw.total && (hw.stage === "do" || hw.stage === "mark")) {
    const move = (at) => {
      const now = afterStep(state.homework[k], at);
      state.homework[k] = now;
      drawHomework();
      clearTimeout(stepTimer);        // one edit once the tapping stops
      stepTimer = setTimeout(() => sendEdit({ do: "hw_at", id: now.id, q: now.at }), 900);
    };
    const less = el("button", "round", "−"), more = el("button", "round", "+");
    less.setAttribute("aria-label", "Back a question");
    more.setAttribute("aria-label", "Next question");
    less.disabled = hw.at <= 1;
    more.disabled = hw.at > hw.total;
    less.addEventListener("click", () => move(state.homework[k].at - 1));
    more.addEventListener("click", () => move(state.homework[k].at + 1));
    row.append(less, say, more);
    // 2026-12-26: drag how far you've done, and how far you've marked
    slides.push(slideRow("Done", hw.at - 1, hw.total, hw.total, (v) => move(v + 1)));
    if (hw.mark) slides.push(slideRow("Marked", hw.marked || 0, hw.at - 1, hw.total, (v) => {
      state.homework[k] = afterMark(state.homework[k], v);
      drawHomework();
      sendEdit({ do: "hw_mark", id: hw.id, q: v });
    }));
    if (hw.mark && hw.stage === "mark" && (hw.marked || 0) >= hw.total) slides.push(wrongPick(hw, k));
  } else row.append(say);
  card.append(row, ...slides);
  if (hw.stage !== "done") {
    const done = el("button", "ghost small", hw.total && hw.stage !== "do" ? "Marked and finished" : "It's all finished");
    done.addEventListener("click", () => {
      sendEdit({ do: "hw_stage", id: hw.id, stage: "done" });
      state.homework[k] = { ...hw, stage: "done", line: "all done", share: 100 };
      drawHomework();
      toast(hw.name + " is done. Nice.");
    });
    card.append(done);
  } else {
    const gone = el("button", "ghost small", "Take it off the list");
    gone.addEventListener("click", () => {
      sendEdit({ do: "hw_remove", id: hw.id });
      state.homework.splice(k, 1);
      drawHomework();
    });
    card.append(gone);
  }
  return card;
}

function drawHomework() {
  if (sliding) return;                // don't pull it from under a finger
  const list = state.homework || [];
  $("hw").hidden = !list.length;
  $("hw-new").hidden = !state.homework || !$("hw-form").hidden;
  $("hw-list").replaceChildren(...list.map(homeworkCard));
}

// ---------------------------------------------------------------- tasks (2026-12-29)
function laterToday(row) {
  const day = (state.days || []).find((d) => d.date === state.today);
  if (!day || !day.slots.includes(row)) return false;
  const live = state.live || {};
  if (!live.phase || live.phase === "done") return Boolean(state.school_today);
  const at = day.slots.findIndex((x) => x.id && x.id === live.id);
  return at < 0 || day.slots.indexOf(row) > at;
}

function dayWord(iso) {
  const d = new Date(iso + "T12:00:00"), t = new Date(state.today + "T12:00:00");
  const n = Math.round((d - t) / 86400000);
  if (n <= 0) return "Today";
  if (n === 1) return "Tomorrow";
  return d.toLocaleDateString(undefined, { weekday: "long", day: n >= 7 ? "numeric" : undefined, month: n >= 7 ? "short" : undefined });
}

let daysFor = "";
function drawTasks() {
  const pick = $("task-day");
  if (state.today && daysFor !== state.today) {
    daysFor = state.today;
    pick.replaceChildren();
    const t = new Date(state.today + "T12:00:00");
    for (let n = 0; n < 14; n++) {
      const d = new Date(t.getTime() + n * 86400000);
      const iso = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      const o = el("option", "", dayWord(iso));
      o.value = iso;
      pick.append(o);
    }
  }
  const list = $("task-list");
  list.replaceChildren();
  const rows = (state.tasks || []).slice().sort((a, b) => (a.day + a.at).localeCompare(b.day + b.at));
  if (!rows.length) { list.append(el("p", "muted small", "Nothing on the list.")); return; }
  rows.forEach((t) => {
    const lab = el("label", "check");
    const box = el("input");
    box.type = "checkbox";
    box.checked = Boolean(t.done);
    box.addEventListener("change", () => sendEdit({ do: "task_tick", text: t.text, on: box.checked }));
    const when = t.day && t.day > state.today ? dayWord(t.day) + (t.at ? " at " + t.at : "") : (t.at ? "at " + t.at : "");
    lab.append(box, el("span", "", t.text + (when ? " (" + when + ")" : "")));
    list.append(lab);
  });
}

function drawToday() {
  drawNow();
  drawReady();
  drawHomework();
  drawTasks();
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
    if (s.ratio !== undefined) {
      const lab = el("label", "ratio", "Ratio ");
      const ratio = el("input");
      ratio.value = s.ratio;
      ratio.maxLength = 12;
      ratio.setAttribute("aria-label", "Ratio for " + s.name);
      ratio.addEventListener("change", () => {
        if (parseRatio(ratio.value) === null) {
          toast("Try a number like 3, 1.8 or 1/6.");
          ratio.value = s.ratio;
          return;
        }
        s.ratio = ratio.value.trim();
        sendEdit({ do: "ratio", subject: s.name, text: s.ratio });
        toast(s.name + " is " + s.ratio + " now. Days that haven't started get planned again.");
      });
      lab.append(ratio);
      if (s.per_day) lab.append(el("span", "muted small", "plus at least " + s.per_day + " a day"));
      card.append(lab);
    }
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
    if ((s.path || []).length) {
      const got = s.path.filter((p) => p.result === "done").length;
      const road = el("details", "road");
      road.open = openRoads.has(s.name);
      road.addEventListener("toggle", () => openRoads[road.open ? "add" : "delete"](s.name));
      road.append(el("summary", "", "How you get there: " + got + " of " + s.path.length + " steps done"));
      s.path.forEach((p) => {
        const step = el("div", "step" + (p.result === "done" ? " done" : ""));
        step.append(el("span", "muted small", p.result === "done" ? "✓ " + p.day : p.day), el("span", "", p.text));
        road.append(step);
      });
      card.append(road);
    }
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

// ---------------------------------------------------------------- the version
const SHELL = ["./", "index.html", "school.css", "school.js", "school-logic.js", "manifest.webmanifest"];
async function checkVersion() {
  $("version").textContent = PIN;
  let live = null;
  try {
    const got = await fetch("version.json?" + Date.now(), { cache: "no-store" });
    if (got.ok) live = (await got.json()).pin;
  } catch (e) { /* no signal: say nothing */ }
  const news = versionNews(PIN, live, localStorage.getItem("school.pin"));
  if (news === "old" && sessionStorage.getItem("school.got") !== String(live)) {
    // an older saved copy: fetch the new one and open it, once
    sessionStorage.setItem("school.got", String(live));
    await Promise.all(SHELL.map((u) => fetch(u, { cache: "reload" }).catch(() => {})));
    if ($("edit").hidden && $("hw-form").hidden) location.reload();
  } else if (news === "say") {
    localStorage.setItem("school.pin", PIN);
    $("latest-say").textContent = "Cool, you're on the latest version!";
    $("latest-pin").textContent = "PIN " + PIN;
    $("latest").hidden = false;
  }
}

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
  $("task-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const text = $("task-text").value.trim();
    if (!text) return;
    if (sendEdit({ do: "task", text, day: $("task-day").value || state.today, at_time: $("task-time").value || "" })) {
      toast("Added. It's on your laptop's list next time it looks.");
      $("task-text").value = "";
      $("task-time").value = "";
    }
  });
  $("pause").addEventListener("click", () => {
    const on = !(state.live || {}).paused;
    sendEdit({ do: "pause", on });
    toast(on ? "Pausing. Your mom gets told." : "Carrying on.");
  });
  $("desk-photo").addEventListener("change", (e) => {
    sendPhoto(e.target.files[0]);
    e.target.value = "";
  });
  $("warm-done").addEventListener("click", () => {
    sendEdit({ do: "warm_done", id: (state.live || {}).id });
    toast("Right, checklist next.");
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
  const hwForm = (show) => { $("hw-form").hidden = !show; $("hw-new").hidden = show; };
  $("hw-new").addEventListener("click", () => {
    $("hw-subject").replaceChildren(...(state.subjects || []).map((s) => el("option", "", s.name)));
    hwForm(true);
    $("hw-name").focus();
  });
  $("hw-cancel").addEventListener("click", () => hwForm(false));
  $("hw-form").addEventListener("submit", (e) => {
    e.preventDefault();
    sendEdit({ do: "hw_add", subject: $("hw-subject").value, name: $("hw-name").value.trim(),
               q: $("hw-at").value || "1", total: $("hw-total").value || "0", mark: $("hw-mark").checked });
    $("hw-form").reset();
    hwForm(false);
    toast("Added. It goes at the front of that subject's next lessons.");
  });
  $("edit").addEventListener("click", (e) => { if (e.target === $("edit")) closeEdit(); });
  setInterval(drawNow, 1000);
  $("latest-ok").addEventListener("click", () => { $("latest").hidden = true; });
  checkVersion();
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
      if (state.live && state.live.real) state.live.phase = state.live.real;   // "away" is for mPower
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
