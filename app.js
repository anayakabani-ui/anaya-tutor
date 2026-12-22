// Tutor web app: the screen and the cloud. The thinking is in logic.js.
//
// It reads what the desktop tutor writes (her list, tests, YouTube log,
// her REVISION files) and writes three things of its own: her answers to
// the YouTube question, the Gemini chats she pastes in, and a note asking
// the laptop to sync. Every write also touches meta/inbox, which is the
// one document the laptop looks at to know there's something new.
import { firebaseConfig } from "./firebase-config.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
         collection, doc, onSnapshot, addDoc, setDoc, deleteDoc, getDocs, getDoc, query, orderBy, where }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { noteLines, todayLines, todayLook, alarmsOf, alarmWhen, alarmOptions, alarmLabel, TODAY_GIFT, giftWithLinks, giftName, counterOf, settleTicks, FILE_TYPES, isoDay, isoNow, daysUntil, clock12, dayText, minutesText,
         sizeText, inDays, rankSubjects, youtubeToday, reflectionDue, reflectionTally,
         parseGeminiChat, guessSubject, chatProblem, fileState, SHELVES,
         groupPapers, minutesForMarks, clockText, timerLeft, examEdit, examWords,
         schoolWork, workAsTasks, comingEvents, googleStatus,
         lessonSubjects, lessonDays, lessonDayWords,
         ringWords, RING_KEYS, RING_NAMES, curiousIn, wonderEntries, wonderMatch,
         parseUsage, rangeBounds, rangeWords, usageTotals, appParts, secondsWords,
         usefulTotals, historyDays, dayHours, hourLine, viewLines, hiddenOptional,
         savedCopies, goBackWords,
         doneTodayLines,
         calendarCan, calendarProblem, calendarWords, calendarOffers, calendarWriteWords, calendarWhen,
         withSciences, weekKey, focusCheck, focusNow,
         reviewDue, reviewWords, reviewProblem,
         videosToday, askVideos, askTasks, askApps, reflectionVideos, videoName,
         joinChunks, syncStatus,
         TAB_GROUPS, TOP_TABS, tabName, tabOnTop, startTab, tabStep, lessonReal, autoPoints, overnightWords,
         rewardUse, rewardPiles,
         allDays, dayKey, dayLines, dayHead, allDaysCount, settleDays,
         CAL_VIEWS, CAL_FEW, addMove, BANK, BANK_PICK, pickCount, settlePicks, withPicks, totalCount, typedWords, numberedLines, PICK_LEASTS, bankTabs, pickLine, withMoves, calendarDays,
         HOUR_PX, ZOOMS, setHourPx, timeSnap, pickName, CAL_LAYOUTS, clockWords, minutesOf, hhmm, timeParts, timeSpan, taskLength, lineLabel, boxHits, shiftTimes, dropTime, mergedTimes, timeColumn, firstScroll, scrollFloor, CAL_LOCK_HOUR, settleSwaps, swapSig, calendarStep, calendarTitle, calendarCells,
         moveProblem, settleMoves, notesIncoming, noteVersion,
         splitLine, parseChat, chatWaiting, APP_VERSION, nowScroll, eventAfterDrag,
         planCheck, repeatWords, subjectColour, setListColours, LIST_SWATCHES, bankListNames, bankSaveText, eventColour, EVENT_COLOURS,
         pageData, pageHabits, pageSlots, pageGaps, longerBy, pageSteps, carryList, PAGE_MOST_HABITS, PAGE_HABIT_IDEAS, PAGE_MOST_STARS, pageDoneBySlot,
         smartItems, smartPlan, smartDefaults, smartLeftovers, smartReadWords, smartLevelOf, smartSubjectKey, SMART_LEVELS,
         NOW_BLOCKS, nowBlocks, nowPick, nowRollover, nowBlockOf,
         treatRules, treatsForDay, treatsEarned, treatProgress, treatWords,
         DOING_MINUTES, DOING_AGAIN_MIN, doingOf, doingLeft, doingUntil,
         PAGE_PRAYERS, PAGE_MEALS, dayExtras, parseClock12, schoolSummary,   // 2026-10-21
         NOW_PRIOS, nowColumns, nowPickPrio, nowPrioOf,
         guessSubjectLoose, linkParts, pageGroups,
         BANK_DOCKS, bankWhere, bankWidth, stepsOf, stepsWords, stepsLeft, flowTasks, insertGap, insertMarks,   // 2026-10-21f
         roundDown5, flowExtend, flowAfterDone, flowSwitch, flowBreak, manyTimes,
         spinPick, spinTurn, SPIN_COLOURS, SPIN_MOST,
         carryOf, treatsCarry, carryWords, spinGroups, SPIN_OTHER, pickableLines,
         spinPrioGroups, SPIN_PRIO_COLOURS, sortOf, prevPrioDay, importPrio, sortPrio, quickStars, quickPick,
         draftParse, draftLeaves, draftDone, draftPickText, draftsOf, draftAsk, draftIncoming, DRAFT_MOST, DRAFT_TEXT_MAX,
         draftSelectKeys, draftMarksClean, draftMarksSame, draftPieces, draftSplitFix, draftColour,
         companionOf, taskBarLeft, taskBarLook, taskBarWords, projectPct, lettersUnread,   // 2026-11-20c
         draftNumberFix, draftNumberUndo, draftPills, draftUnpill } from "./logic.js";   // 2026-12-04: pills   // 2026-11-26   // 2026-11-13c   // 2026-11-13: drafts   // 2026-10-23   // 2026-10-20h, 20j   // 2026-10-20d, 20e   // 2026-10-19o: smart plan

const $ = (id) => document.getElementById(id);
// 2026-10-18b: a line's subject, by its words, from the bank's subject lists.
const subjectOfLine = new Map();
const show = (id, on) => { $(id).hidden = !on; };

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}

// ---------------------------------------------------------------- drawing
function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;   // never innerHTML
  return node;
}

function row(text, side, cls) {
  const item = el("li", "row " + (cls || ""));
  item.append(el("span", "grow", text));
  if (side) item.append(el("span", "side", side));
  return item;
}

function button(text, cls, onClick) {
  const node = el("button", cls, text);
  node.type = "button";
  node.addEventListener("click", onClick);
  return node;
}

const state = { tasks: [], exams: [], timetable: [], visits: [], day: null, meta: null,
                barOpen: false, barSent: null,              // 2026-11-20c: the task bar
                mailOpen: null, mailRead: new Set(), companionSig: "",   // 2026-11-20c: letters

                reflections: [], chats: [], materials: [],
                asked: null,          // the Sync now she pressed: {stamp, atMs}
                chatView: null,       // "new", or the id of the chat that's open
                fileView: null,       // {file, url} for the paper that's open
                fileNote: "",
                timer: null,          // {title, endsMs, pausedLeft}
                paperOpen: new Set(), // which subjects and notes are unfolded
                paperShut: new Set(), // which shelves she's folded away
                events: [], work: [], google: null,
                made: [], writes: [],  // what the tutor wrote on her calendar
                lessons: [],           // her lesson review, every row
                ringView: "all",       // the ring's switch: all or useful
                ringRange: { kind: "today", n: 3, unit: "hours" },
                usage: [],             // time per app, a document a day
                history: [],           // every tick, untick, add and removal
                snapshots: [],         // whole saved copies of her list
                goBack: null,          // the copy she's pressed "Go back to this" on
                savedSent: "",         // what was last sent from Saved copies
                view: { hideOptional: false, doneLast: false },
                focus: null, focusEditing: false, focusSent: null,
                bank: null,            // {minutes, rewards, extra} off the laptop
                rewards: [],           // what she's swapped minutes for
                swapAsk: null,         // the reward she's about to confirm
                pointsSent: null,      // minutes on their way to being points
                autoSent: null,        // the overnight switch she just pressed: {on, atMs}
                usedSent: {},          // swaps she just marked: id -> {used, atMs}
                tab: "today",          // the page that's showing
                videoUse: {},          // this ask's videos: school or fun
                bankTab: "",           // 2026-10-16m: the bank list that's open
                bankLeast: {},         // 2026-10-16m: list -> least minutes on its card
                swapSent: [],          // sent, not yet seen back: {cost, atMs}
                asks: [], reviewAsk: null,
                live: null,           // her note as text, with its version
                pendingTasks: new Set(), pendingToday: new Map(),
                madeAt: new Map(),
                // 2026-10-10q: every day's list, the calendar, her notes.
                alldays: null,         // live/alldays off the laptop
                pendingDays: new Map(), // ticks on other days: "day|words" -> done
                moves: [],             // drags the laptop hasn't shown yet
                calView: "week", calAnchor: null, calPick: null, calSaid: "", calSwap: null,
                calLayout: "times", timesWaiting: [], eventsWaiting: [], eventsGone: new Set(),
                calEventPick: null, calEventForm: false, calScrollKey: "", calScrollTop: 0, calHoursLocked: true, swaps: [], lockWaiting: new Map(), calMore: false,
                dragging: false, calStale: false, calDrag: null,
                notes: null,           // live/notes off the laptop
                // 2026-10-17: the bank's folds, the repeat form, the chat.
                bankShut: new Set(), bankGroupsOpen: new Set(), listForm: null, colourFor: "", colourWaiting: {}, listsWaiting: {}, savesOpen: false, calRepeat: null, flexFlip: {}, calInfo: null, calDayMenu: null, calDelete: null, delWaiting: new Map(), picksWaiting: [], calMulti: [], calMultiRepeat: false, calHidePast: false,
                chat: [], chatSeen: false, chatWaiting: [],
                // 2026-10-17b: events changed here, waiting for the laptop
                // (id -> {day, title, start, end, atMs}); the one being
                // renamed; tasks typed onto a day or into the bank.
                eventsEdited: new Map(), calRename: "", calAdding: "", addsWaiting: [],
                goalsWaiting: new Map(), quickWaiting: [],
                // 2026-10-21f: where the bank sits, how wide, its scroll; a
                // task being put between two; the task she's on (flow).
                bankDock: recall("tutor-bank-dock", "right"), bankW: Number(recall("tutor-bank-width", 340)) || 340, bankScroll: 0,
                calInsert: null, flow: recall("tutor-flow", null), flowBreakYt: false,
                // 2026-10-21g: the "+" on the lines can hide; today hidden for 30 minutes; tasks just landed.
                insertPlus: recall("tutor-insert-plus", true) !== false, hideTodayUntil: Number(recall("tutor-hide-today-until", 0)) || 0, calLanding: null,
                pages: {} };            // 2026-10-19i: the Day page, pages/<day>   // 2026-10-18: list -> {count, by, atMs}
let cloud = null;                     // {db, base} once she's signed in

// An edit for the laptop to make. It lands in `edits`, the laptop takes it
// on its next pass (about 20 seconds) and her real list changes there.
async function sendEdit(edit) {
  if (!cloud) return false;
  try {
    // 2026-10-19c: to the millisecond, so a task added and moved at once
    // reaches the laptop in that order.
    const now = new Date();
    await addDoc(collection(cloud.db, cloud.base + "edits"),
                 { at: isoNow(now) + "." + String(now.getMilliseconds()).padStart(3, "0"), ...edit });
    await touchInbox();
    return true;
  } catch (error) {
    $("sync-status").textContent = "Couldn't send that. Are you online?";
    return false;
  }
}

// One note, like the real app: a box in the margin, her order, her gaps.
// onTick, when given, makes the boxes real buttons.
// 2026-10-18e: "yeasssss please" to a faster pickup. While this page is
// open in front of her, a stamp goes in meta/inbox every 30 seconds; the
// laptop looks every few seconds for as long as the stamps keep coming.
const SITE_BEAT_MS = 30000;
const HISTORY_SITE_DAYS = 35;       // 2026-10-23: ticks read from the cloud, this many days back
let siteBeatAt = 0;
async function siteBeat() {
  if (!cloud || document.visibilityState !== "visible") return;
  if (Date.now() - siteBeatAt < SITE_BEAT_MS - 1000) return;
  siteBeatAt = Date.now();
  try {
    await setDoc(doc(cloud.db, cloud.base + "meta/inbox"), { open: isoNow(new Date()) }, { merge: true });
  } catch (error) { siteBeatAt = 0; }
}
setInterval(siteBeat, SITE_BEAT_MS);
document.addEventListener("visibilitychange", () => { siteBeatAt = 0; siteBeat(); });

function noteCard(lines, emptyText, onTick, extra) {
  const card = el("div", "note");
  if (!lines.some((l) => l.kind === "line")) {
    card.append(el("p", "empty", emptyText));
    return card;
  }
  lines.forEach((line) => {
    if (line.kind === "gap") { card.append(el("div", "note-gap")); return; }
    if (line.kind === "head") {
      const head = el("div", "note-head", line.text);
      const hue = line.subject ? subjectColour(line.subject) : "";      // 2026-11-07
      if (hue) head.style.color = hue;
      card.append(head);
      return;
    }
    const item = el("div", "note-line" + (line.done ? " done" : "") +
      (line.sub ? " sub" : "") + (line.group ? " group" : "") +
      (line.optional ? " optional" : "") + (line.bold ? " bold" : "") +
      (line.fun ? " fun" : "") + (line.gift ? " gift" : "") + (line.locked ? " locked" : ""));
    // 2026-11-07: Today's look. Its subject's colour, a counter's progress, a 🎁 locked.
    const hue = line.subject ? subjectColour(line.subject) : "";
    if (hue) { item.style.setProperty("--line-hue", hue); item.classList.add("hued"); }
    if (line.locked && onTick) {
      const lock = button("\u{1F512}", "box lock", () => onTick(line));
      lock.setAttribute("aria-label", "Locked: " + line.text + ". Finish " + (line.waits || []).join(", ") + " first.");
      lock.title = "Finish " + (line.waits || []).slice(0, 3).join(", ") + " first";
      item.append(lock);
    } else if (onTick) {
      const box = button("", "box" + (line.done ? " ticked" : ""), () => onTick(line));
      box.setAttribute("aria-label", (line.done ? "Untick " : "Tick ") + line.text);
      box.setAttribute("aria-pressed", String(Boolean(line.done)));
      item.append(box);
    } else {
      item.append(el("span", "box" + (line.done ? " ticked" : "")));
    }
    if (line.counter) {
      const words = el("span", "grow");
      words.append(document.createTextNode((line.gift ? line.shown : line.counter.base) + " "));
      const bar = el("span", "count-bar");
      const fill = el("span", "count-fill");
      fill.style.width = Math.round(100 * line.counter.done / Math.max(1, line.counter.total)) + "%";
      bar.append(fill);
      words.append(bar, el("span", "count-num", line.counter.done + "/" + line.counter.total));
      item.append(words);
    } else {
      item.append(el("span", "grow", (line.sub ? "> " : "") + (line.gift ? line.shown : line.text)));
    }
    if (line.due) item.append(el("span", "side" + (line.soon ? " soon" : ""), line.due));
    if (extra) extra(line, item);
    card.append(item);
  });
  return card;
}

function settle() {
  settleTicks(state.pendingTasks, state.tasks, state.pendingToday,
              state.day && state.day.lines, state.madeAt, Date.now());
}

// ---- The ring: how her time went this week, by her own answers to the
// 20 minute question. Total in the middle, and a switch to useful or
// wasted. Drawn as rounded arcs with gaps, the way a circle timer is.
const SVG = "http://www.w3.org/2000/svg";
function svgEl(tag, attrs) {
  const node = document.createElementNS(SVG, tag);
  Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
  return node;
}

// Small things she sets here stay set on this device.
function recall(key, fallback) {
  try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : fallback; }
  catch (error) { return fallback; }
}
function keep(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (error) { /* private window */ }
}
state.view = { ...state.view, ...recall("tutor-view", {}) };
state.ringRange = { ...state.ringRange, ...recall("tutor-range", {}) };
if (recall("tutor-ring", "all") === "useful") state.ringView = "useful";

const APP_COLOURS = ["var(--accent)", "var(--ring-warm)", "var(--group)", "#8E7CC3", "#E6B450", "var(--muted)"];

function redrawRing() { keep("tutor-range", state.ringRange); keep("tutor-ring", state.ringView); drawToday(); drawYoutube(); }

function chipRow(cls, label, choices, current, onPick) {
  const pick = el("div", cls);
  pick.setAttribute("role", "group");
  pick.setAttribute("aria-label", label);
  choices.forEach(([value, words]) => {
    const chip = button(words, "ring-chip", () => onPick(value));
    chip.title = label + ": " + words;
    chip.setAttribute("aria-pressed", String(current === value));
    pick.append(chip);
  });
  return pick;
}

function ringCard() {
  const now = new Date();
  const bounds = rangeBounds(state.ringRange, now);
  const useful = state.ringView === "useful";
  const card = el("section", "ring-card");
  card.setAttribute("aria-label", "Your time, " + rangeWords(state.ringRange));
  const head = el("div", "ring-head");
  const titles = el("div");
  titles.append(el("p", "ring-kicker", "Your time"),
    el("p", "ring-title", useful ? "Spent usefully" : "Apps and websites"));
  head.append(titles, chipRow("ring-switch", "What to show", [["all", "All"], ["useful", "Useful"]],
    state.ringView, (view) => { state.ringView = view; redrawRing(); }));
  const ranges = el("div", "ring-ranges");
  ranges.append(chipRow("ring-switch", "Over how long", [["today", "Today"], ["week", "Week"], ["custom", "Custom"]],
    state.ringRange.kind, (kind) => { state.ringRange = { ...state.ringRange, kind }; redrawRing(); }));
  if (state.ringRange.kind === "custom") {
    const n = el("input", "ring-n"); n.type = "number"; n.min = "1"; n.max = "720";
    n.value = String(state.ringRange.n || 3);
    n.setAttribute("aria-label", "How many");
    const unit = el("select", "ring-unit");
    [["hours", "hours"], ["days", "days"]].forEach(([value, words]) => {
      const o = el("option", "", words); o.value = value; unit.append(o);
    });
    unit.value = state.ringRange.unit === "days" ? "days" : "hours";
    unit.setAttribute("aria-label", "Hours or days");
    const set = () => { state.ringRange = { kind: "custom", n: Math.max(1, Number(n.value) || 1), unit: unit.value }; redrawRing(); };
    n.addEventListener("change", set);
    unit.addEventListener("change", set);
    ranges.append(el("span", "ring-last", "last"), n, unit);
  }
  const body = el("div", "ring-body");
  const R = 52, C = 2 * Math.PI * R;
  const svg = svgEl("svg", { viewBox: "0 0 140 140", class: "ring", role: "img" });
  svg.append(svgEl("circle", { cx: 70, cy: 70, r: R, class: "ring-track" }));
  // 2026-10-04h: "each colour if u hover on it itll show an aesthetic info
  // abt what it was and time spent". A small card that follows the pointer:
  // the colour, the name, the time, and its share. A tap does the same.
  const tip = el("div", "ring-tip");
  tip.hidden = true;
  const lines = new Map();            // arc -> its legend line
  const showTip = (node, info, event) => {
    tip.replaceChildren();
    const dot = el("span", "ring-dot");
    dot.style.background = info.colour;
    const top = el("div", "ring-tip-top");
    top.append(dot, el("span", "ring-tip-name", info.name));
    tip.append(top, el("div", "ring-tip-time", info.time),
      el("div", "ring-tip-share", info.share));
    tip.hidden = false;
    const box = ringBox.getBoundingClientRect();
    const x = event && event.clientX ? event.clientX - box.left : box.width / 2;
    const y = event && event.clientY ? event.clientY - box.top : box.height / 2;
    tip.style.left = Math.max(0, Math.min(box.width - 10, x + 12)) + "px";
    tip.style.top = Math.max(0, y - 14) + "px";
    svg.querySelectorAll(".ring-arc").forEach((other) => other.classList.toggle("dim", other !== node));
    node.classList.add("lift");
    lines.forEach((item, key) => item.classList.toggle("lit", key === node));
  };
  const hideTip = () => {
    tip.hidden = true;
    svg.querySelectorAll(".ring-arc").forEach((other) => other.classList.remove("dim", "lift"));
    lines.forEach((item) => item.classList.remove("lit"));
  };
  const arc = (part, colour, cls, info) => {
    const cap = part.length < 1 ? Math.min(14, part.length * C * 0.5) : 0;
    const node = svgEl("circle", { cx: 70, cy: 70, r: R, class: "ring-arc " + (cls || ""),
      "stroke-dasharray": Math.max(0.5, part.length * C - cap) + " " + C,
      "stroke-dashoffset": -(part.start * C + cap / 2),
      "stroke-linecap": part.length < 1 ? "round" : "butt", transform: "rotate(-90 70 70)" });
    if (colour) node.style.stroke = colour;
    svg.append(node);
    if (info) {
      node.classList.add("hot");
      node.setAttribute("tabindex", "0");
      node.setAttribute("aria-label", info.name + ", " + info.time + ", " + info.share);
      node.addEventListener("pointerenter", (event) => showTip(node, info, event));
      node.addEventListener("pointermove", (event) => showTip(node, info, event));
      node.addEventListener("pointerleave", hideTip);
      node.addEventListener("focus", () => showTip(node, info, null));
      node.addEventListener("blur", hideTip);
      node.addEventListener("click", (event) => { event.stopPropagation(); showTip(node, info, event); });
    }
    return node;
  };
  const legend = el("ul", "ring-legend");
  const line = (dot, words, side, colour) => {
    const item = el("li", "ring-line");
    const mark = el("span", "ring-dot " + (dot || ""));
    if (colour) mark.style.background = colour;
    item.append(mark, el("span", "grow", words), el("span", "side", side));
    legend.append(item);
    return item;
  };
  const shareWords = (part, whole) => whole
    ? Math.max(1, Math.round((part / whole) * 100)) + "% of " + rangeWords(state.ringRange) : "";
  let big = "0m", small = rangeWords(state.ringRange), empty = "";
  if (!useful) {
    const totals = usageTotals(parseUsage(state.usage), bounds);
    const parts = appParts(totals);
    parts.forEach((part) => {
      const colour = part.rest ? "var(--muted)" : APP_COLOURS[part.index % 5];
      const info = { colour, name: part.label, time: secondsWords(part.seconds),
                     share: shareWords(part.seconds, totals.total) };
      const node = arc(part, colour, "", info);
      const item = line("", part.label, secondsWords(part.seconds), colour);
      lines.set(node, item);
      item.addEventListener("pointerenter", () => showTip(node, info, null));
      item.addEventListener("pointerleave", hideTip);
    });
    big = secondsWords(totals.total);
    svg.setAttribute("aria-label", parts.map((x) => x.label + " " + secondsWords(x.seconds)).join(", ") || "Nothing yet");
    if (!totals.total) empty = "Nothing counted for " + rangeWords(state.ringRange) + " yet. The laptop counts what's in front while the tutor is open, and sends it here.";
  } else {
    const time = usefulTotals(state.reflections, state.history, bounds);
    // 2026-11-20f: Wanderwhy Scroll time is "curious": its own arc and line,
    // never counted as useful or wasted.
    const curious = curiousIn((state.scrollState || {}).curious, bounds);
    const asked = time.total + curious;
    if (asked) {
      const share = time.worth / asked;
      if (time.worth) arc({ start: 0, length: share === 1 ? 1 : Math.max(0.02, share - 0.018) }, null, "worth",
        { colour: "var(--accent)", name: RING_NAMES.worth, time: ringWords(time.worth),
          share: shareWords(time.worth, asked) });
      const cshare = curious / asked;
      if (curious) arc({ start: share, length: cshare === 1 ? 1 : Math.max(0.02, cshare - 0.018) }, "var(--group)", "curious",
        { colour: "var(--group)", name: RING_NAMES.curious + " (Scroll)", time: ringWords(curious),
          share: shareWords(curious, asked) });
    }
    line("worth", RING_NAMES.worth, ringWords(time.worth));
    line("okay", RING_NAMES.okay, ringWords(time.okay));
    line("not", RING_NAMES.not, ringWords(time.not));
    line("", RING_NAMES.curious + " (Scroll)", ringWords(curious), "var(--group)");
    const done = el("li", "ring-line ring-done");
    done.append(el("span", "grow", "Tasks ticked off"), el("span", "side", String(time.tasks)));
    legend.append(done);
    big = ringWords(time.worth);
    small = asked ? "useful of " + ringWords(asked) : rangeWords(state.ringRange);
    svg.setAttribute("aria-label", "Useful " + ringWords(time.worth) + " of " + ringWords(asked));
    if (!time.answers && !curious) empty = "No answers for " + rangeWords(state.ringRange) + " yet. It fills in as you answer the 20 minute question.";
  }
  const ringBox = el("div", "ring-box");
  const mid = el("div", "ring-middle");
  mid.append(el("span", "ring-big", big), el("span", "ring-small", small));
  ringBox.append(svg, mid, tip);
  ringBox.addEventListener("pointerleave", hideTip);
  body.append(ringBox, legend);
  card.append(head, ranges, body);
  if (empty) card.append(el("p", "muted", empty));
  return card;
}

// The day, an hour at a time: what was in front, and what got done in it.
// The hour with the most ticked off is marked, so a good hour is seen.
function dayCard() {
  const now = new Date();
  const day = isoDay(now);
  const data = dayHours(parseUsage(state.usage), state.history, day);
  const card = el("section", "ring-card day-card");
  card.append(el("p", "ring-kicker", "Today"), el("p", "ring-title", "Hour by hour"));
  if (!data.rows.length) {
    card.append(el("p", "muted", "Nothing for today yet."));
    return card;
  }
  const list = el("ul", "day-hours");
  data.rows.forEach((hour) => {
    const item = el("li", "day-hour" + (hour.hour === data.best ? " best" : "") +
      (hour.youtube >= 1200 && !hour.tasks.length ? " drift" : ""));
    item.append(el("span", "day-when", hour.words));
    const said = el("span", "grow", hourLine(hour) || "At the laptop " + secondsWords(hour.seconds));
    item.append(said);
    if (hour.hour === data.best) item.append(el("span", "day-tag", "Best hour"));
    if (hour.tasks.length) item.title = hour.tasks.join("\n");
    list.append(item);
  });
  card.append(list);
  return card;
}

// "Hide optional" and "Done at the bottom", on the website's own lists.
function viewChips(lines, redraw) {
  const rowEl = el("div", "view-chips");
  const hidden = state.view.hideOptional ? hiddenOptional(lines) : 0;
  [["hideOptional", hidden ? "Hide optional (" + hidden + " hidden)" : "Hide optional"],
   ["doneLast", "Done at the bottom"]].forEach(([key, words]) => {
    const chip = button(words, "view-chip", () => {
      state.view = { ...state.view, [key]: !state.view[key] };
      keep("tutor-view", state.view);
      redraw();
    });
    chip.setAttribute("aria-pressed", String(Boolean(state.view[key])));
    rowEl.append(chip);
  });
  return rowEl;
}

// Every tick, untick, add and removal, so nothing she's done is lost.
function historyFold(which, title) {
  const days = historyDays(state.history, which, "");
  const count = days.reduce((n, d) => n + d.rows.length, 0);
  return fold("history:" + which, title, count, (inside) => {
    if (!days.length) {
      inside.append(el("p", "empty", "Nothing yet. From now on, everything you tick, untick, add or take off is written down here with its time."));
      return;
    }
    const now = new Date();
    days.slice(0, 30).forEach((day) => {
      inside.append(el("h3", "", lessonDayWords(day.day, now)));
      const list = el("ul", "history");
      day.rows.forEach((h) => {
        const item = el("li", "history-line " + h.what);
        item.append(el("span", "history-when", clock12(h.at)), el("span", "history-what", h.words),
          el("span", "grow", h.text));
        list.append(item);
      });
      inside.append(list);
    });
  }, false);
}

// 2026-10-10i: whole saved copies of her list, her temporary lists and
// Today. "Save everything now" asks the laptop for one. "Go back to this"
// takes two presses, and says what it will do in between.
function savedFold() {
  const copies = savedCopies(state.snapshots, new Date());
  return fold("saved-copies", "Saved copies", copies.length, (inside) => {
    const top = el("div", "choices");
    top.append(button("Save everything now", "soft", async () => {
      state.savedSent = (await sendEdit({ kind: "snapshot" }))
        ? "Asked the laptop to save a copy. It shows here in a few seconds while the tutor is open."
        : "Couldn't send that. Are you online?";
      drawTasks();
    }));
    inside.append(top);
    if (state.savedSent) inside.append(el("p", "muted", state.savedSent));
    if (!copies.length) {
      inside.append(el("p", "empty", "No saved copies yet. Press Save everything now, or in the tutor: Notes, More, Save all tasks to history."));
      return;
    }
    copies.forEach((copy) => {
      inside.append(fold("saved:" + copy.id, copy.when + " \u00b7 " + copy.label, null, (card) => {
        card.append(el("p", "muted", copy.counts + (copy.lists.length ? ": " + copy.lists.join(", ") : "")));
        const asking = state.goBack === copy.id;
        if (asking) card.append(el("p", "saved-warn", goBackWords(copy)));
        const row = el("div", "choices");
        row.append(button(asking ? "Yes, go back" : "Go back to this", asking ? "" : "soft", async () => {
          if (!asking) { state.goBack = copy.id; drawTasks(); return; }
          state.goBack = null;
          state.savedSent = (await sendEdit({ kind: "restore", snapshot: Number(copy.id) }))
            ? "Sent. Your list changes on the laptop in a few seconds while the tutor is open."
            : "Couldn't send that. Are you online?";
          drawTasks();
        }));
        if (asking) row.append(button("No, leave it", "soft", () => { state.goBack = null; drawTasks(); }));
        card.append(row);
        card.append(el("h3", "", "The list"));
        card.append(el("pre", "saved-text", copy.text || "(nothing on it)"));
        if (copy.today) {
          card.append(el("h3", "", "Today"));
          card.append(el("pre", "saved-text", copy.today));
        }
      }, false));
    });
  }, false);
}

function drawToday() {
  const box = $("tab-today");
  box.replaceChildren();
  if (!hiding("ring")) box.append(ringCard());       // 2026-11-07: hideable
  if (!hiding("hours")) box.append(dayCard());
  // 2026-10-19i: today's North Star, off the Day page.
  const starList = pageData(state.pages[isoDay(new Date())]).stars;   // 2026-10-19n: all of them
  const star = starList.map((s) => lineLabel(s.text)).join(", ");
  if (hiding("star")) { /* hidden */ } else if (star) {
    const go = button("", "today-star", () => {
      page.day = isoDay(new Date());
      const tab = document.querySelector('button[data-tab="page"]');
      if (tab) tab.click();
    });
    go.append(el("span", "page-star-icon small", "\u2605"), el("span", "grow", (starList.length > 1 ? "North Stars: " : "North Star: ") + star));
    box.append(go);
  } else {
    const go = button("", "today-star none", () => {
      page.day = isoDay(new Date());
      const tab = document.querySelector('button[data-tab="page"]');
      if (tab) tab.click();
    });
    go.append(el("span", "page-star-icon small", "\u2606"), el("span", "grow", "Plan your day: pick a North Star"));
    box.append(go);
  }
  settle();
  // 2026-11-07: her list's look (colours, counters, locked 🎁) and her hides.
  let all = todayLook(renamedLines(state.day && state.day.lines), state.pendingToday);
  if (hiding("fun")) all = all.filter((l) => l.kind !== "line" || (!l.fun && !l.gift));
  if (!hiding("chips")) box.append(viewChips(all, drawToday));
  if (state.todaySaid) box.append(el("p", "today-said", state.todaySaid));
  box.append(noteCard(viewLines(all, state.view),
    "Nothing on Today yet. Paste your list below, or type it in the desktop tutor.", (line) => {
      if (line.locked) {
        state.todaySaid = "Locked for now. Finish " + (line.waits || []).slice(0, 2).join(" and ") +
          ((line.waits || []).length > 2 ? " (and " + (line.waits.length - 2) + " more)" : "") + " first.";
        drawToday();
        return;
      }
      state.todaySaid = "";
      const target = !line.done;
      if (target && !replaying) setTimeout(() => celebrateTick(line.text), 0);
      state.pendingToday.set(line.text, target);
      state.madeAt.set("d:" + line.text, Date.now());
      drawToday();
      sendEdit({ kind: "today", text: line.text, done: target });
    }, giftExtra));
  if (all.some((l) => l.kind === "line")) {
    const row = el("div", "choices today-gift-row");
    row.append(button(TODAY_GIFT + " Make rewards", "soft", () => rewardsPanel()));
    box.append(row);
  }
  if (!hiding("tab:drafts")) {                        // 2026-11-13: "pull the bits I'm doing today" from her drafts
    const from = el("div", "choices today-gift-row");
    from.append(button("Pick from my drafts", "soft", () => selectTab("drafts")));
    box.append(from);
  }
  if (!hiding("alarms")) box.append(alarmsFold());   // 2026-11-10e
  if (!hiding("paste")) box.append(todayPasteFold());
  if (!hiding("history")) box.append(historyFold("today", "Today history"));
}

// ---- 2026-11-10e: "oh yeah thatd be nice- sync to my lapotp yeh?" Alarms
// set here go to the laptop, which rings them full screen in dark green.
// One just set shows straight away (waiting) till the laptop's list has it.
state.pendingAlarms = [];
state.cancelledAlarms = new Set();
state.alarmDraft = { when: "", text: "", options: "" };
function alarmsShown() {
  const now = new Date();
  const real = alarmsOf(state.alldays).filter((a) => !state.cancelledAlarms.has(a.id));
  const stamp = (d) => isoDay(d) + " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
  state.pendingAlarms = state.pendingAlarms.filter((p) =>
    p.at >= stamp(new Date(now.getTime() - 60000)) && !real.some((a) => a.at === p.at && a.text.toLowerCase() === p.text.toLowerCase()));
  return real.concat(state.pendingAlarms.map((p) => ({ ...p, waiting: true })))
    .sort((x, y) => x.at.localeCompare(y.at));
}
function fillAlarmList(list) {
  list.replaceChildren();
  const shown = alarmsShown();
  if (!shown.length) { list.append(el("p", "muted", "No alarms set.")); return; }
  shown.forEach((a) => {
    const row = el("div", "alarm-row");
    row.append(el("span", "alarm-time", alarmLabel(a.at)),
      el("span", "grow", a.text + (a.waiting ? " (waiting for the laptop)" : "")),
      el("span", "alarm-buttons muted", a.options.join(" \u00b7 ")));
    if (!a.waiting) {
      row.append(button("Cancel", "soft", async () => {
        state.cancelledAlarms.add(a.id);
        fillAlarmList(list);
        const ok = await sendEdit({ kind: "alarm_cancel", id: a.id });
        if (!ok) { state.cancelledAlarms.delete(a.id); state.todaySaid = "Couldn't send that. Are you online?"; drawToday(); }
      }));
    }
    list.append(row);
  });
}
function refreshAlarmList() {
  const list = document.querySelector("#tab-today .alarm-list");
  if (list) fillAlarmList(list);
}
function alarmsFold() {
  const count = alarmsShown().length;
  return fold("alarms", "Alarms", count || null, (inside) => {
    const list = el("div", "alarm-list");
    fillAlarmList(list);
    inside.append(list);
    const form = el("div", "alarm-form");
    const field = (key, holder, label) => {
      const input = el("input", "alarm-" + key);
      input.type = "text";
      input.placeholder = holder;
      input.setAttribute("aria-label", label);
      input.value = state.alarmDraft[key] || "";
      input.addEventListener("input", () => { state.alarmDraft[key] = input.value; });
      return input;
    };
    const when = field("when", "7:30pm or in 20 min", "Alarm time");
    const words = field("text", "What for? (pack my bag)", "What the alarm says");
    const options = field("options", "Buttons (blank: Done, Snooze 5 min)", "Alarm buttons");
    const said = el("p", "muted alarm-said", "");
    const set = async () => {
      const at = alarmWhen(when.value);
      if (!at) { said.textContent = "What time? Like 7:30pm, or in 20 min."; return; }
      const alarm = { at, text: words.value.trim().replace(/^./, (c) => c.toUpperCase()).slice(0, 200) || "Your alarm.", options: alarmOptions(options.value) };
      const ok = await sendEdit({ kind: "alarm_add", at: alarm.at, text: alarm.text, options: alarm.options });
      if (!ok) { said.textContent = "Couldn't send that. Are you online?"; return; }
      state.pendingAlarms.push({ ...alarm, id: "" });
      state.alarmDraft = { when: "", text: "", options: "" };
      when.value = ""; words.value = ""; options.value = "";
      said.textContent = "Set for " + alarmLabel(alarm.at) + ". It rings on the laptop.";
      fillAlarmList(list);
    };
    [when, words, options].forEach((i) => i.addEventListener("keydown", (e) => { if (e.key === "Enter") set(); }));
    const row = el("div", "choices");
    row.append(button("Set alarm", "", set));
    form.append(when, words, options, row, said);
    inside.append(form);
  }, false);
}

// ---- 2026-11-07b: "id like a more button-like expierence for linking all
// the rewards that would be done in the website. the tutor would simply
// reflect it". The words change here (a 🎁, "(after A, B)") and go to the
// laptop as one rename; shown at once, till the laptop's copy says the same.
state.pendingRename = new Map();
function renamedLines(lines) {
  const now = Date.now();
  const have = new Set((lines || []).map((l) => String(l.text || "").trim()));
  for (const [from, p] of state.pendingRename) {
    if (have.has(p.to) || !have.has(from) || now - p.at > 120000) state.pendingRename.delete(from);
  }
  return (lines || []).map((l) => {
    const t = String(l.text || "").trim();
    const p = state.pendingRename.get(t);
    return p ? { ...l, text: p.to } : l;
  });
}
async function renameToday(from, to) {
  if (!from || !to || from === to) return;
  state.pendingRename.set(from, { to, at: Date.now() });
  drawToday();
  const ok = await sendEdit({ kind: "today_rename", from, to });
  if (!ok) { state.pendingRename.delete(from); state.todaySaid = "Couldn't send that. Are you online?"; drawToday(); }
}
function giftExtra(line, item) {
  if (!line.gift) return;
  if (line.links && line.links.length) item.append(el("span", "gift-links", "after " + line.links.join(" \u00b7 ")));
  item.append(button(line.links && line.links.length ? "Change" : "Link", "gift-link", () => linkPanel(line)));
}
function panelShell(title, words) {
  const old = document.querySelector(".hide-panel");
  if (old) old.remove();
  const panel = el("div", "hide-panel");
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", title);
  const card = el("div", "hide-card");
  card.append(el("p", "hide-title", title));
  if (words) card.append(el("p", "muted", words));
  panel.append(card);
  panel.addEventListener("click", (e) => { if (e.target === panel) panel.remove(); });
  document.body.append(panel);
  return { panel, card };
}
// What unlocks this reward: tap the lists and tasks that earn it.
function linkPanel(line) {
  const all = todayLook(renamedLines(state.day && state.day.lines), state.pendingToday);
  const count = counterOf(line.text);
  const { panel, card } = panelShell("What unlocks " + giftName(line.text).replace(TODAY_GIFT, "").trim() + "?",
    count ? "Each one you pick earns one go (" + count.total + " in all). Nothing picked: one go per whole list finished."
      : "Pick what has to be done first. Nothing picked: everything above it in its block.");
  let picked = (line.links || []).slice();
  const chips = el("div", "link-chips");
  const draw = () => {
    chips.replaceChildren();
    const add = (words, kind) => {
      const key = words.toLowerCase().replace(/[\s!.]+$/, "");
      const on = picked.some((p) => key.includes(p));
      const chip = button((kind === "list" ? "\u2630 " : "") + words, "link-chip" + (on ? " on" : "") + (kind === "list" ? " list" : ""), () => {
        picked = on ? picked.filter((p) => !key.includes(p)) : picked.concat([key]);
        draw();
      });
      chip.setAttribute("aria-pressed", String(on));
      chips.append(chip);
    };
    all.forEach((l) => {
      if (l.kind === "head") add(l.text, "list");
      else if (l.kind === "line" && !l.gift) add(l.counter ? l.counter.base : l.text, "line");
    });
  };
  draw();
  card.append(chips);
  const row = el("div", "choices");
  row.append(button("Save", "", () => { panel.remove(); renameToday(line.text, giftWithLinks(line.text, picked)); }),
             button("Clear links", "soft", () => { picked = []; draw(); }),
             button("Cancel", "soft", () => panel.remove()));
  card.append(row);
}
// Tap a line to make it a reward (or stop it being one).
function rewardsPanel() {
  const { panel, card } = panelShell(TODAY_GIFT + " Make rewards", "Tap a line to make it a reward, tap again to undo. Then use Link on it to say what unlocks it.");
  const chips = el("div", "link-chips");
  const all = todayLook(renamedLines(state.day && state.day.lines), state.pendingToday);
  all.filter((l) => l.kind === "line" && !l.done).forEach((l) => {
    const chip = button(l.gift ? l.shown : l.text, "link-chip" + (l.gift ? " on" : ""), () => {
      let to;
      if (l.gift) {
        const c = counterOf(l.text);
        to = giftName(l.text).replace(TODAY_GIFT, "").trim() + (c ? " (" + c.done + "/" + c.total + ")" : "");
      } else {
        to = TODAY_GIFT + " " + l.text;
      }
      renameToday(l.text, to);
      panel.remove();
      rewardsPanel();
    });
    chip.setAttribute("aria-pressed", String(Boolean(l.gift)));
    chips.append(chip);
  });
  card.append(chips);
  const row = el("div", "choices");
  row.append(button("Done", "", () => panel.remove()));
  card.append(row);
}

// 2026-11-07: her whole list for today, pasted in the way she writes it
// ("> task", "'--> step", "> 1", "> 2" ...). The laptop lays it out.
function todayPasteFold() {
  return fold("today-paste", "Paste today's list", null, (inside) => {
    inside.append(el("p", "muted", "> a task.   '--> a step under the one above.   > 1, > 2, > 3 under a line ending in : makes one line that counts (0/3). " +
      "Rewards (play WarriorsGame, anything \u201cas a reward\u201d) get a " + TODAY_GIFT + " and unlock when what's above them is done. " +
      "Add \u201cafter draw gift\u201d to one to unlock it after that list instead."));
    const area = el("textarea", "today-paste");
    area.rows = 8;
    area.placeholder = "> FINISH case study\n> dt do theory\n> do smaller revision posters for chem:\n> 1\n> 2\n> play WarriorsGame";
    area.value = state.todayPasteDraft || "";
    area.addEventListener("input", () => { state.todayPasteDraft = area.value; });
    const row = el("div", "choices");
    row.append(button("Put it on Today", "", async () => {
      const text = area.value.trim();
      if (!text) return;
      const ok = await sendEdit({ kind: "today_paste", text: text.slice(0, 8000) });
      state.todaySaid = ok ? "Sent. It shows on Today in a few seconds while the tutor is open." : "Couldn't send that. Are you online?";
      if (ok) state.todayPasteDraft = "";
      drawToday();
    }));
    inside.append(area, row);
  }, false);
}

// ---- 2026-11-07: "i want to be able to hide EVERYTHING in the pwa that there
// is including fun stuff, notes, and tracking". Kept on this device.
const HIDE_PARTS = [["ring", "Tracking: useful time ring"], ["hours", "Tracking: hour by hour"], ["star", "North Star button"],
  ["chips", "Hide optional / Done at the bottom chips"], ["fun", "Fun and \u{1F381} lines"], ["paste", "Paste today's list box"],
  ["history", "Today history"], ["pagetrack", "Day page: Tracking (habits, mood, productivity)"], ["alarms", "Alarms box"]];
state.hide = recall("tutor-hide", {});
function hiding(key) { return Boolean(state.hide && state.hide[key]); }
function applyHides() {
  document.querySelectorAll("#tabs button[data-tab], #top-tabs button[data-tab]").forEach((b) => {
    b.hidden = b.dataset.tab !== "today" && hiding("tab:" + b.dataset.tab);
  });
  document.querySelectorAll("#tabs .side-head").forEach((head) => {
    let next = head.nextElementSibling, any = false;
    while (next && !next.classList.contains("side-head")) {
      if (next.dataset && next.dataset.tab && !next.hidden) any = true;
      next = next.nextElementSibling;
    }
    head.hidden = !any;
  });
  if (state.tab && state.tab !== "today" && hiding("tab:" + state.tab)) selectTab("today");
}
function hidePanel() {
  const old = document.querySelector(".hide-panel");
  if (old) { old.remove(); return; }
  const panel = el("div", "hide-panel");
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Show or hide");
  const card = el("div", "hide-card");
  card.append(el("p", "hide-title", "Show / hide"), el("p", "muted", "Ticked means hidden. Just on this device."));
  const tick = (key, words) => {
    const label = el("label", "hide-row");
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = hiding(key);
    box.addEventListener("change", () => {
      state.hide = { ...state.hide, [key]: box.checked };
      keep("tutor-hide", state.hide);
      applyHides();
      drawToday();
      if (state.tab === "page") drawPage();
    });
    label.append(box, el("span", "", words));
    return label;
  };
  card.append(el("p", "hide-group", "Pages"));
  [...TOP_TABS, ...TAB_GROUPS.flatMap((g) => g.tabs)].filter(([k]) => k !== "today")
    .forEach(([k, name]) => card.append(tick("tab:" + k, name)));
  card.append(el("p", "hide-group", "On Today"));
  HIDE_PARTS.forEach(([k, words]) => card.append(tick(k, words)));
  const row = el("div", "choices");
  row.append(button("Day page cards back where they were", "soft", () => { pageLayoutSave(PAGE_LAYOUT_START); drawPage(); }),   // 2026-11-10
             button("Show everything", "soft", () => { state.hide = {}; keep("tutor-hide", {}); applyHides(); drawToday(); panel.remove(); hidePanel(); }),
             button("Done", "", () => panel.remove()));
  card.append(row);
  panel.append(card);
  panel.addEventListener("click", (e) => { if (e.target === panel) panel.remove(); });
  document.body.append(panel);
}

// 2026-10-03r: "no, revert it for the tasks. it works but super janky and
// terrible." The Tasks tab is her list to look at and tick, and one box
// to add a task. No typing on the lines.
// 2026-10-10q: "the tasks is now just all tasks for all days instead". A
// heading a day with that day's lines under it, the same list as All days
// in the tutor. What has no day yet (her old list) is folded under it.
function tickDay(line) {
  const target = !line.done;
  if (target && !replaying) setTimeout(() => celebrateTick(line.raw), 0);   // 2026-10-20e: confetti
  if (line.day === isoDay(new Date())) {
    state.pendingToday.set(line.raw, target);
    state.madeAt.set("d:" + line.raw, Date.now());
    sendEdit({ kind: "today", text: line.raw, done: target });
  }
  const key = dayKey(line.day, line.raw);
  state.pendingDays.set(key, target);
  state.madeAt.set("a:" + key, Date.now());
  drawTasks(); drawToday();
  if (line.day !== isoDay(new Date())) {
    sendEdit({ kind: "day_tick", day: line.day, text: line.raw, done: target });
  }
}

// ---- 2026-10-20e: "i also want confetti", "i want it to be a huge
// celebration". A burst of confetti on every tick; a treat earned gets the
// big one: three bursts and a card in the middle of the screen.
// 2026-10-20f: "why purple and yellow? i dont like that colour scheme". Her site's own colours.
const CONFETTI_COLOURS = ["#1F6F99", "#4C8DF6", "#14B8A6", "#2FA59B", "#7CC76A", "#E86AA6", "#EE6E66", "#F2A93B"];
let confettiCanvas = null;
let confettiBits = [];
let confettiRunning = false;
function confetti(count, fromX, fromY, spread) {
  try {
    if (!confettiCanvas) {
      confettiCanvas = document.createElement("canvas");
      confettiCanvas.className = "confetti";
      confettiCanvas.setAttribute("aria-hidden", "true");
      document.body.append(confettiCanvas);
    }
    const w = window.innerWidth, h = window.innerHeight;
    const dpr = window.devicePixelRatio || 1;
    confettiCanvas.width = w * dpr; confettiCanvas.height = h * dpr;
    const x0 = fromX === undefined ? w / 2 : fromX;
    const y0 = fromY === undefined ? h / 3 : fromY;
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI / 2 + (Math.random() - 0.5) * (spread || 2.2);
      const speed = 6 + Math.random() * 10;
      confettiBits.push({ x: x0, y: y0, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        w: 6 + Math.random() * 6, h: 8 + Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
        c: CONFETTI_COLOURS[Math.floor(Math.random() * CONFETTI_COLOURS.length)], life: 0 });
    }
    if (!confettiRunning) { confettiRunning = true; requestAnimationFrame(confettiFrame); }
  } catch (error) { /* no canvas: no confetti */ }
}
function confettiFrame() {
  const ctx = confettiCanvas.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  confettiBits.forEach((b) => {
    b.vy += 0.32; b.vx *= 0.99; b.x += b.vx; b.y += b.vy; b.r += b.vr; b.life += 1;
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r);
    ctx.fillStyle = b.c; ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h * Math.abs(Math.cos(b.life / 6)));
    ctx.restore();
  });
  confettiBits = confettiBits.filter((b) => b.y < window.innerHeight + 40 && b.life < 400);
  if (confettiBits.length) requestAnimationFrame(confettiFrame);
  else { confettiRunning = false; ctx.clearRect(0, 0, window.innerWidth, window.innerHeight); }
}
function bigCelebration(title, words) {
  const w = window.innerWidth;
  confetti(220, w * 0.2, window.innerHeight * 0.55, 1.6);
  setTimeout(() => confetti(220, w * 0.8, window.innerHeight * 0.55, 1.6), 250);
  setTimeout(() => confetti(260, w / 2, window.innerHeight * 0.45, 2.6), 550);
  const old = document.querySelector(".treat-pop");
  if (old) old.remove();
  const pop = el("div", "treat-pop");
  pop.setAttribute("role", "alertdialog");
  const inner = el("div", "treat-pop-card");
  inner.append(el("p", "treat-pop-small", "You earned it"), el("p", "treat-pop-big", title), el("p", "treat-pop-words", words));
  const ok = button("Yesss", "treat-pop-ok", () => pop.remove());
  inner.append(ok);
  pop.append(inner);
  pop.addEventListener("click", (e) => { if (e.target === pop) pop.remove(); });
  document.body.append(pop);
  setTimeout(() => ok.focus(), 50);
}
// Today's ticked lines (what she's just ticked counts at once).
function doneTodayTexts() {
  const today = isoDay(new Date());
  return pageLines(today).filter((l) => l.kind === "line" && l.done).map((l) => l.raw);
}
function treatsData() {
  const t = (state.pages && state.pages.treats) || {};
  return { rules: treatRules(t.rules), got: t.got && typeof t.got === "object" ? t.got : {} };
}
function saveTreats(patch) {
  const now = { ...((state.pages && state.pages.treats) || {}), ...patch };
  state.pages.treats = now;
  if (cloud) setDoc(doc(cloud.db, cloud.base + "pages/treats"), { ...patch, at: isoNow(new Date()) }, { merge: true }).catch(() => {});
}
// 2026-10-21c: "if i finish ANYTHING there shoud be the confetti and
// yayayay". Every finish anywhere on the site: a burst from where she
// pressed and a word that floats up.
const CHEERS = ["Yay!", "Yayayay!", "Done!", "Nice one!", "Woo!", "Yesss!", "Look at you go!", "Get in!", "Smashed it!"];
// 2026-10-30e: "i click it once, it gives it twice" (her screenshot: two
// "Nice one!" and two bursts). One cheer at a time: a second within
// CHEER_GAP_MS is the same finish, whatever sent it.
const CHEER_GAP_MS = 900;
let cheerAt = 0;
function cheer() {
  if (Date.now() - cheerAt < CHEER_GAP_MS) return false;
  cheerAt = Date.now();
  document.querySelectorAll(".cheer").forEach((w) => w.remove());
  const x = pointerAt.x >= 0 ? pointerAt.x : window.innerWidth / 2;
  const y = pointerAt.y >= 0 ? pointerAt.y : window.innerHeight / 2;
  confetti(90, x, y, 2.4);
  const word = el("div", "cheer", CHEERS[Math.floor(Math.random() * CHEERS.length)]);
  word.style.left = Math.max(10, Math.min(window.innerWidth - 160, x - 40)) + "px";
  word.style.top = Math.max(10, y - 30) + "px";
  word.setAttribute("aria-hidden", "true");
  document.body.append(word);
  setTimeout(() => word.remove(), 1400);
  return true;
}
let celebrated = { raw: "", at: 0 };
function celebrateTick(raw) {
  // A small burst for every tick, from where she pressed if we know it.
  // 2026-10-30e: the same tick twice in a row is one tick.
  if (celebrated.raw === raw && Date.now() - celebrated.at < 3000) return;
  celebrated = { raw, at: Date.now() };
  cheer();
  const today = isoDay(new Date());
  const t = treatsData();
  const got = Array.isArray(t.got[today]) ? t.got[today] : [];
  const earned = treatsEarned(t.rules, doneTodayTexts(), got, today, treatCtx(today));   // 2026-10-20k: only today's rules; 2026-10-21: sets
  if (!earned.length) return;
  saveTreats({ got: { ...t.got, [today]: got.concat(earned.map((r) => r.id)) } });
  const r = earned[0];
  setTimeout(() => bigCelebration(r.reward + "!", treatEarnedWords(r)), 300);
}
// 2026-10-21: what each kind of treat says when it's earned.
function treatEarnedWords(r) {
  if (r.kind === "count") return r.n + " " + (r.n === 1 ? "task" : "tasks") + " done today. Go get your " + r.reward + ".";
  if (r.kind === "set") return (r.tasks.length ? "The whole set is done." : "All your " + r.subject + " is done.") + " Go get your " + r.reward + ".";
  return "“" + lineLabel(r.task) + "” is done. Go get your " + r.reward + ".";
}
// 2026-10-21: a set made of a subject needs each line's subject.
function treatCtx(day) {
  return { lines: pageLines(day).filter((l) => l.kind === "line" && !String(l.raw).startsWith(">"))
    .map((l) => ({ raw: l.raw, done: Boolean(l.done), subject: subjectFor({ text: l.raw }) })) };
}
// 2026-10-21: a tick that came from the laptop (its "did you finish X?" card,
// or a tick there) earns a treat too. Only when something new got ticked, so
// opening the site or adding a rule doesn't set it off.
let treatDoneSeen = null;
function treatsFromLaptop() {
  const today = isoDay(new Date());
  const done = doneTodayTexts();
  const before = treatDoneSeen;
  treatDoneSeen = { day: today, done: new Set(done) };
  if (!before || before.day !== today || !done.some((x) => !before.done.has(x))) return;
  const t = treatsData();
  const got = Array.isArray(t.got[today]) ? t.got[today] : [];
  const earned = treatsEarned(t.rules, done, got, today, treatCtx(today));
  if (!earned.length) return;
  saveTreats({ got: { ...t.got, [today]: got.concat(earned.map((r) => r.id)) } });
  setTimeout(() => bigCelebration(earned[0].reward + "!", treatEarnedWords(earned[0])), 300);
}

// The treats card on the Day page: her rules, how far she's got, add one.
function pageTreatsCard(day) {
  const today = isoDay(new Date());
  const t = treatsData();
  const done = day === today ? doneTodayTexts() : [];
  const got = Array.isArray(t.got[today]) ? t.got[today] : [];
  const ctx = treatCtx(day);
  const card = el("div", "page-card page-treats");
  card.append(el("span", "page-label", "Treats"));
  if (!t.rules.length) card.append(el("p", "muted", "Give yourself something to work for. Like: after 3 tasks, a Zbar."));
  // 2026-10-20k: the page's own day. Planning tomorrow shows tomorrow's
  // treats and tomorrow's tasks to pick from (it was always today's).
  const shown = treatsForDay(t.rules, day);
  // 2026-10-23: a mini list's bit reads "my list: part a", not "> part a".
  const named = new Map(pickableLines(pageLines(day)).map((l) => [l.raw, l.label]));
  const treatLabel = (raw) => named.get(raw) || lineLabel(String(raw).replace(/^>\s*/, ""));
  if (t.rules.length && !shown.length) card.append(el("p", "muted", "No treats set for this day yet."));
  shown.forEach((r) => {
    const row = el("div", "treat-row" + (got.includes(r.id) ? " got" : ""));
    row.append(el("span", "treat-words", treatWords(r, treatLabel) + ": " + r.reward),   // 2026-10-21: four kinds
               el("span", "treat-progress", got.includes(r.id) ? "Earned today" : day === today ? treatProgress(r, done, ctx) : ""));
    // 2026-10-21: a "while doing" treat starts its timer from here or the Now card.
    if (r.kind === "timer" && day === today && !got.includes(r.id) && !done.map((x) => x.toLowerCase()).includes(r.task.toLowerCase()))
      row.append(button("Start timer", "quiet treat-start", () => startDoing(day, r.task, r.minutes)));
    row.append(button("Remove", "quiet smart-skip", () => saveTreats({ rules: t.rules.filter((x) => x.id !== r.id) }) || drawPage()));
    card.append(row);
  });
  const add = el("div", "treat-add");
  const kind = page.treatKind || "count";
  // 2026-10-21: "after I finish this set" and "while doing X".
  add.append(smartChips("Treat for", [["count", "A number of tasks"], ["task", "One task"], ["set", "A set"], ["timer", "While doing X"]], kind, (v) => { page.treatKind = v; drawPage(); }));
  const row = el("div", "page-inline");
  // 2026-10-23: "its not quite like how you can select which task youre on-
  // it should be, since it only currently shows half the tasks". Every open
  // line (a mini list's "> bits" were left out), as chips in the subject's
  // colour like Switch on the On it bar, not a drop down.
  const open = pickableLines(pageLines(day));   // 2026-10-20k: was pageLines(today)
  const taskSelect = () => {
    if (!page.treatPick || page.treatPick.day !== day || !open.some((l) => l.raw === page.treatPick.raw))
      page.treatPick = { day, raw: open.length ? (open.find((l) => !l.line.sub) || open[0]).raw : "" };
    const pick = { value: page.treatPick.raw };
    const chips = el("div", "treat-pick");
    chips.setAttribute("role", "radiogroup");
    chips.setAttribute("aria-label", "Which task");
    open.forEach((l) => {
      const on = l.raw === page.treatPick.raw;
      const c = button(l.label, "now-chip treat-pick-chip" + (on ? " on" : ""), () => {
        page.treatPick = { day, raw: l.raw }; pick.value = l.raw;
        chips.querySelectorAll(".treat-pick-chip").forEach((x) => { x.classList.toggle("on", x === c); x.setAttribute("aria-checked", String(x === c)); });
      });
      c.setAttribute("role", "radio");
      c.setAttribute("aria-checked", String(on));
      applySubject(c, l.line);
      chips.append(c);
    });
    if (!open.length) chips.append(el("p", "muted", "Nothing open on this day to pick."));
    add.append(chips);
    return pick;
  };
  let what = null;
  let mins = null;
  let setBox = null;
  if (kind === "count") {
    what = document.createElement("input");
    what.type = "number"; what.min = "1"; what.max = "50"; what.value = "3";
    what.setAttribute("aria-label", "How many tasks");
    what.className = "treat-n";
    row.append(el("span", "muted", "After"), what, el("span", "muted", "tasks, I get"));
  } else if (kind === "set") {
    const how = page.treatSetHow || "tasks";
    add.append(smartChips("Set", [["tasks", "Tasks I pick"], ["subject", "A subject"]], how, (v) => { page.treatSetHow = v; drawPage(); }));
    if (how === "subject") {
      what = document.createElement("select");
      what.setAttribute("aria-label", "Which subject");
      what.className = "treat-subject";
      const names = [...new Set(open.map((l) => subjectFor({ text: l.raw })).filter(Boolean))];
      names.forEach((n) => { const o = document.createElement("option"); o.value = n; o.textContent = n; what.append(o); });
      if (!names.length) add.append(el("p", "muted", "No subject tasks on this day yet. Pick tasks instead."));
      row.append(el("span", "muted", "After all my"), what, el("span", "muted", "that day, I get"));
    } else {
      if (!page.treatSet || page.treatSet.day !== day) page.treatSet = { day, picked: [] };
      setBox = el("div", "treat-set");
      open.forEach((l) => {
        const on = page.treatSet.picked.includes(l.raw);
        const chip = button(l.label, "now-chip treat-set-chip" + (on ? " on" : ""), () => {   // 2026-10-23: every line, like Switch
          page.treatSet.picked = on ? page.treatSet.picked.filter((x) => x !== l.raw) : page.treatSet.picked.concat([l.raw]);
          drawPage();
        });
        chip.setAttribute("aria-pressed", String(on));
        applySubject(chip, l.line);
        setBox.append(chip);
      });
      if (!open.length) setBox.append(el("p", "muted", "Nothing open on this day to pick."));
      add.append(setBox);
      row.append(el("span", "muted", page.treatSet.picked.length ? "When those " + page.treatSet.picked.length + " are done, I get" : "Pick the tasks above, then I get"));
    }
  } else if (kind === "timer") {
    what = taskSelect();
    mins = document.createElement("select");
    mins.setAttribute("aria-label", "How long");
    mins.className = "treat-mins";
    DOING_MINUTES.forEach((m) => { const o = document.createElement("option"); o.value = String(m); o.textContent = m + " min"; if (m === 30) o.selected = true; mins.append(o); });
    row.append(el("span", "muted", "While doing the one picked above, for"), mins, el("span", "muted", ", if I finish it I get"));
  } else {
    what = taskSelect();
    row.append(el("span", "muted", "When the one picked above is done, I get"));
  }
  const reward = document.createElement("input");
  reward.placeholder = "a Zbar";
  reward.setAttribute("aria-label", "The treat");
  const save = () => {
    const r = reward.value.trim();
    if (!r) { reward.focus(); return; }
    let rule = null;
    if (kind === "count") rule = { id: "t" + Date.now(), kind, n: Number(what.value) || 3, reward: r, day };
    else if (kind === "set") {
      const picked = (page.treatSet && page.treatSet.picked) || [];
      if ((page.treatSetHow || "tasks") === "subject") { if (!what || !what.value) return; rule = { id: "t" + Date.now(), kind, subject: what.value, reward: r, day }; }
      else { if (!picked.length) { page.said = "Pick the tasks in the set first."; drawPage(); return; } rule = { id: "t" + Date.now(), kind, tasks: picked.slice(), reward: r, day }; }
      page.treatSet = null;
    } else if (kind === "timer") rule = { id: "t" + Date.now(), kind, task: what.value, minutes: Number(mins.value) || 30, reward: r, day };
    else rule = { id: "t" + Date.now(), kind, task: what.value, reward: r, day };   // 2026-10-20k: for this page's day
    if ((kind === "task" || kind === "timer") && !rule.task) return;
    saveTreats({ rules: t.rules.concat([rule]) });
    page.said = "Deal. " + treatWords(treatRules([rule])[0], treatLabel) + (kind === "count" ? " " + (day === today ? "today" : "that day") : "") + ", " + r + "." +
      (kind === "timer" ? (day === today ? " Press Start timer when you begin." : " Start its timer on the day.") : "");
    drawPage();
  };
  reward.addEventListener("keydown", (e) => { if (e.key === "Enter") save(); });
  row.append(reward, button("Add", "", save));
  add.append(row);
  card.append(add);
  return card;
}

// ---- 2026-10-21: "while doing X". A timer from the Now card (or a "while
// doing" treat). The laptop holds it, shows its own timer, and when it ends
// asks "did you finish X?". Treat only on yes; not yet asks again in 15. Kept
// here too ("tutor-doing") so the card counts down even before the laptop
// answers.
function doingNow() {
  const fromLaptop = doingOf(state.alldays);
  const mine = recall("tutor-doing", null);
  const ok = (d) => d && d.text && d.until;
  let held = null;
  try { held = JSON.parse((state.alldays && state.alldays.data) || "null"); } catch (error) { held = null; }
  const laptopKnows = Boolean(held && Object.prototype.hasOwnProperty.call(held, "doing"));
  const fresh = ok(mine) && mine.sentMs > Date.now() - 90 * 1000;
  if (fresh) return mine;
  if (fromLaptop) return fromLaptop;
  if (laptopKnows) return null;          // the laptop says nothing's running (she answered there)
  return ok(mine) ? mine : null;
}
function startDoing(day, text, minutes, again) {
  const now = new Date();
  const until = doingUntil(now, minutes);
  keep("tutor-doing", { text, day, until, minutes, sentMs: Date.now() });
  sendEdit({ kind: "doing", text, day, minutes, again: Boolean(again) }).catch(() => {});
  nowSteer(text);
  page.nowRaw = text;
  page.said = again ? "Okay, " + minutes + " more minutes on “" + lineLabel(text) + "”. I'll ask again."
    : "Timer's going: " + minutes + " minutes on “" + lineLabel(text) + "”. When it ends the tutor asks if you finished it. Stay on it.";
  drawPage();
}
function stopDoing(text, finished) {
  keep("tutor-doing", null);
  sendEdit({ kind: "doing", text, stop: true, done: Boolean(finished) }).catch(() => {});
}
let doingClock = null;
function doingTicker() {
  if (doingClock) return;
  doingClock = setInterval(() => {
    const span = document.querySelector(".doing-left");
    const d = doingNow();
    if (!span || !d) return;
    const left = doingLeft(d, new Date());
    if (left <= 0 && !span.dataset.over) { drawPage(); return; }
    if (left > 0) span.textContent = left + " min left";
  }, 15000);
}
function doingRow(day, pick) {
  const d = doingNow();
  const live = d && d.day === day && pageLines(day).some((l) => l.kind === "line" && !l.done && l.raw === d.text) ? d : null;
  const box = el("div", "doing-row");
  if (!live) {
    if (!pick) return null;
    box.append(el("span", "muted", "Do it with a timer:"));
    const ruled = treatsForDay(treatsData().rules, day).find((r) => r.kind === "timer" && r.task === pick.raw);
    DOING_MINUTES.forEach((m) => box.append(button(m + " min", "quiet doing-go" + (ruled && ruled.minutes === m ? " on" : ""), () => startDoing(day, pick.raw, m))));
    // 2026-10-22: "that i can also add a custom amt in". 5 to 180 minutes (the laptop's own limits).
    const own = document.createElement("input");
    own.type = "number"; own.min = "5"; own.max = "180"; own.step = "5";
    own.className = "doing-own";
    own.placeholder = "Other";
    own.setAttribute("aria-label", "Your own number of minutes");
    const goOwn = () => {
      const m = Math.round(Number(own.value));
      if (!m || m < 5 || m > 180) { page.said = "Pick between 5 and 180 minutes."; drawPage(); return; }
      startDoing(day, pick.raw, m);
    };
    own.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); goOwn(); } });
    box.append(own, el("span", "muted", "min"), button("Go", "quiet doing-own-go", goOwn));
    if (ruled) box.append(el("span", "muted", "(" + ruled.minutes + " min gets you " + ruled.reward + ")"));
    return box;
  }
  const left = doingLeft(live, new Date());
  if (left > 0) {
    box.classList.add("on");
    box.append(el("span", "doing-what", "On “" + lineLabel(live.text) + "”"), el("span", "doing-left", left + " min left"),
      button("Stop timer", "quiet doing-stop", () => { stopDoing(live.text, false); page.said = "Timer stopped."; drawPage(); }));
    doingTicker();
    return box;
  }
  box.classList.add("doing-ask");
  const over = el("span", "doing-left", "Time's up");
  over.dataset.over = "1";
  box.append(el("span", "doing-what", "Did you finish “" + lineLabel(live.text) + "”?"), over,
    button("Yes, done", "doing-yes", () => {
      stopDoing(live.text, true);
      markDone(day, live.text, true, true);
      page.nowRaw = null;
      page.said = "Ticked off “" + lineLabel(live.text) + "”. Well done.";
      drawPage();
    }),
    button("Not yet", "quiet doing-no", () => startDoing(day, live.text, DOING_AGAIN_MIN, true)));
  return box;
}

// ---- 2026-10-21: prayers and meals, with the time she did them.
function pageBasicsCard(day) {
  const extras = dayExtras(state.alldays);
  const prayers = extras.prayers[day] || null;
  const data = state.pages[day] || {};
  const mine = data.basics && typeof data.basics === "object" ? data.basics : {};
  const folded = Boolean(recall("tutor-basics-folded", false));
  const card = el("div", "page-card page-basics" + (folded ? " folded" : ""));
  const head = el("div", "now-head");
  head.append(el("span", "page-label", prayers ? "Prayers and meals" : "Meals"),
    button(folded ? "Show" : "Hide", "plan-check-fold", () => { keep("tutor-basics-folded", !folded); drawPage(); }));
  card.append(head);
  const names = (prayers ? PAGE_PRAYERS : []).concat(PAGE_MEALS);
  const timeOf = (n) => (n in mine ? mine[n] : extras.logged[day + "|" + n] || "");
  const doneCount = names.filter((n) => timeOf(n)).length;
  if (folded) { card.append(el("p", "muted", doneCount + " of " + names.length + " logged")); return card; }
  const log = (n, at) => {
    if (at && !timeOf(n)) cheer();           // 2026-10-21c: a prayer or meal done is a finish too
    savePage(day, { basics: { ...mine, [n]: at } });
    sendEdit({ kind: "basic_log", day, name: n, time: at }).catch(() => {});
    page.basicEdit = null;
    page.said = at ? n + " logged at " + clockWords(at) + "." : n + " taken off.";
    drawPage();
  };
  names.forEach((n) => {
    const at = timeOf(n);
    const row = el("div", "basic-row" + (at ? " done" : ""));
    const isPrayer = PAGE_PRAYERS.includes(n);
    row.append(el("span", "basic-name", n));
    if (isPrayer && prayers[n]) row.append(el("span", "muted basic-due", "about " + clockWords(prayers[n])));
    else row.append(el("span", "muted basic-due", ""));
    if (page.basicEdit === day + "|" + n) {
      const field = document.createElement("input");
      field.placeholder = "like 1:20pm";
      field.className = "basic-time";
      field.setAttribute("aria-label", "When you did " + n);
      field.value = at ? clockWords(at) : "";
      const go = () => {
        const c = parseClock12(field.value);
        if (!c) { page.said = "Type a time like 1:20pm."; drawPage(); return; }
        log(n, c);
      };
      field.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); if (e.key === "Escape") { page.basicEdit = null; drawPage(); } });
      row.append(field, button("Save", "quiet", go));
      setTimeout(() => field.focus(), 0);
    } else if (at) {
      row.append(el("span", "basic-at", "Done at " + clockWords(at)),
        button("Change", "quiet", () => { page.basicEdit = day + "|" + n; drawPage(); }),
        button("Undo", "quiet", () => log(n, "")));
    } else {
      row.append(button(day === isoDay(new Date()) ? "Done now" : "Done", "quiet basic-now", () => {
        const now = new Date();
        if (day === isoDay(now)) log(n, String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0"));
        else { page.basicEdit = day + "|" + n; drawPage(); }
      }), button("Earlier", "quiet", () => { page.basicEdit = day + "|" + n; drawPage(); }));
    }
    card.append(row);
  });
  return card;
}

// ---- 2026-10-21: school hours on a school day, hidden till she opens them,
// with notes per subject.
function pageSchoolCard(day) {
  const list = dayExtras(state.alldays).school[day];
  if (!list || !list.length) return null;
  const sum = schoolSummary(list);
  const openSet = page.schoolOpen || (page.schoolOpen = {});
  const isOpen = Boolean(openSet[day]);
  const card = el("div", "page-card page-school" + (isOpen ? "" : " folded"));
  const head = el("div", "now-head");
  head.append(el("span", "page-label", "School"),
    button(isOpen ? "Hide" : "Show", "plan-check-fold school-fold", () => { openSet[day] = !isOpen; drawPage(); }));
  card.append(head);
  card.append(el("p", "muted", (sum.from ? clockWords(sum.from) + " to " + clockWords(sum.to) + ", " : "") + sum.lessons + " lessons" + (sum.subjects.length ? ": " + sum.subjects.join(", ") : "")));
  if (!isOpen) return card;
  const data = state.pages[day] || {};
  const notes = data.school && typeof data.school === "object" ? data.school : {};
  const noted = new Set();
  list.forEach((l) => {
    const real = !/break|lunch|tutor group|registration|assembly/i.test(l.subject);
    const row = el("div", "school-row" + (real ? "" : " gap"));
    const c = subjectColour(l.subject);
    const dot = el("span", "now-dot");
    if (c) dot.style.background = c; else dot.classList.add("none");
    row.append(dot, el("span", "school-subject", l.subject), el("span", "muted", l.start ? clockWords(l.start) + (l.end ? " to " + clockWords(l.end) : "") : ""));
    card.append(row);
    if (!real || noted.has(l.subject)) return;
    noted.add(l.subject);
    const box = el("textarea", "school-note");
    box.placeholder = "Notes for " + l.subject + ": what you did, homework, what to go over";
    box.setAttribute("aria-label", "Notes for " + l.subject);
    box.value = String(notes[l.subject] || "");
    box.addEventListener("input", () => {
      page.notesDirty = true;
      clearTimeout(page.schoolTimer);
      page.schoolTimer = setTimeout(() => {
        page.notesDirty = false;
        const now = { ...(((state.pages[day] || {}).school) || {}), [l.subject]: box.value };
        state.pages[day] = { ...(state.pages[day] || {}), school: now };
        if (cloud) setDoc(doc(cloud.db, cloud.base + "pages/" + day), { school: now, at: isoNow(new Date()) }, { merge: true }).catch(() => {});
      }, 800);
    });
    card.append(box);
  });
  return card;
}

function noDayCard() {
  let lines = noteLines(state.tasks, new Date(), state.pendingTasks);
  if (state.view.doneLast) {
    // What she's ticked today is kept in sight, at the bottom, with its time.
    const done = doneTodayLines(state.tasks, new Date());
    if (done.length) lines = lines.concat([{ kind: "gap" }], done);
  }
  return noteCard(viewLines(lines, state.view),
    "Nothing on your list. It fills in from the desktop tutor.", (line) => {
      if (line.done) return;            // a tick is a full stop, as on the laptop
      state.pendingTasks.add(line.id);
      state.madeAt.set("t:" + line.id, Date.now());
      drawTasks();
      sendEdit({ kind: "tick", task: Number(line.id) });
    });
}

function drawTasks() {
  const box = $("tab-tasks");
  const typing = box.querySelector(".adder input");
  const held = typing ? typing.value : "";
  const focused = typing && document.activeElement === typing;
  box.replaceChildren();
  settle();
  const now = new Date();
  const found = allDays(state.alldays);
  const open = state.tasks.filter((t) => !t.done).length;
  if (found) {
    settleDays(state.pendingDays, found, state.madeAt, Date.now());
    box.append(el("h2", "", allDaysCount(found).words));
    const every = found.days.flatMap((d) => dayLines(d.lines, d.day, state.pendingDays));
    box.append(viewChips(every, drawTasks));
    let shown = 0;
    found.days.forEach((d) => {
      const lines = viewLines(dayLines(d.lines, d.day, state.pendingDays), state.view);
      const isToday = d.day === isoDay(now);
      if (!isToday && !lines.some((l) => l.kind === "line")) return;   // an empty day isn't listed
      box.append(el("h3", "day-head" + (isToday ? " today" : ""), dayHead(d.day, now)));
      box.append(noteCard(lines, "Nothing on this day yet.", tickDay));
      shown += 1;
    });
    if (!shown) box.append(el("p", "empty", "Nothing on any day yet."));
    box.append(el("p", "muted", "To move something to another day: Calendar, in the menu."));
    box.append(fold("no-day", "No day yet", open, (inside) => {
      inside.append(el("p", "muted", "Your list from the tutor's Notes tab: what hasn't got a day."));
      inside.append(noDayCard());
    }, false));
  } else {
    // An older tutor on the laptop, or it hasn't synced yet: her list as before.
    box.append(el("h2", "", open + " open"));
    box.append(el("p", "muted", "The days show here once the laptop has sent them. Open the tutor and press Sync now."));
    box.append(viewChips(noteLines(state.tasks, now, state.pendingTasks), drawTasks));
    box.append(noDayCard());
  }
  const adder = el("form", "adder");
  const field = el("input");
  field.type = "text"; field.maxLength = 300; field.autocomplete = "off";
  field.placeholder = "Add a task (no day yet)";
  field.setAttribute("aria-label", "Add a task to your list");
  field.value = held;
  const add = el("button", "", "Add");
  add.type = "submit";
  adder.append(field, add);
  adder.addEventListener("submit", async (event) => {
    event.preventDefault();
    const text = field.value.trim();
    if (!text) return;
    field.value = "";
    if (await sendEdit({ kind: "add", text })) {
      $("sync-status").textContent = "Added. It shows once the laptop has it.";
    }
  });
  box.append(adder);
  box.append(el("p", "muted", "Ticks and new tasks reach the laptop in a few seconds while the tutor is open."));
  box.append(historyFold("main", "Task history"));
  box.append(savedFold());
  if (focused) field.focus();
}

// ---- 2026-10-10q: the calendar. Step 3 of her plan: "an easy drag and
// drop system of dropping tasks into the calender". Drag a line onto
// another day, or press it and then press Move here on a day. Only its
// day changes, never its words: the laptop does the moving, the same way
// as cutting and pasting under another heading on All days.
function moveLine(pick, to) {
  if (pick && pick.from === BANK_PICK) return pickToDay(pick, to);   // 2026-10-16m
  if (pick && pick.repeat) {             // 2026-10-17: a repeat stays put
    state.calPick = null;
    state.calSaid = "A repeat comes back every day by itself. Press it to stop it.";
    drawCalendar();
    return Promise.resolve(false);
  }
  // 2026-10-19m: "what the FLIP is this". A "Do 1 from [Geography]" card
  // put in the bank landed in Other as a task. The card only points at its
  // list, which is in the bank already, so it comes off the day instead.
  if (to === BANK && /^do 1 from \[/i.test(String(pick.text || "").trim())) {
    return Promise.resolve(deleteLine(pick.from, pick.text)).then(() => {
      state.calSaid = "That card just points at its list, and the list's already in the bank, so it's off the day now.";
      drawCalendar();
      return true;
    });
  }
  const now = new Date();
  const problem = moveProblem(pick.text, pick.from, to, now);
  state.calPick = null;
  if (problem) { state.calSaid = problem; drawCalendar(); return Promise.resolve(false); }
  state.moves = addMove(state.moves, { text: pick.text, from: pick.from, to, atMs: Date.now() });
  remember("Move \u201c" + pick.text + "\u201d",                              // 2026-10-19b
    () => moveLine({ text: pick.text, from: to }, pick.from), () => moveLine({ text: pick.text, from: pick.from }, to));
  state.calSaid = (to === BANK ? "Put in the bank" : "Moved to " + dayHead(to, now)) +
    ". The laptop takes it in a few seconds while the tutor is open.";
  drawCalendar();
  // 2026-10-15c: into or out of the task bank.
  const kind = to === BANK ? "bank_put" : pick.from === BANK ? "bank_take" : "day_move";
  return sendEdit({ kind, text: pick.text, from: pick.from, to }).then((sent) => {
    if (sent) return true;
    state.moves = state.moves.filter((m) => !(m.text === pick.text && m.to === to));
    state.calSaid = "Couldn't send that. Are you online?";
    drawCalendar();
    return false;
  });
}

// ---- 2026-10-16: the times view. A line put at a rough time, events.
function sendTime(day, text, at) {
  const was = mergedTimes(allDays(state.alldays), state.timesWaiting, Date.now())[day + "|" + text] || "";
  if (was !== (at || "")) remember("Time of \u201c" + text + "\u201d",        // 2026-10-19b
    () => sendTime(day, text, was), () => sendTime(day, text, at));
  state.timesWaiting = state.timesWaiting.filter((t) => Date.now() - t.atMs < 120000 && t.key !== day + "|" + text);
  state.timesWaiting.push({ key: day + "|" + text, at, atMs: Date.now() });
  state.calPick = null;
  const span = timeParts(at);
  state.calSaid = !at ? "Its time's gone." : "\u201c" + text + "\u201d at about " + clockWords(hhmm(span ? span.start : minutesOf(at))) +
    (span && span.end !== null ? " to " + clockWords(hhmm(span.end)) : "") + ".";
  drawCalendar();
  return sendEdit({ kind: "line_time", day, text, time: at });
}

function placeAt(held, day, at) {
  if (held.from === BANK_PICK) return pickToDay(held, day, at);     // 2026-10-18f
  // 2026-10-19: a task she'd pulled longer keeps its length when moved.
  const had = mergedTimes(allDays(state.alldays), state.timesWaiting, Date.now())[held.from + "|" + held.text];
  if (at && timeParts(had) && timeParts(had).end !== null) {
    // 2026-10-22: "put tasks inbetween it just makes the task delete". A line
    // between two sends a span ("10:30-11:00"); minutesOf only reads "10:30",
    // so a task with a length went to midnight (above the 5am lock: gone).
    const p = timeParts(at);
    const s = p ? p.start : minutesOf(at);
    if (s !== null) at = timeSpan(s, s + taskLength(had));
  }
  if (held.from === day) return sendTime(day, held.text, at);
  return Promise.resolve(moveLine(held, day)).then((moved) => {
    if (moved) return sendTime(day, held.text, at);
    return false;
  });
}

function addEvent(day, title, start, end, quiet, color) {
  const words = String(title || "").trim();
  if (!words) { state.calSaid = "Give it a name first."; drawCalendar(); return; }
  if (start && end && end <= start) { state.calSaid = "It has to end after it starts."; drawCalendar(); return; }
  state.eventsWaiting.push({ id: "w" + Date.now(), day, title: words, start: start || "", end: end || "",
                             color: eventColour(color), atMs: Date.now() });
  state.calEventForm = false;
  state.calSaid = "Added \u201c" + words + "\u201d. The laptop keeps quiet while it's on.";
  drawCalendar();
  sendEdit({ kind: "event_add", day, title: words, start: start || "", end: end || "", quiet: Boolean(quiet),
             color: eventColour(color) });
}

// 2026-10-18b: a line that came from a subject list takes that subject's
// colour, wherever it shows (the calendar, the bank).
function subjectFor(line) {
  // 2026-10-18c: "tasks from subjects must have those colours". Matches the
  // line's words (ignoring its worth and "(optional)"), a "do 1 from [X]"
  // card, and a line that starts "physics:".
  // 2026-10-20d: "these tasks dont have their colorus". A smart plan's "Go over X (1 of 3)" is X's subject.
  const raw = String((line && (line.text || line.raw)) || "").replace(/^>\s*/, "").trim()
    .replace(/^Go over (.+) \(\d+ of \d+\)$/, "$1");
  // 2026-10-18e: a copy ("words (2)") has its subject's colour too.
  let words = raw;
  for (let i = 0; i < 3; i += 1) {
    words = words.replace(/\s*\[\d+\]\s*$/, "").replace(/\s*\(optional\)\s*$/i, "").replace(/\s*\(\d{1,2}\)\s*$/, "");
  }
  words = words.trim().toLowerCase();
  if (subjectOfLine.has(words)) return subjectOfLine.get(words);
  const pick = /^do 1 from \[([^\]/]+)/i.exec(raw);        // 2026-10-19c: not the "/ sublist"
  if (pick) return pick[1].trim();
  const head = /^([a-z& ]+):/i.exec(raw);
  if (head && subjectColour(head[1].trim())) return head[1].trim();
  return "";
}
function applySubject(node, line) {
  const colour = subjectColour(subjectFor(line));
  if (!colour) return;
  node.classList.add("subj");
  node.style.setProperty("--subj", colour);
}

// 2026-10-18b: colour swatches for an event (the editor and the add form).
// Picking one sends it at once; "No colour" puts the default back.
function colourRow(current, onPick) {
  const row = el("div", "colour-row");
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", "Event colour");
  const mine = eventColour(current);
  const options = [["", "No colour"]].concat(EVENT_COLOURS.map((c) => [c, c]));
  options.forEach(([value, label]) => {
    const dot = button("", "colour-dot" + (value ? "" : " none") + (value === mine ? " on" : ""), () => {
      row.querySelectorAll(".colour-dot.on").forEach((d) => d.classList.remove("on"));
      dot.classList.add("on");
      onPick(value);
    });
    if (value) dot.style.setProperty("--dot", value);
    dot.title = value ? "Colour this event " + label : "No colour";
    dot.setAttribute("aria-label", value ? "Colour " + value : "No colour");
    dot.setAttribute("aria-pressed", String(value === mine));
    row.append(dot);
  });
  return row;
}

function dropEvent(e) {
  state.eventsGone.add(e.id);
  state.calEventPick = null;
  state.calSaid = "Took \u201c" + e.title + "\u201d off.";
  drawCalendar();
  sendEdit({ kind: "event_del", id: e.id });
}

// 2026-10-17b: "click, adjust name, and drag its time start and extend via
// a pull its length", like Google Calendar. Shown at once here; the laptop
// takes it in a few seconds.
function editEvent(e, change) {
  if (!e || String(e.id).startsWith("w")) {
    state.calSaid = "One sec, that event's still being saved.";
    drawCalendar();
    return;
  }
  const next = { day: e.day, title: e.title, start: e.start || "", end: e.end || "", quiet: Boolean(e.quiet),
                 color: eventColour(e.color), ...change };
  if (!String(next.title || "").trim()) next.title = e.title;
  if (next.start && next.end && next.end <= next.start) {
    state.calSaid = "It has to end after it starts.";
    drawCalendar();
    return;
  }
  state.eventsEdited.set(String(e.id), { ...next, atMs: Date.now() });
  state.calRename = "";
  if (state.calEventPick && state.calEventPick.id === e.id) state.calEventPick = { ...e, ...next };
  state.calSaid = "\u201c" + next.title + "\u201d" + (next.start ? ", " + clockWords(next.start) +
    (next.end ? " to " + clockWords(next.end) : "") : ", all day") + ".";
  drawCalendar();
  sendEdit({ kind: "event_edit", id: String(e.id), day: next.day, title: next.title,
             start: next.start, end: next.end, quiet: Boolean(next.quiet), color: eventColour(next.color) });
}

// Events with her changes on top, until the laptop shows them (or 2 min).
function eventsNow(found, nowMs) {
  state.eventsWaiting = state.eventsWaiting.filter((w) => nowMs - w.atMs < 120000 &&
    !found.events.some((e) => e.day === w.day && e.title === w.title && e.start === w.start));
  state.eventsEdited.forEach((edit, id) => {
    const real = found.events.find((e) => String(e.id) === id);
    if (nowMs - edit.atMs > 120000 || !real || (real.day === edit.day && real.title === edit.title &&
        real.start === edit.start && real.end === edit.end)) state.eventsEdited.delete(id);
  });
  return found.events.concat(state.eventsWaiting).filter((e) => !state.eventsGone.has(e.id))
    .map((e) => (state.eventsEdited.has(String(e.id)) ? { ...e, ...state.eventsEdited.get(String(e.id)) } : e));
}

// 2026-10-18: an all-day event dragged to another day, or onto an hour
// (then it gets that time, an hour long).
function eventChipDrag(chip, e) {
  chip.draggable = true;
  chip.title = "Drag to another day, or onto an hour to give it a time. Press to change it.";
  chip.addEventListener("dragstart", (event) => {
    state.dragging = true;
    state.calDrag = { event: e, from: e.day, text: e.title };
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", e.title);
  });
  chip.addEventListener("dragend", () => {
    state.dragging = false;
    state.calDrag = null;
    document.querySelectorAll(".over").forEach((d) => d.classList.remove("over"));
    if (state.calStale) { state.calStale = false; drawCalendar(); }
  });
}

function eventDropped(e, day, at) {
  if (!at) return editEvent(e, { day, start: "", end: "" });
  const length = (minutesOf(e.end) || 0) - (minutesOf(e.start) || 0);
  const end = hhmm(Math.min(23 * 60 + 59, minutesOf(at) + (length > 0 ? length : 60)));
  return editEvent(e, { day, start: at, end });
}

// The bar under the calendar's top for the picked event: name, times,
// all day, take it off.
function eventEditor(e) {
  const row = el("div", "plan-bar event-editor");
  const name = el("input", "plan-event-title");
  name.value = e.title;
  name.maxLength = 80;
  name.setAttribute("aria-label", "Event name");
  const start = el("input");
  start.type = "time"; start.value = e.start || ""; start.setAttribute("aria-label", "Starts");
  const end = el("input");
  end.type = "time"; end.value = e.end || ""; end.setAttribute("aria-label", "Ends");
  // 2026-10-18: "i cant drag change the date of the event". Its day here
  // too, and whether it keeps the laptop quiet.
  const when = el("input");
  when.type = "date"; when.value = e.day; when.min = isoDay(new Date());
  when.setAttribute("aria-label", "Which day");
  const quiet = quietBox(e.quiet);
  const save = () => editEvent(e, { title: name.value.trim(), start: start.value, end: end.value,
                                    day: when.value || e.day, quiet: quiet.box.checked });
  name.addEventListener("keydown", (event) => { if (event.key === "Enter") save(); });
  quiet.box.addEventListener("change", save);
  row.append(name, when, el("span", "muted", "from"), start, el("span", "muted", "to"), end, quiet.label,
    colourRow(e.color, (c) => editEvent(e, { color: c })),
    button("Save", "", save),
    button("All day", "quiet", () => editEvent(e, { start: "", end: "" })),
    button("Take it off", "quiet", () => dropEvent(e)),
    button("Close", "quiet", () => { state.calEventPick = null; state.calRename = ""; drawCalendar(); }));
  return row;
}

// Press on an event: a short press renames it right there; a drag moves it
// (to another time, or across to another day); the strip at its bottom
// pulls its end.
function eventPointer(block, item, day) {
  const e = item.event;
  const grip = el("div", "tg-resize");
  grip.title = "Pull to make it longer or shorter";
  block.append(grip);
  const begin = (event, mode) => {
    if (event.button !== 0 || state.calRename === String(e.id)) return;
    event.preventDefault();
    event.stopPropagation();
    const y0 = event.clientY;
    const top0 = parseFloat(block.style.top) || 0;
    const tall0 = parseFloat(block.style.height) || 22;
    let moved = false, toDay = day;
    block.setPointerCapture(event.pointerId);
    const move = (ev) => {
      const dy = ev.clientY - y0;
      if (!moved && Math.abs(dy) < 4 && Math.abs(ev.clientX - event.clientX) < 4) return;
      moved = true;
      state.dragging = true;               // no redraw under her hand
      block.classList.add("moving");
      const step = HOUR_PX / 4;
      const snapped = Math.round(dy / step) * step;
      if (mode === "resize") {
        block.style.height = Math.max(step - 2, tall0 + snapped) + "px";
        return;
      }
      block.style.top = Math.max(0, top0 + snapped) + "px";
      const under = document.elementsFromPoint(ev.clientX, ev.clientY).find((n) => n.classList && n.classList.contains("tg-col"));
      if (under && under.dataset.day && !under.classList.contains("past") && under !== block.parentElement) {
        toDay = under.dataset.day;
        under.append(block);
      } else if (under && under === block.parentElement) {
        toDay = under.dataset.day || toDay;
      }
    };
    const up = (ev) => {
      block.removeEventListener("pointermove", move);
      block.removeEventListener("pointerup", up);
      block.removeEventListener("pointercancel", up);
      block.classList.remove("moving");
      state.dragging = false;
      state.calStale = false;
      if (!moved) {
        if (mode === "resize") return;
        state.calEventPick = e;
        state.calRename = String(e.id);
        state.calSaid = "";
        drawCalendar();
        return;
      }
      const minutes = (ev.clientY - y0) / HOUR_PX * 60;
      const after = eventAfterDrag(e.start, e.end, minutes, mode);
      if (!after) { drawCalendar(); return; }
      editEvent(e, mode === "resize" ? { end: after.end } : { day: toDay, start: after.start, end: after.end });
    };
    block.addEventListener("pointermove", move);
    block.addEventListener("pointerup", up);
    block.addEventListener("pointercancel", up);
  };
  block.addEventListener("pointerdown", (event) => begin(event, "move"));
  grip.addEventListener("pointerdown", (event) => begin(event, "resize"));
  if (state.calRename === String(e.id)) {
    const input = el("input", "tg-rename");
    input.value = e.title;
    input.maxLength = 80;
    input.setAttribute("aria-label", "Rename event");
    let done = false;
    const finish = (keep) => {
      if (done) return;
      done = true;
      const words = input.value.trim();
      if (keep && words && words !== e.title) editEvent(e, { title: words });
      else { state.calRename = ""; drawCalendar(); }
    };
    input.addEventListener("keydown", (event) => {
      event.stopPropagation();
      if (event.key === "Enter") finish(true);
      if (event.key === "Escape") finish(false);
    });
    input.addEventListener("pointerdown", (event) => event.stopPropagation());
    input.addEventListener("blur", () => setTimeout(() => finish(true), 120));
    const name = block.querySelector(".tg-item-name");
    if (name) name.replaceWith(input);
    requestAnimationFrame(() => { input.focus(); input.select(); });
  }
}

// 2026-10-17b: "add custom tasks ... i juts cant find a place to do that".
// A + on every day (and an Add box on every bank list): type it, Enter.
// "[10]" on the end is its worth, as everywhere else.
function addTaskBox(day, list) {
  const wrap = el("div", "add-task");
  const open = state.calAdding === (list ? "bank|" + list : day);
  // 2026-10-19c: "id like to be able to add and move the tasks onto the
  // calendar as soon as i put it down". A new task is a real line at once
  // (faded till the laptop has it), so it can be dragged straight away.
  if (!open) {
    const plus = button(list ? "+ Add to " + list : "+ Add a task", "add-task-btn", () => {
      state.calAdding = list ? "bank|" + list : day; drawCalendar();
    });
    plus.title = list ? "Add a task to this list" : "Add a task to this day";
    wrap.append(plus);
    return wrap;
  }
  const input = el("input", "add-task-input");
  // 2026-11-06c: "[3] ... #" at the start makes numbered copies.
  input.placeholder = list ? "Add to " + list + " ([3] at the start = 3 numbered, [10] on the end = worth)"
    : "New task ([3] at the start = 3 numbered, [10] on the end = worth)";
  input.title = "[3] make sheet module # makes module 1, 2, 3. [unlim] makes module 1, and the next one comes when it's ticked. [10] on the end is its worth.";
  input.maxLength = 300;
  const send = () => {
    const text = input.value.trim();
    state.calAdding = "";
    if (!text) { drawCalendar(); return; }
    const loaded = allDays(state.alldays);
    const many = numberedLines(text);                   // 2026-11-06c
    const all = many ? many.lines.map(typedWords) : [typedWords(text)];
    const words = all[0];
    state.picksWaiting = state.picksWaiting.concat(all.map((w) => ({ text: w, to: list ? BANK : day, list: list || "",
      had: pickCount(loaded, day, w), hadAll: totalCount(loaded, w), atMs: Date.now() })));
    state.calSaid = many ? "Added " + (many.unlim ? "\u201c" + words + "\u201d (the next one comes when it's ticked)"
        : all.length + ": \u201c" + words + "\u201d to \u201c" + all[all.length - 1] + "\u201d") + "."
      : "Added \u201c" + words + "\u201d. You can drag it now; it's faded till the laptop has it.";
    drawCalendar();
    sendEdit(list ? { kind: "bank_add", text, list } : { kind: "day_add", day, text });
  };
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter") send();
    if (event.key === "Escape") { state.calAdding = ""; drawCalendar(); }
  });
  input.addEventListener("blur", () => setTimeout(() => {
    if (state.calAdding && input.isConnected) { if (input.value.trim()) send(); else { state.calAdding = ""; drawCalendar(); } }
  }, 150));
  wrap.append(input);
  requestAnimationFrame(() => input.focus({ preventScroll: true }));   // 2026-10-21f: no jump to the top
  return wrap;
}

// 2026-10-18: "the option to have 'laptop is quiet' off bc its more just
// for me, this is to plan". Off unless she ticks it.
function quietBox(on) {
  const label = el("label", "quiet-box");
  const box = document.createElement("input");
  box.type = "checkbox";
  box.checked = Boolean(on);
  label.title = "Ticked: the tutor keeps quiet while this is on. Not ticked: it's just there for planning.";
  label.append(box, document.createTextNode(" Laptop quiet"));
  return { label, box };
}

function eventForm(days, now) {
  const form = el("div", "plan-event-form");
  const title = el("input", "plan-event-title");
  title.placeholder = "What is it? (restaurant, meeting...)";
  title.maxLength = 80;
  const day = el("select", "plan-event-day");
  days.filter((d) => d >= isoDay(now)).forEach((d) => {
    const o = el("option", "", dayHead(d, now));
    o.value = d;
    day.append(o);
  });
  const start = el("input");
  start.type = "time";
  start.setAttribute("aria-label", "Starts");
  const end = el("input");
  end.type = "time";
  end.setAttribute("aria-label", "Ends");
  const quiet = quietBox(false);
  let colour = "";
  form.append(title, day, el("span", "muted", "from"), start, el("span", "muted", "to"), end, quiet.label,
    colourRow("", (c) => { colour = c; }),
    button("Add", "", () => addEvent(day.value, title.value, start.value, end.value, quiet.box.checked, colour)),
    button("Cancel", "quiet", () => { state.calEventForm = false; drawCalendar(); }));
  setTimeout(() => title.focus(), 0);
  return form;
}

function swapButton(cell) {
  const swap = state.calSwap;
  const label = swap === cell.day ? "Cancel" : swap ? "Swap here" : "Swap";
  const sw = button(label, "plan-swap", () => {
    if (!swap) { state.calSwap = cell.day; state.calSaid = ""; drawCalendar(); return; }
    if (swap === cell.day) { state.calSwap = null; drawCalendar(); return; }
    swapDays(swap, cell.day);
  });
  sw.title = swap ? "Swap everything on these two days (locked tasks stay)" : "Swap this day's tasks with another day's";
  return sw;
}

// Drops on the hours (a time) or along the top (no time).
// 2026-10-19: "select an area and it would select it". Press on an empty
// bit of the hours and drag out a box: every task it touches is picked (as
// shift-click picks them), ready to repeat, bank or delete together. Hold
// Shift to add to what's picked already.
function boxSelect(col, wrap) {
  col.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || event.target !== col) return;
    const x0 = event.clientX, y0 = event.clientY;
    const keep = event.shiftKey;
    let mark = null;
    const area = (ev) => ({ left: Math.min(x0, ev.clientX), right: Math.max(x0, ev.clientX),
                            top: Math.min(y0, ev.clientY), bottom: Math.max(y0, ev.clientY) });
    const move = (ev) => {
      if (!mark && Math.abs(ev.clientX - x0) < 6 && Math.abs(ev.clientY - y0) < 6) return;
      if (!mark) {
        mark = el("div", "box-select");
        document.body.append(mark);
        state.dragging = true;              // no redraw under her hand
      }
      const a = area(ev);
      Object.assign(mark.style, { left: a.left + "px", top: a.top + "px",
        width: (a.right - a.left) + "px", height: (a.bottom - a.top) + "px" });
      ev.preventDefault();
    };
    const up = (ev) => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", up);
      if (!mark) return;
      mark.remove();
      state.dragging = false;
      state.calStale = false;
      state.boxedAt = Date.now();          // not a click on the hours too
      const nodes = [...wrap.querySelectorAll(".tg-item[data-raw], .plan-line[data-raw]")];
      const hit = boxHits(area(ev), nodes.map((n) => {
        const r = n.getBoundingClientRect();
        return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, day: n.dataset.day, raw: n.dataset.raw };
      }));
      const picked = keep ? state.calMulti.slice() : [];
      hit.forEach((h) => {
        const key = h.day + "|" + h.raw;
        if (!picked.some((m) => m.key === key)) picked.push({ key, text: h.raw, from: h.day });
      });
      state.calMulti = picked;
      state.calPick = null;
      state.calSaid = hit.length ? "" : "Nothing in that box. Drag it over some tasks.";
      drawCalendar();
    };
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", up);
  });
}

// 2026-10-19d: the hover icons on a task: done, lock, repeat, split, time
// off (if it has one) and delete (undo with Ctrl+Z). Spans, not buttons, so
// they sit inside the task's own button.
function taskTools(node, day, line, timed) {
  const raw = line.raw;
  const tools = el("span", "task-tools");
  const tool = (name, tip, act) => {
    const t = el("span", "task-tool");
    t.setAttribute("role", "button");
    t.tabIndex = -1;
    t.title = tip;
    t.setAttribute("aria-label", tip);
    t.append(icon(name));
    t.addEventListener("mousedown", (ev) => { ev.stopPropagation(); ev.preventDefault(); });
    t.addEventListener("pointerdown", (ev) => ev.stopPropagation());
    t.addEventListener("click", (ev) => { ev.stopPropagation(); ev.preventDefault(); act(); });
    tools.append(t);
  };
  tool("tick", "Done", () => markDone(day, raw, true));
  const locked = locksNow(allDays(state.alldays) || {}).has(dayKey(day, raw));
  tool(locked ? "unlock" : "lock", locked ? "Unlock (a swap takes it)" : "Lock to this day (a swap leaves it)",
    () => lockLine(day, raw, !locked));
  tool("repeat", "Repeat", () => {
    state.calPick = { text: raw, from: day, timed };
    state.calRepeat = { text: raw, from: day };
    drawCalendar();
  });
  const parts = splitLine(raw);
  if (parts) tool("split", "Split into " + parts.n + " \u00d7 \u201c" + parts.one + "\u201d", () => splitPicked({ text: raw, from: day }, parts));
  if (timed) tool("clockoff", "Take its time off", () => sendTime(day, raw, ""));
  tool("bin", "Delete (Ctrl+Z puts it back)", () => {
    deleteLine(day, raw);
    state.calSaid = "Deleted \u201c" + lineLabel(raw) + "\u201d. Ctrl+Z puts it back.";
    drawCalendar();
  });
  node.append(tools);
}

// 2026-10-19d: "itd also be better if the tasks could SNAP into a position".
// While a task is held over the hours, a box shows where it'll land.
function snapMark(target, day, y) {
  const held = state.calDrag;
  if (!held || held.event) return;
  const at = dropTime(y);
  let length = 30;
  if (held.timed) {
    const had = mergedTimes(allDays(state.alldays), state.timesWaiting, Date.now())[held.from + "|" + held.text];
    length = taskLength(had);
  }
  let mark = target.querySelector(".tg-snap");
  if (!mark) { mark = el("div", "tg-snap"); target.append(mark); }
  const start = minutesOf(at);
  mark.style.top = (start / 60 * HOUR_PX) + "px";
  mark.style.height = Math.max(18, length / 60 * HOUR_PX - 2) + "px";
  mark.textContent = clockWords(at) + (held.count > 1 ? " \u00d7 " + held.count : "");
}
function snapOff() { document.querySelectorAll(".tg-snap").forEach((m) => m.remove()); }
document.addEventListener("dragend", snapOff);
document.addEventListener("drop", () => setTimeout(snapOff, 0));

// 2026-10-19d: flexible days. "c": both. A day's Flexible switch (the
// laptop moves what she's late for by itself), and +30 to move what's
// still to come that day half an hour later.
function flexChips(cell, found) {
  const wrap = el("span", "flex-chips");
  const on = Boolean(found && found.flex && found.flex.has(cell.day)) !== Boolean(state.flexFlip[cell.day]);
  const fb = button("Flexible", "plan-swap flex" + (on ? " on" : ""), () => {
    state.flexFlip = { ...state.flexFlip, [cell.day]: !state.flexFlip[cell.day] };
    sendEdit({ kind: "flex_day", day: cell.day, on: !on });
    state.calSaid = !on ? "Flexible: anything with a time that you're more than 15 minutes late for moves on by itself."
      : "Flexible's off for that day. Times stay where you put them.";
    drawCalendar();
  });
  fb.setAttribute("aria-pressed", String(on));
  fb.title = on ? "Flexible is on: late tasks move on by themselves. Press to turn it off."
    : "Make this day flexible: tasks you haven't done move on by themselves";
  wrap.append(fb);
  const plus = button("+30", "plan-swap", () => shiftDay(cell.day, 30));
  plus.title = "Move the tasks still to come on this day 30 minutes later (Ctrl+Z undoes)";
  wrap.append(plus);
  return wrap;
}
function shiftDay(day, minutes) {
  const now = new Date();
  const found = allDays(state.alldays);
  const times = mergedTimes(found, state.timesWaiting, Date.now());
  const from = day === isoDay(now) ? now.getHours() * 60 + now.getMinutes() - 15 : 0;
  const done = new Set();
  ((found && found.days) || []).filter((d) => d.day === day)
    .forEach((d) => d.lines.forEach((l) => { if (l.done) done.add(day + "|" + String(l.text).trim()); }));
  const moved = shiftTimes(times, day, minutes, from, done);
  const keys = Object.keys(moved);
  if (!keys.length) { state.calSaid = "Nothing with a time still to come on that day."; drawCalendar(); return; }
  const before = {};
  keys.forEach((k) => { before[k] = times[k]; });
  const apply = (map) => Object.keys(map).forEach((k) => {
    state.timesWaiting = state.timesWaiting.filter((t) => t.key !== k);
    state.timesWaiting.push({ key: k, at: map[k], atMs: Date.now() });
  });
  apply(moved);
  sendEdit({ kind: "day_shift", day, minutes });
  remember("+" + minutes + " on " + dayHead(day, now), () => {
    apply(before);
    Object.keys(before).forEach((k) => sendEdit({ kind: "line_time", day, text: k.slice(day.length + 1), time: before[k] }));
  }, () => { apply(moved); sendEdit({ kind: "day_shift", day, minutes }); });
  state.calSaid = "Moved " + keys.length + (keys.length === 1 ? " task " : " tasks ") + minutes + " minutes later. Ctrl+Z puts them back.";
  drawCalendar();
}

// ---- 2026-10-19e: a task's card, like Google Calendar's. Its name, its
// day and time, its subject, and what can be done with it.
function dayMenuButton(cell, found) {
  const on = Boolean(found && found.flex && found.flex.has(cell.day)) !== Boolean(state.flexFlip[cell.day]);
  const b = button("\u22ef", "plan-swap day-menu-btn" + (on ? " flex-on" : ""), (ev) => {
    state.calDayMenu = state.calDayMenu && state.calDayMenu.day === cell.day ? null
      : { day: cell.day, rect: ev.currentTarget.getBoundingClientRect() };
    state.calInfo = null;
    drawCalendar();
  });
  b.title = "Swap, Flexible, +30" + (on ? " (Flexible is on)" : "");
  b.setAttribute("aria-label", "Day options for " + dayHead(cell.day, new Date()));
  return b;
}
function popCard(rect, cls) {
  const card = el("div", "pop-card " + (cls || ""));
  card.setAttribute("role", "dialog");
  const w = 340, pad = 10;
  const vw = window.innerWidth, vh = window.innerHeight;
  let left = rect.right + pad;
  if (left + w > vw - pad) left = Math.max(pad, rect.left - w - pad);
  let top = Math.max(pad, Math.min(rect.top, vh - 260));
  Object.assign(card.style, { left: left + "px", top: top + "px", width: w + "px" });
  card.addEventListener("click", (ev) => ev.stopPropagation());
  card.addEventListener("pointerdown", (ev) => ev.stopPropagation());
  return card;
}
function popTools(card, items) {
  const row = el("div", "pop-tools");
  items.forEach(([name, tip, act, danger]) => {
    const b = iconButton(name, tip, act);
    if (danger) b.classList.add("danger-ico");
    row.append(b);
  });
  card.append(row);
}
// ---- 2026-10-21f: steps inside a task, and the task she's on (flow).
// "i also want to be able to quickly have split task up so i can click on it
// and add subsections and itll just basically pop them on it. it will not be
// 100% time based- rather, if the task is done, itll move onto the next task.
// until that task is done, yes you can switch between tasks and that gets put
// at where u currently are, itll extend the time of the task. i can also add
// 'break' - esp if im watching youtube."
function saveSteps(day, raw, list) {
  const all = { ...((state.pages[day] && state.pages[day].steps) || {}) };
  all[raw] = list.map((x) => ({ t: x.t, d: Boolean(x.d) }));
  savePage(day, { steps: all });
  drawCalendar();
}
function tickStep(day, raw, i) {
  const list = stepsOf(state.pages[day], raw);
  if (!list[i]) return;
  list[i].d = !list[i].d;
  if (list[i].d) cheer();
  saveSteps(day, raw, list);
  const st = stepsLeft(list);
  if (list[i].d && st.all && st.done === st.all) {
    state.calInfo = null;
    markDone(day, raw, true);
    state.calSaid = "Every step of “" + lineLabel(raw) + "” done, so it's ticked off.";
    drawCalendar();
  } else if (list[i].d && st.nextText) {
    state.calSaid = "Next step: " + st.nextText + ".";
    drawCalendar();
  }
}
function stepsBox(day, raw) {
  const wrap = el("div", "pop-steps");
  const list = stepsOf(state.pages[day], raw);
  const st = stepsLeft(list);
  wrap.append(el("p", "pop-steps-head", list.length ? "Steps " + st.done + " of " + st.all : "Steps"));
  list.forEach((x, i) => {
    const row = el("div", "pop-step" + (x.d ? " done" : "") + (i === st.next ? " next" : ""));
    const box = document.createElement("input");
    box.type = "checkbox";
    box.checked = x.d;
    box.setAttribute("aria-label", x.t);
    box.addEventListener("change", () => tickStep(day, raw, i));
    const gone = iconButton("close", "Take this step off", () => { const l = stepsOf(state.pages[day], raw); l.splice(i, 1); saveSteps(day, raw, l); });
    row.append(box, el("span", "pop-step-text", x.t), gone);
    wrap.append(row);
  });
  const input = document.createElement("input");
  input.className = "pop-step-input";
  input.placeholder = list.length ? "Add a step (Enter)" : "Split it into steps: type one, press Enter (paste a list for many)";
  input.setAttribute("aria-label", "Add a step");
  input.maxLength = 2000;
  input.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const words = stepsWords(input.value);
    if (!words.length) return;
    state.stepTyping = { day, raw };
    saveSteps(day, raw, stepsOf(state.pages[day], raw).concat(words.map((t) => ({ t, d: false }))));
  });
  input.addEventListener("paste", (e) => {
    const text = (e.clipboardData && e.clipboardData.getData("text")) || "";
    if (!/\n/.test(text)) return;
    e.preventDefault();
    state.stepTyping = { day, raw };
    saveSteps(day, raw, stepsOf(state.pages[day], raw).concat(stepsWords(text).map((t) => ({ t, d: false }))));
  });
  wrap.append(input);
  if (state.stepTyping && state.stepTyping.day === day && state.stepTyping.raw === raw) {
    requestAnimationFrame(() => { if (input.isConnected) input.focus({ preventScroll: true }); });
  }
  return wrap;
}

function hideToday(on) {
  state.hideTodayUntil = on ? Date.now() + 30 * 60000 : 0;
  keep("tutor-hide-today-until", state.hideTodayUntil);
  state.calSaid = on ? "Today's hidden for 30 minutes. It comes back by itself." : "Today's back.";
  drawCalendar();
}
setInterval(() => {
  if (state.hideTodayUntil && Date.now() >= state.hideTodayUntil) {
    state.hideTodayUntil = 0; keep("tutor-hide-today-until", 0);
    state.calSaid = "Today's back."; drawCalendarSoft();
  }
}, 20000);

// 2026-10-22: the bar is on the Day page too, so both redraw.
function drawFlowViews(soft) {
  if (state.calSaid) page.said = state.calSaid;
  if (soft) drawCalendarSoft(); else drawCalendar();
  try { drawPage(); } catch (error) { /* never stops the calendar */ }
}
function flowOn(day, raw) { const f = state.flow; return Boolean(f && f.day === day && f.raw === raw); }
function setFlow(f) { state.flow = f; keep("tutor-flow", f); }
function minutesNow() { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); }
function laptopFresh() {
  const at = state.meta && state.meta.last_sync ? Date.parse(state.meta.last_sync) : NaN;
  return Number.isFinite(at) && Date.now() - at < 15 * 60000;   // the laptop only stamps this when something changed
}
// Start a task now (or switch to it from the one she's on).
function flowStart(day, raw) {
  const today = isoDay(new Date());
  if (day !== today) { state.calSaid = "Only today's tasks can be started."; drawFlowViews(); return; }
  const times = mergedTimes(allDays(state.alldays), state.timesWaiting, Date.now());
  const now = minutesNow();
  const own = timeParts(times[day + "|" + raw]);
  const was = state.flow && state.flow.day === today && state.flow.raw !== raw ? state.flow.raw : "";
  const already = own && own.start <= now + 5 && (own.end !== null ? own.end : own.start + 30) > now;
  let n = 0;
  if (!already || was) n = moveTimes(day, flowSwitch(times, day, was, raw, now, doneOn(day), 30), "Start “" + lineLabel(raw) + "”");
  setFlow({ day, raw, at: Date.now(), ext: 0 });
  nowSteer(raw);
  const st = stepsLeft(stepsOf(state.pages[day], raw));
  state.calInfo = null; state.calPick = null; state.flowSwitchOpen = false;
  state.calSaid = (was ? "Switched to “" : "On it: “") + lineLabel(raw) + "”" +
    (was ? ". “" + lineLabel(was) + "” carries on straight after it" : "") +
    (n && !was ? ". " + n + (n === 1 ? " task" : " tasks") + " moved to make room" : "") +
    (st.nextText ? ". First step: " + st.nextText : "") + ". If it runs over, it grows and the rest move down.";
  drawFlowViews();
}
// It's done: the next one comes up to now.
function flowDone(quiet) {
  const f = state.flow;
  if (!f) return;
  const times = mergedTimes(allDays(state.alldays), state.timesWaiting, Date.now());
  const done = doneOn(f.day);
  done.add(f.day + "|" + f.raw);
  const { moved, next } = flowAfterDone(times, f.day, f.raw, minutesNow(), done);
  moveTimes(f.day, moved, "");
  setFlow(next ? { day: f.day, raw: next, at: Date.now(), ext: 0 } : null);
  if (next) nowSteer(next);
  if (!quiet) cheer();
  state.calSaid = next ? "Done! Next up: “" + lineLabel(next) + "”, from now." : "Done! That was the last one with a time today.";
  drawFlowViews();
}
function flowStop() {
  setFlow(null);
  state.calSaid = "Stopped. Times stay where they are.";
  drawFlowViews();
}
function flowBreakGo(minutes) {
  const f = state.flow;
  const today = isoDay(new Date());
  const now = minutesNow();
  const yt = Boolean(state.flowBreakYt);
  const fresh = laptopFresh();
  if (fresh) {
    // The laptop does a break properly: its timer, YouTube if she wants it,
    // and today's tasks moved on by the break.
    sendEdit({ kind: "chat", text: minutes + " min break" + (yt ? " youtube" : "") });
  } else {
    const times = mergedTimes(allDays(state.alldays), state.timesWaiting, Date.now());
    moveTimes(today, flowBreak(times, today, f && f.day === today ? f.raw : "", now, minutes, doneOn(today)), "Break");
  }
  addEvent(today, yt ? "Break (YouTube)" : "Break", hhmm(now), hhmm(Math.min(24 * 60 - 1, now + minutes)), false, "#14B8A6");
  state.calSaid = minutes + " minute break till " + clockWords(hhmm(now + minutes)) + "." +
    (fresh ? (yt ? " The laptop opens YouTube for it and starts the timer." : " The laptop starts the timer and moves today's tasks on.")
      : " The laptop isn't answering, so tasks moved here" + (yt ? " (YouTube can only be opened by the laptop)." : "."));
  drawFlowViews();
}
// Every 30 seconds: ticked somewhere else? Running over? (Only grows while the
// laptop is answering, so nothing piles up while it's off.)
function flowTick() {
  const f = state.flow;
  if (!f) return;
  const today = isoDay(new Date());
  if (f.day !== today) { setFlow(null); return; }
  const found = allDays(state.alldays);
  if (!found) return;
  const line = ((found.days || []).find((d) => d.day === f.day) || { lines: [] }).lines.find((l) => String(l.text).trim() === f.raw);
  if (!line) { setFlow(null); drawFlowViews(true); return; }
  if (line.done) { flowDone(true); return; }
  const now = minutesNow();
  if (f.ext && now < f.ext) return;
  if (!laptopFresh()) return;
  const times = mergedTimes(found, state.timesWaiting, Date.now());
  const moved = flowExtend(times, f.day, f.raw, now, doneOn(f.day));
  const mine = timeParts(moved[f.day + "|" + f.raw]);
  if (!mine) return;
  moveTimes(f.day, moved, "");
  setFlow({ ...f, ext: mine.end });
  state.calSaid = "“" + lineLabel(f.raw) + "” is running over, so it's on till " + clockWords(hhmm(mine.end)) + " and the rest moved down.";
  drawFlowViews(true);
}
setInterval(() => { try { flowTick(); } catch (error) { /* never stops the page */ } }, 30000);

function flowBar(found, now, onPage) {
  const f = state.flow;
  if (!f || f.day !== isoDay(now)) return null;
  const bar = el("div", "flow-bar");
  bar.setAttribute("role", "region");
  bar.setAttribute("aria-label", "The task you're on");
  const times = mergedTimes(found, state.timesWaiting, Date.now());
  const span = timeParts(times[f.day + "|" + f.raw]);
  const st = stepsLeft(stepsOf(state.pages[f.day], f.raw));
  const what = el("div", "flow-what");
  const dot = el("span", "flow-dot");
  const colour = subjectColour(subjectFor({ text: f.raw }));
  if (colour) dot.style.background = colour;
  what.append(dot, el("span", "flow-label muted", "On it"), el("span", "flow-name" + (onPage ? " now-name" : ""), lineLabel(f.raw)));
  if (st.all) what.append(el("span", "flow-step", st.nextText ? "Step " + (st.next + 1) + " of " + st.all + ": " + st.nextText : "All " + st.all + " steps done"));
  if (span) what.append(el("span", "flow-till muted", "till " + clockWords(hhmm(span.end !== null ? span.end : span.start + 30)) + ", longer if you need"));
  bar.append(what);
  const acts = el("div", "flow-acts");
  if (st.nextText) {
    const sb = button("Step done", "quiet flow-step-go", () => tickStep(f.day, f.raw, st.next));
    sb.prepend(icon("tick"));
    sb.title = "Tick off “" + st.nextText + "”";
    acts.append(sb);
  }
  const db = button("Done", "flow-done" + (onPage ? " now-done" : ""), () => { markDone(f.day, f.raw, true); flowDone(true); });
  db.prepend(icon("tick"));
  db.title = "It's done: the next task comes up to now";
  const sw = button(state.flowSwitchOpen ? "Close" : "Switch", "quiet", () => { state.flowSwitchOpen = !state.flowSwitchOpen; drawFlowViews(); });
  sw.title = "Do something else now. This one carries on straight after it.";
  acts.append(db, sw);
  if (onPage) acts.append(spinButton(f.day));       // 2026-10-22c
  const br = el("div", "flow-break");
  br.append(el("span", "muted", "Break"));
  [5, 10, 15, 20].forEach((m) => {
    const b = button(m + "m", "smart-chip", () => flowBreakGo(m));
    b.title = "A " + m + " minute break from now. What's after moves down.";
    br.append(b);
  });
  const yt = button("YouTube", "smart-chip" + (state.flowBreakYt ? " on" : ""), () => { state.flowBreakYt = !state.flowBreakYt; drawFlowViews(); });
  yt.setAttribute("aria-pressed", String(Boolean(state.flowBreakYt)));
  yt.title = "The break is for YouTube (the laptop opens it for the break)";
  br.append(yt);
  acts.append(br);
  const stop = iconButton("close", "Stop (times stay as they are)", flowStop);
  acts.append(stop);
  bar.append(acts);
  if (state.flowSwitchOpen) {
    const row = el("div", "flow-switch");
    const lines = calendarCells([f.day], found, state.moves, state.exams, state.tasks, now, 0, state.swaps, locksNow(found), state.pendingDays)[0].lines
      .filter((l) => l.kind === "line" && !l.done && !l.sub && !l.repeat && l.raw !== f.raw);
    if (!lines.length) row.append(el("span", "muted", "Nothing else open today."));
    lines.forEach((l) => {
      const c = button(lineLabel(l.text), "now-chip", () => flowStart(f.day, l.raw));
      applySubject(c, l);
      row.append(c);
    });
    bar.append(row);
  }
  return bar;
}

function drawInfoCard(found) {
  document.querySelectorAll(".pop-card").forEach((c) => c.remove());
  const info = state.calInfo;
  if (info && info.rect) {
    const { day, raw } = info;
    const card = popCard(info.rect, "task-card");
    const locked = locksNow(found || {}).has(dayKey(day, raw));
    const parts = splitLine(raw);
    const tools = [
      ["tick", "Done (Ctrl+Enter)", () => { state.calInfo = null; markDone(day, raw, true); }],
      [locked ? "unlock" : "lock", locked ? "Unlock: a swap takes it" : "Lock to this day: a swap leaves it",
        () => { state.calInfo = null; lockLine(day, raw, !locked); }],
      ["repeat", "Repeat", () => { state.calInfo = null; state.calPick = { text: raw, from: day }; state.calRepeat = { text: raw, from: day }; drawCalendar(); }],
    ];
    if (parts) tools.push(["split", "Split into " + parts.n, () => { state.calInfo = null; splitPicked({ text: raw, from: day }, parts); }]);
    if (info.timed) tools.push(["clockoff", "Take its time off", () => { state.calInfo = null; sendTime(day, raw, ""); }]);
    tools.push(["bin", "Delete (Ctrl+Z puts it back)", () => {
      state.calInfo = null; deleteLine(day, raw);
      state.calSaid = "Deleted \u201c" + lineLabel(raw) + "\u201d. Ctrl+Z puts it back."; drawCalendar();
    }, true]);
    tools.push(["close", "Close (Esc)", () => { state.calInfo = null; state.calPick = null; drawCalendar(); }]);
    popTools(card, tools);
    const head = el("div", "pop-head");
    const dot = el("span", "pop-dot");
    const colour = subjectColour(subjectFor(info.line || { text: raw })) || "var(--accent)";
    dot.style.background = colour;
    head.append(dot, el("p", "pop-title", lineLabel(raw)));
    card.append(head);
    const when = dayHead(day, new Date()) + (info.timed && info.start !== undefined
      ? " \u00b7 " + clockWords(hhmm(info.start)) + " to " + clockWords(hhmm(info.end)) : "");
    card.append(el("p", "pop-line", when));
    const subj = subjectFor(info.line || { text: raw });
    const sub = /\[[^\]]*\/\s*([^\]]+)\]/.exec(raw);
    if (subj) card.append(el("p", "pop-line muted", (/^dt$/i.test(subj) ? "DT" : subj.charAt(0).toUpperCase() + subj.slice(1).toLowerCase()) +
      (sub ? " \u00b7 " + sub[1].trim().toLowerCase() : "")));
    if (/^do 1 from/i.test(raw)) card.append(el("p", "pop-line muted", "When it's time, the tutor asks which one you'll do."));
    if (locked) card.append(el("p", "pop-line muted", "Locked to this day."));
    // 2026-10-21f: start it (or switch to it), and its steps.
    if (day === isoDay(new Date()) && !(info.line && info.line.done)) {
      const row = el("div", "pop-flow");
      if (flowOn(day, raw)) {
        row.append(el("span", "pop-flow-on", "You're on this one"), button("Done", "", () => { state.calInfo = null; markDone(day, raw, true); flowDone(true); }));
      } else {
        const on = state.flow && state.flow.day === day;
        const go = button(on ? "Do this now" : "Start it", "", () => flowStart(day, raw));
        go.title = on ? "Switch to this now; \u201c" + lineLabel(state.flow.raw) + "\u201d carries on straight after it"
          : "Start it now. If it runs over it grows and the rest move down; when it's done the next comes up.";
        row.append(go);
      }
      card.append(row);
    }
    card.append(stepsBox(day, raw));
    card.append(el("p", "pop-hint muted", "Drag it to move it. Or press where it goes."));
    document.body.append(card);
  }
  const menu = state.calDayMenu;
  if (menu && menu.rect) {
    const card = popCard(menu.rect, "day-card");
    const on = Boolean(found && found.flex && found.flex.has(menu.day)) !== Boolean(state.flexFlip[menu.day]);
    popTools(card, [["close", "Close (Esc)", () => { state.calDayMenu = null; drawCalendar(); }]]);
    card.append(el("p", "pop-title", dayHead(menu.day, new Date())));
    const list = el("div", "pop-menu");
    const item = (label, tip, act) => { const b = button(label, "pop-item", act); b.title = tip; list.append(b); };
    item("Swap with another day", "Then press Swap here on the other day (locked tasks stay)", () => {
      state.calDayMenu = null; state.calSwap = menu.day; state.calSaid = "Now press Swap here on the other day."; drawCalendar();
    });
    item(on ? "Flexible: on (turn off)" : "Make it flexible",
      "Flexible: tasks with a time that you're more than 15 minutes late for move on by themselves", () => {
        state.flexFlip = { ...state.flexFlip, [menu.day]: !state.flexFlip[menu.day] };
        sendEdit({ kind: "flex_day", day: menu.day, on: !on });
        state.calDayMenu = null;
        state.calSaid = !on ? "Flexible: anything with a time that you're more than 15 minutes late for moves on by itself."
          : "Flexible's off for that day.";
        drawCalendar();
      });
    item("+30: what's still to come, half an hour later", "Ctrl+Z puts them back", () => { state.calDayMenu = null; shiftDay(menu.day, 30); });
    item("+15: a quarter of an hour later", "Ctrl+Z puts them back", () => { state.calDayMenu = null; shiftDay(menu.day, 15); });
    if (menu.day === isoDay(new Date())) item("Hide today for 30 minutes", "It comes back by itself", () => { state.calDayMenu = null; hideToday(true); });   // 2026-10-21g
    if (menu.day === isoDay(new Date())) {        // 2026-10-23
      const k = carryNow(found);
      if (k && (k.lines.length || k.treats.moved.length))
        item(carryWords(k.lines.length, k.treats.moved.length, k.c.from, k.today, k.c.also).button, "Everything not done comes to today (not the basics), and the treats not earned yet",
          () => { state.calDayMenu = null; bringOver(null); });
    }
    card.append(list);
    document.body.append(card);
  }
}
document.addEventListener("click", (ev) => {
  if ((state.calInfo || state.calDayMenu) && !ev.target.closest(".pop-card, .tg-item, .plan-line, .day-menu-btn")) {
    state.calInfo = null; state.calDayMenu = null; drawCalendar();
  }
  // 2026-10-21g: "i should be able to click anywhere outside the tasks to
  // unselect". Not after a box was just dragged out, and not on a button or
  // box (those do something with what's picked).
  if (!$("tab-calendar").hidden && (state.calMulti.length || (state.calPick && state.calPick.from !== BANK_PICK)) &&
      Date.now() - (state.boxedAt || 0) > 400 && ev.target.closest &&
      !ev.target.closest(".tg-item, .plan-line, .pop-card, .multi-wrap, .tg-insert-box, button, input, select, textarea, a, label")) {
    state.calMulti = []; state.calPick = null; state.calMultiDelete = false; state.calMultiRepeat = false;
    state.calSaid = "";
    drawCalendar();
  }
});
document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape" && (state.calInfo || state.calDayMenu)) { state.calInfo = null; state.calDayMenu = null; drawCalendar(); }
});

function timesDrop(target, day, onHours) {
  const at = (event) => dropTime(event.clientY - target.getBoundingClientRect().top);
  target.dataset.pasteDay = day;               // 2026-10-19b: Ctrl+V lands here
  if (onHours) target.dataset.pasteHours = "1";
  target.addEventListener("dragover", (event) => {
    if (!state.calDrag) return;
    event.preventDefault();
    // 2026-10-21g: over a line between two tasks: the ones under it move
    // down to show the room it'll take; let go and it drops in there.
    const ins = onHours ? insertHit(target, event) : null;
    if (ins) { snapOff(); makeRoom(target, ins, heldLength(state.calDrag, day)); }
    else { clearRoom(); if (onHours) snapMark(target, day, event.clientY - target.getBoundingClientRect().top); }   // 2026-10-19d
    // 2026-10-18f: a "Do 1 from" card is a copy. A "move" here made the
    // browser refuse the drop, so dragging one did nothing at all.
    event.dataTransfer.dropEffect = state.calDrag.from === BANK_PICK ? "copy" : "move";
    target.classList.add("over");
  });
  target.addEventListener("dragleave", (event) => {
    if (!target.contains(event.relatedTarget)) { target.classList.remove("over"); snapOff(); clearRoom(); }
  });
  target.addEventListener("drop", (event) => {
    event.preventDefault();
    snapOff();
    const ins = onHours ? insertHit(target, event) : null;      // 2026-10-21g
    clearRoom();
    const held = state.calDrag;
    state.dragging = false; state.calDrag = null; state.calStale = false;
    if (!held) return;
    if (held.revision) { revisionDropped(held, day); return; }        // 2026-10-30
    if (held.event) { eventDropped(held.event, day, onHours ? at(event) : ""); return; }   // 2026-10-18
    if (ins) { insertDrop(held, day, ins.at); return; }
    if (held.many) { moveMany(held, day, onHours ? at(event) : ""); return; }    // 2026-10-19l, 21g: on the hours, with times
    if (onHours) { placeAt(held, day, at(event)); return; }
    if (held.from !== day) { moveLine(held, day); return; }
    if (held.timed) sendTime(day, held.text, "");
  });
  if (onHours) {
    // Picked, then pressed somewhere on the hours: there, at that time.
    target.addEventListener("click", (event) => {
      if (Date.now() - (state.boxedAt || 0) < 400) return;     // 2026-10-19: a box, not a click
      if (event.target !== target || !state.calPick) return;
      placeAt(state.calPick, day, at(event));
    });
  }
}

// ---- 2026-10-21f: "i want to be able to quickly 'add a task inbetween'
// with having little blue dashes inbetween tasks so if i put a task there,
// itll move all tasks (that are below it) downwards".
function insertHit(target, event) {
  const y = event.clientY - target.getBoundingClientRect().top;
  let best = null;
  target.querySelectorAll(".tg-insert").forEach((d) => {
    const gap = Math.abs(parseFloat(d.style.top) - y);
    if (gap <= 10 && (!best || gap < best.gap)) best = { gap, at: Number(d.dataset.at), el: d };
  });
  return best;
}
function heldLength(held, day) {
  if (!held) return 30;
  const times = mergedTimes(allDays(state.alldays), state.timesWaiting, Date.now());
  const one = (from, text) => { const p = timeParts(times[from + "|" + text]); return p ? (p.end !== null ? p.end - p.start : 30) : 30; };
  if (held.many) return held.many.reduce((n, m) => n + one(m.from, m.text), 0);
  if (held.from === BANK_PICK) return 30 * Math.max(1, Number(held.count) || 1);
  return held.timed ? one(held.from, held.text) : 30;
}
function makeRoom(target, ins, len) {
  if (ins.el.classList.contains("drop")) return;
  clearRoom();
  ins.el.classList.add("drop");
  const push = len / 60 * HOUR_PX;
  target.querySelectorAll(".tg-item[data-start]").forEach((b) => {
    if (Number(b.dataset.start) >= ins.at && !b.classList.contains("dragged") && !b.classList.contains("gathering")) {
      b.classList.add("make-room");
      b.style.transform = "translateY(" + push + "px)";
    }
  });
}
function clearRoom() {
  document.querySelectorAll(".tg-insert.drop").forEach((d) => d.classList.remove("drop"));
  document.querySelectorAll(".make-room").forEach((b) => { b.classList.remove("make-room"); b.style.transform = ""; });
}
document.addEventListener("dragend", clearRoom);
// Dropped on a line: in there, and the ones under it move down for it.
function insertDrop(held, day, at) {
  const len = heldLength(held, day);
  const times = mergedTimes(allDays(state.alldays), state.timesWaiting, Date.now());
  const moved = insertGap(times, day, at, len, doneOn(day));
  (held.many || [{ text: held.text, from: held.from }]).forEach((m) => { delete moved[day + "|" + m.text]; });
  const n = moveTimes(day, moved, "Make room at " + clockWords(hhmm(at)));
  if (held.many) moveMany(held, day, hhmm(at), true);
  else if (held.from === BANK_PICK) pickToDay(held, day, timeSpan(at, at + 30));
  else { landed([day + "|" + held.text]); placeAt(held, day, timeSpan(at, at + len)); }
  state.calSaid = "In at " + clockWords(hhmm(at)) + (n ? ". " + n + (n === 1 ? " task" : " tasks") + " under it moved down" : "") + ". Ctrl+Z undoes.";
  drawCalendar();
}

function insertDash(day, at) {
  const dash = el("div", "tg-insert" + (state.calInsert && state.calInsert.day === day && state.calInsert.at === at ? " on" : ""));
  dash.style.top = (at / 60 * HOUR_PX) + "px";
  dash.dataset.at = String(at);
  if (!state.insertPlus) { dash.classList.add("no-plus"); return dash; }    // 2026-10-21g: "the option to hide the plus sign"
  const plus = button("+", "tg-insert-go", (ev) => {
    ev.stopPropagation();
    state.calInsert = state.calInsert && state.calInsert.day === day && state.calInsert.at === at ? null : { day, at, len: (state.calInsert && state.calInsert.len) || 30 };
    state.calInfo = null; state.calPick = null;
    drawCalendar();
  });
  plus.title = "Put a task in here at " + clockWords(hhmm(at)) + " (the ones under it move down)";
  plus.setAttribute("aria-label", plus.title);
  dash.append(plus);
  return dash;
}
function insertBox(day, at) {
  const box = el("div", "tg-insert-box");
  box.style.top = (at / 60 * HOUR_PX + 6) + "px";
  ["click", "pointerdown", "mousedown"].forEach((k) => box.addEventListener(k, (ev) => ev.stopPropagation()));
  box.draggable = false;
  const input = document.createElement("input");
  input.className = "tg-insert-input";
  input.maxLength = 300;
  input.placeholder = "New task at " + clockWords(hhmm(at));
  input.setAttribute("aria-label", "New task at " + clockWords(hhmm(at)));
  const lens = el("div", "tg-insert-len");
  [15, 30, 45, 60].forEach((m) => {
    const chip = button(m + "m", "smart-chip" + (m === state.calInsert.len ? " on" : ""), () => {
      state.calInsert.len = m;
      lens.querySelectorAll(".smart-chip").forEach((c) => c.classList.toggle("on", c === chip));
      input.focus({ preventScroll: true });
    });
    chip.title = m + " minutes";
    lens.append(chip);
  });
  const go = () => {
    const text = typedWords(input.value.trim()).slice(0, 300);
    if (!text) { state.calInsert = null; drawCalendar(); return; }
    insertTask(day, at, text, state.calInsert.len || 30);
  };
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); go(); }
    if (e.key === "Escape") { state.calInsert = null; drawCalendar(); }
  });
  input.addEventListener("blur", () => setTimeout(() => {
    if (input.isConnected && !input.value.trim() && !box.contains(document.activeElement) && state.calInsert) { state.calInsert = null; drawCalendar(); }
  }, 250));
  box.append(input, lens, button("Add", "tg-insert-add", go));
  requestAnimationFrame(() => { if (input.isConnected) input.focus({ preventScroll: true }); });
  return box;
}
// What's ticked on a day (so it never moves).
function doneOn(day) {
  const done = new Set();
  const found = allDays(state.alldays);
  ((found && found.days) || []).filter((d) => d.day === day)
    .forEach((d) => d.lines.forEach((l) => { if (l.done) done.add(day + "|" + String(l.text).trim()); }));
  return done;
}
// Times shown at once and sent to the laptop, one line_time each; one Ctrl+Z.
function moveTimes(day, moved, words) {
  const keys = Object.keys(moved || {});
  if (!keys.length) return 0;
  const times = mergedTimes(allDays(state.alldays), state.timesWaiting, Date.now());
  const before = {};
  keys.forEach((k) => { before[k] = times[k] || ""; });
  const apply = (map) => Object.keys(map).forEach((k) => {
    state.timesWaiting = state.timesWaiting.filter((t) => t.key !== k);
    state.timesWaiting.push({ key: k, at: map[k], atMs: Date.now() });
    sendEdit({ kind: "line_time", day, text: k.slice(day.length + 1), time: map[k] });
  });
  apply(moved);
  if (words) remember(words, () => apply(before), () => apply(moved));
  return keys.length;
}
function insertTask(day, at, text, len) {
  const times = mergedTimes(allDays(state.alldays), state.timesWaiting, Date.now());
  const moved = insertGap(times, day, at, len, doneOn(day));
  delete moved[day + "|" + text];
  const span = timeSpan(at, at + len);
  state.timesWaiting = state.timesWaiting.filter((t) => t.key !== day + "|" + text);
  state.timesWaiting.push({ key: day + "|" + text, at: span, atMs: Date.now() });
  putBack(day, text, span);
  const n = moveTimes(day, moved, "");
  const before = {};
  Object.keys(moved).forEach((k) => { before[k] = times[k]; });
  remember("Put \u201c" + text + "\u201d in between", () => {
    deleteLine(day, text);
    moveTimes(day, before, "");
  }, () => insertTask(day, at, text, len));
  state.calInsert = null;
  state.calSaid = "\u201c" + text + "\u201d is in at " + clockWords(hhmm(at)) + " for " + len + " minutes" +
    (n ? ". " + n + (n === 1 ? " task" : " tasks") + " under it moved down" : "") + ". Ctrl+Z takes it out.";
  drawCalendar();
}

// 2026-10-19: "cant extend amount of time a task holds by drag". A task's
// bottom edge pulls longer or shorter, in quarter hours, like an event's.
function taskPull(block, item, day) {
  const grip = el("div", "tg-resize");
  grip.title = "Pull to make it longer or shorter";
  block.append(grip);
  grip.addEventListener("mousedown", (event) => event.preventDefault());   // not a drag of the task
  grip.addEventListener("click", (event) => event.stopPropagation());
  grip.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    block.draggable = false;
    const y0 = event.clientY;
    const tall0 = parseFloat(block.style.height) || 22;
    const step = HOUR_PX / 4;
    let moved = false;
    grip.setPointerCapture(event.pointerId);
    const move = (ev) => {
      const dy = ev.clientY - y0;
      if (!moved && Math.abs(dy) < 4) return;
      moved = true;
      state.dragging = true;               // no redraw under her hand
      block.classList.add("pulling");
      const tall = Math.max(step - 2, tall0 + Math.round(dy / step) * step);
      block.style.height = tall + "px";
      const span = block.querySelector(".tg-item-time");
      const mins = Math.max(15, Math.round((item.end - item.start + Math.round(dy / step) * 15) / 15) * 15);
      if (span) span.textContent = clockWords(hhmm(item.start)) + " to " + clockWords(hhmm(item.start + mins));
    };
    const up = (ev) => {
      grip.removeEventListener("pointermove", move);
      grip.removeEventListener("pointerup", up);
      grip.removeEventListener("pointercancel", up);
      block.classList.remove("pulling");
      block.draggable = true;
      state.dragging = false;
      state.calStale = false;
      if (!moved) return;
      const quarters = Math.round((ev.clientY - y0) / step);
      const mins = Math.max(15, item.end - item.start + quarters * 15);
      sendTime(day, item.line.raw, timeSpan(item.start, item.start + mins));
    };
    grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", up);
    grip.addEventListener("pointercancel", up);
  });
}

function timedBlock(item, day, past) {
  const top = item.start / 60 * HOUR_PX;
  const tall = Math.max(22, (item.end - item.start) / 60 * HOUR_PX - 2);
  const width = 100 / item.lanes;
  const isEvent = item.kind === "event";
  // 2026-10-19d: "i also want the time for when tasks occurs". Tall enough
  // for two lines: the name on top (wrapping), the time under it.
  const short = (item.end - item.start) / 60 * HOUR_PX < 36;
  const block = el(past ? "div" : "button", "tg-item" + (isEvent ? " event" : "") + (short ? " short" : ""));
  if (!past) block.type = "button";
  // 2026-10-18b: an event she coloured keeps its colour; a subject line its subject's.
  if (isEvent && eventColour(item.event.color)) { block.classList.add("coloured"); block.style.setProperty("--ev", item.event.color); }
  if (!isEvent && item.line) applySubject(block, item.line);
  if (!isEvent && item.line && ghostPick(day, item.line.raw)) block.classList.add("moving");   // 2026-10-18f
  block.style.top = top + "px";
  block.style.height = tall + "px";
  block.style.left = "calc(" + (item.lane * width) + "% + 2px)";
  block.style.width = "calc(" + width + "% - 4px)";
  const when = clockWords(hhmm(item.start)) + (isEvent && item.event.end ? " to " + clockWords(item.event.end)
    : !isEvent ? " to " + clockWords(hhmm(item.end)) : "");   // 2026-10-19d: start and end
  block.append(el("span", "tg-item-name", isEvent ? item.label : lineLabel(item.label)), el("span", "tg-item-time", when));
  if (!isEvent && item.line) {                     // 2026-10-21f: its steps, and the one she's on
    const st = stepsLeft(stepsOf(state.pages[day], item.line.raw));
    if (st.all) block.append(el("span", "tg-item-steps", st.done + "/" + st.all + (st.nextText ? " \u00b7 " + st.nextText : " \u00b7 all done")));
    if (flowOn(day, item.line.raw)) block.classList.add("flow-on");
  }
  if (item.lanes > 1) block.classList.add("narrow");        // 2026-10-19: the name first
  // 2026-10-19e: the icons came off the task; a click opens its card.
  if (!isEvent) {
    block.dataset.day = day; block.dataset.raw = item.line.raw;
    block.dataset.start = String(item.start);           // 2026-10-21g: for making room
    const li = landing(day, item.line.raw);
    if (li >= 0) { block.classList.add("landing"); block.style.setProperty("--i", String(li)); }
    if ((state.calMulti || []).some((m) => m.key === day + "|" + item.line.raw)) block.classList.add("multi");
  }
  if (!isEvent && item.line && item.line.locked) {      // 2026-10-16e
    block.classList.add("locked");
    block.prepend(icon("lock"));
  }
  if (past) return block;
  if (isEvent) {
    block.title = "Press to rename. Drag to move it. Pull its bottom to make it longer.";
    if (state.calEventPick && state.calEventPick.id === item.event.id) block.classList.add("picked");
    eventPointer(block, item, day);       // 2026-10-17b
    return block;
  }
  const raw = item.line.raw;
  const picked = state.calPick && state.calPick.text === raw && state.calPick.from === day;
  if (picked) block.classList.add("picked");
  block.draggable = true;
  block.title = "Drag to another time or day. Drag it to the top to take its time off. Pull its bottom to make it longer.";
  taskPull(block, item, day);                // 2026-10-19
  block.addEventListener("click", (ev) => {
    // 2026-10-20c: "i cant MASS DRAG STUFF". Shift or Ctrl click picks several
    // on the hours too; drag one of them and they all come.
    if ((ev.shiftKey || ev.ctrlKey || ev.metaKey) && item.line && !item.line.repeat) { state.calInfo = null; toggleMulti(raw, day); return; }
    state.calPick = picked ? null : { text: raw, from: day, timed: true };
    state.calSaid = "";
    state.calInfo = picked ? null : { day, raw, line: item.line, timed: true, start: item.start, end: item.end,
                                      rect: block.getBoundingClientRect() };   // 2026-10-19e
    drawCalendar();
  });
  block.addEventListener("dragstart", (event) => {
    state.dragging = true;
    state.calDrag = { text: raw, from: day, timed: true };
    state.calDrag.many = dragAll(state.calDrag);       // 2026-10-19l
    if (state.calDrag.many && state.calDrag.many.length > 1) stackGhost(event, state.calDrag.many);   // 2026-10-21g
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", raw);
    block.classList.add("dragged");
  });
  block.addEventListener("dragend", () => {
    state.dragging = false;
    state.calDrag = null;
    document.querySelectorAll(".over").forEach((d) => d.classList.remove("over"));
    if (state.calStale) { state.calStale = false; drawCalendar(); }
  });
  return block;
}

function drawTimes(box, days, found, now, pick) {
  const nowMs = Date.now();
  const cells = calendarCells(days, found, state.moves, state.exams, state.tasks, now, 0, state.swaps, locksNow(found), state.pendingDays);
  const times = mergedTimes(found, state.timesWaiting, nowMs);
  const events = eventsNow(found, nowMs);          // 2026-10-17b: with her edits
  // 2026-10-21g: "delete ... takes too long to respond". A task being deleted
  // goes off the hours at once (it only faded in the no-time row before, and
  // a timed one stayed put till the laptop had it).
  const cols = cells.map((cell) => ({ cell, ...timeColumn(cell.lines.filter((l) => !deleting(cell.day, l.raw)), cell.day, times, events) }));
  const wrap = el("div", "tg");
  wrap.style.setProperty("--days", String(days.length));
  wrap.style.setProperty("--hour", HOUR_PX + "px");
  if (HOUR_PX > 48) wrap.classList.add("zoomed");           // 2026-10-19c
  const head = el("div", "tg-row tg-head");
  head.append(el("div", "tg-gutter"));
  cols.forEach(({ cell }) => {
    const h = el("div", "tg-dayhead" + (cell.today ? " today" : "") + (cell.past ? " past" : "") +
      (state.calSwap === cell.day ? " swapping" : ""));
    h.append(el("span", "plan-name", cell.name), el("span", "tg-date", String(cell.date)));
    // 2026-10-19e: "now its TOO CLUTTERED". Swap, Flexible and +30 are in
    // one little menu on the day; only a swap in progress shows its button.
    if (!cell.past) h.append(state.calSwap ? swapButton(cell) : dayMenuButton(cell, found));
    head.append(h);
  });
  const top = el("div", "tg-row tg-top");
  top.append(el("div", "tg-gutter tg-label", "no time"));
  cols.forEach(({ cell, untimed }) => {
    const c = el("div", "tg-alld" + (cell.past ? " past" : ""));
    cell.tests.forEach((test) => c.append(el("p", "plan-mark test", test)));
    cell.due.forEach((name) => c.append(el("p", "plan-mark due", "Due: " + name)));
    untimed.forEach((item) => {
      if (item.kind === "event") {
        const chip = button(item.event.title, "plan-mark event", () => {
          state.calEventPick = item.event; drawCalendar();
        });
        if (eventColour(item.event.color)) { chip.classList.add("coloured"); chip.style.setProperty("--ev", item.event.color); }
        if (cell.past) chip.disabled = true;
        else eventChipDrag(chip, item.event);     // 2026-10-18
        c.append(chip);
        return;
      }
      if (item.kind === "gap") return;
      c.append(calLine(item, cell.day, cell.past, pick));
    });
    if (!cell.past) c.append(addTaskBox(cell.day));     // 2026-10-17b
    if (!cell.past) timesDrop(c, cell.day, false);
    top.append(c);
  });
  const scroll = el("div", "tg-scroll");
  const body = el("div", "tg-row tg-body");
  const labels = el("div", "tg-gutter tg-hours");
  // 2026-10-19c: zoomed in, every half hour (or quarter) has its label.
  const per = HOUR_PX >= 192 ? 4 : HOUR_PX >= 96 ? 2 : 1;
  for (let m = 0; m < 24 * 60; m += 60 / per) {
    const lab = el("div", "tg-hour" + (m % 60 ? " part" : ""), m ? clockWords(hhmm(m)) : "");
    if (per > 1) lab.style.height = (HOUR_PX / per) + "px";
    labels.append(lab);
  }
  body.append(labels);
  cols.forEach(({ cell, timed }) => {
    const col = el("div", "tg-col" + (cell.past ? " past" : "") + (cell.today ? " today" : ""));
    col.dataset.day = cell.day;            // 2026-10-17b: an event dragged across
    timed.forEach((item) => col.append(timedBlock(item, cell.day, cell.past)));
    // 2026-10-21f: the blue dashes between tasks: press one to put a task there.
    if (!cell.past) {
      const nowMin = cell.today ? now.getHours() * 60 + now.getMinutes() : -1;
      insertMarks(timed.filter((i) => i.kind !== "event" && i.line)).forEach((m) => {
        if (m < nowMin - 30) return;              // long gone today
        col.append(insertDash(cell.day, m));
      });
      if (state.calInsert && state.calInsert.day === cell.day) col.append(insertBox(cell.day, state.calInsert.at));
    }
    if (cell.today) {
      const line = el("div", "tg-now");
      line.style.top = ((now.getHours() * 60 + now.getMinutes()) / 60 * HOUR_PX) + "px";
      col.append(line);
    }
    if (!cell.past) timesDrop(col, cell.day, true);
    if (!cell.past) boxSelect(col, wrap);       // 2026-10-19
    body.append(col);
  });
  scroll.append(body);
  // 2026-10-19d: "the large/small button for the size to be increasable and
  // in the bottom right corner of the calendar". Floating, with more sizes.
  const zoom = el("div", "tg-zoom");
  const zo = iconButton("zoomout", "Zoom out (Ctrl + scroll works too)", () => zoomHours(-1));
  const zi = iconButton("zoomin", "Zoom in (Ctrl + scroll works too)", () => zoomHours(1));
  zo.disabled = HOUR_PX <= ZOOMS[0];
  zi.disabled = HOUR_PX >= ZOOMS[ZOOMS.length - 1];
  zoom.append(zo, el("span", "tg-zoom-size", Math.round(HOUR_PX / 48 * 100) + "%"), zi);
  wrap.append(head, top, scroll, zoom);
  box.append(wrap);
  // Opens at the first thing with a time; after that, stays where she left it.
  const key = days.join();
  const fresh = state.calScrollKey !== key;
  state.calScrollKey = key;
  // 2026-10-16e: never above her earliest time (the lock).
  const floor = scrollFloor(cols, state.calHoursLocked ? CAL_LOCK_HOUR : 0);
  // 2026-10-17b: opens where now is (the line), not the first timed thing.
  const want = Math.max(floor, fresh ? nowScroll(cols, now, 8) : state.calScrollTop);
  state.calScrollTop = want;
  requestAnimationFrame(() => {
    if (!scroll.isConnected) return;     // redrawn already: the new one does it
    scroll.scrollTop = want;
    scroll.addEventListener("scroll", () => {
      if (floor && scroll.scrollTop < floor) scroll.scrollTop = floor;
      state.calScrollTop = scroll.scrollTop;
    });
  });
}

// 2026-10-16m: the "Do 1 from [LIST]" card dropped on a day. The line
// goes on that day; the laptop puts it there in a few seconds.
function pickToDay(pick, to, at) {
  const now = new Date();
  state.calPick = null;
  if (to === BANK || to === BANK_PICK) return Promise.resolve(false);
  const problem = moveProblem(pick.text, BANK_PICK, to, now);
  if (problem) { state.calSaid = problem; drawCalendar(); return Promise.resolve(false); }
  // 2026-10-18f: it shows on the day (and at its hour) straight away.
  // 2026-10-19c: "do [x] from": x cards, half an hour apart on the hours.
  const count = Math.max(1, Math.min(10, Number(pick.count) || 1));
  const had = pickCount(allDays(state.alldays), to, pick.text);
  // The names the laptop will give them ("(2)", "(3)" when there's one
  // already), each at its own time, so the faded ones sit where they'll be.
  const base = String(pick.text).replace(/\s\(\d+\)$/, "");
  const nameOf = (i) => (had === 0 && count === 1 ? base : base + " (" + (had + i + 1) + ")");
  const span = timeParts(at);
  const length = span && span.end !== null ? span.end - span.start : 30;
  const ghosts = Array.from({ length: count }, (_, i) => ({ text: nameOf(i), to, had: had + i, atMs: Date.now() }));
  state.picksWaiting = state.picksWaiting.concat(ghosts);
  if (at) {
    ghosts.forEach((g, i) => {
      const s = (span ? span.start : minutesOf(at)) + i * length;
      const when = span && span.end !== null ? timeSpan(s, s + length) : hhmm(s);
      state.timesWaiting = state.timesWaiting.filter((t) => t.key !== to + "|" + g.text);
      state.timesWaiting.push({ key: to + "|" + g.text, at: when, atMs: Date.now() });
    });
  }
  state.calSaid = (count > 1 ? count + " \u00d7 " : "") + "\u201c" + lineLabel(pick.text) + "\u201d " + (count > 1 ? "are" : "is") +
    " on " + dayHead(to, now) + (at ? " from about " + clockWords(at) : "") +
    ". Faded till the laptop has " + (count > 1 ? "them" : "it") + " (a few seconds while the tutor is open).";
  drawCalendar();
  return sendEdit({ kind: "bank_pick", text: pick.text, from: BANK, to, time: at || "", count }).then((sent) => {
    if (sent) return true;
    state.picksWaiting = state.picksWaiting.filter((p) => !ghosts.includes(p));
    state.calSaid = "Couldn't send that. Are you online?";
    drawCalendar();
    return false;
  });
}
function ghostPick(day, raw) {
  return state.picksWaiting.some((p) => p.to === day && p.text === raw);
}

// 2026-10-21f: the calendar and the bank side by side (bank left or right),
// with a grip between them to pull the bank wider or narrower.
function dockBank(box, main, where, found, pick) {
  if (where === "bottom") { box.append(main); return; }
  const dock = el("div", "cal-dock dock-" + where);
  const side = el("aside", "cal-side");
  const hidden = Boolean(recall("tutor-bank-hidden", false));
  const width = bankWidth(state.bankW, window.innerWidth);
  if (hidden) side.classList.add("shut");
  else side.style.width = width + "px";
  drawBank(side, found, pick, where);
  const grip = el("div", "bank-grip");
  grip.title = "Pull to make the task bank wider or narrower (double click: back to normal)";
  grip.setAttribute("role", "separator");
  grip.setAttribute("aria-orientation", "vertical");
  grip.addEventListener("dblclick", () => { state.bankW = 340; keep("tutor-bank-width", 340); drawCalendar(); });
  grip.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || hidden) return;
    event.preventDefault();
    const x0 = event.clientX;
    const w0 = side.getBoundingClientRect().width;
    grip.setPointerCapture(event.pointerId);
    grip.classList.add("pulling");
    state.dragging = true;              // no redraw under her hand
    const move = (ev) => {
      const dx = ev.clientX - x0;
      side.style.width = bankWidth(where === "right" ? w0 - dx : w0 + dx, window.innerWidth) + "px";
    };
    const up = () => {
      grip.removeEventListener("pointermove", move);
      grip.removeEventListener("pointerup", up);
      grip.removeEventListener("pointercancel", up);
      grip.classList.remove("pulling");
      state.dragging = false;
      state.bankW = bankWidth(parseFloat(side.style.width), window.innerWidth);
      keep("tutor-bank-width", state.bankW);
      if (state.calStale) { state.calStale = false; drawCalendar(); }
    };
    grip.addEventListener("pointermove", move);
    grip.addEventListener("pointerup", up);
    grip.addEventListener("pointercancel", up);
  });
  if (hidden) grip.classList.add("off");
  if (where === "left") dock.append(side, grip, main); else dock.append(main, grip, side);
  box.append(dock);
}

function drawBank(box, found, pick, where) {
  // 2026-10-15c: "drag the tasks to a box OUTSIDE ... a tasks bank".
  // 2026-10-17: "this is flippin terrible?? ... what i meant were
  // collapsible layers ... like u can view 3 at a time and click to
  // collapse and scroll down to see the rest of the subjects." So: every
  // list is a card, three across; press its name to fold it. Inside, a
  // little heading ("mr khan") folds its lines too (folded to start with).
  // The bank scrolls for the rest.
  const bankBox = el("section", "plan-day plan-bank");
  bankBox.setAttribute("aria-label", "Task bank");
  // 2026-10-20b: "ability to also hide task bank".
  const bankHidden = Boolean(recall("tutor-bank-hidden", false));
  const bankTop = el("div", "plan-check-top");
  const bankFold = button(bankHidden ? "Show" : "Hide", "plan-check-fold", () => { keep("tutor-bank-hidden", !bankHidden); drawCalendar(); });
  bankFold.title = bankHidden ? "Show the task bank" : "Hide the task bank";
  bankTop.append(el("p", "plan-head", "Task bank"), bankFold);
  // 2026-10-21f: where it sits. Not on a phone (it's always at the bottom there).
  if (window.innerWidth >= 820) {
    const place = chipRow("ring-switch bank-place", "Where the task bank sits", BANK_DOCKS, where || "bottom", (value) => {
      state.bankDock = value; keep("tutor-bank-dock", value);
      if (bankHidden) keep("tutor-bank-hidden", false);
      state.bankScroll = 0; drawCalendar();
    });
    place.title = "Put the task bank on the left, at the bottom or on the right";
    bankTop.append(place);
  }
  bankBox.append(bankTop);
  if (bankHidden) { bankBox.classList.add("bank-hidden"); box.append(bankBox); return; }
  // 2026-10-29: her lists and the colours she picked (a list she just made
  // or recoloured shows at once; the laptop's copy takes over when it has it).
  const mineLists = { ...((found && found.lists) || {}) };
  Object.keys(state.listsWaiting).forEach((n) => { if (n in mineLists) delete state.listsWaiting[n]; else mineLists[n] = state.listsWaiting[n]; });
  Object.keys(state.colourWaiting).forEach((n) => { if (mineLists[n] === state.colourWaiting[n]) delete state.colourWaiting[n]; else mineLists[n] = state.colourWaiting[n]; });
  setListColours(mineLists);
  bankBox.append(bankActions(found, mineLists));
  const tabs = bankTabs(withMoves(found, state.moves).get(BANK) || []);
  bankListNames(found, mineLists).forEach((name) => tabs.push({ name, lines: [], mine: true }));
  if (!tabs.length) bankBox.append(el("p", "muted", "Your Subjects lists show here. You can also drag a task here to keep it for later, off every day."));
  const grid = el("div", "bank-grid");
  tabs.forEach((tab) => {
    const shut = state.bankShut.has(tab.name);
    const card = el("section", "bank-sub" + (shut ? " shut" : ""));
    const colour = subjectColour(tab.name);          // 2026-10-18b
    if (colour) { card.classList.add("subj"); card.style.setProperty("--subj", colour); }
    const count = tab.lines.filter((l) => !String(l.text).trim().startsWith(">")).length;
    const head = button("", "bank-sub-head", () => {
      if (shut) state.bankShut.delete(tab.name); else state.bankShut.add(tab.name);
      keep("tutor-bank-shut", [...state.bankShut]);
      drawCalendar();
    });
    head.setAttribute("aria-expanded", String(!shut));
    head.title = shut ? "Open " + tab.name : "Fold " + tab.name;
    head.append(el("span", "fold-arrow" + (shut ? "" : " open"), ""), el("span", "bank-sub-name", tab.name),
      el("span", "bank-count", String(count)));
    card.append(head);
    if (!shut) {
      card.append(listColourBar(tab.name, mineLists));
      if (tab.lines.length) card.append(pickCard(tab.name));
      else card.append(el("p", "muted bank-empty", "Nothing in this list yet."));
      // The lines, with each little heading's lines under it, folded.
      const rows = dayLines(tab.lines, BANK).filter((l) => l.kind !== "gap");
      let i = 0;
      while (i < rows.length) {
        const group = String((tab.lines[i] || {}).group || "");
        let j = i;
        while (j < rows.length && String((tab.lines[j] || {}).group || "") === group) j++;
        const target = group ? el("div", "bank-group-lines") : card;
        if (group) {
          const key = tab.name + "|" + group;
          const open = state.bankGroupsOpen.has(key);
          const gh = button("", "bank-group-head", () => {
            if (open) state.bankGroupsOpen.delete(key); else state.bankGroupsOpen.add(key);
            keep("tutor-bank-groups", [...state.bankGroupsOpen]);
            drawCalendar();
          });
          gh.setAttribute("aria-expanded", String(open));
          gh.append(el("span", "fold-arrow" + (open ? " open" : ""), ""), el("span", "", group),
            el("span", "bank-count", String(j - i)));
          card.append(gh);
          if (open) card.append(pickCard(pickName(tab.name, group), true));    // 2026-10-19c
          if (open) card.append(target);
        }
        for (let k = i; k < j; k++) {
          const line = rows[k];
          const item = calLine(line, BANK, false, pick);
          const worth = Number((tab.lines[k] || {}).minutes) || 0;
          if (worth && line.kind === "line" && !line.sub) item.append(el("span", "bank-worth", worth + " min"));
          target.append(item);
        }
        i = j;
      }
      card.append(addTaskBox("", tab.name));     // 2026-10-17b
    }
    grid.append(card);
  });
  const comingUp = ((found && found.revision) || []);
  if (comingUp.length) grid.append(revisionCard(comingUp));         // 2026-10-29
  if (tabs.length) grid.prepend(generalPick(tabs));       // 2026-10-19c
  if (tabs.length || comingUp.length) bankBox.append(grid);
  // 2026-10-21f: "if i add a new task, it will not reset my position on how
  // far ive scrolled on it". Every redraw puts the bank back where she was.
  grid.addEventListener("scroll", () => { if (grid.isConnected) state.bankScroll = grid.scrollTop; }, { passive: true });   // a grid just taken off reads 0
  const back = state.bankScroll || 0;
  if (back) requestAnimationFrame(() => { if (grid.isConnected) grid.scrollTop = back; });
  calDrop(bankBox, BANK, pick);
  box.append(bankBox);
}

// 2026-10-29: "save task bank and clear it" and "make new sublists and
// choose colours". Save keeps a copy (on the laptop too, as a text file).
// Clear saves first, then empties the bank. Nothing is ever lost: the copy
// has Restore. Two presses for Clear (Ctrl+click skips the second).
let bankArmed = null;
// 2026-10-30: "save and clear doesnt work". The laptop's tutor hadn't been
// restarted since v94, so it threw these away. Now the page says so
// instead of saying "Saving" and nothing happening.
const LAPTOP_OLD_WORDS = "The tutor on your laptop needs a Restart first (its Restart button). Then press this again.";
function laptopTooOld() {
  if (!state.alldays) return false;
  try { const f = allDays(state.alldays); return Boolean(f) && !f.banksOk; } catch (error) { return false; }
}
function bankActions(found, mineLists) {
  const bar = el("div", "bank-actions");
  const saves = (found && found.saves) || [];
  const said = (words) => { state.calSaid = words; drawCalendar(); };
  const save = button("Save bank", "quiet bank-save", () => {
    if (laptopTooOld()) { said(LAPTOP_OLD_WORDS); return; }
    sendEdit({ kind: "bank_save", clear: false });
    said("Saving a copy of the bank. It shows under Saved copies in a few seconds.");
  });
  save.title = "Keep a copy of everything in the bank, as it is now";
  const key = "bank-clear";
  const armed = Boolean(bankArmed && bankArmed.key === key && Date.now() < bankArmed.until);
  const clear = button(armed ? "Sure? Save and clear" : "Save and clear", "quiet bank-clear" + (armed ? " armed" : ""), (e) => {
    if (laptopTooOld()) { bankArmed = null; said(LAPTOP_OLD_WORDS); return; }
    if ((e && (e.ctrlKey || e.metaKey || e.shiftKey)) || armed) {
      bankArmed = null;
      sendEdit({ kind: "bank_save", clear: true });
      said("Saved a copy and clearing the bank. Your Subjects box is not changed. Restore it any time from Saved copies.");
      return;
    }
    bankArmed = { key, until: Date.now() + 4000 };
    state.calSaid = "Save a copy, then empty the bank? Press again to be sure (Ctrl+click skips this).";
    drawCalendar();
    setTimeout(() => { if (bankArmed && Date.now() >= bankArmed.until) { bankArmed = null; drawCalendar(); } }, 4100);
  });
  clear.title = armed ? "Press again: a copy is saved, then the bank is emptied" : "Keep a copy, then empty the bank. Nothing is lost, you can restore it";
  const copies = button("Saved copies" + (saves.length ? " (" + saves.length + ")" : ""), "quiet bank-copies", () => { state.savesOpen = !state.savesOpen; drawCalendar(); });
  copies.setAttribute("aria-expanded", String(state.savesOpen));
  const make = button("+ New list", "quiet bank-newlist", () => {
    state.listForm = state.listForm ? null : { name: "", colour: LIST_SWATCHES[0] };
    drawCalendar();
  });
  bar.append(save, clear, copies, make);
  if (state.listForm) bar.append(newListForm(mineLists));
  if (state.savesOpen) {
    const panel = el("div", "bank-saves");
    if (!saves.length) panel.append(el("p", "muted", "No saved copies yet. Press Save bank to keep one."));
    saves.forEach((one) => {
      const row = el("div", "bank-save-row");
      row.append(el("span", "bank-save-at", one.at + " \u00b7 " + one.count + (one.count === 1 ? " task" : " tasks") + (one.cleared ? " \u00b7 cleared" : "")));
      const back = button("Restore", "quiet", () => {
        if (laptopTooOld()) { said(LAPTOP_OLD_WORDS); return; }
        sendEdit({ kind: "bank_restore", id: String(one.id) });
        said("Putting that copy back in the bank.");
      });
      back.title = "Put the tasks from this copy back in the bank";
      const down = button("Download", "quiet", () => {
        const blob = new Blob([bankSaveText(one)], { type: "text/plain" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = "task-bank-" + String(one.id) + ".txt";
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      });
      row.append(back, down);
      panel.append(row);
    });
    bar.append(panel);
  }
  return bar;
}

function swatchRow(current, onPick) {
  const row = el("div", "list-swatches");
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", "Colour");
  LIST_SWATCHES.forEach((c) => {
    const b = button("", "list-swatch" + (String(current).toLowerCase() === c.toLowerCase() ? " on" : ""), () => onPick(c));
    b.style.background = c;
    b.title = c;
    b.setAttribute("aria-label", "Colour " + c);
    b.setAttribute("aria-pressed", String(String(current).toLowerCase() === c.toLowerCase()));
    row.append(b);
  });
  return row;
}

function newListForm(mineLists) {
  const f = state.listForm;
  const form = el("div", "bank-newform");
  const input = el("input", "add-task-input list-name");
  input.placeholder = "List name (Fun stuff, Other commitments\u2026)";
  input.maxLength = 40;
  input.value = f.name;
  input.addEventListener("input", () => { f.name = input.value; });
  const make = () => {
    const name = f.name.replace(/\s+/g, " ").trim();
    if (!name) { state.calSaid = "Give the list a name first."; drawCalendar(); return; }
    const clash = Object.keys(mineLists).concat(bankTabs(withMoves(allDays(state.alldays), state.moves).get(BANK) || []).map((t) => t.name))
      .some((n) => n.toLowerCase() === name.toLowerCase());
    if (clash) { state.calSaid = "There's already a list called " + name + "."; drawCalendar(); return; }
    if (laptopTooOld()) { state.calSaid = LAPTOP_OLD_WORDS; drawCalendar(); return; }
    state.listsWaiting[name] = f.colour;
    sendEdit({ kind: "list_new", list: name, colour: f.colour });
    state.listForm = null;
    state.calSaid = "Made the list " + name + ". Drag tasks into it, or add one with its + button.";
    drawCalendar();
  };
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") make(); if (e.key === "Escape") { state.listForm = null; drawCalendar(); } });
  form.append(input, swatchRow(f.colour, (c) => { f.colour = c; drawCalendar(); }), button("Make list", "quiet bank-make", make));
  requestAnimationFrame(() => { if (input.isConnected && !input.value) input.focus({ preventScroll: true }); });
  return form;
}

// A small dot on each list to change its colour (a subject's too).
function listColourBar(name, mineLists) {
  const wrap = el("div", "list-colour");
  const now = subjectColour(name);
  const open = state.colourFor === name;
  const dot = button(open ? "Close" : "Colour", "quiet list-colour-btn", () => { state.colourFor = open ? "" : name; drawCalendar(); });
  if (now) dot.style.setProperty("--dot", now);
  dot.title = "Change this list's colour";
  dot.setAttribute("aria-expanded", String(open));
  wrap.append(dot);
  if (open) wrap.append(swatchRow(now, (c) => {
    if (laptopTooOld()) { state.colourFor = ""; state.calSaid = LAPTOP_OLD_WORDS; drawCalendar(); return; }
    state.colourWaiting[name] = c;
    sendEdit({ kind: "list_colour", list: name, colour: c });
    state.colourFor = "";
    drawCalendar();
  }));
  return wrap;
}

// 2026-10-29: "it should put each revision session scheduled there". The
// sessions the tutor has planned, from today on, in their subject's colour.
function revisionCard(items) {
  const card = el("section", "bank-sub bank-revision");
  card.append(el("p", "bank-sub-name", "Revision (" + items.length + ")"));
  const kinds = { deep: "Deep dive", practice: "Practice test", session: "Revision" };
  items.forEach((r) => {
    const when = new Date(r.day + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
    const what = (kinds[r.kind] || "Revision") + ": " + (r.subject || "your test") + (r.topic ? " (" + r.topic + ")" : "") + (r.minutes ? ", " + r.minutes + " min" : "");
    const row = el("p", "plan-line rev-line", "");
    row.append(el("span", "rev-day", when), el("span", "rev-what", what));
    const c = subjectColour(r.subject);
    if (c) { row.classList.add("subj"); row.style.setProperty("--subj", c); }
    row.title = "Planned for " + when + ". The tutor puts it on that day and asks you when it's time.";
    // 2026-10-30: "draggable task maybe but it would ask first". Drag it
    // onto another day; the page asks before it moves.
    if (r.id) {
      row.draggable = true;
      row.classList.add("rev-drag");
      row.title = "Planned for " + when + ". Drag it onto another day to move it (it asks first).";
      row.addEventListener("dragstart", (event) => {
        state.dragging = true;
        state.calDrag = { revision: r, what, from: r.day, text: what };
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", what);
      });
      row.addEventListener("dragend", () => {
        state.dragging = false;
        state.calDrag = null;
        document.querySelectorAll(".plan-day.over").forEach((d) => d.classList.remove("over"));
        if (state.calStale) { state.calStale = false; drawCalendar(); }
      });
    }
    card.append(row);
  });
  return card;
}

// 2026-10-30: a revision session let go on a day: the question first.
function revisionDropped(held, dayId) {
  if (dayId === held.revision.day) return;
  if (dayId < isoDay(new Date())) { state.calSaid = "That day's gone. Pick today or later."; drawCalendar(); return; }
  if (held.revision.exam && dayId > held.revision.exam) { state.calSaid = "That's after the test. Pick a day before it."; drawCalendar(); return; }
  state.revAsk = { r: held.revision, what: held.what, to: dayId };
  state.calSaid = "";
  drawCalendar();
}

// 2026-10-30: the question before a revision session moves.
function revisionAsk() {
  const ask = state.revAsk;
  const bar = el("div", "plan-bar rev-ask");
  const from = new Date(ask.r.day + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  const to = new Date(ask.to + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  bar.setAttribute("role", "alertdialog");
  bar.append(el("p", "plan-title", "Move " + ask.what + " from " + from + " to " + to + "?"),
    button("Move it", "quiet rev-yes", () => {
      state.revAsk = null;
      if (laptopTooOld()) { state.calSaid = LAPTOP_OLD_WORDS; drawCalendar(); return; }
      sendEdit({ kind: "revision_move", id: String(ask.r.id), to: ask.to });
      state.calSaid = "Moving it to " + to + ". The tutor asks you about it then.";
      drawCalendar();
    }),
    button("Keep it", "quiet rev-no", () => { state.revAsk = null; state.calSaid = "Left where it was."; drawCalendar(); }));
  return bar;
}

// "complete a task from [list] (optional if minimum worth x mins)": drag
// it onto a day (or press it, then Move here). The least is optional.
function pickCard(name, compact, count) {
  const least = compact ? "0" : state.bankLeast[name] || "0";
  const text = pickLine(name, least);
  const n = Math.max(1, Number(count) || 1);
  const card = el("div", "bank-pick" + (compact ? " small" : ""));
  const picked = state.calPick && state.calPick.from === BANK_PICK && state.calPick.text === text &&
    (Number(state.calPick.count) || 1) === n;
  const label = compact ? "Do 1 from here" : "Do " + n + " from " + lineLabel("do 1 from [" + name + "]").replace(/^Do 1 from /, "");
  const go = el("button", "plan-line bank-pick-line" + (picked ? " picked" : ""), label);
  go.type = "button";
  const tint = subjectColour(String(name).split("/")[0].trim());        // 2026-10-19c: a sublist too
  if (tint) { go.classList.add("subj"); go.style.setProperty("--subj", tint); }
  go.draggable = true;
  go.title = "Drag onto a day: that day gets \u201c" + text + "\u201d. Tick it there and the tutor asks which one you did.";
  go.setAttribute("aria-pressed", String(Boolean(picked)));
  go.addEventListener("click", () => {
    state.calPick = picked ? null : { text, from: BANK_PICK, count: n };
    state.calSaid = "";
    drawCalendar();
  });
  go.addEventListener("dragstart", (event) => {
    state.dragging = true;
    state.calDrag = { text, from: BANK_PICK, count: n };
    event.dataTransfer.effectAllowed = "copy";
    event.dataTransfer.setData("text/plain", text);
  });
  go.addEventListener("dragend", () => {
    state.dragging = false;
    state.calDrag = null;
    document.querySelectorAll(".plan-day.over").forEach((d) => d.classList.remove("over"));
    if (state.calStale) { state.calStale = false; drawCalendar(); }
  });
  if (compact) { go.title = "Drag onto a day: \u201c" + lineLabel(text) + "\u201d. Ticked there, the tutor asks which one from this list you did."; card.append(go); return card; }
  card.append(go, chipRow("bank-least", "At least worth", PICK_LEASTS, least, (value) => {
    state.bankLeast = { ...state.bankLeast, [name]: value };
    drawCalendar();
  }));
  return card;
}

// 2026-10-19c: "a general next to task bank that have drop downs for do [x]
// from [subjectname] and [list- optional]". One card at the front of the
// bank: how many, which subject, which of its little lists (or any). Drag
// it (or press it, then a day) like any "Do 1 from" card.
function generalPick(tabs) {
  const card = el("section", "bank-sub bank-general");
  card.append(el("p", "bank-sub-name", "Do some from\u2026"));
  const names = tabs.map((t) => t.name);
  const g = state.genPick = Object.assign({ n: 1, list: names[0] || "", sub: "" }, state.genPick || {});
  if (!names.includes(g.list)) { g.list = names[0] || ""; g.sub = ""; }
  const tab = tabs.find((t) => t.name === g.list);
  const subs = [...new Set(((tab && tab.lines) || []).map((l) => String(l.group || "").trim()).filter(Boolean))];
  if (!subs.includes(g.sub)) g.sub = "";
  const pickOne = (label, values, current, onPick) => {
    const s = document.createElement("select");
    s.setAttribute("aria-label", label);
    s.title = label;
    values.forEach(([v, w]) => { const o = el("option", "", w); o.value = v; if (String(v) === String(current)) o.selected = true; s.append(o); });
    s.addEventListener("change", () => { onPick(s.value); keep("tutor-gen-pick", state.genPick); drawCalendar(); });
    return s;
  };
  const row = el("div", "gen-row");
  row.append(el("span", "muted", "Do"),
    pickOne("How many", [1, 2, 3, 4, 5].map((v) => [v, String(v)]), g.n, (v) => { g.n = Number(v) || 1; }),
    el("span", "muted", "from"),
    pickOne("Subject", names.map((v) => [v, v]), g.list, (v) => { g.list = v; g.sub = ""; }));
  card.append(row);
  if (subs.length) {
    const row2 = el("div", "gen-row");
    row2.append(el("span", "muted", "list"), pickOne("Which list in it (optional)", [["", "Any"]].concat(subs.map((v) => [v, v])), g.sub, (v) => { g.sub = v; }));
    card.append(row2);
  }
  if (g.list) {
    const one = pickCard(pickName(g.list, g.sub), true, g.n);
    one.classList.remove("small");
    const b = one.querySelector("button");
    b.textContent = "Do " + g.n + " from " + lineLabel(pickLine(pickName(g.list, g.sub), 0)).replace(/^Do 1 from /, "");
    b.title = "Drag onto a day (or an hour): " + g.n + (g.n > 1 ? " cards" : " card") + ". Ticked there, the tutor asks which one you did.";
    card.append(one);
  }
  const colour = subjectColour(g.list);
  if (colour) { card.classList.add("subj"); card.style.setProperty("--subj", colour); }
  return card;
}

// One line on the calendar or in the bank: drag it, or press it to pick it.
function calLine(line, dayId, past, pick) {
  const head = line.kind === "head";
  // 2026-10-19c: "no option on website to say a task is done either". A done
  // line can be pressed to untick it.
  if (line.done && !past && !line.sub && !head && dayId !== BANK) {
    const done = button(lineLabel(line.text), "plan-line done", () => markDone(dayId, line.raw, false));
    done.title = "Done. Press to untick it.";
    applySubject(done, line);
    return done;
  }
  if (deleting(dayId, line.raw)) {                    // 2026-10-18e
    const gone = el("p", "plan-line deleting", (line.sub ? "> " : "") + line.text);
    gone.title = "Deleting. The laptop takes it off in a few seconds.";
    return gone;
  }
  const can = !past && !line.done && !line.sub;
  const picked = pick && pick.text === line.raw && pick.from === dayId;
  const item = el(can ? "button" : "p", "plan-line" + (head ? " head" : "") + (line.done ? " done" : "") +
    (line.sub ? " sub" : "") + (line.optional ? " optional" : "") + (line.fun ? " fun" : "") +
    (line.bold ? " bold" : "") + (line.moving || ghostPick(dayId, line.raw) ? " moving" : "") + (picked ? " picked" : "") +
    (line.repeat ? " repeat" : "") + (line.locked ? " locked" : ""),
    (line.sub ? "> " : "") + line.text);
  if (line.locked) item.prepend(icon("lock"));
  if (!line.head) applySubject(item, line);      // 2026-10-18b
  if (!head && !line.sub) {                      // 2026-10-19
    if (item.firstChild && item.firstChild.nodeType === 3) item.firstChild.textContent = lineLabel(line.text);
    else if (item.lastChild && item.lastChild.nodeType === 3) item.lastChild.textContent = lineLabel(line.text);
    if (can && dayId !== BANK) { item.dataset.day = dayId; item.dataset.raw = line.raw; }
    const li = can && dayId !== BANK ? landing(dayId, line.raw) : -1;     // 2026-10-21g
    if (li >= 0) { item.classList.add("landing"); item.style.setProperty("--i", String(li)); }

  }
  if (!head && !line.sub && dayId !== BANK) {   // 2026-10-21f: its steps
    const st = stepsLeft(stepsOf(state.pages[dayId], line.raw));
    if (st.all) item.append(el("span", "line-steps", " " + st.done + "/" + st.all));
    if (flowOn(dayId, line.raw)) item.classList.add("flow-on");
  }
  if (line.repeat) item.title = "Comes back every day. It lands on this day's list on the day.";
  if (!can) return item;
  item.type = "button";
  // 2026-10-17: a repeat can be pressed (to stop it), not dragged.
  item.draggable = !line.repeat;
  item.setAttribute("aria-pressed", String(Boolean(picked)));
  item.title = head ? "Drag it to another day and the lines under it go too"
    : "Drag to another day or the bank, or press to pick it (and lock it to this day)";
  if ((state.calMulti || []).some((m) => m.key === dayId + "|" + line.raw)) item.classList.add("multi");
  item.addEventListener("click", (ev) => {
    // 2026-10-18c: shift-click picks several at once (to repeat or bank them).
    if ((ev.shiftKey || ev.ctrlKey || ev.metaKey) && !line.repeat) { toggleMulti(line.raw, dayId); return; }   // 2026-10-20c: Ctrl too
    state.calPick = picked ? null : { text: line.raw, from: dayId, repeat: Boolean(line.repeat) };
    state.calDelete = null;
    state.calSaid = "";
    state.calRepeat = null;
    // 2026-10-19e: "i click on it and a description of tasks like google".
    state.calInfo = picked || dayId === BANK ? null : { day: dayId, raw: line.raw, line, timed: false, rect: item.getBoundingClientRect() };
    drawCalendar();
  });
  item.addEventListener("dragstart", (event) => {
    if (line.repeat) { event.preventDefault(); return; }
    state.dragging = true;
    state.calDrag = { text: line.raw, from: dayId };
    state.calDrag.many = dragAll(state.calDrag);       // 2026-10-19l
    if (state.calDrag.many && state.calDrag.many.length > 1) stackGhost(event, state.calDrag.many);   // 2026-10-21g
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", line.raw);
    item.classList.add("dragged");
  });
  item.addEventListener("dragend", () => {
    state.dragging = false;
    state.calDrag = null;
    item.classList.remove("dragged");
    document.querySelectorAll(".plan-day.over").forEach((d) => d.classList.remove("over"));
    if (state.calStale) { state.calStale = false; drawCalendar(); }
  });
  return item;
}

// A day (or the bank) that a line can be dropped on.
function calDrop(target, dayId, pick) {
  if (dayId !== BANK) target.dataset.pasteDay = dayId;    // 2026-10-19b: Ctrl+V lands here
  target.addEventListener("dragover", (event) => {
    if (!state.calDrag || state.calDrag.from === dayId) return;
    if (state.calDrag.from === BANK_PICK && dayId === BANK) return;   // 2026-10-16m
    if (state.calDrag.event && dayId === BANK) return;                 // 2026-10-18
    if (state.calDrag.revision && dayId === BANK) return;              // 2026-10-30
    event.preventDefault();
    event.dataTransfer.dropEffect = state.calDrag.from === BANK_PICK ? "copy" : "move";   // 2026-10-18f
    target.classList.add("over");
  });
  target.addEventListener("dragleave", (event) => {
    if (!target.contains(event.relatedTarget)) target.classList.remove("over");
  });
  target.addEventListener("drop", (event) => {
    event.preventDefault();
    const held = state.calDrag;
    state.dragging = false; state.calDrag = null; state.calStale = false;
    if (held && held.event) { if (dayId !== BANK) eventDropped(held.event, dayId, ""); return; }   // 2026-10-18
    if (held && held.revision) { if (dayId !== BANK) revisionDropped(held, dayId); return; }   // 2026-10-30: asks first
    if (held && held.many) moveMany(held, dayId);      // 2026-10-19l
    else if (held) moveLine(held, dayId);
  });
  if (pick && !pick.repeat && pick.from !== dayId && !(pick.from === BANK_PICK && dayId === BANK)) {
    target.append(button(dayId === BANK ? "Put in the bank" : "Move here", "plan-here", () => moveLine(pick, dayId)));
  }
}

// 2026-10-18: the plan check. "i can choose how many i want to finish by
// what date. then itll say with the current plan setup ... u will have [x]
// tasks leftover from whatever lists". One row a list: how many are in it,
// "Finish [n] by [date]", and what the days up to then have on them.
function drawPlanCheck(box, found) {
  const now = new Date();
  // Goals she's just set win until the laptop has them (or 2 min).
  const goals = { ...(found.goals || {}) };
  state.goalsWaiting.forEach((g, name) => {
    const real = goals[name];
    if (Date.now() - g.atMs > 120000 || (real && real.count === g.count && real.by === g.by) ||
        (!real && !g.count)) { state.goalsWaiting.delete(name); return; }
    if (g.count) goals[name] = { count: g.count, by: g.by }; else delete goals[name];
  });
  const check = planCheck({ ...found, goals }, now);
  // 2026-10-18: "PLAN CHECK should have a hide button". Hidden, it's one
  // line: its name and what it says.
  const shut = Boolean(recall("tutor-plan-shut", false));
  const card = el("section", "plan-check" + (shut ? " shut" : ""));
  const head = el("div", "plan-check-top");
  // 2026-10-18b: the old arrow was too small to read as a button. A plain
  // word on the right: "Hide" or "Show".
  const fold = button(shut ? "Show" : "Hide", "plan-check-fold", () => { keep("tutor-plan-shut", !shut); drawCalendar(); });
  fold.title = shut ? "Show the plan check" : "Hide the plan check";
  fold.setAttribute("aria-expanded", String(!shut));
  head.append(el("p", "plan-head", "Plan check"), fold);
  card.append(head, el("p", "plan-check-says" + (check.total ? " short" : ""), check.words));
  if (shut) { box.append(card); return; }
  // 2026-10-18b: "i want to mass set the date for x amount to be done for
  // all of them". One count and one date, put on every list at once (a
  // list never gets more than it has open).
  const all = el("div", "plan-check-all");
  const allCount = document.createElement("input");
  allCount.type = "number"; allCount.min = "1";
  allCount.placeholder = "How many";
  allCount.setAttribute("aria-label", "How many from every list");
  const allBy = document.createElement("input");
  allBy.type = "date"; allBy.min = isoDay(now);
  allBy.setAttribute("aria-label", "By when, for every list");
  const allGo = button("Set for all lists", "plan-check-all-go", () => {
    const n = Math.max(0, Math.round(Number(allCount.value) || 0));
    if (!n || !allBy.value) { state.calSaid = "Put a number and a date first."; drawCalendar(); return; }
    check.rows.forEach((row) => {
      const count = Math.min(n, row.open);
      state.goalsWaiting.set(row.name, { count, by: allBy.value, atMs: Date.now() });
      sendEdit({ kind: "bank_goal", list: row.name, count, by: allBy.value });
    });
    state.calSaid = "Set on every list. The laptop takes it in a few seconds.";
    drawCalendar();
  });
  all.append(el("span", "muted", "Finish"), allCount, el("span", "muted", "from every list by"), allBy, allGo);
  card.append(all);
  const table = el("div", "plan-check-rows");
  check.rows.forEach((row) => {
    const line = el("div", "plan-check-row" + (row.short ? " short" : ""));
    line.append(el("span", "plan-check-name", row.name), el("span", "muted plan-check-open", row.open + " to do"));
    const count = document.createElement("input");
    count.type = "number"; count.min = "0"; count.max = String(Math.max(row.open, 1));
    count.value = row.goal ? String(row.goal.count) : "";
    count.placeholder = "0";
    count.setAttribute("aria-label", "How many from " + row.name);
    const by = document.createElement("input");
    by.type = "date"; by.min = isoDay(now);
    by.value = row.goal ? row.goal.by : "";
    by.setAttribute("aria-label", "By when");
    const send = () => {
      const n = Math.max(0, Math.round(Number(count.value) || 0));
      if (n && !by.value) return;          // waits for the date
      state.goalsWaiting.set(row.name, { count: n, by: by.value, atMs: Date.now() });
      drawCalendar();
      sendEdit({ kind: "bank_goal", list: row.name, count: n, by: by.value || "" });
    };
    count.addEventListener("change", send);
    by.addEventListener("change", send);
    line.append(el("span", "muted", "Finish"), count, el("span", "muted", "by"), by);
    line.append(el("span", "plan-check-result", !row.goal ? ""
      : row.late ? "that date's gone"
      : row.planned + " planned by then" + (row.short ? ", " + row.short + " short" : ", covered")));
    table.append(line);
  });
  if (check.rows.length) card.append(table);
  box.append(card);
}

// 2026-10-17: split and repeat, picked on the calendar.
function splitPicked(pick, parts) {
  state.calPick = null;
  state.calSaid = "Splitting into " + parts.n + " \u00d7 \u201c" + parts.one + "\u201d. The laptop does it in a few seconds.";
  drawCalendar();
  return sendEdit({ kind: "line_split", day: pick.from, text: pick.text, n: parts.n, one: parts.one });
}

// 2026-10-19l: drag one of the picked tasks and the rest come with it.
function dragAll(held) {
  if (!held || !state.calMulti || !state.calMulti.length) return null;
  if (!state.calMulti.some((m) => m.key === held.from + "|" + held.text)) return null;
  const picked = state.calMulti.filter((m) => m.from !== BANK && m.from !== BANK_PICK);
  return picked.length ? picked.map((m) => ({ text: m.text, from: m.from })) : null;
}

// 2026-10-19l: several picked tasks dropped on one day, together.
// 2026-10-21g: "cant shift / drag select and move tasks. itll only move one
// task." On the hours (at) they all move, each keeping its place next to the
// others (pack: one after another, for a line between two tasks), on the
// same day too (that was left out before: only other days counted).
function moveMany(held, dayId, at, pack) {
  const list = (held.many || []).slice();
  state.calMulti = [];
  state.calMultiRepeat = false;
  if (!at) {
    const others = list.filter((m) => m.from !== dayId);
    others.forEach((m) => moveLine(m, dayId));
    landed(others.map((m) => dayId + "|" + m.text));
    state.calSaid = "Moved " + others.length + (others.length === 1 ? " task" : " tasks") + ".";
    drawCalendar();
    return;
  }
  const times = mergedTimes(allDays(state.alldays), state.timesWaiting, Date.now());
  const items = list.map((m) => {
    const p = timeParts(times[m.from + "|" + m.text]);
    return { text: m.text, from: m.from, start: p ? p.start : null, len: p ? (p.end !== null ? p.end - p.start : 30) : 30 };
  });
  const plan = manyTimes(items, held.text, minutesOf(at), pack);
  const same = {};
  plan.forEach((p) => {
    if (p.from === dayId) { same[dayId + "|" + p.text] = p.at; return; }
    Promise.resolve(moveLine({ text: p.text, from: p.from }, dayId)).then((moved) => {
      if (!moved) return;
      state.timesWaiting = state.timesWaiting.filter((t) => t.key !== dayId + "|" + p.text);
      state.timesWaiting.push({ key: dayId + "|" + p.text, at: p.at, atMs: Date.now() });
      sendEdit({ kind: "line_time", day: dayId, text: p.text, time: p.at });
      drawCalendarSoft();
    });
  });
  moveTimes(dayId, same, "Move " + plan.length + " tasks");
  landed(plan.map((p) => dayId + "|" + p.text));
  state.calSaid = "Moved " + plan.length + (plan.length === 1 ? " task" : " tasks") + " to " + clockWords(hhmm(minutesOf(at))) + ". Ctrl+Z puts them back.";
  drawCalendar();
}
// They open back up where they landed (a short pop).
function landed(keys) { state.calLanding = { keys: new Set(keys), at: Date.now() }; }
function landing(day, raw) {
  const l = state.calLanding;
  if (!l || Date.now() - l.at > 900) return -1;
  return [...l.keys].indexOf(day + "|" + raw);
}
// While several are held, they fold into one card ("3 tasks").
function stackGhost(event, many) {
  const ghost = el("div", "drag-stack");
  const n = many.length;
  for (let i = Math.min(3, n) - 1; i >= 1; i--) { const c = el("div", "drag-stack-card back"); c.style.setProperty("--i", String(i)); ghost.append(c); }
  const top = el("div", "drag-stack-card");
  top.append(el("span", "drag-stack-name", lineLabel(many[0].text)), el("span", "drag-stack-count", n + " tasks"));
  ghost.append(top);
  document.body.append(ghost);
  try { event.dataTransfer.setDragImage(ghost, 24, 18); } catch (error) { /* an old browser: its own picture */ }
  setTimeout(() => {
    ghost.remove();
    many.forEach((m) => document.querySelectorAll("[data-day][data-raw]").forEach((node) => {
      if (node.dataset.day === m.from && node.dataset.raw === m.text) node.classList.add("gathering");
    }));
  }, 0);
}
document.addEventListener("dragend", () => document.querySelectorAll(".gathering").forEach((n) => n.classList.remove("gathering")));

// 2026-10-18c: shift-click several tasks, then repeat them or bank them.
function toggleMulti(text, from) {
  const key = from + "|" + text;
  const has = state.calMulti.some((m) => m.key === key);
  state.calMulti = has ? state.calMulti.filter((m) => m.key !== key)
    : state.calMulti.concat([{ key, text, from }]);
  state.calPick = null;
  state.calSaid = "";
  drawCalendar();
}

function multiBar() {
  const n = state.calMulti.length;
  const wrap = el("div", "multi-wrap");
  const row = el("div", "plan-bar multi-bar");
  row.append(el("p", "plan-title", n + (n === 1 ? " task" : " tasks") + " picked. Shift-click or drag a box to add more."));
  row.append(button("Repeat them", "", () => { state.calMultiRepeat = !state.calMultiRepeat; drawCalendar(); }));
  row.append(button("Put them in the bank", "quiet", () => {
    const picked = state.calMulti.filter((m) => m.from !== BANK);
    state.calMulti = [];
    state.calMultiRepeat = false;
    state.calSaid = "Putting " + picked.length + " in the bank. The laptop takes them in a few seconds.";
    picked.forEach((m) => moveLine({ text: m.text, from: m.from }, BANK));
    drawCalendar();
  }));
  // 2026-10-19c: tick them all off.
  const md = button("Mark done", "", () => {
    const picked = state.calMulti.filter((m) => m.from !== BANK && m.from !== BANK_PICK);
    state.calMulti = [];
    picked.forEach((m) => markDone(m.from, m.text, true, true));
    remember("Tick " + picked.length + " tasks", () => picked.forEach((m) => markDone(m.from, m.text, false, true)),
      () => picked.forEach((m) => markDone(m.from, m.text, true, true)));
    state.calSaid = "Ticked off " + picked.length + (picked.length === 1 ? " task." : " tasks.");
    drawCalendar();
  });
  md.prepend(icon("tick"));
  row.append(md);
  // 2026-10-19: delete the picked ones together (asks once).
  const sure = state.calMultiDelete;
  const del = button(sure ? "Yes, delete " + (n === 1 ? "it" : "all " + n) : "Delete them", sure ? "danger" : "quiet", () => {
    if (!sure) { state.calMultiDelete = true; drawCalendar(); return; }
    const picked = state.calMulti.filter((m) => m.from !== BANK && m.from !== BANK_PICK);
    state.calMulti = [];
    state.calMultiDelete = false;
    picked.forEach((m) => deleteLine(m.from, m.text));
    state.calSaid = "Deleted " + picked.length + (picked.length === 1 ? " task" : " tasks") +
      ". The laptop takes them off in a few seconds while the tutor is open.";
    drawCalendar();
  });
  del.prepend(icon("bin"));
  row.append(del);
  row.append(button(sure ? "Keep them" : "Clear", "quiet", () => {
    if (sure) { state.calMultiDelete = false; drawCalendar(); return; }
    state.calMulti = []; state.calMultiRepeat = false; state.calMultiDelete = false; drawCalendar();
  }));
  wrap.append(row);
  if (state.calMultiRepeat) wrap.append(multiRepeatForm());
  return wrap;
}

function multiRepeatForm() {
  const form = el("div", "plan-bar repeat-form");
  const every = document.createElement("input");
  every.type = "number"; every.min = "1"; every.max = "60"; every.value = "1";
  every.className = "repeat-every";
  every.setAttribute("aria-label", "Every how many");
  const unit = document.createElement("select");
  unit.setAttribute("aria-label", "Hours, days or weeks");
  [["hour", "hours"], ["day", "days"], ["week", "weeks"]].forEach(([v, w]) => {
    const o = el("option", "", w); o.value = v; if (v === "day") o.selected = true; unit.append(o);
  });
  const until = document.createElement("input");
  until.type = "date"; until.min = isoDay(new Date());
  until.title = "Leave it empty to keep it going until you stop it";
  form.append(el("span", "muted", "Every"), every, unit, el("span", "muted", "from today until"), until);
  form.append(button("Repeat them all", "", () => {
    const n = Math.max(1, Math.min(60, Math.round(Number(every.value) || 1)));
    const today = isoDay(new Date());
    const list = state.calMulti.slice();
    state.calMulti = [];
    state.calMultiRepeat = false;
    state.calSaid = "Repeating " + list.length + " " + (list.length === 1 ? "task" : "tasks") + " " +
      repeatWords({ every: n, unit: unit.value }) + (until.value ? " until " + dayHead(until.value, new Date()) : "") +
      ". The laptop sets them up in a few seconds.";
    drawCalendar();
    list.forEach((m) => sendEdit({ kind: "repeat_add", day: m.from === BANK || m.from === BANK_PICK ? today : m.from,
      text: m.text, until: until.value || "", times: 1, one: "", every: n, unit: unit.value }));
  }), button("Cancel", "quiet", () => { state.calMultiRepeat = false; drawCalendar(); }));
  return form;
}

function repeatForm(pick, parts) {
  const form = el("div", "plan-bar repeat-form");
  // 2026-10-18: "i can also change repeat to be every [x] hours/days/weeks"
  const every = document.createElement("input");
  every.type = "number"; every.min = "1"; every.max = "60"; every.value = "1";
  every.className = "repeat-every";
  every.setAttribute("aria-label", "Every how many");
  const unit = document.createElement("select");
  unit.setAttribute("aria-label", "Hours, days or weeks");
  [["hour", "hours"], ["day", "days"], ["week", "weeks"]].forEach(([v, w]) => {
    const o = el("option", "", w); o.value = v; if (v === "day") o.selected = true; unit.append(o);
  });
  form.append(el("span", "muted", "Every"), every, unit, el("span", "muted", "from this day until"));
  const until = document.createElement("input");
  until.type = "date";
  until.min = pick.from;
  until.title = "Leave it empty to keep it going until you stop it";
  form.append(until);
  let apart = null;
  if (parts) {
    const label = el("label", "repeat-apart");
    apart = document.createElement("input");
    apart.type = "checkbox";
    apart.checked = true;
    label.append(apart, document.createTextNode(" as " + parts.n + " \u00d7 \u201c" + parts.one + "\u201d"));
    form.append(label);
  }
  form.append(button("Repeat it", "", () => {
    const times = apart && apart.checked && unit.value !== "hour" ? parts.n : 1;
    const n = Math.max(1, Math.min(60, Math.round(Number(every.value) || 1)));
    state.calRepeat = null;
    state.calPick = null;
    state.calSaid = "Repeating \u201c" + (times > 1 ? parts.one + "\u201d \u00d7 " + times : pick.text + "\u201d") +
      " " + repeatWords({ every: n, unit: unit.value }) +
      (until.value ? " until " + dayHead(until.value, new Date()) : "") + ". The laptop sets it up in a few seconds.";
    drawCalendar();
    sendEdit({ kind: "repeat_add", day: pick.from, text: pick.text, until: until.value || "",
               times, one: times > 1 ? parts.one : "", every: n, unit: unit.value });
  }), button("Cancel", "quiet", () => { state.calRepeat = null; drawCalendar(); }));
  return form;
}

function stopRepeat(text) {
  text = String(text).replace(/\s+\(every [^)]*\)$/, "");    // an hourly one's label
  state.calPick = null;
  state.calSaid = "Stopped. \u201c" + text + "\u201d won't come back (the laptop takes it in a few seconds).";
  drawCalendar();
  return sendEdit({ kind: "repeat_stop", text });
}

function swapDays(one, two) {
  state.calSwap = null;
  const now = new Date();
  // 2026-10-16e: "ive clicked swap here, tasks didnt swap". It waited for
  // the laptop with nothing to show. Now it's swapped here at once (locked
  // lines stay), and the laptop does the same in a few seconds.
  const found = allDays(state.alldays);
  state.swaps = state.swaps.concat([{ one, two, atMs: Date.now(),
    before: { one: swapSig(found, one), two: swapSig(found, two) } }]);
  state.calSaid = "Swapped " + dayHead(one, now) + " and " + dayHead(two, now) +
    ". Locked tasks stayed put. The laptop takes it in a few seconds while the tutor is open.";
  drawCalendar();
  sendEdit({ kind: "day_swap", text: "", from: one, to: two }).then((sent) => {
    if (sent) return;
    state.swaps = state.swaps.filter((sw) => !(sw.one === one && sw.two === two));
    state.calSaid = "Couldn't send that. Are you online?";
    drawCalendar();
  });
}

// ---- 2026-10-16e: a task locked to its day. Locked here at once; the
// laptop keeps the real list.
function locksNow(found) {
  const out = new Set((found && found.locks) || []);
  const nowMs = Date.now();
  state.lockWaiting.forEach((w, key) => {
    if (nowMs - w.atMs > 120000 || out.has(key) === w.locked) { state.lockWaiting.delete(key); return; }
    if (w.locked) out.add(key); else out.delete(key);
  });
  return out;
}

// 2026-10-18e: delete a task off its day. The "> bits" under it go too.
// 2026-10-19c: tick a task off (or back on) from the calendar, the same way
// the Tasks page does.
function markDone(day, text, done, quiet) {
  if (done && flowOn(day, text) && !quiet) setTimeout(() => { if (state.flow && flowOn(day, text)) flowDone(true); }, 0);   // 2026-10-21f
  if (!quiet) remember((done ? "Tick " : "Untick ") + "\u201c" + text + "\u201d",
    () => markDone(day, text, !done, true), () => markDone(day, text, done, true));
  tickDay({ day, raw: text, done: !done });
  state.calPick = null;
  if (!quiet) state.calSaid = (done ? "Ticked off \u201c" : "Unticked \u201c") + lineLabel(text) + "\u201d.";
  drawCalendar();
}

function askDelete(pick) {
  state.calDelete = dayKey(pick.from, pick.text);
  state.calSaid = "Delete \u201c" + pick.text + "\u201d off " + dayHead(pick.from, new Date()) + "?";
  drawCalendar();
}
function deleteLine(day, text) {
  const key = dayKey(day, text);
  const hadTime = mergedTimes(allDays(state.alldays), state.timesWaiting, Date.now())[key] || "";
  remember("Delete \u201c" + text + "\u201d",                                  // 2026-10-19b
    () => putBack(day, text, hadTime), () => deleteLine(day, text));
  state.delWaiting.set(key, Date.now());
  state.calDelete = null;
  state.calPick = null;
  state.calSaid = "Deleted \u201c" + text + "\u201d. The laptop takes it off in a few seconds while the tutor is open.";
  drawCalendar();
  sendEdit({ kind: "day_del", day, text }).then((sent) => {
    if (sent) return;
    state.delWaiting.delete(key);
    state.calSaid = "Couldn't send that. Are you online?";
    drawCalendar();
  });
}
function deleting(day, text) {
  const at = state.delWaiting.get(dayKey(day, text));
  return Boolean(at) && Date.now() - at < 120000;
}

// ---- 2026-10-19b: "i also want shortcuts like ctrl c,v, and z/x/y etc to
// work". On the calendar, with tasks picked (pressed, shift-clicked or boxed):
// Ctrl+C copies them, Ctrl+X cuts them, Ctrl+V puts them on the day (and
// hour) the mouse is over, Delete asks to delete them, Esc lets go. Ctrl+Z
// undoes what was last done here (a move, a time, a pull, a delete, a
// paste) and Ctrl+Y (or Ctrl+Shift+Z) does it again. Never while typing.
const undoStack = [], redoStack = [];
let replaying = false;
function remember(words, undo, redo) {
  if (replaying) return;
  undoStack.push({ words, undo, redo });
  if (undoStack.length > 50) undoStack.shift();
  redoStack.length = 0;
}
function replay(from, to, doing) {
  const step = from.pop();
  if (!step) { state.calSaid = doing === "undo" ? "Nothing to undo." : "Nothing to redo."; drawCalendar(); return; }
  replaying = true;
  try { (doing === "undo" ? step.undo : step.redo)(); } finally { replaying = false; }
  to.push(step);
  state.calSaid = (doing === "undo" ? "Undone: " : "Done again: ") + step.words + ".";
  drawCalendar();
}
// 2026-10-20c: "it doesnt even have i can quickly make another task what im
// doing now bc sometimes i have to reply again". A line on today, starting
// now, as long as she picks (15 minutes unless she says).
let doingNowMins = 15;
function doingNowRow(done) {
  const row = el("div", "doing-now");
  const input = document.createElement("input");
  input.placeholder = "What are you doing right now? (e.g. reply to Jaya again)";
  input.setAttribute("aria-label", "What you're doing right now");
  const lengths = el("div", "doing-now-len");
  [5, 10, 15, 30, 45, 60].forEach((m) => {
    const chip = button(m + " min", "smart-chip" + (m === doingNowMins ? " on" : ""), () => {
      doingNowMins = m;
      lengths.querySelectorAll(".smart-chip").forEach((c) => c.classList.toggle("on", c === chip));
      input.focus();
    });
    lengths.append(chip);
  });
  const add = () => {
    const text = input.value.trim().slice(0, 160);
    if (!text) { input.focus(); return; }
    const now = new Date();
    const day = isoDay(now);
    const start = Math.floor((now.getHours() * 60 + now.getMinutes()) / 5) * 5;
    const at = timeSpan(start, start + doingNowMins);
    state.timesWaiting = state.timesWaiting.filter((t) => t.key !== day + "|" + text);
    state.timesWaiting.push({ key: day + "|" + text, at, atMs: Date.now() });
    putBack(day, text, at);
    const words = "\u201c" + text + "\u201d is on today from " + clockWords(hhmm(start)) + " for " + doingNowMins + " minutes.";
    state.calSaid = words;
    page.said = words;
    done();
  };
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); add(); } });
  row.append(input, lengths, button("Add", "", add));
  setTimeout(() => input.focus(), 0);
  return row;
}

function putBack(day, text, at) {
  // still showing (the laptop hasn't taken it off yet): it counts as gone.
  const still = deleting(day, text) ? 1 : 0;
  state.delWaiting.delete(dayKey(day, text));
  const ghost = { text, to: day, had: Math.max(0, pickCount(allDays(state.alldays), day, text) - still), atMs: Date.now() };
  state.picksWaiting = state.picksWaiting.concat([ghost]);
  sendEdit({ kind: "day_add", day, text });
  if (at) sendEdit({ kind: "line_time", day, text, time: at });
}
let calClip = null;
let pointerAt = { x: -1, y: -1 };
document.addEventListener("pointermove", (event) => { pointerAt = { x: event.clientX, y: event.clientY }; }, { passive: true });
function pickedNow() {
  if (state.calMulti.length) return state.calMulti.map((m) => ({ text: m.text, from: m.from }));
  return state.calPick && state.calPick.from !== BANK_PICK && !state.calPick.repeat
    ? [{ text: state.calPick.text, from: state.calPick.from }] : [];
}
function pasteSpot() {
  const under = document.elementsFromPoint(pointerAt.x, pointerAt.y).find((n) => n.dataset && n.dataset.pasteDay);
  if (!under) return null;
  const at = under.dataset.pasteHours ? dropTime(pointerAt.y - under.getBoundingClientRect().top) : "";
  return { day: under.dataset.pasteDay, at };
}
function pasteLines(lines, cut) {
  const spot = pasteSpot();
  if (!spot) { state.calSaid = "Point the mouse at a day (or an hour), then press Ctrl+V."; drawCalendar(); return; }
  const now = isoDay(new Date());
  if (spot.day < now) { state.calSaid = "That day's gone, so nothing can go on it."; drawCalendar(); return; }
  const found = allDays(state.alldays);
  const added = [];
  lines.forEach((l) => {
    if (cut && l.from) {
      if (l.from === spot.day) { if (spot.at) sendTime(spot.day, l.text, spot.at); return; }
      replaying = true;                     // one undo step for the lot, below
      try { if (spot.at) placeAt({ text: l.text, from: l.from }, spot.day, spot.at); else moveLine({ text: l.text, from: l.from }, spot.day); }
      finally { replaying = false; }
      added.push(l);
      return;
    }
    state.picksWaiting = state.picksWaiting.concat([{ text: l.text, to: spot.day, had: pickCount(found, spot.day, l.text), atMs: Date.now() }]);
    sendEdit({ kind: "day_add", day: spot.day, text: l.text });
    if (spot.at) {
      state.timesWaiting.push({ key: spot.day + "|" + l.text, at: spot.at, atMs: Date.now() });
      sendEdit({ kind: "line_time", day: spot.day, text: l.text, time: spot.at });
    }
    added.push(l);
  });
  if (!added.length) { drawCalendar(); return; }
  const n = added.length;
  const what = (cut ? "Moved " : "Pasted ") + (n === 1 ? "\u201c" + added[0].text + "\u201d" : n + " tasks");
  remember(what, cut
    ? () => added.forEach((l) => moveLine({ text: l.text, from: spot.day }, l.from))
    : () => added.forEach((l) => deleteLine(spot.day, l.text)),
  () => pasteBack(added, cut, spot));
  state.calMulti = [];
  state.calPick = null;
  state.calSaid = what + " on " + dayHead(spot.day, new Date()) + (spot.at ? " at about " + clockWords(spot.at) : "") +
    ". It's faded till the laptop has it (a few seconds while the tutor is open).";
  drawCalendar();
}
function pasteBack(lines, cut, spot) {
  lines.forEach((l) => {
    if (cut) { if (spot.at) placeAt({ text: l.text, from: l.from }, spot.day, spot.at); else moveLine({ text: l.text, from: l.from }, spot.day); return; }
    sendEdit({ kind: "day_add", day: spot.day, text: l.text });
    if (spot.at) sendEdit({ kind: "line_time", day: spot.day, text: l.text, time: spot.at });
  });
}
function calendarShortcut(event) {
  if ($("tab-calendar").hidden || typingInCalendar()) return;
  const active = document.activeElement;
  if (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) return;
  const ctrl = event.ctrlKey || event.metaKey;
  const key = String(event.key || "").toLowerCase();   // 2026-10-20c: Chrome's autofill sends a keydown with no key
  if (ctrl && key === "z" && !event.shiftKey) { event.preventDefault(); replay(undoStack, redoStack, "undo"); return; }
  if (ctrl && (key === "y" || (key === "z" && event.shiftKey))) { event.preventDefault(); replay(redoStack, undoStack, "redo"); return; }
  if (ctrl && (key === "c" || key === "x")) {
    const picked = pickedNow().filter((p) => p.from !== BANK);
    if (!picked.length) return;            // nothing picked: the browser's own copy
    event.preventDefault();
    calClip = { lines: picked, cut: key === "x", text: picked.map((p) => p.text).join("\n") };
    try { navigator.clipboard.writeText(calClip.text).catch(() => {}); } catch (error) { /* fine */ }
    state.calSaid = (key === "x" ? "Cut " : "Copied ") + (picked.length === 1 ? "\u201c" + picked[0].text + "\u201d" : picked.length + " tasks") +
      ". Point at a day or an hour and press Ctrl+V.";
    drawCalendar();
    return;
  }
  if (ctrl && key === "enter") {          // 2026-10-19c: tick them off
    const picked = pickedNow().filter((p) => p.from !== BANK);
    if (!picked.length) return;
    event.preventDefault();
    if (picked.length === 1) markDone(picked[0].from, picked[0].text, true);
    else { state.calMulti = []; picked.forEach((p) => markDone(p.from, p.text, true, true));
      remember("Tick " + picked.length + " tasks", () => picked.forEach((p) => markDone(p.from, p.text, false, true)),
        () => picked.forEach((p) => markDone(p.from, p.text, true, true)));
      state.calSaid = "Ticked off " + picked.length + " tasks."; drawCalendar(); }
    return;
  }
  if ((key === "delete" || key === "backspace") && !ctrl) {
    const picked = pickedNow();
    if (!picked.length) return;
    event.preventDefault();
    if (state.calMulti.length) { state.calMultiDelete = true; drawCalendar(); }
    else askDelete(state.calPick);
  }
}
document.addEventListener("keydown", calendarShortcut);
// Ctrl+V: what she copied here, or lines copied from anywhere else (each
// line one task).
document.addEventListener("paste", (event) => {
  if ($("tab-calendar").hidden) return;
  const active = document.activeElement;
  if (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) return;
  const text = (event.clipboardData && event.clipboardData.getData("text")) || "";
  event.preventDefault();
  if (calClip && (!text || text.trim() === calClip.text.trim())) {
    const clip = calClip;
    if (clip.cut) calClip = null;          // a cut is pasted once
    pasteLines(clip.lines, clip.cut);
    return;
  }
  const lines = text.split(/\r?\n/).map((t) => t.trim()).filter(Boolean).slice(0, 30).map((t) => ({ text: t.slice(0, 300) }));
  if (lines.length) pasteLines(lines, false);
});

function lockLine(day, text, locked) {
  const key = dayKey(day, text);
  state.lockWaiting.set(key, { locked, atMs: Date.now() });
  state.calPick = null;
  state.calSaid = locked ? "Locked to this day. A swap leaves it here." : "Unlocked. A swap takes it with the rest.";
  drawCalendar();
  sendEdit({ kind: "line_lock", day, text, locked }).then((sent) => {
    if (sent) return;
    state.lockWaiting.delete(key);
    state.calSaid = "Couldn't send that. Are you online?";
    drawCalendar();
  });
}

// Small line icons, drawn here so they match the tutor's.
function icon(name) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 16 16");
  svg.setAttribute("width", "16");
  svg.setAttribute("height", "16");
  svg.setAttribute("aria-hidden", "true");
  svg.classList.add("ico");
  const paths = {
    lock: ["M4.5 7.5h7v6h-7z", "M6 7.5V5.5a2 2 0 0 1 4 0v2"],
    unlock: ["M4.5 7.5h7v6h-7z", "M6 7.5V5.5a2 2 0 0 1 3.8-.9"],
    sliders: ["M2.5 4.5h11", "M2.5 8h11", "M2.5 11.5h11", "M5.5 3v3", "M10.5 6.5v3", "M7 10v3"],
    plus: ["M8 3v10", "M3 8h10"],
    tick: ["M3.5 8.5l3 3 6-7"],      // 2026-10-19c
    close: ["M4 4l8 8", "M12 4l-8 8"],   // 2026-10-19e
    repeat: ["M3 7a5 5 0 0 1 9-2.5", "M12.5 2.5v2.5h-2.5", "M13 9a5 5 0 0 1-9 2.5", "M3.5 13.5V11H6"],   // 2026-10-19d
    split: ["M8 2.5v4", "M8 6.5L4 13", "M8 6.5l4 6.5"],
    clockoff: ["M8 2.5a5.5 5.5 0 1 0 0 11a5.5 5.5 0 1 0 0-11", "M8 5v3l2 1.5", "M3 13L13 3"],
    zoomin: ["M7 3a4 4 0 1 0 0 8a4 4 0 1 0 0-8", "M10 10l3.5 3.5", "M5 7h4", "M7 5v4"],   // 2026-10-19c
    zoomout: ["M7 3a4 4 0 1 0 0 8a4 4 0 1 0 0-8", "M10 10l3.5 3.5", "M5 7h4"],
    bin: ["M3 4.5h10", "M6.5 4.5V3h3v1.5", "M4.5 4.5l.7 8.5h5.6l.7-8.5", "M7 7v4", "M9 7v4"],   // 2026-10-18e
  }[name] || [];
  paths.forEach((d) => {
    const p = document.createElementNS(ns, "path");
    p.setAttribute("d", d);
    p.setAttribute("fill", "none");
    p.setAttribute("stroke", "currentColor");
    p.setAttribute("stroke-width", "1.5");
    p.setAttribute("stroke-linecap", "round");
    p.setAttribute("stroke-linejoin", "round");
    svg.append(p);
  });
  return svg;
}

function zoomHours(by) {
  const at = ZOOMS.indexOf(HOUR_PX);
  const next = ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, (at < 0 ? 0 : at) + by))];
  if (next === HOUR_PX) return;
  const topMinutes = (state.calScrollTop || 0) / HOUR_PX * 60;   // keep the same time at the top
  setHourPx(next);
  keep("tutor-cal-zoom", String(next));
  state.calScrollTop = Math.round(topMinutes / 60 * next);
  state.calSaid = next === 48 ? "Whole hours." : next === 96 ? "Zoomed in: every half hour." : "Zoomed in: every quarter hour.";
  drawCalendar();
}
document.addEventListener("wheel", (event) => {
  if (!(event.ctrlKey || event.metaKey) || !event.target.closest || !event.target.closest(".tg-scroll")) return;
  event.preventDefault();
  zoomHours(event.deltaY < 0 ? 1 : -1);
}, { passive: false });

function iconButton(name, tip, onClick, pressed) {
  const b = button("", "icon-btn", onClick);
  b.append(icon(name));
  b.title = tip;
  b.setAttribute("aria-label", tip);
  if (pressed !== undefined) b.setAttribute("aria-pressed", String(Boolean(pressed)));
  return b;
}

// 2026-10-18: "when adding a new event, i type the name in and then it
// DELETES ALL OF IT". The laptop's updates redrew the whole calendar (and
// the half-typed form with it) every 20 seconds or so. An update that
// comes while she's typing in the calendar waits until she's done.
function typingInCalendar() {
  const active = document.activeElement;
  return Boolean(active && ($("tab-calendar").contains(active) || (active.closest && active.closest(".pop-card"))) &&
    /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName));
}

function drawCalendarSoft() {
  if (typingInCalendar()) { state.calStale = true; return; }
  drawCalendar();
}

document.addEventListener("focusout", () => {
  setTimeout(() => {
    if (state.calStale && !state.dragging && !typingInCalendar()) { state.calStale = false; drawCalendar(); }
  }, 300);
});

// 2026-10-21f: "if i add a new task, it will not reset my position on how far
// ive scrolled". A redraw keeps the page where it was (the bank keeps its own
// scroll, see drawBank).
function drawCalendar() {
  if (state.dragging) { state.calStale = true; return; }
  const y = window.scrollY;
  drawCalendarNow();
  if (window.scrollY !== y && !$("tab-calendar").hidden) window.scrollTo(window.scrollX, y);
}
function drawCalendarNow() {
  // Never redrawn in the middle of a drag: the line she's holding would go.
  if (state.dragging) { state.calStale = true; return; }
  const box = $("tab-calendar");
  box.replaceChildren();
  const now = new Date();
  const loaded = allDays(state.alldays);
  state.picksWaiting = settlePicks(state.picksWaiting, loaded, Date.now());   // 2026-10-18f
  const found = withPicks(loaded, state.picksWaiting);
  if (!found) {
    box.append(el("p", "empty", "The days show here once the laptop has sent them. Open the tutor and press Sync now."));
    return;
  }
  state.moves = settleMoves(state.moves, found, Date.now());
  state.swaps = settleSwaps(state.swaps, found, Date.now());
  // 2026-10-18b: which subject each line belongs to, from the bank's lists.
  subjectOfLine.clear();
  [].concat(found.bank || [], found.planned || []).forEach((l) => {
    const words = String((l && l.text) || "").trim();
    const list = String((l && l.list) || "").trim();
    if (!words || words.startsWith(">") || !subjectColour(list)) return;
    subjectOfLine.set(words.toLowerCase(), list);
  });
  // 2026-10-20c: "i cant see monday or sunday this week". With past days
  // shown, a week (or two) starts on this week's Sunday.
  const weekStart = addDayIso(isoDay(now), -now.getDay());
  const anchor = state.calAnchor || (!state.calHidePast && (state.calView === "week" || state.calView === "two") ? weekStart : isoDay(now));
  const inView = calendarDays(anchor, state.calView);
  // 2026-10-18c: "an option to hide past days". If every day in view has
  // gone, they're shown anyway so there's something to look at.
  const todayIso = isoDay(now);
  const fromToday = inView.filter((d) => d >= todayIso);
  const daysSeen = state.calHidePast && fromToday.length ? fromToday : inView;
  // 2026-10-21g: "hide today as an option on the calendar which will
  // automatically show today again in 30mins".
  const todayAway = state.hideTodayUntil > Date.now();
  const days = todayAway && daysSeen.some((d) => d !== todayIso) ? daysSeen.filter((d) => d !== todayIso) : daysSeen;
  // 2026-10-16e: "the ui on the website looks CLUTTERED as heck now at
  // the top. i should alteast be able to hover and understand what the
  // funciton is". One row: arrows, the dates, how much to show, and three
  // icons (lock the hours, view options, add an event). Layout and lines
  // a day live behind the view options icon. Everything says what it
  // does on hover.
  const bar = el("div", "plan-bar");
  const step = (by) => { state.calAnchor = calendarStep(anchor, state.calView, by); drawCalendar(); };
  const back = button("<", "quiet", () => step(-1));
  back.setAttribute("aria-label", "Earlier");
  back.title = "Back";
  const on = button(">", "quiet", () => step(1));
  on.setAttribute("aria-label", "Later");
  on.title = "On";
  const todayBtn = button("Today", "quiet", () => { state.calAnchor = null; drawCalendar(); });
  todayBtn.title = "Back to today";
  const views = chipRow("ring-switch", "How much to show", CAL_VIEWS, state.calView, (view) => {
    state.calView = view; keep("tutor-cal", view); drawCalendar();
  });
  views.title = "How many days to show";
  const tools = el("div", "plan-tools");
  const hours = state.calLayout === "times" && state.calView !== "month";
  if (hours) {
    // 2026-10-19c: zoom the hours in and out (Ctrl + mouse wheel on them works too).
    // 2026-10-19d: zoom is at the bottom right of the hours now.
    tools.append(iconButton(state.calHoursLocked ? "lock" : "unlock",
      state.calHoursLocked ? "Hours locked at 5am: press to scroll to midnight"
        : "Hours unlocked: press to lock them at 5am", () => {
        state.calHoursLocked = !state.calHoursLocked;
        keep("tutor-cal-hours-lock", state.calHoursLocked ? "1" : "0");
        state.calScrollKey = ""; drawCalendar();
      }, state.calHoursLocked));
  }
  tools.append(
    iconButton("sliders", state.calMore ? "Hide view options" : "View options: layout and lines a day",
      () => { state.calMore = !state.calMore; drawCalendar(); }, state.calMore),
    iconButton("plus", "Add an event (restaurant, meeting, birthday)",
      () => { state.calEventForm = !state.calEventForm; drawCalendar(); }, state.calEventForm));
  // 2026-10-20c: "i can quickly make another task what im doing now".
  const nowBtn = button(state.nowOpen ? "Close" : "+ Doing now", "quiet doing-now-go", () => { state.nowOpen = !state.nowOpen; drawCalendar(); });
  nowBtn.title = "Put what you're doing right now on today, at this time";
  bar.append(back, todayBtn, on, el("p", "plan-title", calendarTitle(days, state.calView, anchor)), views, nowBtn, tools);
  if (todayAway) {
    const back30 = button("Today's hidden till " + clockWords(hhmm(new Date(state.hideTodayUntil).getHours() * 60 + new Date(state.hideTodayUntil).getMinutes())) + ". Show it", "quiet today-away", () => hideToday(false));
    back30.title = "Show today again now";
    bar.append(back30);
  }
  if (state.calMore) {
    const more = el("div", "plan-bar plan-more");
    if (state.calView !== "month") {
      const layout = chipRow("ring-switch", "Layout", CAL_LAYOUTS, state.calLayout, (layout) => {
        state.calLayout = layout; keep("tutor-cal-layout", layout); drawCalendar();
      });
      layout.title = "Times: hours down the side. List: just each day's lines.";
      more.append(el("span", "muted", "Layout"), layout);
    }
    const few = chipRow("ring-switch", "Lines a day", CAL_FEW, String(state.calFew), (few) => {
      state.calFew = Number(few) || 0; state.calOpen = {}; keep("tutor-cal-few", String(state.calFew)); drawCalendar();
    });
    few.title = "Show every line on a day, or a few and \u201cand N more\u201d";
    more.append(el("span", "muted", "Lines a day"), few);
    const past = chipRow("ring-switch", "Past days", [["show", "Show"], ["hide", "Hide past"]],
      state.calHidePast ? "hide" : "show", (value) => {
        state.calHidePast = value === "hide"; keep("tutor-cal-hide-past", state.calHidePast); drawCalendar();
      });
    past.title = "Hide the days that have gone, so the week starts today";
    more.append(el("span", "muted", "Past days"), past);
    // 2026-10-21g: today away for 30 minutes; the "+" on the lines between tasks.
    const away = button(todayAway ? "Show today" : "Hide today (30 min)", "quiet", () => hideToday(!todayAway));
    away.title = "Hide today for half an hour; it comes back by itself";
    const plus = chipRow("ring-switch", "The + on the lines between tasks", [["show", "Show"], ["hide", "Hide"]],
      state.insertPlus ? "show" : "hide", (v) => { state.insertPlus = v === "show"; keep("tutor-insert-plus", state.insertPlus); drawCalendar(); });
    plus.title = "The + on the blue lines between tasks. Hidden, you can still drop a task on a line.";
    more.append(el("span", "muted", "Today"), away, el("span", "muted", "+ between tasks"), plus);
    box.append(bar, more);
    bar.dataset.more = "1";
  }
  if (!bar.dataset.more) box.append(bar);
  if (state.nowOpen) box.append(doingNowRow(() => { state.nowOpen = false; drawCalendar(); }));   // 2026-10-20c
  if (state.calEventForm) box.append(eventForm(days, now));
  const pick = state.calPick;
  // 2026-10-19b: what she was just told wins over "Moving ..." (Copied, Delete ...?).
  const said = el("p", "muted plan-said", pick && !state.calSaid
    ? "Moving \u201c" + pick.text + "\u201d. Press Move here on a day, or press it again to leave it."
    : state.calSaid || (state.calLayout === "times" && state.calView !== "month"
      ? "Drag a task onto an hour for a rough time, onto another day, or into the bank. Or press it, then press where it goes."
      : "Drag a task onto another day. Or press it, then press Move here on the day."));
  said.setAttribute("role", "status");
  box.append(said);
  if (state.revAsk) box.append(revisionAsk());          // 2026-10-30
  // 2026-10-16e: a picked task can be locked to its day.
  // 2026-10-17: and split ("3 crochet bracelets" into three), or made to
  // repeat. A repeat that's picked can be stopped.
  if (pick && pick.repeat) {
    const row = el("div", "plan-bar");
    row.append(el("p", "plan-title", "\u201c" + pick.text + "\u201d comes back every day."),
      button("Stop repeating", "quiet", () => stopRepeat(pick.text)));
    box.append(row);
  } else if (pick && pick.from !== BANK && pick.from !== BANK_PICK && state.calRepeat && state.calRepeat.text === pick.text) {
    // 2026-10-19d: "id like the edit things for each task to be like a hover
    // one". Done, lock, repeat, split, time off and delete are icons on the
    // task itself now; only the repeat form still opens here.
    box.append(repeatForm(pick, splitLine(pick.text)));
  } else if (false) {
    const locked = locksNow(found).has(dayKey(pick.from, pick.text));
    const row = el("div", "plan-bar");
    const lb = button(locked ? "Unlock" : "Lock to this day", "quiet",
      () => lockLine(pick.from, pick.text, !locked));
    lb.prepend(icon(locked ? "unlock" : "lock"));
    lb.title = locked ? "A swap will take it with the rest" : "A swap leaves it on this day";
    row.append(lb);
    const parts = splitLine(pick.text);
    if (parts) {
      const sb = button("Split into " + parts.n, "quiet", () => splitPicked(pick, parts));
      sb.title = "Makes it " + parts.n + " separate tasks: \u201c" + parts.one + "\u201d";
      row.append(sb);
    }
    const tb = button("Done", "", () => markDone(pick.from, pick.text, true));     // 2026-10-19c
    tb.prepend(icon("tick"));
    tb.title = "Tick it off (Ctrl+Enter)";
    row.prepend(tb);
    const rb = button("Repeat", "quiet", () => {
      state.calRepeat = state.calRepeat ? null : { text: pick.text, from: pick.from };
      drawCalendar();
    });
    rb.title = "A fresh one every day from this day";
    row.append(rb);
    // 2026-10-18e: "theres not delete fiunction". Asks once, then sends.
    const sure = state.calDelete === dayKey(pick.from, pick.text);
    const db = button(sure ? "Yes, delete it" : "Delete", sure ? "danger" : "quiet",
      () => sure ? deleteLine(pick.from, pick.text) : askDelete(pick));
    db.prepend(icon("bin"));
    db.title = sure ? "Takes it off this day for good" : "Take it off this day";
    row.append(db);
    if (sure) row.append(button("Keep it", "quiet", () => { state.calDelete = null; drawCalendar(); }));
    box.append(row);
    if (state.calRepeat && state.calRepeat.text === pick.text) box.append(repeatForm(pick, parts));
  }
  if (state.calMulti.length) box.append(multiBar());                      // 2026-10-18c
  if (state.calEventPick) box.append(eventEditor(state.calEventPick));   // 2026-10-17b
  // 2026-10-19d: "Take its time off" is the clock icon on the task now.
  // 2026-10-21f: the task she's on (flow) has its own bar at the top.
  try { const fb = flowBar(found, now); if (fb) box.append(fb); } catch (error) { /* never stops the calendar */ }
  // 2026-10-21f: the bank can sit at the right (the start), the left or the
  // bottom, as wide as she pulls it.
  const where = bankWhere(state.bankDock, window.innerWidth);
  const main = el("div", "cal-main");
  if (state.calLayout === "times" && state.calView !== "month") {
    drawTimes(main, days, found, now, pick);
    if (where === "bottom") drawBank(main, found, pick, where);
    drawPlanCheck(main, found);             // 2026-10-18
    main.append(el("p", "muted", "Drag a task onto an hour to give it a rough time, or to the top to take it off. " +
      "The blue dashes put a new task between two (the ones under it move down). Days that have gone can't be changed."));
    dockBank(box, main, where, found, pick);
    try { drawInfoCard(found); } catch (error) { /* never stops the calendar */ }   // 2026-10-19e
    return;
  }
  const grid = el("div", "plan-grid " + state.calView);
  const cells = calendarCells(days, found, state.moves, state.exams, state.tasks, now,
                              state.calView === "month" ? 4 : (state.calFew || 0), state.swaps, locksNow(found), state.pendingDays);
  const swap = state.calSwap;
  cells.forEach((cell) => {
    const day = el("section", "plan-day" + (cell.past ? " past" : "") + (cell.today ? " today" : "") +
      (swap === cell.day ? " swapping" : ""));
    day.setAttribute("aria-label", dayHead(cell.day, now));
    const head = el("p", "plan-head");
    head.append(el("span", "plan-name", cell.name), el("span", "plan-date",
      cell.date + (cell.date === 1 || cell.day === days[0] ? " " + cell.month : "")));
    // 2026-10-15c: "i can swap days". Swap on one day, then Swap here on
    // the other: everything on them changes places. Meals and prayers stay.
    if (!cell.past) head.append(swapButton(cell));
    day.append(head);
    cell.tests.forEach((test) => day.append(el("p", "plan-mark test", test)));
    cell.due.forEach((name) => day.append(el("p", "plan-mark due", "Due: " + name)));
    cell.lines.forEach((line) => day.append(calLine(line, cell.day, cell.past, pick)));
    if (!cell.past) day.append(addTaskBox(cell.day));     // 2026-10-17b
    if (cell.more > 0) {
      // 2026-10-13: press it to see that day's lines.
      day.append(button("and " + cell.more + " more", "plan-more", () => {
        state.calView = "three"; state.calFew = 0; state.calAnchor = cell.day;
        keep("tutor-cal", "three"); keep("tutor-cal-few", "0"); drawCalendar();
      }));
    }
    if (!cell.past) calDrop(day, cell.day, pick);
    grid.append(day);
  });
  main.append(grid);
  if (where === "bottom") drawBank(main, found, pick, where);
  drawPlanCheck(main, found);               // 2026-10-18
  main.append(el("p", "muted", "Only the day changes, never the words. Meals and prayers stay on Today. Days that have gone can't be changed."));
  dockBank(box, main, where, found, pick);
  try { drawInfoCard(allDays(state.alldays)); } catch (error) { /* never stops the calendar */ }   // 2026-10-19e
}

// ---- 2026-10-10q: her notes, the same ones as the top of the tutor's
// Notes tab. The box is built ONCE and never redrawn, so a live update
// can't take what she's typing. It sends a moment after she stops.
const notes = { box: null, said: null, dirty: false, base: "", sent: null, timer: null };

function notesSend() {
  notes.timer = null;
  if (!notes.dirty || !cloud) return;
  const text = notes.box.value;
  notes.dirty = false;
  const base = notes.base;
  notes.sent = { text, base, atMs: Date.now() };
  // What the laptop will call this copy once it has it, so the next thing
  // she types is sent as a change to THIS, not to the one before.
  notes.base = noteVersion(text);
  notes.said.textContent = "Sending";
  sendEdit({ kind: "notes", text, base }).then((sent) => {
    if (!sent) {
      notes.dirty = true; notes.base = base; notes.sent = null;
      notes.said.textContent = "Couldn't send that. Are you online? It's still in the box.";
      return;
    }
    drawNotes();
  });
}

function drawNotes() {
  const tab = $("tab-notes");
  if (!notes.box) {
    notes.box = el("textarea", "notes-box");
    notes.box.maxLength = 60000;
    notes.box.placeholder = "Write anything. It's the same as the notes box in the tutor.";
    notes.box.setAttribute("aria-label", "Your notes");
    notes.said = el("p", "muted");
    notes.said.setAttribute("role", "status");
    notes.box.addEventListener("input", () => {
      notes.dirty = true;
      notes.said.textContent = "Typing. It sends when you stop.";
      clearTimeout(notes.timer);
      notes.timer = setTimeout(notesSend, 1500);
    });
    notes.box.addEventListener("blur", () => { if (notes.dirty) { clearTimeout(notes.timer); notesSend(); } });
    tab.replaceChildren(notes.box, notes.said,
      el("p", "muted", "These are your notes, not tasks. Your tasks are on Tasks and Today."));
  }
  const got = notesIncoming({ text: notes.box.value, dirty: notes.dirty, base: notes.base, sent: notes.sent },
                            state.notes, Date.now());
  notes.base = got.base;
  notes.sent = got.sent;
  if (got.set) {
    const at = notes.box.selectionStart;
    notes.box.value = got.text;
    if (document.activeElement === notes.box) notes.box.setSelectionRange(at, at);
  }
  notes.said.textContent = got.words;
}

// Her own tasks plus what Classroom says is due.
function allWork() {
  return state.tasks.concat(workAsTasks(state.work));
}

// ---- Dates on her Google Calendar. The form is built ONCE and never
// redrawn, so a live update can't take her typing or her preview away.
// Only the lists under it are redrawn. Nothing is sent until she has read
// the exact words and pressed "Write it".
const cal = { zone: null, title: null, day: null, start: null, said: null,
              preview: null, lists: null, waiting: null };

function calShow(op, entry, old) {
  cal.waiting = { op, entry, old };
  cal.preview.replaceChildren();
  const words = el("pre", "cal-words", calendarWords(op, entry, old));
  const choices = el("div", "choices");
  const yes = button(op === "remove" ? "Take it off" : "Write it", "", async () => {
    const job = cal.waiting;
    if (!job) return;
    yes.disabled = true;
    const sent = await sendEdit({ kind: "gcal", op: job.op, title: String(job.entry.title).trim(),
                                  day: job.entry.day, start: job.entry.start || "",
                                  end: job.entry.end || "", made: job.old ? job.old.event : "" });
    cal.waiting = null;
    cal.preview.replaceChildren();
    cal.said.textContent = sent ? "Sent to the laptop. It shows below when it's done."
      : "Couldn't send that. Are you online?";
    if (sent && job.op === "add") { cal.title.value = ""; cal.day.value = ""; cal.start.value = ""; }
  });
  const no = button("Don't", "soft", () => {
    cal.waiting = null;
    cal.preview.replaceChildren();
    cal.said.textContent = "Nothing was written.";
  });
  choices.append(yes, no);
  cal.preview.append(words, choices);
  cal.said.textContent = "";
  cal.preview.scrollIntoView({ block: "nearest" });
}

function calBuild() {
  cal.zone = el("div", "cal-zone");
  cal.zone.append(el("h2", "", "Put a date on Google Calendar"));
  cal.can = el("p", "muted", "");
  const form = el("div", "cal-form");
  cal.title = el("input"); cal.title.type = "text"; cal.title.maxLength = 200;
  cal.title.placeholder = "What is it? (Physics test)";
  cal.title.setAttribute("aria-label", "What to put on the calendar");
  cal.day = el("input"); cal.day.type = "date";
  cal.day.setAttribute("aria-label", "Which day");
  cal.start = el("input"); cal.start.type = "time";
  cal.start.setAttribute("aria-label", "What time, or leave empty for all day");
  const check = button("Show me what it will write", "soft", () => {
    const entry = { title: cal.title.value, day: cal.day.value, start: cal.start.value, end: "" };
    const wrong = calendarCan(state.google) || calendarProblem(entry, new Date());
    if (wrong) { cal.preview.replaceChildren(); cal.waiting = null; cal.said.textContent = wrong; return; }
    calShow("add", entry, null);
  });
  form.append(cal.title, cal.day, cal.start, el("p", "muted", "Leave the time empty for an all day date."), check);
  cal.form = form;
  cal.said = el("p", "muted", "");
  cal.preview = el("div", "cal-preview");
  cal.lists = el("div", "cal-lists");
  cal.zone.append(cal.can, form, cal.said, cal.preview, cal.lists);
}

function calDraw() {
  const blocked = calendarCan(state.google);
  cal.can.textContent = blocked || ("The tutor only ever changes or removes dates it wrote itself" +
    (state.google && state.google.account ? ". Calendar: " + state.google.account + "." : "."));
  cal.form.hidden = Boolean(blocked);
  // The lists are left alone while she's typing a new date into one.
  if (cal.lists.contains(document.activeElement)) return;
  cal.lists.replaceChildren();
  if (blocked) return;
  const now = new Date();
  const offers = calendarOffers(state.exams, state.tasks, state.made, now);
  if (offers.length) {
    cal.lists.append(fold("cal:offers", "Tests and due dates not on your calendar", offers.length, (inside) => {
      offers.forEach((offer) => {
        const card = el("div", "paper");
        card.append(el("p", "paper-title", offer.title));
        card.append(el("p", "muted", calendarWhen(offer.day, "", "")));
        const choices = el("div", "choices");
        choices.append(button("Put on Calendar", "soft", () =>
          calShow("add", { title: offer.title, day: offer.day, start: "", end: "" }, null)));
        card.append(choices);
        inside.append(card);
      });
    }, false));
  }
  const mine = state.made.filter((m) => !state.google || !state.google.account ||
                                        m.account === state.google.account);
  if (mine.length) {
    cal.lists.append(fold("cal:made", "Dates the tutor wrote", mine.length, (inside) => {
      [...mine].sort((a, b) => String(a.day).localeCompare(String(b.day))).forEach((made) => {
        const card = el("div", "paper");
        card.append(el("p", "paper-title", made.title));
        card.append(el("p", "muted", calendarWhen(made.day, made.start, made.end)));
        const choices = el("div", "choices");
        const day = el("input", "cal-newday"); day.type = "date"; day.value = made.day;
        day.setAttribute("aria-label", "New day for " + made.title);
        choices.append(day, button("Change the date", "soft", () => {
          const entry = { title: made.title, day: day.value, start: made.start, end: made.end };
          const wrong = calendarProblem(entry, new Date());
          if (wrong) { cal.said.textContent = wrong; return; }
          if (entry.day === made.day) { cal.said.textContent = "That's the date it already has."; return; }
          calShow("edit", entry, made);
        }), button("Take it off", "soft", () => calShow("remove", made, made)));
        card.append(choices);
        inside.append(card);
      });
    }, true));
  }
  const recent = [...state.writes].sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 5);
  if (recent.length) {
    const list = el("ul");
    recent.forEach((write) => list.append(row(calendarWriteWords(write), clock12(write.at))));
    cal.lists.append(list);
  }
}

function drawSchool() {
  const tab = $("tab-school");
  if (!cal.zone) {
    calBuild();
    cal.top = el("div");
    cal.rest = el("div");
    tab.replaceChildren(cal.top, cal.zone, cal.rest);
  }
  cal.top.replaceChildren(el("p", "muted", googleStatus(state.google)));
  calDraw();
  const box = cal.rest;
  box.replaceChildren();
  const now = new Date();
  const buckets = schoolWork(state.work, now);
  box.append(el("h2", "", "Classroom"));
  if (!buckets.length) box.append(el("p", "empty", "No Classroom work to show."));
  buckets.forEach((bucket) => {
    box.append(fold("w:" + bucket.name, bucket.name, bucket.rows.length, (inside) => {
      bucket.rows.forEach((work) => {
        const card = el("div", "paper");
        card.append(el("p", "paper-title", work.title));
        const due = work.left === null ? "no due date" : "due " + inDays(work.left);
        const facts = el("p", "muted", (work.subject || work.course) + ", " + due);
        if (!work.done && work.left !== null && work.left <= 1) facts.classList.add("soon");
        const choices = el("div", "choices");
        if (work.link) {
          const open = el("a", "linkbutton", "Open in Classroom");
          open.href = work.link; open.target = "_blank"; open.rel = "noopener";
          choices.append(open);
        }
        if (!work.done) {
          const add = button("Add to my list", "soft", async () => {
            add.disabled = true;
            const line = work.title + (work.subject ? " (" + work.subject + ")" : "");
            add.textContent = await sendEdit({ kind: "add", text: line })
              ? "Added" : "Add to my list";
          });
          choices.append(add);
        }
        card.append(facts, choices);
        inside.append(card);
      });
    }, bucket.name !== "Handed in" && bucket.name !== "No due date"));
  });
  const events = comingEvents(state.events, now);
  box.append(el("h2", "", "Calendar, next 14 days"));
  if (!events.length) { box.append(el("p", "empty", "Nothing in the calendar.")); }
  const list = el("ul");
  events.forEach((event) => {
    const when = inDays(event.left) + (event.all_day ? "" : " " + clock12(event.start));
    list.append(row(event.title, when));
  });
  box.append(list);
  const stuff = state.work.filter((w) => w.kind === "material");
  if (stuff.length) {
    box.append(fold("w:materials", "Classroom materials", stuff.length, (inside) => {
      const links = el("ul");
      [...stuff].sort((a, b) => String(b.updated).localeCompare(String(a.updated)))
        .forEach((item) => {
          const line = el("li", "row");
          const open = el("a", "grow", item.title);
          open.href = item.link; open.target = "_blank"; open.rel = "noopener";
          line.append(open, el("span", "side", item.subject || item.course));
          links.append(line);
        });
      inside.append(links);
    }));
  }
}

function subjectNames() {
  return rankSubjects(state.timetable, state.exams, state.tasks, new Date())
    .map((s) => s.name);
}

// This week's weakest subject and the exact things to work on. Asked once
// a week. "I'm bad at French" isn't accepted: it has to be something she
// can actually revise.
function drawFocus(box) {
  const now = new Date();
  const sent = state.focusSent && state.focusSent.week === weekKey(now) ? state.focusSent : null;
  const focus = focusNow(state.focus, now) || sent;
  const card = el("div", "form focus");
  if (focus && !state.focusEditing) {
    card.append(el("h2", "", "This week's focus: " + focus.subject));
    const list = el("ul");
    (focus.points || []).forEach((point) => list.append(el("li", "point", point)));
    card.append(list);
    card.append(el("p", "muted", "Any spare time goes on these first. It asks again next week."));
    const choices = el("div", "choices");
    choices.append(button("Change it", "soft", () => { state.focusEditing = true; drawSubjects(true); }));
    card.append(choices);
    box.append(card);
    return;
  }
  card.append(el("h2", "", "What's your weakest subject this week?"));
  const subjectLabel = el("label", "", "Subject");
  const subject = el("select");
  ["", ...subjectNames()].forEach((name) => {
    const option = el("option", "", name || "Pick one");
    option.value = name;
    subject.append(option);
  });
  if (focus) subject.value = focus.subject;
  subjectLabel.append(subject);
  const pointsLabel = el("label", "", "The exact things you need to work on, one a line");
  const points = el("textarea");
  points.className = "short";
  points.placeholder = "reflexive verbs in the past tense\ncalculating Rf values";
  if (focus) points.value = (focus.points || []).join("\n");
  pointsLabel.append(points);
  const problem = el("p", "error");
  problem.setAttribute("role", "alert");
  const choices = el("div", "choices");
  const save = button("Save", "", async () => {
    const check = focusCheck(subject.value, points.value);
    if (check.problem) { problem.textContent = check.problem; return; }
    save.disabled = true;
    if (await sendEdit({ kind: "focus", subject: subject.value, points: check.good })) {
      state.focusSent = { week: weekKey(new Date()), subject: subject.value, points: check.good };
      state.focusEditing = false;
      drawSubjects(true);
    } else save.disabled = false;
  });
  choices.append(save);
  if (focus) choices.append(button("Cancel", "soft", () => { state.focusEditing = false; drawSubjects(true); }));
  card.append(subjectLabel, pointsLabel, problem, choices);
  box.append(card);
}

function focusTyping() {
  const area = document.querySelector("#tab-subjects .focus textarea");
  return Boolean(area && (area.value.trim() || document.activeElement === area));
}

function drawSubjects(force) {
  const box = $("tab-subjects");
  if (!force && focusTyping()) return;  // never redraw over what she's typing
  box.replaceChildren();
  drawFocus(box);
  const ranked = rankSubjects(state.timetable, state.exams, allWork(), new Date());
  if (!ranked.length) {
    box.append(el("p", "empty", "No subjects yet. They come from your timetable and tests."));
    return;
  }
  const list = el("ul");
  ranked.forEach((subject) => {
    const bits = [];
    if (subject.exam !== null) bits.push("test " + inDays(subject.exam));
    if (subject.due !== null) bits.push("homework " + inDays(subject.due));
    if (!bits.length && subject.open) bits.push(subject.open + " open");
    const item = row(subject.name, bits.join(", "));
    const closest = Math.min(subject.exam ?? Infinity, subject.due ?? Infinity);
    if (closest <= 2) item.querySelector(".side").classList.add("soon");
    list.append(item);
  });
  box.append(list);
}

const ANSWERS = { worth: "Useful", okay: "Mixed", not: "Wasted" };

// ---- 2026-11-20f: the Wonder log, from Wanderwhy Scroll. "my answer and
// the trail are saved to the Wonder log (shown on the tutor website too)".
// One small document (scroll/wonderlog), read when this page is open and
// at most every 5 minutes, so the cloud's free reads stay free.
const WONDER_EVERY_MS = 5 * 60000;
async function loadWonder() {
  if (!cloud || state.wonderBusy || Date.now() - (state.wonderAt || 0) < WONDER_EVERY_MS) return;
  state.wonderBusy = true;
  try {
    const snap = await getDoc(doc(cloud.db, cloud.base + "scroll/wonderlog"));
    state.wonder = wonderEntries(snap.exists() ? snap.data() : null);
    state.wonderAt = Date.now();
  } catch (error) { /* offline: what's here stays */ }
  state.wonderBusy = false;
  drawWonder();
}

function wonderWhen(stamp) {
  const d = new Date(stamp);
  if (isNaN(d)) return stamp || "";
  return d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }) + ", " + clock12(d);
}

function drawWonder() {
  const box = $("tab-wonder");
  if (!box) return;
  if (state.tab === "wonder") loadWonder();
  const typing = document.activeElement && document.activeElement.id === "wonder-search";
  const keepSearch = $("wonder-search") ? $("wonder-search").value : "";
  box.replaceChildren();
  box.append(el("h2", "", "Wonder log"));
  const s = state.scrollState || {};
  const top = el("div", "row");
  const open = el("a", "button-link", "Open Wanderwhy Scroll");
  open.href = "scroll/";
  open.title = "Your scroll feed. It installs as its own app.";
  top.append(open);
  const game = el("a", "button-link", "Open mPower");       // 2026-12-22
  game.href = "mpower/";
  game.title = "Your island game";
  top.append(game);
  if (s.new_count) top.append(el("span", "muted", s.new_count + " things new to you so far"));
  box.append(top);
  const search = el("input");
  search.id = "wonder-search";
  search.placeholder = "Search what surprised you and the cards";
  search.title = "Type to filter your Wonder log";
  search.value = keepSearch;
  search.addEventListener("input", () => drawWonder());
  box.append(search);
  if (typing) { search.focus(); search.selectionStart = search.selectionEnd = search.value.length; }
  if (!state.wonder) { box.append(el("p", "empty", "Loading your Wonder log...")); return; }
  const items = state.wonder.filter((w) => wonderMatch(w, keepSearch));
  if (!items.length) { box.append(el("p", "empty", keepSearch ? "Nothing matches that." : "Nothing here yet. When a Scroll session ends, what surprised you lands here.")); return; }
  const list = el("ul", "wonder-list");
  items.forEach((w) => {
    const item = el("li", "wonder-item");
    item.append(el("p", "muted", wonderWhen(w.ended) + ", " + w.cards + (w.cards === 1 ? " card" : " cards")));
    item.append(el("p", "wonder-surprise", w.surprise || "(no answer)"));
    if (w.trail.length) {
      const more = el("details", "wonder-trail");
      more.append(el("summary", "", "The trail (" + w.trail.length + ")"));
      const ol = el("ol");
      w.trail.forEach((t) => {
        const li = el("li");
        if (t.link) {
          const a = el("a", "", t.headline || t.link);
          a.href = t.link; a.target = "_blank"; a.rel = "noopener noreferrer";
          a.title = "Opens in a new tab";
          li.append(a);
        } else {
          li.append(el("span", "", t.headline || "Quick question"));
        }
        if (t.how) li.append(el("span", "muted", t.how === "new" ? "  new to me" : t.how === "knew" ? "  knew it" : ""));
        ol.append(li);
      });
      more.append(ol);
      item.append(more);
    }
    list.append(item);
  });
  box.append(list);
}

function drawYoutube() {
  const box = $("tab-youtube");
  box.replaceChildren();
  const now = new Date();
  const today = youtubeToday(state.visits, now);
  box.append(el("h2", "", "YouTube today"));
  box.append(el("p", "big", minutesText(today.seconds)));
  if (!today.visits.length) {
    box.append(el("p", "empty", "No YouTube today."));
  } else {
    // 2026-10-05: by video, so it says exactly what the time went on.
    const videos = videosToday(state.visits, now);
    const uses = new Map();
    state.reflections.forEach((r) => reflectionVideos(r).forEach((v) => uses.set(String(v.title).toLowerCase(), v.for)));
    if (videos.length) {
      box.append(el("h3", "", "What it went on"));
      const byVideo = el("ul");
      videos.forEach((video) => {
        const use = uses.get(video.title.toLowerCase());
        byVideo.append(row(video.title, (use ? (use === "fun" ? "Fun, " : "School, ") : "") + secondsWords(video.seconds)));
      });
      box.append(byVideo);
    }
    box.append(el("h3", "", "When"));
    const list = el("ul");
    today.visits.forEach((visit) => {
      const names = (visit.titles || []).map(videoName).filter(Boolean);
      list.append(row(names.join(", ") || "YouTube",
        clock12(visit.started) + " to " + clock12(visit.ended) + ", " + minutesText(visit.seconds)));
    });
    box.append(list);
  }
  const tally = reflectionTally(state.reflections, now);
  const total = tally.worth + tally.okay + tally.not;
  box.append(ringCard());              // 2026-10-03k: was a flat bar
  box.append(el("h2", "", "Your 20 minute reviews, last 7 days"));
  if (!total) {
    box.append(el("p", "empty", "Nothing yet. The tutor asks after every 20 minutes at the laptop."));
    return;
  }
  box.append(el("p", "muted", "Useful " + tally.worth + ", mixed " + tally.okay +
                              ", wasted " + tally.not));
  const said = el("ul");
  [...state.reflections].sort((a, b) => String(b.at).localeCompare(String(a.at)))
    .slice(0, 12).forEach((r) => {
      said.append(row((ANSWERS[r.answer] || r.answer) + (r.note ? ": " + r.note : ""),
                      dayText(r.at, now) + " " + clock12(r.at)));
    });
  box.append(said);
}

// One question at a time: the newest stretch she hasn't answered for.
function drawReflect() {
  const due = reviewDue(state.asks, state.reflections, new Date());
  const on = Boolean(due.ask) && Boolean(cloud);
  const was = state.reviewAsk && String(state.reviewAsk.id);
  state.reviewAsk = on ? due.ask : null;
  show("reflect", on);
  if (!on) return;
  $("reflect-words").textContent = reviewWords(due.ask);
  // 2026-10-05: each video in that stretch, and what it was for.
  if (was !== String(due.ask.id)) state.videoUse = {};
  // 2026-10-06: what she ticked, and where she was, in that stretch.
  const seen = $("reflect-seen");
  if (seen) {
    seen.replaceChildren();
    const tasks = askTasks(due.ask), apps = askApps(due.ask);
    const row = (label, words) => {
      const item = el("li", "reflect-seen-line");
      item.append(el("span", "reflect-seen-label", label), el("span", "grow", words));
      seen.append(item);
    };
    if ("tasks" in due.ask) row("Ticked off", tasks.length ? tasks.join(", ") : "Nothing in this stretch");
    // 2026-10-06j: "it should show it mroe like a hisotry thingy". One
    // row each, the time then the name, longest first.
    if (apps.length) {
      const item = el("li", "reflect-seen-line reflect-seen-apps");
      const rows = el("ul", "history reflect-apps");
      apps.forEach((a) => {
        const line = el("li", "history-line");
        line.append(el("span", "history-when", secondsWords(a.seconds)), el("span", "grow", a.name));
        rows.append(line);
      });
      item.append(el("span", "reflect-seen-label", "You were on"), rows);
      seen.append(item);
    }
  }
  const list = $("reflect-videos");
  if (!list) return;
  list.replaceChildren();
  askVideos(due.ask).forEach((video) => {
    const item = el("li", "reflect-video");
    item.append(el("span", "grow", video.title),
      el("span", "side", secondsWords(video.seconds)),
      chipRow("ring-switch", "What " + video.title + " was for", [["school", "School"], ["fun", "Fun"]],
        state.videoUse[video.title] || "", (use) => { state.videoUse[video.title] = use; drawReflect(); }));
    list.append(item);
  });
}

// ------------------------------------------------------------- French (2026-12-04)
// Salman: "something that encourages me to type stuff from memory and
// schedules regular sessions". The trainer is french.js, loaded only when
// the tab opens, so if it ever breaks the rest of the site still works.
// Its progress is one document, users/<uid>/french/state, with a copy on
// this device in case the cloud's out.
const FRENCH_DOC = "french/state";
const frenchStore = {
  async load() {
    for (let i = 0; i < 40 && !cloud; i += 1) await new Promise((r) => setTimeout(r, 250));   // signing in
    if (cloud) {
      const snap = await getDoc(doc(cloud.db, cloud.base + FRENCH_DOC));
      if (snap.exists()) return snap.data();
    }
    try { return JSON.parse(localStorage.getItem("tutor-french") || "null"); } catch (error) { return null; }
  },
  async save(s) {
    try { localStorage.setItem("tutor-french", JSON.stringify(s)); } catch (error) { /* private window */ }
    if (!cloud) return;
    await setDoc(doc(cloud.db, cloud.base + FRENCH_DOC), { ...s, at: isoNow(new Date()) });
    // The laptop opens the Warriors events and moves the French nudge from
    // this. Only when a session starts or ends or the time changes, not on
    // every memory hook she types.
    const key = JSON.stringify([s.live ? s.live.started : "", s.time, s.weekendTime, (s.sessions || []).length, s.echo ? s.echo.ready + s.echo.done : ""]);   // 2026-12-14: + later check
    if (key !== frenchTold) { frenchTold = key; touchInbox({ french: isoNow(new Date()) }).catch(() => { frenchTold = ""; }); }
  },
};
let frenchTold = "";
function openFrench() {
  const box = $("tab-french");
  if (!box) return;
  import("./french.js").then((m) => m.mountFrench(box, frenchStore))
    .catch(() => { box.textContent = "French didn't load. Refresh the page and try again."; });
}

async function touchInbox(extra) {
  const stamp = isoNow(new Date());
  // site: where this web app lives, so the laptop can open it.
  await setDoc(doc(cloud.db, cloud.base + "meta/inbox"),
               { changed: stamp, site: new URL(".", location.href).href, ...(extra || {}) }, { merge: true });
  return stamp;
}

async function answerReflection(answer) {
  const ask = state.reviewAsk;
  if (!cloud || !ask) return;
  const note = $("reflect-note").value.trim().slice(0, 300);
  const wrong = reviewProblem(note);
  $("reflect-error").textContent = wrong;
  if (wrong) { $("reflect-note").focus(); return; }
  const videos = askVideos(ask).map((v) => ({ title: v.title, for: state.videoUse[v.title] || "" }));
  if (videos.some((v) => !v.for)) {
    $("reflect-error").textContent = "Say what each video was for first: School or Fun.";
    return;
  }
  const now = new Date();
  $("reflect-note").value = "";
  try {
    await addDoc(collection(cloud.db, cloud.base + "reflections"),
                 { at: isoNow(now), day: isoDay(now), answer, note, ask: String(ask.id),
                   from: ask.from || "", to: ask.at || "",
                   videos: JSON.stringify(videos),
                   seconds: ask.youtube_seconds || 0 });
    await touchInbox();
  } catch (error) {
    $("reflect-error").textContent = "Couldn't save that. Try again in a moment.";
  }
}

// ------------------------------------------------------------------ chats
function drawChats() {
  const box = $("tab-chats");
  box.replaceChildren();
  if (state.chatView === "new") { drawChatForm(box); return; }
  const open = state.chats.find((c) => c.id === state.chatView);
  if (open) { drawChatOpen(box, open); return; }
  state.chatView = null;
  box.append(button("Add a Gemini chat", "", () => { state.chatView = "new"; drawChats(); }));
  if (!state.chats.length) {
    box.append(el("p", "empty", "No chats yet. Copy a revision chat out of Gemini and add it here."));
    return;
  }
  const now = new Date();
  const bySubject = new Map();
  [...state.chats].sort((a, b) => String(b.added).localeCompare(String(a.added)))
    .forEach((chat) => {
      // 2026-10-20j: one saved as Other whose title names a subject goes under it.
      const name = (!chat.subject || chat.subject === "Other") ? (guessSubjectLoose(chat.title || "", subjectNames()) || "Other") : chat.subject;
      if (!bySubject.has(name)) bySubject.set(name, []);
      bySubject.get(name).push(chat);
    });
  [...bySubject.keys()].sort().forEach((name) => {
    box.append(el("h2", "", name));
    const list = el("ul");
    bySubject.get(name).forEach((chat) => {
      const item = row(chat.title || "Chat", dayText(chat.added, now) + ", " +
                       (chat.turns || []).length + " parts", "tap");
      item.tabIndex = 0;
      item.setAttribute("role", "button");
      const go = () => { state.chatView = chat.id; drawChats(); };
      item.addEventListener("click", go);
      item.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
      list.append(item);
    });
    box.append(list);
  });
}

function drawChatForm(box) {
  const form = el("div", "form");
  form.append(el("h2", "", "Add a Gemini chat"));
  form.append(el("p", "muted", "In Gemini, select the whole chat, copy it, and paste it here."));
  const titleLabel = el("label", "", "Title (leave empty and it's named from your first line)");
  const title = el("input");
  title.type = "text"; title.maxLength = 80;
  titleLabel.append(title);
  const subjectLabel = el("label", "", "Subject");
  const subject = el("select");
  ["Work it out for me", ...subjectNames(), "Other"].forEach((name) => {
    const option = el("option", "", name);
    option.value = name;
    subject.append(option);
  });
  subjectLabel.append(subject);
  const textLabel = el("label", "", "The chat");
  const text = el("textarea");
  textLabel.append(text);
  const problem = el("p", "error");
  problem.setAttribute("role", "alert");
  const save = button("Save it", "", async () => {
    const wrong = chatProblem(text.value);
    if (wrong) { problem.textContent = wrong; return; }
    const parsed = parseGeminiChat(text.value);
    let picked = subject.value;
    if (picked === "Work it out for me") {
      // 2026-10-20j: the title too, and short names (bio, chem, geo, dt).
      picked = guessSubjectLoose(title.value + " " + (parsed.title || "") + " " + text.value, subjectNames()) || "Other";
    }
    save.disabled = true;
    try {
      const made = await addDoc(collection(cloud.db, cloud.base + "gemini_chats"), {
        title: title.value.trim() || parsed.title || "Chat",
        subject: picked, added: isoNow(new Date()),
        turns: parsed.turns, assessment: parsed.assessment });
      await touchInbox();
      state.chatView = made.id;
    } catch (error) {
      problem.textContent = "Couldn't save that. Try again in a moment.";
      save.disabled = false;
      return;
    }
    drawChats();
  });
  const choices = el("div", "choices");
  choices.append(save, button("Cancel", "soft", () => { state.chatView = null; drawChats(); }));
  form.append(titleLabel, subjectLabel, textLabel, problem, choices);
  box.append(form);
}

function drawChatOpen(box, chat) {
  box.append(button("Back to chats", "link", () => { state.chatView = null; drawChats(); }));
  const shown = (!chat.subject || chat.subject === "Other") ? (guessSubjectLoose(chat.title || "", subjectNames()) || "Other") : chat.subject;
  box.append(el("h2", "", shown + ", " + dayText(chat.added, new Date())));
  box.append(el("p", "big", chat.title || "Chat"));
  if (chat.assessment) {
    box.append(el("h2", "", "Final assessment"));
    box.append(el("div", "assessment", chat.assessment));
  }
  const names = { you: "You", gemini: "Gemini", note: "Notes" };
  (chat.turns || []).forEach((turn) => {
    const part = el("div", "turn " + (names[turn.who] ? turn.who : "note"));
    part.append(el("span", "who", names[turn.who] || "Notes"));
    // 2026-10-20j: "i want it to be ahyperlink". Links open in a new tab.
    linkParts(turn.text || "").forEach((bit) => {
      if (!bit.href) { part.append(document.createTextNode(bit.text)); return; }
      const link = el("a", "chat-link", bit.text);
      link.href = bit.href; link.target = "_blank"; link.rel = "noopener noreferrer";
      part.append(link);
    });
    box.append(part);
  });
  // 2026-10-20j: put a chat in the right subject.
  const move = el("label", "chat-move");
  move.append(el("span", "muted", "Subject "));
  const pick = el("select");
  [...new Set([...subjectNames(), chat.subject || "Other", "Other"])].forEach((name) => {
    const o = el("option", "", name); o.value = name; if (name === (chat.subject || "Other")) o.selected = true; pick.append(o);
  });
  pick.addEventListener("change", () => {
    chat.subject = pick.value;
    setDoc(doc(cloud.db, cloud.base + "gemini_chats/" + chat.id), { subject: pick.value }, { merge: true }).catch(() => {});
    drawChats();
  });
  move.append(pick);
  box.append(move);
  // Two presses to delete, so one slip can't lose a chat.
  const remove = button("Delete this chat", "danger", () => {
    if (remove.dataset.sure !== "yes") {
      remove.dataset.sure = "yes";
      remove.textContent = "Really delete it? Press again";
      return;
    }
    deleteDoc(doc(cloud.db, cloud.base + "gemini_chats/" + chat.id)).catch(() => {});
    state.chatView = null;
    drawChats();
  });
  box.append(remove);
}

// ----------------------------------------------------------------- papers
function closeFile() {
  if (state.fileView && state.fileView.url) URL.revokeObjectURL(state.fileView.url);
  state.fileView = null;
  state.fileNote = "";
}

async function openFile(file) {
  closeFile();
  state.fileNote = "Opening " + file.name;
  drawPapers();
  try {
    const got = await getDocs(query(
      collection(cloud.db, cloud.base + "materials/" + file.id + "/chunks"), orderBy("n")));
    const whole = joinChunks(got.docs.map((d) => ({
      n: d.data().n, bytes: d.data().data.toUint8Array() })), file.chunks);
    if (!whole) { state.fileNote = "Not all of it is up yet. Try again in a few minutes."; }
    else {
      const blob = new Blob([whole], { type: FILE_TYPES[file.type] || "application/octet-stream" });
      state.fileView = { file, url: URL.createObjectURL(blob) };
      state.fileNote = "";
    }
  } catch (error) {
    state.fileNote = "Couldn't open that. Are you online?";
  }
  drawPapers();
}

// ------------------------------------------------------- the paper timer
// 2026-10-11h: proper is "Do it properly": the page goes black with just
// the paper and its clock, full screen, and the tutor on her laptop is told
// so its own black screen comes up over everything else too.
function startTimer(title, minutes, proper) {
  state.timer = { title, endsMs: Date.now() + minutes * 60000, pausedLeft: null,
                  proper: Boolean(proper) };
  if (proper) {
    const edit = examEdit(title, minutes, state.timer.endsMs);
    if (edit) sendEdit(edit);
    try {
      const page = document.documentElement;
      if (page.requestFullscreen) page.requestFullscreen().catch(() => {});
    } catch (error) { /* full screen is a nicety, the black page is the point */ }
  }
  drawTimer();
}

function endExam(how) {
  const timer = state.timer;
  if (!timer || !timer.proper) return;
  if (timerLeft(timer, Date.now()) > 0) sendEdit({ kind: "exam_end", how });
  state.timer = null;
  try {
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
  } catch (error) { /* nothing to leave */ }
  drawTimer();
}

function drawExam() {
  const words = examWords(state.timer, Date.now());
  show("exam", Boolean(words));
  if (!words) return;
  $("exam-title").textContent = words.title;
  $("exam-clock").textContent = words.clock;
  $("exam-note").textContent = words.note;
  $("exam-done").textContent = words.over ? "OK" : "I've finished";
  $("exam-stop").hidden = words.over;
}

function drawTimer() {
  const bar = $("timer");
  const timer = state.timer;
  drawExam();
  show("timer", Boolean(timer) && !timer.proper);
  if (!timer || timer.proper) return;
  const left = timerLeft(timer, Date.now());
  $("timer-words").textContent = left > 0
    ? timer.title + ": " + clockText(left) + " left"
    : "Time's up on " + timer.title + ". Pens down, then mark it.";
  bar.classList.toggle("over", left <= 0);
  $("timer-pause").textContent = timer.pausedLeft !== null ? "Carry on" : "Pause";
  $("timer-pause").hidden = left <= 0;
}

function fileButton(label, file, cls) {
  const waiting = fileState(file);
  const node = button(waiting ? label + " (not up yet)" : label, cls || "soft",
                      () => { if (!waiting) openFile(file); });
  node.disabled = Boolean(waiting);
  if (waiting) node.title = waiting;
  return node;
}

// One past paper with its mark scheme and its timer.
function paperFolder(folder) {
  const card = el("div", "paper");
  card.append(el("p", "paper-title", folder.title));
  const facts = el("p", "muted");
  const choices = el("div", "choices");
  if (folder.paper) choices.append(fileButton(
    folder.paper.role === "both" ? "Open (questions and mark scheme)" : "Open paper",
    folder.paper, ""));
  if (folder.scheme && folder.scheme !== folder.paper) {
    choices.append(fileButton("Mark scheme", folder.scheme));
  }
  if (!folder.paper) facts.textContent = "Mark scheme only. The paper isn't in your folder.";
  if (folder.paper && folder.minutes) {
    facts.textContent = folder.marks + " marks, " + minutesText(folder.minutes * 60);
    choices.append(button("Start timer", "soft",
      () => startTimer(folder.title, folder.minutes)));
    choices.append(button("Do it properly", "soft",
      () => startTimer(folder.title, folder.minutes, true)));
  } else if (folder.paper) {
    // Marks not known for this one: she says how many, the time follows.
    const marks = el("input");
    marks.type = "number"; marks.min = "1"; marks.max = "400"; marks.inputMode = "numeric";
    marks.placeholder = "Marks"; marks.className = "marks";
    marks.setAttribute("aria-label", "How many marks is " + folder.title);
    facts.textContent = "Type the marks for a timer.";
    marks.addEventListener("input", () => {
      const mins = minutesForMarks(marks.value);
      facts.textContent = mins ? marks.value + " marks, " + minutesText(mins * 60)
                               : "Type the marks for a timer.";
    });
    choices.append(marks, button("Start timer", "soft", () => {
      const mins = minutesForMarks(marks.value);
      if (mins) startTimer(folder.title, mins);
    }), button("Do it properly", "soft", () => {
      const mins = minutesForMarks(marks.value);
      if (mins) startTimer(folder.title, mins, true);
    }));
  }
  card.append(facts, choices);
  return card;
}

// A folding section that remembers how she left it across redraws.
// startOpen ones remember being shut, the rest remember being opened.
function fold(key, title, count, fill, startOpen) {
  const box = el("details", "fold");
  box.open = startOpen ? !state.paperShut.has(key) : state.paperOpen.has(key);
  // Remembered on the press itself, not on the "toggle" event: that event
  // comes late, and a live update redrawing the page in between lost her
  // press and folded the section shut again.
  const head = el("summary", "", title + (count === null ? "" : " (" + count + ")"));
  head.addEventListener("click", () => {
    const opening = !box.open;
    if (startOpen) {
      if (opening) state.paperShut.delete(key); else state.paperShut.add(key);
    } else if (opening) state.paperOpen.add(key); else state.paperOpen.delete(key);
  });
  box.append(head);
  const inside = el("div", "fold-in");
  fill(inside);
  box.append(inside);
  return box;
}

function drawPapers() {
  const box = $("tab-papers");
  box.replaceChildren();
  if (state.fileView) {
    const { file, url } = state.fileView;
    const viewer = el("div", "viewer");
    viewer.append(button("Back to papers", "link", () => { closeFile(); drawPapers(); }));
    viewer.append(el("p", "big", file.name));
    const links = el("p");
    const tab = el("a", "", "Open in a new tab");
    tab.href = url; tab.target = "_blank"; tab.rel = "noopener";
    const keep = el("a", "", "Download");
    keep.href = url; keep.download = file.name;
    links.append(tab, keep);
    viewer.append(links);
    if (file.type === "pdf" || file.type === "txt") {
      const frame = el("iframe");
      frame.src = url; frame.title = file.name;
      viewer.append(frame);
      viewer.append(el("p", "muted", "If it shows blank on a phone, press Open in a new tab."));
    } else {
      const picture = el("img");
      picture.src = url; picture.alt = file.name;
      viewer.append(picture);
    }
    box.append(viewer);
    return;
  }
  if (state.fileNote) box.append(el("p", "muted", state.fileNote));
  if (!state.materials.length) {
    box.append(el("p", "empty", "Nothing here yet. Files in your REVISION folder come up from the laptop, a few at a time."));
    return;
  }
  const subjectFold = (subject) => {
    const papers = subject.exams.reduce((n, e) =>
      n + SHELVES.reduce((m, [key]) => m + e[key].length, 0), 0);
    return fold("s:" + subject.name, subject.name, null, (inside) => {
      subject.exams.forEach((exam) => {
        inside.append(el("h2", "exam", exam.name));
        SHELVES.forEach(([key, title]) => {
          if (!exam[key].length) return;
          // 2026-10-03: every shelf folds, like Notes does.
          inside.append(fold("k:" + subject.name + ":" + exam.name + ":" + key,
            title, exam[key].length,
            (shelf) => exam[key].forEach((folder) => shelf.append(paperFolder(folder))),
            true));
        });
        if (exam.notes.length) {
          inside.append(fold("n:" + subject.name + ":" + exam.name, "Notes",
            exam.notes.length, (notes) => {
              const list = el("ul");
              exam.notes.forEach((file) => {
                const waiting = fileState(file);
                const item = row(file.name, waiting || sizeText(file.size),
                                 waiting ? "off" : "tap");
                if (!waiting) {
                  item.tabIndex = 0;
                  item.setAttribute("role", "button");
                  item.addEventListener("click", () => openFile(file));
                  item.addEventListener("keydown", (e) => { if (e.key === "Enter") openFile(file); });
                }
                list.append(item);
              });
              notes.append(list);
            }));
        }
        if (!papers && !exam.notes.length) inside.append(el("p", "empty", "Nothing here yet."));
      });
    });
  };
  // 2026-10-03: Biology, Chemistry and Physics sit together under Sciences.
  withSciences(groupPapers(state.materials)).forEach((entry) => {
    if (entry.group) {
      box.append(fold("g:Sciences", "Sciences", null,
        (inside) => entry.group.forEach((subject) => inside.append(subjectFold(subject)))));
    } else box.append(subjectFold(entry));
  });
}

function drawSync() {
  $("status").textContent = state.meta && state.meta.last_sync
    ? "Laptop last synced " + clock12(state.meta.last_sync)
    : "Waiting for the laptop";
  $("sync-status").textContent = cloudGuard.full   // 2026-10-24d
    ? "The cloud's free limit is used up till about " + cloudResetWords(new Date()) + ". This page is showing what this browser already had, and it looks again every 20 minutes. Changes you make wait and go up when it's back. The tutor on your laptop works as normal."
    : syncStatus(state.asked, state.meta, Date.now());
  // 2026-10-17b: which website this is.
  if ($("site-version")) $("site-version").textContent = "Website " + APP_VERSION;
}

// ---- Her lesson review. It used to be a tab on the laptop; it's read here
// now. The two filters are built once and never redrawn, so a live update
// can't take what she's typing. Only the list under them is redrawn.
const review = { zone: null, subject: null, search: null, list: null };

function drawLessons() {
  const tab = $("tab-lessons");
  if (!review.zone) {
    review.zone = el("div");
    review.subject = el("select");
    review.subject.setAttribute("aria-label", "Which subject");
    review.search = el("input");
    review.search.type = "search";
    review.search.placeholder = "Search what you said, or a date";
    review.search.setAttribute("aria-label", "Search your lesson review");
    review.subject.addEventListener("change", drawLessons);
    review.search.addEventListener("input", drawLessons);
    const filters = el("div", "review-filters");
    filters.append(review.subject, review.search);
    review.list = el("div");
    review.zone.append(filters, review.list);
    tab.replaceChildren(review.zone);
  }
  const names = lessonSubjects(state.lessons.filter(lessonReal));
  const held = review.subject.value;
  const have = [...review.subject.options].map((o) => o.value).join("|");
  if (have !== [""].concat(names).join("|")) {
    review.subject.replaceChildren();
    const all = el("option", "", "All subjects"); all.value = "";
    review.subject.append(all);
    names.forEach((name) => { const o = el("option", "", name); o.value = name; review.subject.append(o); });
    review.subject.value = names.includes(held) ? held : "";
  }
  const days = lessonDays(state.lessons, review.subject.value, review.search.value);
  review.list.replaceChildren();
  if (!state.lessons.some(lessonReal)) {
    review.list.append(el("p", "empty", "Nothing here yet. After school the tutor asks what you did in each lesson, and it shows up here."));
    return;
  }
  if (!days.length) { review.list.append(el("p", "empty", "Nothing matches that.")); return; }
  const now = new Date();
  days.forEach((day) => {
    review.list.append(el("h2", "", lessonDayWords(day.day, now)));
    const card = el("div", "note");
    day.rows.forEach((line) => {
      const one = el("div", "review-line");
      one.append(el("span", "review-subject", line.subject || "School"), el("span", "grow", line.said));
      card.append(one);
    });
    review.list.append(card);
  });
}

// ------------------------------------------------------------- Rewards
// 2026-10-04h: "maybe a REWARDS page on the website. u can exchange time for
// stuff ... once converted, you cant un-convert." The prices and the balance
// come off the laptop. A swap is asked twice, sent to the laptop, and the
// laptop is what takes the minutes and writes it down.
function drawRewards() {
  const box = $("tab-rewards");
  if (!box) return;
  const extraField = box.querySelector(".swap-extra input");
  const heldExtra = extraField ? extraField.value : "";
  box.replaceChildren();
  const bank = state.bank;
  const now = Date.now();
  // A swap she's sent stays "sending" until the laptop's own row for it
  // turns up (one that wasn't there when she pressed), or 90 seconds pass.
  state.swapSent = state.swapSent.filter((s) => now - s.atMs < 90000 &&
    !state.rewards.some((r) => r.key === s.key && !s.had.includes(r.key + "|" + r.at)));
  const waiting = state.swapSent.reduce((n, s) => n + s.cost, 0);
  // 2026-10-04l: points. Minutes saved as points keep for three days and
  // can't be YouTube. A swap takes tonight's minutes first, then points.
  if (state.pointsSent && (now - state.pointsSent.atMs > 90000 ||
      (bank && Number(bank.points || 0) !== state.pointsSent.was))) state.pointsSent = null;
  const moving = state.pointsSent ? state.pointsSent.minutes : 0;
  const mins = bank ? Math.max(0, Number(bank.minutes || 0) - moving) : 0;
  const pts = bank ? Number(bank.points || 0) + moving : 0;
  const have = Math.max(0, mins + pts - waiting);
  const top = el("section", "ring-card bank-card");
  const pair = el("div", "bank-pair");
  const left = el("div"), right = el("div");
  left.append(el("p", "ring-kicker", "In the bank"), el("p", "bank-big", mins + " min"));
  right.append(el("p", "ring-kicker", "Points"), el("p", "bank-big", String(pts)));
  pair.append(left, right);
  // 2026-10-07: "add a toggle on rewards page". The overnight switch.
  const auto = autoPoints(bank, state.autoSent, now);
  if (state.autoSent && !auto.sending) state.autoSent = null;
  top.append(pair, el("p", "muted", bank
      ? "Minutes come from ticking things off. " + overnightWords(auto) + " Points keep for 3 days, then drop to a fifth. Points are for rewards only, never YouTube."
      : "Waiting for the laptop to send your balance. Open the tutor and it'll show here."));
  if (bank && auto.known) {
    const line = el("div", "switch-row");
    const words = el("div", "grow");
    words.append(el("p", "switch-name", "Save leftover minutes as points overnight"),
      el("p", "muted", auto.sending ? "Telling the laptop. A few seconds while the tutor is open."
        : auto.on ? "On. Nothing in the bank is lost at the end of the day."
        : "Off. Only a quarter of the bank is kept each night."));
    const flip = button(auto.on ? "On" : "Off", "switch", () => {
      state.autoSent = { on: !auto.on, atMs: Date.now() };
      drawRewards();
      sendEdit({ kind: "auto_points", on: !auto.on });
    });
    flip.setAttribute("role", "switch");
    flip.setAttribute("aria-checked", String(auto.on));
    flip.setAttribute("aria-label", "Save leftover minutes as points overnight");
    line.append(words, flip);
    top.append(line);
  } else if (bank) {
    top.append(el("p", "muted", "The overnight switch shows here once the tutor on the laptop has been restarted."));
  }
  if (bank && (bank.lots || []).length) {
    const soon = bank.lots[0];
    top.append(el("p", "muted", soon.points + " point" + (soon.points === 1 ? "" : "s") + " drop to a fifth in " +
      soon.left + " day" + (soon.left === 1 ? "" : "s") + "."));
  }
  if (waiting || moving) top.append(el("p", "muted", "Sending that to the laptop. A few seconds while the tutor is open."));
  if (bank && mins > 0) {
    const save = el("form", "save-points reward-foot");
    const field = el("input");
    field.type = "number"; field.min = "1"; field.max = String(mins); field.value = String(mins);
    field.setAttribute("aria-label", "How many minutes to save as points");
    const go = button(state.swapAsk === "points" ? "Sure? No YouTube from points" : "Save as points", "soft", null);
    go.type = "submit";
    save.append(field, go);
    save.addEventListener("submit", (event) => {
      event.preventDefault();
      const n = Math.max(1, Math.min(mins, Math.floor(Number(field.value) || 0)));
      if (state.swapAsk !== "points") {
        state.swapAsk = "points";
        go.textContent = "Sure? No YouTube from points";
        return;
      }
      state.swapAsk = null;
      state.pointsSent = { minutes: n, atMs: Date.now(), was: Number(bank.points || 0) };
      drawRewards();
      sendEdit({ kind: "points", minutes: n });
    });
    top.append(save);
  }
  box.append(top);
  try { drawCompanionCards(box); } catch (error) { /* never stops the page */ }   // 2026-11-20c
  if (!bank) return;
  const list = el("div", "reward-list");
  (bank.rewards || []).forEach((reward) => {
    const card = el("section", "reward");
    const can = have >= reward.cost;
    card.append(el("p", "reward-name", reward.name), el("p", "muted", reward.note || ""));
    const foot = el("div", "reward-foot");
    foot.append(el("span", "reward-cost", reward.cost + " min"));
    const asking = state.swapAsk === reward.key;
    if (asking) {
      foot.append(button("Yes, swap " + reward.cost, "", () => {
        state.swapAsk = null;
        state.swapSent.push({ key: reward.key, cost: reward.cost, atMs: Date.now(),
          had: state.rewards.map((r) => r.key + "|" + r.at) });
        drawRewards();
        sendEdit({ kind: "redeem", reward: reward.key });
      }), button("No", "soft", () => { state.swapAsk = null; drawRewards(); }));
    } else {
      const go = button(can ? "Swap" : (reward.cost - have) + " more to go", can ? "" : "soft",
        () => { state.swapAsk = reward.key; drawRewards(); });
      go.disabled = !can;
      foot.append(go);
    }
    card.append(foot);
    if (asking) card.append(el("p", "reward-warn", "This can't be undone. The minutes are gone from the bank for good."));
    list.append(card);
  });
  // Extra minutes to finish a movie, four banked for each one.
  const extra = bank.extra;
  const hasMovie = state.rewards.some((r) => r.key === "movie");
  if (extra && hasMovie) {
    const card = el("section", "reward");
    card.append(el("p", "reward-name", "Extra minutes to finish the movie"),
      el("p", "muted", extra.rate + " banked minutes for each extra minute."));
    const form = el("form", "swap-extra reward-foot");
    const field = el("input");
    field.type = "number"; field.min = "1"; field.max = String(extra.max || 120);
    field.value = heldExtra || "10";
    field.setAttribute("aria-label", "How many extra minutes");
    const cost = () => Math.max(1, Math.min(Number(extra.max || 120), Math.floor(Number(field.value) || 1))) * extra.rate;
    const price = el("span", "reward-cost", cost() + " min");
    field.addEventListener("input", () => { price.textContent = cost() + " min"; });
    const go = button("Swap", "", null);
    go.type = "submit";
    form.append(field, price, go);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const minutes = cost() / extra.rate;
      if (cost() > have) { price.textContent = "Not enough: " + cost() + " min"; return; }
      if (state.swapAsk !== "extra:" + minutes) {
        state.swapAsk = "extra:" + minutes;
        go.textContent = "Sure? Can't be undone";
        return;
      }
      state.swapAsk = null;
      state.swapSent.push({ key: extra.key, cost: cost(), atMs: Date.now(),
          had: state.rewards.map((r) => r.key + "|" + r.at) });
      drawRewards();
      sendEdit({ kind: "redeem", reward: extra.key, minutes });
    });
    card.append(form);
    list.append(card);
  }
  box.append(list);
  box.append(el("p", "muted", "More rewards to come."));
  // 2026-10-07b: "rewards can't be marked used". Two piles: still to use,
  // and used. A press shows at once; the laptop writes it down.
  Object.keys(state.usedSent).forEach((id) => {
    const row = state.rewards.find((r) => String(r.id) === id);
    if (!row || !rewardUse(row, state.usedSent[id], now).sending) delete state.usedSent[id];
  });
  const piles = rewardPiles(state.rewards, state.usedSent, now);
  box.append(el("h2", "", "Swapped so far"));
  if (!piles.waiting.length && !piles.used.length) {
    box.append(el("p", "empty", "Nothing yet. What you swap is kept here, with when."));
    return;
  }
  const when = (stamp) => lessonDayWords(String(stamp).slice(0, 10), new Date()) + ", " + clock12(stamp);
  const pile = (title, rows, used) => {
    box.append(el("p", "swap-pile", title + " (" + rows.length + ")"));
    const list = el("ul", "history swapped");
    rows.forEach((r) => {
      const item = el("li", "history-line" + (used ? " used" : ""));
      const words = el("span", "grow");
      words.append(el("span", "swap-name", r.name),
        el("span", "swap-when", used
          ? (r.use.when ? "Used " + when(r.use.when) : "Used") + ". Swapped " + when(r.at) + ", " + r.cost + " min."
          : "Swapped " + when(r.at) + ", " + r.cost + " min."));
      const go = button(r.use.sending ? "Sending" : used ? "Not used yet" : "Mark used", "quiet", () => {
        state.usedSent[String(r.id)] = { used: !used, atMs: Date.now() };
        drawRewards();
        sendEdit({ kind: "reward_used", id: Number(r.id), used: !used });
      });
      go.disabled = r.use.sending;
      item.append(words, go);
      list.append(item);
    });
    box.append(list);
  };
  if (piles.waiting.length) pile("Still to use", piles.waiting, false);
  if (piles.used.length) pile("Used", piles.used, true);
}

// ------------------------------------------------------------ 2026-10-19i
// The Day page, her "Power Page": "ok incorperate this to the website ...
// somehow". Like her notebook page: the North Star at the top, habits and
// mood, the half hours down the left, Tasks / Notes / Carry over on the
// right. Tasks, ticks and times are her real ones (the laptop's); the star,
// habits, mood, productivity, notes and what's urgent live in pages/<day>.
const page = { day: "", held: null, typingAt: null, chip: null, said: "", notesTimer: null, notesDirty: false };
// 2026-10-19q: "hwo do i refresh without losnig progress?" The smart plan's answers are kept on this device.
page.smart = (() => { const s = recall("tutor-smart", null);
  return s && typeof s === "object" && s.answers && typeof s.answers === "object" ? { view: s.view === "plan" ? "plan" : "ask", answers: s.answers,
    deadline: /^\d{4}-\d{2}-\d{2}$/.test(String(s.deadline || "")) ? s.deadline : smartDefaults(new Date()).deadline,
    start: /^\d{4}-\d{2}-\d{2}$/.test(String(s.start || "")) ? s.start : smartDefaults(new Date()).start,
    light: Array.isArray(s.light) ? s.light : smartDefaults(new Date()).light,
    gone: s.gone && typeof s.gone === "object" ? s.gone : {}, said: "" } : null; })();
function smartSave() { keep("tutor-smart", page.smart ? { ...page.smart, busy: false } : null); }

function pageDayNow() {
  const today = isoDay(new Date());
  // 2026-10-20h: the Day page is her "today" now (the Now card), so it opens on
  // today at any hour; "Plan tomorrow" is a button after 7pm (was: after 7pm
  // it opened on tomorrow).
  if (!page.day) page.day = today;
  return page.day;
}
function addDayIso(day, by) {
  const d = new Date(day + "T12:00:00");
  d.setDate(d.getDate() + by);
  return isoDay(d);
}
function pageOf(day) { return pageData(state.pages[day]); }
function savePage(day, patch) {
  state.pages[day] = { ...(state.pages[day] || {}), ...patch };
  drawPage();
  if (!cloud) return Promise.resolve(false);
  return setDoc(doc(cloud.db, cloud.base + "pages/" + day), { ...patch, at: isoNow(new Date()) }, { merge: true })
    .then(() => true).catch(() => { page.said = "Couldn't save that. Are you online?"; drawPage(); return false; });
}
function pageLines(day) {
  const found = allDays(state.alldays);
  if (!found) return [];
  return calendarCells([day], found, state.moves, state.exams, state.tasks, new Date(), 0,
                       state.swaps, locksNow(found), state.pendingDays)[0].lines;
}
function pageTimes() { return mergedTimes(allDays(state.alldays), state.timesWaiting, Date.now()); }
function pageHold(line) {
  page.held = page.held && page.held.raw === line.raw ? null : { raw: line.raw, day: page.day };
  page.said = page.held ? "Now press a time on the left for “" + lineLabel(line.raw) + "”." : "";
  drawPage();
}
function pagePlace(raw, minute) {
  const day = page.day;
  page.held = null; page.chip = null;
  page.said = "“" + lineLabel(raw) + "” at " + clockWords(hhmm(minute)) + ".";
  Promise.resolve(placeAt({ text: raw, from: day }, day, hhmm(minute))).then(drawPage);
  drawPage();
}
function pageAddAt(text, minute) {
  const words = String(text || "").trim();
  if (!words) return;
  putBack(page.day, words, minute === null ? "" : hhmm(minute));
  page.said = "Added “" + words + "”" + (minute === null ? "." : " at " + clockWords(hhmm(minute)) + ".") +
    " It shows once the laptop has it.";
  page.typingAt = null;
  drawPage();
}

function pageStarCard(day, lines, data) {
  // 2026-10-19n: "id like to add a few north stars". Up to PAGE_MOST_STARS,
  // each with its own tick and an x to take it off.
  const card = el("div", "page-card page-star");
  const head = el("div", "page-star-head");
  const stars = data.stars || [];
  head.append(el("span", "page-star-icon", "\u2605"), el("span", "page-label", stars.length > 1 ? "North Stars" : "North Star"));
  card.append(head);
  const open = lines.filter((l) => l.kind === "line" && !l.repeat);
  const save = (list) => savePage(day, { stars: list, star: list.length ? list[0].text : "",
                                         starDone: list.length ? list[0].done : false });
  stars.forEach((s, i) => {
    const line = open.find((l) => l.raw === s.text);
    const done = line ? line.done : s.done;
    const row = el("div", "page-star-row" + (done ? " done" : ""));
    const tick = button("", "box" + (done ? " ticked" : ""), () => {
      if (line) markDone(day, line.raw, !line.done, true);
      if (!done) cheer();                    // 2026-10-21c: confetti and yay on a North Star too
      save(stars.map((o, j) => (j === i ? { text: o.text, done: !done } : o)));
    });
    tick.setAttribute("aria-label", (done ? "Untick " : "Tick ") + s.text);
    row.append(tick, el("span", "page-star-words", lineLabel(s.text)));
    const off = button("\u00d7", "quiet", () => save(stars.filter((o, j) => j !== i)));
    off.title = "Take it off the North Stars";
    off.setAttribute("aria-label", "Take " + s.text + " off the North Stars");
    row.append(off);
    card.append(row);
  });
  const room = stars.length < PAGE_MOST_STARS;
  if (stars.length && !page.starPicking) {
    if (stars.some((s) => !s.done)) card.append(el("p", "muted", "What matters most. Do these first."));
    if (room) card.append(button("+ Add a North Star", "quiet", () => { page.starPicking = true; drawPage(); }));
    return card;
  }
  if (!room) { page.starPicking = false; return card; }
  card.append(el("p", "muted", stars.length ? "Add another one (up to " + PAGE_MOST_STARS + ")." :
    "The thing that would make " + (day === isoDay(new Date()) ? "today" : "this day") + " a win. Pick it, then do it first."));
  const add = (words) => {
    page.starPicking = false;
    if (stars.some((s) => s.text.toLowerCase() === words.toLowerCase())) { drawPage(); return; }
    save(stars.concat([{ text: words, done: false }]));
  };
  // 2026-11-10: "i cant easily pick out north stars for ALLLL tasks- it
  // only shows a few". All of them (not the ticked ones, headings or bare
  // numbers); typing in the box narrows them down.
  const chips = el("div", "page-star-picks");
  const pickable = open.filter((l) => !l.done && !l.sub && !/^>?\s*\d{1,3}$/.test(String(l.raw || "").trim()) &&
    !stars.some((s) => s.text === l.raw));
  pickable.forEach((l) => {
    const raw = String(l.raw || "").trim();
    const shownWords = raw.startsWith(TODAY_GIFT) ? giftName(raw) : counterOf(raw) ? counterOf(raw).base : lineLabel(raw);
    const chip = button(shownWords, "quiet", () => add(l.raw));
    chip.dataset.words = shownWords.toLowerCase();
    applySubject(chip, l);
    chips.append(chip);
  });
  card.append(chips);
  const form = el("form", "page-inline");
  const field = el("input");
  field.placeholder = pickable.length > 8 ? "Type to find one, or type a new one" : "Or type it";
  field.addEventListener("input", () => {
    const want = field.value.trim().toLowerCase();
    chips.querySelectorAll("button").forEach((b) => { b.hidden = Boolean(want) && !b.dataset.words.includes(want); });
  });
  field.setAttribute("aria-label", "North Star");
  form.append(field, el("button", "", "Add"));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const words = field.value.trim();
    if (!words) return;
    if (!open.some((l) => l.raw === words)) putBack(day, words, "");
    add(words);
  });
  card.append(form);
  if (page.starPicking) card.append(button("Cancel", "quiet", () => { page.starPicking = false; drawPage(); }));
  return card;
}

function dotsRow(label, value, onPick) {
  const row = el("div", "page-dots");
  row.append(el("span", "page-dots-label", label));
  const group = el("div", "page-dots-set");
  group.setAttribute("role", "radiogroup");
  group.setAttribute("aria-label", label);
  for (let n = 1; n <= 5; n += 1) {
    const dot = button("", "page-dot" + (n <= value ? " on" : ""), () => onPick(n === value ? 0 : n));
    dot.setAttribute("role", "radio");
    dot.setAttribute("aria-checked", String(n === value));
    dot.setAttribute("aria-label", label + " " + n + " of 5");
    group.append(dot);
  }
  row.append(group);
  return row;
}

function pageTrackCard(day, data) {
  const card = el("div", "page-card page-track");
  card.append(el("span", "page-label", "Tracking"));
  const habits = pageHabits(state.pages.setup);
  const list = el("div", "page-habits");
  habits.forEach((h) => {
    const on = Boolean(data.habits[h]);
    const item = button("", "page-habit" + (on ? " on" : ""), () => { if (!on) cheer(); savePage(day, { habits: { ...data.habits, [h]: !on } }); });   // 2026-10-21c: yay
    item.append(el("span", "box" + (on ? " ticked" : "")), el("span", "", h));
    item.setAttribute("aria-pressed", String(on));
    list.append(item);
  });
  if (page.editHabits) {
    const form = el("form", "page-inline");
    const field = el("input");
    field.placeholder = "A habit (keep it small)";
    form.append(field, el("button", "", "Add"));
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const words = field.value.trim();
      if (!words || habits.length >= PAGE_MOST_HABITS) return;
      saveHabits(habits.concat([words]));
    });
    const edit = el("div", "page-habit-edit");
    habits.forEach((h) => edit.append(button(h + " ×", "quiet", () => saveHabits(habits.filter((x) => x !== h)))));
    if (habits.length < PAGE_MOST_HABITS) {
      PAGE_HABIT_IDEAS.filter((i) => !habits.includes(i)).slice(0, 3)
        .forEach((i) => edit.append(button("+ " + i, "quiet", () => saveHabits(habits.concat([i])))));
    }
    card.append(edit);
    if (habits.length < PAGE_MOST_HABITS) card.append(form);
    else card.append(el("p", "muted", PAGE_MOST_HABITS + " is plenty. Fewer is easier to keep."));
    card.append(button("Done", "quiet", () => { page.editHabits = false; drawPage(); }));
  } else {
    if (!habits.length) list.append(el("span", "muted", "No habits yet."));
    list.append(button(habits.length ? "Edit" : "Pick a few", "quiet page-habit-change",
      () => { page.editHabits = true; drawPage(); }));
  }
  card.append(list);
  card.append(dotsRow("Mood", data.mood, (n) => savePage(day, { mood: n })),
              dotsRow("Productivity", data.prod, (n) => savePage(day, { prod: n })));
  return card;
}
function saveHabits(list) {
  state.pages.setup = { habits: list };
  drawPage();
  if (cloud) setDoc(doc(cloud.db, cloud.base + "pages/setup"), { habits: list, at: isoNow(new Date()) }, { merge: true })
    .catch(() => { page.said = "Couldn't save that. Are you online?"; drawPage(); });
}

function pageBlocksCard(day, lines, times, events) {
  const card = el("div", "page-card page-blocks");
  const now = new Date();
  const isToday = day === isoDay(now);
  const col = timeColumn(lines.filter((l) => !l.repeat), day, times, events);
  const slots = pageSlots(col.timed);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const gaps = new Set(pageGaps(col.timed, isToday ? nowMin : 0));
  // 2026-10-19n: once a half hour's over, what she ticked off in it shows there.
  const did = day <= isoDay(now) ? pageDoneBySlot(state.history, day, now.getTime()) : {};
  const over = (m) => day < isoDay(now) || (isToday && m + 30 <= nowMin);
  card.append(el("span", "page-label", "Time blocks"));
  const grid = el("div", "page-slots");
  const early = Object.keys(did).map(Number).filter((m) => m < slots[0]).sort((x, y) => x - y);
  if (early.length) {
    const before = el("div", "page-did-early");
    before.append(el("span", "page-slot-time", "Earlier"));
    const list = el("div", "page-slot-body");
    early.forEach((m) => did[m].forEach((t) => list.append(el("div", "page-did", "\u2713 " + lineLabel(t) + "  " + clockWords(hhmm(m))))));
    before.append(list);
    grid.append(before);
  }
  slots.forEach((m) => {
    const ticked = over(m) ? (did[m] || []) : [];
    const slot = el("div", "page-slot" + (isToday && nowMin >= m && nowMin < m + 30 ? " now" : "") +
      (gaps.has(m) && !ticked.length ? " gap" : "") + (page.held ? " droppable" : ""));
    slot.append(el("span", "page-slot-time", clockWords(hhmm(m))));
    const body = el("div", "page-slot-body");
    ticked.forEach((t) => body.append(el("div", "page-did", "\u2713 " + lineLabel(t))));
    col.timed.filter((t) => t.start >= m && t.start < m + 30).forEach((t) => {
      if (t.kind === "event") {
        const chip = el("div", "page-block event");
        if (t.event.color) chip.style.setProperty("--subj", t.event.color);
        chip.append(el("span", "grow", t.label), el("span", "page-block-when", clockWords(hhmm(t.start)) + " to " + clockWords(hhmm(t.end))));
        body.append(chip);
        return;
      }
      const line = t.line;
      const open = page.chip === line.raw;
      const chip = el("div", "page-block" + (line.done ? " done" : "") + (open ? " open" : "") +
        ((pageOf(day).stars || []).some((s) => s.text === line.raw) ? " star" : ""));   // 2026-10-19n
      applySubject(chip, line);
      chip.draggable = true;
      chip.addEventListener("dragstart", (event) => {
        event.dataTransfer.setData("text/plain", line.raw);
        event.dataTransfer.effectAllowed = "move";
      });
      const tick = button("", "box" + (line.done ? " ticked" : ""), (event) => {
        event.stopPropagation();
        markDone(day, line.raw, !line.done, true);
        drawPage();
      });
      tick.setAttribute("aria-label", (line.done ? "Untick " : "Tick ") + line.raw);
      const name = button(lineLabel(line.raw), "page-block-name", (event) => {
        event.stopPropagation();
        page.chip = open ? null : line.raw;
        drawPage();
      });
      chip.append(tick, name, el("span", "page-block-when", clockWords(hhmm(t.start)) + " to " + clockWords(hhmm(t.end))));
      body.append(chip);
      if (open) {
        const tools = el("div", "page-block-tools");
        const at = times[day + "|" + line.raw];
        tools.append(
          button("+25% time", "quiet", () => { page.chip = null; sendTime(day, line.raw, longerBy(at, 0.25)); drawPage(); }),
          button("Move", "quiet", () => { page.chip = null; pageHold(line); }),
          button("Take its time off", "quiet", () => { page.chip = null; sendTime(day, line.raw, ""); drawPage(); }));
        body.append(tools);
      }
    });
    // A block that started earlier and is still going: a thin bar with its name.
    col.timed.filter((t) => t.start < m && t.end > m).forEach((t) => {
      const cont = el("div", "page-cont", "\u2502 " + (t.kind === "event" ? t.label : lineLabel(t.line.raw)));
      if (t.kind === "line") applySubject(cont, t.line);
      body.append(cont);
    });
    if (page.typingAt === m) {
      const form = el("form", "page-inline");
      const field = el("input");
      field.placeholder = "What at " + clockWords(hhmm(m)) + "?";
      form.append(field, el("button", "", "Add"));
      form.addEventListener("submit", (event) => { event.preventDefault(); pageAddAt(field.value, m); });
      field.addEventListener("keydown", (event) => { if (event.key === "Escape") { page.typingAt = null; drawPage(); } });
      body.append(form);
      setTimeout(() => field.focus(), 0);
    }
    slot.append(body);
    slot.addEventListener("click", (event) => {
      if (event.target.closest(".page-block, .page-block-tools, form")) return;
      if (page.held) { pagePlace(page.held.raw, m); return; }
      page.chip = null;
      page.typingAt = page.typingAt === m ? null : m;
      drawPage();
    });
    slot.addEventListener("dragover", (event) => { event.preventDefault(); event.dataTransfer.dropEffect = "move"; slot.classList.add("over"); });
    slot.addEventListener("dragleave", () => slot.classList.remove("over"));
    slot.addEventListener("drop", (event) => {
      event.preventDefault();
      const raw = event.dataTransfer.getData("text/plain");
      if (raw) pagePlace(raw, m);
    });
    grid.append(slot);
  });
  card.append(grid);
  const left = col.timed.filter((t) => t.kind === "line").length;
  const tips = [];
  if (gaps.size) tips.push(gaps.size === 1 ? "One empty half hour in there. Put something fun or something to learn in it, so scrolling doesn't fill it."
    : gaps.size + " empty half hours between blocks. Fill them with something fun or something to learn, so scrolling doesn't.");
  if (left) tips.push("Not sure how long something takes? Press it and give it 25% more.");
  else tips.push("Press a half hour to write something in, or drag a task here from Tasks.");
  tips.forEach((t) => card.append(el("p", "muted page-tip", t)));
  return card;
}

// 2026-10-25f: "a quick 'put back to ttaskbox' on the pwa day page tasks".
// The same move as dragging a task into the bank (moveLine to BANK), so the
// laptop does it the way it always has and Ctrl+Z on the calendar undoes it.
function backToBox(day, raw) {
  const problem = moveProblem(raw, day, BANK, new Date());
  if (problem) { page.said = problem; drawPage(); return; }
  if (page.nowRaw === raw) page.nowRaw = null;
  if (page.held && page.held.raw === raw) page.held = null;
  page.said = "\u201c" + lineLabel(raw) + "\u201d is back in the task box. Ctrl+Z on the calendar puts it back.";
  Promise.resolve(moveLine({ text: raw, from: day }, BANK)).then(() => drawPage());
  drawPage();
}
// 2026-10-25g: "put back in task box should have a are u sure / ctrl click =
// u are sure". The first press only arms it ("Sure?" for 4 seconds); the
// second press does it. Ctrl, Shift or Cmd click does it at once.
let boxArmed = null;
function boxSure(key, e, run) {
  if ((e && (e.ctrlKey || e.metaKey || e.shiftKey)) || (boxArmed && boxArmed.key === key && Date.now() < boxArmed.until)) {
    boxArmed = null;
    run();
    return;
  }
  boxArmed = { key, until: Date.now() + 4000 };
  page.said = "Put it back in the task box? Press again to be sure (Ctrl+click skips this).";
  drawPage();
  setTimeout(() => { if (boxArmed && boxArmed.key === key && Date.now() >= boxArmed.until) { boxArmed = null; drawPage(); } }, 4100);
}
function boxIsArmed(key) { return Boolean(boxArmed && boxArmed.key === key && Date.now() < boxArmed.until); }
function boxButton(day, raw, short) {
  const key = day + "|" + raw;
  const armed = boxIsArmed(key);
  const b = button(armed ? (short ? "?" : "Sure?") : (short ? "\u21A9" : "\u21A9 Box"), (short ? "now-box" : "quiet page-box") + (armed ? " armed" : ""), (e) => boxSure(key, e, () => backToBox(day, raw)));
  b.title = armed ? "Press again to put it back in the task box" : "Put it back in the task box (Ctrl+click skips the question)";
  b.setAttribute("aria-label", "Put back in the task box: " + raw);
  return b;
}

// 2026-10-25g: "option to quickly do 'move to tmrw'". One day on, the same
// move as dragging it onto the next day (moveLine, day_move), so the laptop
// does it the usual way and Ctrl+Z on the calendar undoes it.
function toTomorrow(day, raw) {
  const to = addDayIso(day, 1);
  const problem = moveProblem(raw, day, to, new Date());
  if (problem) { page.said = problem; drawPage(); return; }
  if (page.nowRaw === raw) page.nowRaw = null;
  if (page.held && page.held.raw === raw) page.held = null;
  page.said = "\u201c" + lineLabel(raw) + "\u201d moved to " + (day === isoDay(new Date()) ? "tomorrow" : dayHead(to, new Date())) + ". Ctrl+Z on the calendar puts it back.";
  Promise.resolve(moveLine({ text: raw, from: day }, to)).then(() => drawPage());
  drawPage();
}
function tmrwButton(day, raw, short) {
  const nice = day === isoDay(new Date()) ? "Tmrw" : "+1 day";
  const b = button(short ? "\u2192" : "\u2192 " + nice, short ? "now-tmrw" : "quiet page-tmrw", () => toTomorrow(day, raw));
  b.title = "Move it to " + (day === isoDay(new Date()) ? "tomorrow" : "the next day");
  b.setAttribute("aria-label", "Move to " + (day === isoDay(new Date()) ? "tomorrow" : "the next day") + ": " + raw);
  return b;
}

function pageTaskList(day, lines, times) {
  // 2026-10-21c: "maybe this could be collapseable? and also id like it to
  // show the mini lists". Hide folds the card (kept on this device); a
  // heading with lines under it is one mini list, folded until she opens it.
  const folded = Boolean(recall("tutor-pagetasks-folded", false));
  const card = el("div", "page-card page-tasks" + (folded ? " folded" : ""));
  const head = el("div", "now-head");
  head.append(el("span", "page-label", "Tasks"),
    button(folded ? "Show" : "Hide", "plan-check-fold tasks-fold", () => { keep("tutor-pagetasks-folded", !folded); drawPage(); }));
  card.append(head);
  const found = allDays(state.alldays);
  const d = found && found.days.find((x) => x.day === day);
  const raw = d ? dayLines(movedLines(day, d.lines), day, state.pendingDays) : [];
  const groups = pageGroups(raw);
  const known = new Set(raw.filter((l) => l.kind === "line").map((l) => l.raw));
  const loose = groups.loose.concat(lines.filter((l) => l.kind === "line" && !l.repeat && !known.has(l.raw)))
    .filter((l) => !deleting(day, l.raw));
  const openCount = loose.filter((l) => !l.done).length + groups.groups.reduce((n, g) => n + g.items.filter((l) => !l.done).length, 0);
  if (folded) { card.append(el("p", "muted", openCount + " open" + (groups.groups.length ? ", " + groups.groups.length + " mini " + (groups.groups.length === 1 ? "list" : "lists") : ""))); return card; }
  const list = el("div", "page-task-list");
  if (!loose.length && !groups.groups.length) list.append(el("p", "muted", "Nothing here yet. Brain dump everything below."));
  // 2026-11-10: "i dont like this for how tasks arent like" (Today). Same
  // look: counters with their bar, a 🎁 with its lock, its subject's colour.
  const looks = new Map();
  if (day === isoDay(new Date())) {
    todayLook(renamedLines(state.day && state.day.lines), state.pendingToday)
      .forEach((l) => { if (l.kind === "line") looks.set(l.text, l); });
  }
  const row = (line, inGroup) => {
    const at = times[day + "|" + line.raw];
    const held = page.held && page.held.raw === line.raw;
    const look = looks.get(String(line.raw || "").trim()) || {};
    const count = look.counter || counterOf(line.raw);
    const gift = look.gift || String(line.raw || "").trim().startsWith(TODAY_GIFT);
    const item = el("div", "page-task" + (line.done ? " done" : "") + (held ? " held" : "") + (line.sub || inGroup ? " sub" : "") +
      (gift ? " gift" : "") + (look.locked ? " locked" : ""));
    applySubject(item, line);
    if (!item.classList.contains("subj") && look.subject && subjectColour(look.subject)) {
      item.classList.add("subj");
      item.style.setProperty("--subj", subjectColour(look.subject));
    }
    item.draggable = !line.done;
    item.addEventListener("dragstart", (event) => {
      event.dataTransfer.setData("text/plain", line.raw);
      event.dataTransfer.effectAllowed = "move";
    });
    const tick = look.locked
      ? button("\u{1F512}", "box lock", () => {
        page.said = "Locked for now. Finish " + (look.waits || []).slice(0, 2).join(" and ") + " first.";
        drawPage();
      })
      : button("", "box" + (line.done ? " ticked" : ""), () => { markDone(day, line.raw, !line.done, true); drawPage(); });
    tick.setAttribute("aria-label", (look.locked ? "Locked: " : line.done ? "Untick " : "Tick ") + line.raw);
    const words = gift ? giftName(line.raw) : count ? count.base : lineLabel(line.text);
    const name = button(words, "page-task-name", () => { if (!line.done) pageHold(line); });
    item.append(tick, name);
    if (count) {
      const bar = el("span", "count-bar");
      const fill = el("span", "count-fill");
      fill.style.width = Math.round(100 * count.done / Math.max(1, count.total)) + "%";
      bar.append(fill);
      item.append(bar, el("span", "count-num", count.done + "/" + count.total));
    }
    const p = timeParts(at);
    if (p) item.append(el("span", "page-task-when", clockWords(hhmm(p.start))));   // 2026-11-10: no more "no time"
    if ((pageOf(day).stars || []).some((s) => s.text === line.raw)) item.append(el("span", "page-star-icon small", "★"));
    if (!line.done && !line.repeat && !line.sub && !inGroup && day >= isoDay(new Date())) {
      const extras = el("span", "page-task-extras");          // 2026-11-10: only on hover
      extras.append(tmrwButton(day, line.raw, false), boxButton(day, line.raw, false));
      item.append(extras);
    }   // 2026-10-25f, 25g
    return item;
  };
  const opened = recall("tutor-minilists-open", {});
  const miniList = (g) => {
    const key = day + "|" + g.raw;
    const isOpen = Boolean(opened[key]);
    const got = g.items.filter((l) => l.done).length;
    const box = el("div", "mini-list" + (isOpen ? " open" : "") + (got === g.items.length ? " all-done" : ""));
    const top = button("", "mini-list-head", () => { keep("tutor-minilists-open", { ...recall("tutor-minilists-open", {}), [key]: !isOpen }); drawPage(); });
    top.setAttribute("aria-expanded", String(isOpen));
    top.append(el("span", "mini-arrow", isOpen ? "▾" : "▸"), el("span", "mini-name", g.head), el("span", "mini-count", got + " of " + g.items.length));
    box.append(top);
    if (isOpen) g.items.forEach((line) => box.append(orderable(row(line, true), line)));
    return box;
  };
  // 2026-11-10: "reoder the tasks ... and add line gaps where it is just so
  // it feels... real". Her list in its own order, gaps and all; a task
  // dragged onto another goes there (on the laptop too).
  const orderable = (item, line) => {
    if (line.done || day < isoDay(new Date())) return item;
    item.addEventListener("dragover", (event) => { event.preventDefault(); item.classList.add("drop-here"); });
    item.addEventListener("dragleave", () => item.classList.remove("drop-here"));
    item.addEventListener("drop", (event) => {
      item.classList.remove("drop-here");
      const moving = event.dataTransfer.getData("text/plain");
      if (!moving || moving === line.raw || !raw.some((l) => l.raw === moving)) return;
      event.preventDefault();
      event.stopPropagation();
      const r = item.getBoundingClientRect();
      const order = raw.filter((l) => l.kind === "line").map((l) => l.raw).filter((t) => t !== moving);
      const at = order.indexOf(line.raw);
      const before = event.clientY > r.top + r.height / 2 ? (order[at + 1] || "") : line.raw;
      orderLine(day, moving, before);
    });
    return item;
  };
  const shown = new Set();
  let open = null, gap = false;
  raw.forEach((l) => {
    if (l.kind === "gap") { open = null; gap = list.children.length > 0; return; }
    if (gap) { list.append(el("div", "page-task-gap")); gap = false; }
    if (l.kind === "head") {
      open = groups.groups.find((g) => g.raw === l.raw && !shown.has(g));
      if (open) { shown.add(open); list.append(miniList(open)); }
      return;
    }
    if (l.kind !== "line" || l.repeat || deleting(day, l.raw)) return;
    if (open && open.items.includes(l)) return;
    list.append(orderable(row(l, false), l));
  });
  const extra = loose.filter((l) => !known.has(l.raw));
  if (extra.length) {
    list.append(el("div", "page-task-gap"));
    extra.forEach((line) => list.append(row(line, false)));
  }
  card.append(list);
  const form = el("form", "page-inline");
  const field = el("input");
  field.placeholder = "Add a task";
  field.setAttribute("aria-label", "Add a task to this day");
  form.append(field, el("button", "", "Add"));
  form.addEventListener("submit", (event) => { event.preventDefault(); pageAddAt(field.value, null); });
  card.append(form);
  return card;
}

// 2026-11-10: a line moved in a day's list, shown at once till the laptop's
// copy has it (2 minutes at most).
state.pendingMoves = [];
function movedLines(day, lines) {
  const now = Date.now();
  state.pendingMoves = state.pendingMoves.filter((m) => now - m.at < 120000);
  let out = (lines || []).slice();
  state.pendingMoves.filter((m) => m.day === day).forEach((m) => {
    const at = out.findIndex((l) => String(l.text || "").trim() === m.text);
    if (at < 0) return;
    const [line] = out.splice(at, 1);
    const to = m.before ? out.findIndex((l) => String(l.text || "").trim() === m.before) : -1;
    if (to < 0) out.push(line); else out.splice(to, 0, line);
  });
  return out;
}
async function orderLine(day, text, before) {
  state.pendingMoves.push({ day, text, before, at: Date.now() });
  drawPage();
  const ok = await sendEdit({ kind: "line_order", day, text, before });
  if (!ok) { page.said = "Couldn't move that. Are you online?"; drawPage(); }
}

// ---- 2026-11-10: the Day page's cards, where she puts them.
const PAGE_CARD_KEYS = ["star", "track", "school", "tasks", "basics", "treats", "notes", "fun", "carry"];
const PAGE_LAYOUT_START = [["star", "tasks", "carry"], ["track", "school", "basics", "treats", "notes", "fun"]];
function pageLayout() {
  const kept = recall("tutor-page-layout", null);
  const cols = Array.isArray(kept) && kept.length === 2 && kept.every(Array.isArray)
    ? kept.map((c) => c.filter((k) => PAGE_CARD_KEYS.includes(k))) : PAGE_LAYOUT_START.map((c) => c.slice());
  const seen = new Set(cols.flat());
  PAGE_LAYOUT_START.forEach((c, side) => c.forEach((k) => { if (!seen.has(k)) cols[side].push(k); }));
  return cols;
}
function pageLayoutSave(cols) { keep("tutor-page-layout", cols); }
function pageMove(key, side, index) {
  const cols = pageLayout().map((c) => c.filter((k) => k !== key));
  const to = Math.max(0, Math.min(1, side));
  cols[to].splice(Math.max(0, Math.min(index, cols[to].length)), 0, key);
  pageLayoutSave(cols);
}
function pageGrip(key) {
  const grip = button("\u283F", "page-grip", () => {});
  grip.title = "Drag to move this card. Or use the arrow keys.";
  grip.setAttribute("aria-label", "Move the " + key + " card (arrow keys)");
  grip.addEventListener("keydown", (event) => {
    const cols = pageLayout();
    const side = cols[0].includes(key) ? 0 : 1;
    const at = cols[side].indexOf(key);
    const moves = { ArrowUp: [side, at - 1], ArrowDown: [side, at + 1], ArrowLeft: [0, at], ArrowRight: [1, at] };
    if (!moves[event.key]) return;
    event.preventDefault();
    pageMove(key, moves[event.key][0], moves[event.key][1]);
    drawPage();
    const again = document.querySelector('#tab-page [data-card="' + key + '"] .page-grip');
    if (again) again.focus();
  });
  grip.addEventListener("pointerdown", (event) => pageDragStart(event, key, grip));
  return grip;
}
function pageDragStart(event, key, grip) {
  const card = grip.closest(".movable");
  const body = card && card.closest(".page-cols");
  if (!card || !body || narrow()) return;
  event.preventDefault();
  const rect = card.getBoundingClientRect();
  const hole = el("div", "page-hole");
  hole.style.height = rect.height + "px";
  card.after(hole);
  card.classList.add("dragging");
  Object.assign(card.style, { position: "fixed", left: rect.left + "px", top: rect.top + "px", width: rect.width + "px", zIndex: 50 });
  const dx = event.clientX - rect.left, dy = event.clientY - rect.top;
  page.dragging = true;
  const scroller = (() => { let n = body.parentElement; while (n && n !== document.body) { const o = getComputedStyle(n).overflowY; if ((o === "auto" || o === "scroll") && n.scrollHeight > n.clientHeight) return n; n = n.parentElement; } return null; })();
  const move = (e) => {
    card.style.left = (e.clientX - dx) + "px";
    card.style.top = (e.clientY - dy) + "px";
    const edge = e.clientY < 70 ? -18 : e.clientY > window.innerHeight - 70 ? 18 : 0;   // near the top or bottom: scroll
    if (edge) { if (scroller) scroller.scrollTop += edge; else window.scrollBy(0, edge); }
    const cols = [...body.querySelectorAll(".page-col")];
    const col = cols.find((c) => { const r = c.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right; }) ||
      cols.reduce((a, c) => (Math.abs(c.getBoundingClientRect().left - e.clientX) < Math.abs(a.getBoundingClientRect().left - e.clientX) ? c : a));
    const others = [...col.querySelectorAll(":scope > .movable")].filter((c) => c !== card);
    const before = others.find((c) => { const r = c.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
    if (before) before.before(hole); else col.append(hole);
  };
  const up = () => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    hole.replaceWith(card);
    card.classList.remove("dragging");
    card.removeAttribute("style");
    page.dragging = false;
    pageLayoutSave([...body.querySelectorAll(".page-col")].map((c) =>
      [...c.querySelectorAll(":scope > .movable")].map((n) => n.dataset.card)));
    drawPage();
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
}

// 2026-10-19o: a bank of fun things to do on a break. Her list lives in
// pages/fun {list}; the starter ideas show until she changes it.
const FUN_STARTERS = [
  "Ten minutes of a dog video",
  "Walk round the garden",
  "Draw a Warrior Cat",
  "Put on a song and dance to it",
  "Make a hot chocolate",
  "Ring Jaya",
  "Read one page of something fun",
  "Stretch like a cat",
  "Count the birds you can see",
  "Think up a new Warrior Cat name",
];
function funList() {
  const f = state.pages.fun;
  return f && Array.isArray(f.list) ? f.list : FUN_STARTERS.slice();
}
function saveFun(list) {
  state.pages.fun = { list };
  if (cloud) setDoc(doc(cloud.db, cloud.base + "pages/fun"), { list, at: isoNow(new Date()) }, { merge: true }).catch(() => {});
  drawPage();
}
function pageFunCard() {
  const list = funList();
  const card = el("div", "page-card page-fun");
  card.append(el("span", "page-label", "Fun stuff"));
  card.append(el("p", "page-said", page.funPick || "Stuck for something? Press Pick one."));
  card.append(button("Pick one", "quiet", () => {
    if (!list.length) return;
    page.funPick = list[Math.floor(Math.random() * list.length)];
    drawPage();
  }));
  const ul = el("ul", "page-fun-list");
  list.forEach((item, i) => {
    const li = el("li", "page-fun-item");
    li.append(el("span", "page-fun-words", item));
    li.append(button("Remove", "quiet page-fun-x", () => saveFun(list.filter((_, j) => j !== i))));
    ul.append(li);
  });
  card.append(ul);
  const row = el("div", "page-inline");
  const input = document.createElement("input");
  input.placeholder = "Add a fun thing";
  input.setAttribute("aria-label", "Add a fun thing");
  const add = () => { const t = input.value.trim(); if (t) saveFun([...list, t.slice(0, 120)]); };
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") add(); });
  row.append(input, button("Add", "quiet", add));
  card.append(row);
  return card;
}

// 2026-10-19o: smart plan. She sees her guessed answers, fixes what's
// wrong, sets a deadline, sees the plan, then Set it up sends it all.
function smartChips(label, options, now, set) {
  const row = el("div", "smart-q");
  row.append(el("span", "smart-q-label", label));
  options.forEach(([value, words]) => {
    const chip = button(words, "smart-chip" + (now === value ? " on" : ""), () => set(value));
    chip.setAttribute("aria-pressed", String(now === value));
    row.append(chip);
  });
  return row;
}

function pageSmartCard(found) {
  const s = page.smart;
  const now = new Date();
  const d0 = smartDefaults(now);
  if (!s.gone) s.gone = {};
  // 2026-10-20b: "YESTERDAY I SAID SOME TASKS ARE DONE ... WHY WONT IT EVER SAVE".
  // Done already is kept for good on this device, not just for one plan.
  const goneForGood = recall("tutor-smart-gone", {});
  const items = smartItems(found, state.tasks, state.exams, subjectNames(), now)
    .filter((it) => !s.gone[it.key] && !goneForGood[it.key])   // 2026-10-19q
    // 2026-10-20c: a task's subject from the bank's lists too, so subjects can be balanced.
    .map((it) => ({ ...it, subject: it.subject || subjectFor({ text: it.text }) || it.list || "" }));
  if (!s.prefs) s.prefs = recall("tutor-smart-prefs", { subjects: {}, words: {}, said: "" });
  const card = el("div", "page-card smart-card");
  card.append(el("span", "page-label", "Smart plan"));
  if (s.said) card.append(el("p", "page-said", s.said));
  const answer = (it) => ({ ...it, ...(s.answers[it.key] || {}) });
  const setA = (it, patch) => { s.answers[it.key] = { ...(s.answers[it.key] || {}), ...patch }; smartSave(); drawPage(); };
  const set = (patch) => { Object.assign(s, patch); smartSave(); drawPage(); };
  // 2026-10-19q: "no option to either do ive already done a task". Ticks it and takes it off the plan.
  const doneAlready = (it) => {
    s.gone[it.key] = true;
    keep("tutor-smart-gone", { ...recall("tutor-smart-gone", {}), [it.key]: true });   // 2026-10-20b
    if (it.from === "day") markDone(it.day, it.text, true);
    else if (it.from === "hw" && it.id) sendEdit({ kind: "tick", task: Number(it.id) });
    // 2026-10-21: a bank line she's already done comes out of the bank (or is
    // ticked in her Subjects box), not just out of the plan.
    else if (it.from === "bank") sendEdit({ kind: "bank_done", text: it.text, list: it.list || "" }).catch(() => {});
    s.said = "“" + it.text + "” is done" + (it.from === "bank" ? " and out of the bank" : ", ticked off") + ".";
    smartSave(); drawPage();
  };
  // 2026-10-20b: the knobs, on both steps, so she can try more or less and see it.
  const knobs = () => {
    const box = el("div", "smart-knobs");
    if (!s.start) s.start = d0.start;
    if (!Array.isArray(s.light)) s.light = d0.light;
    if (!s.budget) s.budget = d0.budget;
    if (!s.dayStart) s.dayStart = d0.dayStart;
    if (!s.dayEnd) s.dayEnd = d0.dayEnd;
    if (!s.spread) s.spread = d0.spread;
    if (s.piece === undefined) s.piece = 0;
    if (s.timeAll === undefined) s.timeAll = true;
    const today = isoDay(now);
    box.append(smartChips("Start from", [[today, "Today"], [addDayIso(today, 1), "Tomorrow"], [addDayIso(today, 2), "Day after"]], s.start,
      (v) => set({ start: v })));
    const easy = el("div", "smart-q");
    easy.append(el("span", "smart-q-label", "Go easy on"));
    [0, 1, 2, 3].map((n) => addDayIso(s.start, n)).forEach((d) => {
      const on = s.light.includes(d);
      const chip = button(dayHead(d, now), "smart-chip" + (on ? " on" : ""), () =>
        set({ light: on ? s.light.filter((x) => x !== d) : s.light.concat([d]) }));
      chip.setAttribute("aria-pressed", String(on));
      easy.append(chip);
    });
    easy.append(el("span", "muted smart-q-hint", "one new thing at most"));
    box.append(easy);
    box.append(smartChips("Work a day", [[120, "2 hours"], [180, "3 hours"], [240, "4 hours"], [300, "5 hours"], [360, "6 hours"], [480, "8 hours"]], s.budget,
      (v) => set({ budget: v })));
    box.append(smartChips("Day starts", [[7 * 60, "7am"], [8 * 60, "8am"], [9 * 60, "9am"], [10 * 60, "10am"], [11 * 60, "11am"]], s.dayStart,
      (v) => set({ dayStart: v })));
    box.append(smartChips("Day ends", [[17 * 60, "5pm"], [18 * 60, "6pm"], [19 * 60, "7pm"], [20 * 60, "8pm"], [21 * 60, "9pm"]], s.dayEnd,
      (v) => set({ dayEnd: v })));
    box.append(smartChips("Each piece", [[0, "Auto"], [15, "15 min"], [20, "20 min"], [30, "30 min"], [45, "45 min"]], s.piece,
      (v) => set({ piece: v })));
    box.append(smartChips("Spread", [["even", "Evenly across the days"], ["early", "Early as I can"]], s.spread,
      (v) => set({ spread: v })));
    box.append(smartChips("Your tasks", [[true, "Give them times too"], [false, "Leave their times"]], s.timeAll,
      (v) => set({ timeAll: v })));
    box.append(el("p", "muted smart-q-hint", "What's already on a day counts towards its time. Today starts from now. A 10 minute break after each one. Nothing goes after the deadline."));
    return box;
  };
  if (s.view === "ask") {
    card.append(el("p", "muted", "I've had a guess at each one. Fix anything that's wrong, pick your deadline, then press Make my plan."));
    const dl = el("label", "smart-deadline");
    dl.append(el("span", "", "Deadline for everything "));
    const pick = document.createElement("input");
    pick.type = "date";
    pick.value = s.deadline;
    pick.min = isoDay(now);
    pick.addEventListener("change", () => { if (pick.value) { s.deadline = pick.value; smartSave(); } });
    dl.append(pick);
    // 2026-10-19q: "or mass add the deadline".
    dl.append(button("Use this date for all", "quiet smart-all", () => {
      items.forEach((raw) => { const it = answer(raw); if (it.must !== false) s.answers[it.key] = { ...(s.answers[it.key] || {}), by: s.deadline }; });
      s.said = "Everything's due " + dayHead(s.deadline, now) + " now.";
      smartSave(); drawPage();
    }));
    card.append(dl);
    card.append(knobs());
    card.append(smartPrefsBox(s, items));                       // 2026-10-20c
    if (!items.length) { card.append(el("p", "muted", "Nothing to plan. Your days and the bank are empty.")); return card; }
    const list = el("div", "smart-list");
    items.forEach((raw) => {
      const it = answer(raw);
      const row = el("div", "smart-item" + (it.must === true ? " must" : it.must === "maybe" ? " maybe" : ""));
      const head = el("div", "smart-item-head");
      head.append(el("span", "smart-item-name", it.text));
      head.append(el("span", "smart-item-where", it.from === "day" ? dayHead(it.day, now) : it.from === "bank" ? "In the bank" : "Homework"));
      head.append(button("Done already", "quiet smart-done", () => doneAlready(it)));
      row.append(head);
      // 2026-10-20b: "which tasks are ok not to do": If there's time goes in only once the musts fit.
      const lvl = smartLevelOf(it, s.prefs);
      const fromSubject = (s.answers[it.key] || {}).must === undefined && lvl !== "normal";
      const shown = fromSubject ? (lvl === "skip" ? false : true) : it.must;
      row.append(smartChips("Needed?", [[true, "Must do"], ["maybe", "If there's time"], [false, "No"]], shown, (v) => setA(it, { must: v })));
      if (fromSubject) row.append(el("p", "muted smart-q-hint", "From your subjects: " + (SMART_LEVELS.find((l) => l[0] === lvl) || ["", lvl])[1]));
      if (shown !== false) {
        row.append(smartChips("What is it?", [["hw", "Homework"], ["test", "Test"], ["other", "Other"]], it.kind, (v) => setA(it, { kind: v })));
        if (it.kind === "test") {
          row.append(smartChips("Confident?", [["yes", "Yes"], ["kinda", "Kinda"], ["no", "No"]], it.confident, (v) => setA(it, { confident: v })));
        }
        const by = el("label", "smart-q");
        by.append(el("span", "smart-q-label", it.kind === "test" ? "Test day" : "Due"));
        const d = document.createElement("input");
        d.type = "date";
        d.value = it.by || "";
        d.addEventListener("change", () => setA(it, { by: d.value }));
        by.append(d, el("span", "muted smart-q-hint", it.by ? "" : "blank = the deadline"));
        row.append(by);
      }
      list.append(row);
    });
    card.append(list);
    const go = el("div", "smart-actions");
    go.append(button("Make my plan", "", () => { s.view = "plan"; s.said = ""; smartSave(); drawPage(); }),
              button("Close", "quiet", () => { page.smart = null; smartSave(); drawPage(); }));
    card.append(go);
    return card;
  }
  // The plan. 2026-10-20: at real times, coloured by subject, with what won't fit said.
  card.append(knobs());
  if (!Array.isArray(s.skip)) s.skip = [];
  const plan = smartPlan(items, s.answers, found, now, s.deadline,
    { start: s.start, light: s.light, budget: s.budget, dayStart: s.dayStart, dayEnd: s.dayEnd, spread: s.spread,
      piece: s.piece, timeAll: s.timeAll, skip: s.skip, prefs: s.prefs, nowMin: now.getHours() * 60 + now.getMinutes() });
  page.smartPlanNow = plan;
  const fresh = plan.steps.filter((st) => st.act === "add" || st.act === "move").length;
  const timed = plan.steps.filter((st) => st.act === "time" && st.at).length;
  if (!plan.steps.length) card.append(el("p", "muted", "Nothing's marked as needed. Go back and pick some."));
  if (plan.changes) card.append(el("p", "page-said", fresh + " new or moved (about " + minutesText(plan.minutes * 60) + ")" +
    (timed ? ", and " + timed + " of your tasks get a time" : "") + ". Up to " + minutesText(s.budget * 60) + " a day."));
  if (plan.late.length) card.append(el("p", "smart-late", "Already past the date: " + plan.late.join(", ") + ". They're on the first day."));
  if (plan.unplaced.length) card.append(el("p", "smart-late", "Won't fit before the deadline: " + plan.unplaced.join(", ") +
    ". Give yourself more time a day, shorter pieces, a later deadline, or make some “If there's time”."));
  if (plan.later && plan.later.length) card.append(el("p", "smart-later", "A bit a day, carried on after the deadline: " + plan.later.join(", ") + "."));
  if (s.skip.length) card.append(button("Put back the " + s.skip.length + " you took out", "quiet", () => set({ skip: [] })));
  Object.keys(plan.days).sort().forEach((day) => {
    const box = el("div", "smart-day");
    const total = plan.load[day] || 0;
    box.append(el("h3", "smart-day-head", dayHead(day, now) + "  ·  " + minutesText(total * 60) + " of " + minutesText(s.budget * 60)));
    plan.days[day].forEach((st) => {
      const line = el("div", "smart-step " + st.act);
      const colour = subjectColour(st.subject) || subjectColour(subjectFor({ text: st.text }));
      if (colour) { line.classList.add("subj"); line.style.setProperty("--subj", colour); }
      const span = timeParts(st.at);
      const own = mergedTimes(allDays(state.alldays), state.timesWaiting, Date.now())[st.id] || "";
      const ownSpan = timeParts(own);
      line.append(el("span", "smart-step-time", span ? clockWords(hhmm(span.start)) : ownSpan ? clockWords(hhmm(ownSpan.start)) : "no time"),
                  el("span", "smart-step-text", st.text),
                  el("span", "smart-step-tag", st.act === "add" ? "New" : st.act === "move" ? "Moved here" : st.act === "time" ? "Gets a time" : "Already here"));
      // 2026-10-20b: take one out of the plan.
      if (st.act !== "keep" || st.at) line.append(button("Skip", "quiet smart-skip", () => set({ skip: s.skip.concat([st.id]) })));
      box.append(line);
    });
    card.append(box);
  });
  const go = el("div", "smart-actions");
  if (plan.changes) {
    const setUp = button(s.busy ? "Setting it up..." : "Set it up", "", () => smartApply(plan));
    setUp.disabled = Boolean(s.busy);   // 2026-10-19s: one press only
    go.append(setUp);
  }
  go.append(button("Back", "quiet", () => { s.view = "ask"; smartSave(); drawPage(); }),
            button("Close", "quiet", () => { page.smart = null; smartSave(); drawPage(); }));
  card.append(go);
  return card;
}

// 2026-10-20c: her subjects and her words. She types what matters ("i HAVE
// to revise bio, english a bit a day") and presses Read it; each subject's
// chips show what it understood and she can change any.
function smartPrefsBox(s, items) {
  const box = el("div", "smart-prefs");
  box.append(el("span", "page-label", "What matters"));
  const words = el("textarea", "smart-words");
  words.placeholder = "Say it like you would to a friend: \u201cI HAVE to revise bio and finish all of DT. I should do physics. English a bit a day. Geo case study soonish. I have to do my Seneca.\u201d";
  words.value = s.prefs.said || "";
  words.setAttribute("aria-label", "What matters this week");
  const save = () => { keep("tutor-smart-prefs", s.prefs); smartSave(); drawPage(); };
  const read = button("Read it", "", () => {
    const got = smartReadWords(words.value, items);
    s.prefs = { subjects: { ...s.prefs.subjects, ...got.subjects }, words: { ...s.prefs.words, ...got.words }, said: words.value };
    const names = Object.keys(got.subjects).concat(Object.keys(got.words));
    s.said = names.length ? "Got it: " + names.map((n) => n + " " + ((SMART_LEVELS.find((l) => l[0] === (got.subjects[n] || got.words[n])) || ["", ""])[1]).toLowerCase()).join(", ") + "."
      : "I couldn't find a subject in that. Try \u201cI have to do bio\u201d.";
    save();
  });
  box.append(words, read);
  const keys = [...new Set(["biology", "chemistry", "physics", "maths", "english", "french", "geography", "dt", "business"]
    .concat(items.map((it) => smartSubjectKey(it.subject)).filter((k) => subjectColour(k))))]
    .filter((k) => items.some((it) => smartSubjectKey(it.subject) === k) || s.prefs.subjects[k]);
  const list = el("div", "smart-subjects");
  keys.forEach((k) => {
    const row = smartChips(k === "dt" ? "DT" : k[0].toUpperCase() + k.slice(1), [["normal", "Normal"]].concat(SMART_LEVELS),
      s.prefs.subjects[k] || "normal", (v) => { s.prefs.subjects = { ...s.prefs.subjects, [k]: v }; save(); });
    row.classList.add("smart-subject");
    const colour = subjectColour(k);
    if (colour) { row.classList.add("subj"); row.style.setProperty("--subj", colour); }
    list.append(row);
  });
  Object.keys(s.prefs.words || {}).forEach((w) => {
    const row = smartChips("\u201c" + w + "\u201d", [["normal", "Normal"]].concat(SMART_LEVELS), s.prefs.words[w],
      (v) => { s.prefs.words = { ...s.prefs.words, [w]: v }; save(); });
    list.append(row);
  });
  box.append(list);
  box.append(el("p", "muted smart-q-hint", "Every subject that isn\u2019t \u201cNot now\u201d gets something every day it has work. Must comes up most. A bit a day is one piece a day."));
  return box;
}

// 2026-10-20: the clean-up for what an earlier smart plan piled on her days.
// She sees the list and presses Remove; nothing goes till she does.
function smartCleanCard(found) {
  const list = smartLeftovers(found, recall("tutor-smart-made", []), new Date());
  if (!list.length && !page.cleanSaid) return null;
  const card = el("div", "page-card smart-clean");
  card.append(el("span", "page-label", "Clean up the smart plan"));
  if (page.cleanSaid) card.append(el("p", "page-said", page.cleanSaid));
  if (!list.length) { card.append(button("OK", "quiet", () => { page.cleanSaid = ""; drawPage(); })); return card; }
  card.append(el("p", "", "The last smart plan put " + list.length + " things on your days (the \u201cHW:\u201d and \u201cGo over\u201d ones). Your real tasks stay where they are."));
  const byDay = {};
  list.forEach((l) => { byDay[l.day] = (byDay[l.day] || 0) + 1; });
  card.append(el("p", "muted", Object.keys(byDay).sort().map((d) => dayHead(d, new Date()) + ": " + byDay[d]).join(" \u00b7 ")));
  const shown = el("details", "smart-clean-list");
  shown.append(el("summary", "", "See them"));
  list.forEach((l) => shown.append(el("div", "muted", dayHead(l.day, new Date()) + ": " + l.text)));
  card.append(shown);
  const go = button(page.cleaning ? "Removing..." : "Remove all " + list.length, "", () => smartClean(list));
  go.disabled = Boolean(page.cleaning);
  card.append(go);
  return card;
}

async function smartClean(list) {
  if (page.cleaning) return;
  page.cleaning = true;
  let done = 0;
  let gone = 0;
  const within = (p) => Promise.race([Promise.resolve(p), new Promise((r) => setTimeout(() => r("slow"), 8000))]);
  for (const l of list) {
    page.cleanSaid = "Removing: " + done + " of " + list.length + ". Keep this page open.";
    drawPage();
    try { if (await within(sendEdit({ kind: "day_del", day: l.day, text: l.text }))) gone += 1; } catch (error) { /* next one */ }
    done += 1;
  }
  page.cleaning = false;
  keep("tutor-smart-made", []);
  page.cleanSaid = "Sent " + gone + " to come off. The laptop takes them off in a minute or so while the tutor is open.";
  drawPage();
}

// 2026-10-19s: "set it up seems to be unresponsive". Each step is two trips
// to the cloud, one after another, and nothing showed till the end. Now it
// says how far it's got straight away, a second press does nothing, and a
// step that hangs or breaks is skipped after 8 seconds instead of stopping it.
async function smartApply(plan) {
  const s = page.smart;
  if (!s || s.busy) return;
  const todo = plan.steps.filter((st) => (st.act === "add" || st.act === "move") || ((st.act === "time" || st.act === "keep") && st.at));   // 2026-10-20b
  s.busy = true;
  let sent = 0;
  let done = 0;
  const failed = [];
  const tell = () => { s.said = "Setting it up: " + done + " of " + todo.length + ". Keep this page open."; drawPage(); };
  tell();
  const within = (p) => Promise.race([Promise.resolve(p), new Promise((r) => setTimeout(() => r("slow"), 8000))]);
  for (const st of todo) {
    let ok = false;
    try {
      if (st.act === "time" || st.act === "keep") ok = await within(sendEdit({ kind: "line_time", day: st.day, text: st.text, time: st.at }));   // 2026-10-20b: only a time
      else if (st.act === "add") ok = await within(sendEdit({ kind: "day_add", day: st.day, text: st.text }));
      else if (st.from === "bank") ok = await within(st.pick ? pickToDay({ text: st.text, from: BANK_PICK }, st.day, st.at || "") : moveLine({ text: st.text, from: BANK }, st.day));
      else ok = await within(moveLine({ text: st.text, from: st.from }, st.day));
      // 2026-10-20: "set it in the actual TIMED CALENDAR".
      if ((st.act === "add" || st.act === "move") && ok && st.at && !(st.from === "bank" && st.pick)) await within(sendEdit({ kind: "line_time", day: st.day, text: st.text, time: st.at }));
      if (ok && st.act === "add") keep("tutor-smart-made", recall("tutor-smart-made", []).concat([{ day: st.day, text: st.text }]).slice(-300));
    } catch (error) {
      console.log("[smart] step failed", st.text, error);
      ok = false;
    }
    if (ok === true || ok === "slow") sent += 1; else failed.push(st.text);
    done += 1;
    tell();
  }
  page.smart = null;
  smartSave();
  page.said = (sent ? "Smart plan's set up: " + sent + " " + (sent === 1 ? "change" : "changes") +
    ". The laptop takes them in a few seconds while the tutor is open." : "Couldn't send the plan. Are you online?") +
    (failed.length ? " Didn't go: " + failed.join(", ") + "." : "");
  drawPage();
}

// 2026-10-20d: her "today". One thing now, big; tick it and the next comes
// up. She can pick whatever she feels like (from today, or from another day,
// which brings it to today), say "Not today" (it goes to tomorrow), or push
// the rest of today later when she's running over. Below, today in loose
// blocks: morning, afternoon, evening, any time.
function pageRollover(found, today) {
  // 2026-10-23: this never moved anything. The laptop doesn't send days gone
  // by, and a move off a day gone is refused (moveProblem, and the laptop's
  // day_move), so "Morning. N from yesterday are on today now" wasn't true.
  // Yesterday comes over with "Bring yesterday's over" now (carryBar).
  keep("tutor-rolled", today);
}

// ---- 2026-10-23: "take EVERYTHING that was done yesterday and move it to
// today": not the basics, not what's done, lists and Do 1 from cards too, and
// the treats not earned yet (a set or a number of tasks only counts what's
// left). The laptop moves the lines (carry_all), the treats move here.
function carryNow(found) {
  const c = carryOf(found);
  const today = isoDay(new Date());
  if (!c || c.from >= today) return null;
  const sent = state.carrySent && state.carrySent.from === c.from && Date.now() - state.carrySent.atMs < 120000 ? state.carrySent : null;
  const lines = c.lines.filter((x) => !(sent && (!sent.texts || sent.texts.includes(x))));
  const open = c.lines.map((raw) => ({ raw, subject: subjectFor({ text: raw }) || "" }));
  const t = treatsData();
  const tr = treatsCarry(t.rules, t.got, c.also.length ? c.also.concat([c.from]) : c.from, today, c.done, open);   // 2026-10-23d
  return { c, lines, treats: tr, today };
}
function bringOver(texts) {
  const found = allDays(state.alldays);
  const k = carryNow(found);
  if (!k) return;
  const pick = texts ? k.lines.filter((x) => texts.includes(x)) : k.lines;
  const moved = texts ? [] : k.treats.moved;
  if (moved.length) saveTreats({ rules: k.treats.rules.map((r) => ({ ...r })) });
  if (pick.length) {
    const now = Date.now();
    state.picksWaiting = state.picksWaiting.concat(pick.map((text) => ({ text, to: k.today, had: pickCount(found, k.today, text), atMs: now })));
    state.carrySent = { from: k.c.from, atMs: now, texts: texts ? pick.slice() : null };
    sendEdit({ kind: "carry_all", from: k.c.from, to: k.today, ...(texts ? { texts: pick } : {}) });
  }
  const bits = [];
  if (pick.length) bits.push(pick.length + (pick.length === 1 ? " task" : " tasks"));
  if (moved.length) bits.push(moved.length + (moved.length === 1 ? " treat" : " treats"));
  page.said = bits.length ? bits.join(" and ") + " brought over to today. Done ones and the basics stayed behind." +
    (moved.some((r) => r.kind !== "task" && r.kind !== "timer") ? " Treats only count what's left now." : "") +
    (pick.length ? " The tasks show once the laptop has them." : "") : "Nothing to bring over.";
  state.calSaid = page.said;
  if (pick.length || moved.length) cheer();
  drawPage(); drawCalendar();
}
// The laptop's own Continue brought the lines: the treats come too, once.
// 2026-10-24e: the laptop's Sort into groups, put in today's columns once.
// Waits for the pages to be in, so it knows if it's been done (sortAt).
function sortFromLaptop() {
  if (!cloud || !state.pagesIn) return;
  const today = isoDay(new Date());
  const s = sortOf(allDays(state.alldays), today);
  const mine = state.pages[today] || {};
  if (!s || mine.sortAt === s.at || sortFromLaptop.done === s.at) return;
  sortFromLaptop.done = s.at;
  const r = sortPrio(s, pageLines(today), mine.prio);
  state.pages[today] = { ...mine, prio: r.prio, sortAt: s.at };
  setDoc(doc(cloud.db, cloud.base + "pages/" + today), { prio: r.prio, sortAt: s.at }, { merge: true }).catch(() => {});
  page.said = "The tutor sorted today into your four groups" + (r.moved ? " (" + r.moved + " moved)" : "") + ". Drag any you'd put somewhere else.";
  drawPage();
}

function carryTreatsFromLaptop() {
  const found = allDays(state.alldays);
  const k = carryNow(found);
  if (!k || !k.c.brought || !k.treats.moved.length) return;
  saveTreats({ rules: k.treats.rules.map((r) => ({ ...r })) });
  page.said = k.treats.moved.length + (k.treats.moved.length === 1 ? " treat" : " treats") + " from " + carryWords(0, 0, k.c.from, k.today, k.c.also).day + " came over to today too.";
  drawPage();
}
function carryBar(found) {
  const k = carryNow(found);
  if (!k) return null;
  const n = k.lines.length, m = k.treats.moved.length;
  if (!n && !m) return null;
  if (recall("tutor-carry-hide", "") === k.today + "|" + k.c.from) return null;
  const words = carryWords(n, m, k.c.from, k.today, k.c.also);
  const bar = el("div", "carry-bar");
  bar.append(el("span", "carry-what", "Still to do from " + words.day + ": " + [n ? n + (n === 1 ? " task" : " tasks") : "", m ? m + (m === 1 ? " treat" : " treats") : ""].filter(Boolean).join(", ") +
    ". Not the basics, not what's done."));
  const go = button(words.button, "carry-go", () => bringOver(null));
  go.title = "Everything not done (lists and Do 1 from cards too) comes to today, and the treats not earned yet";
  bar.append(go, button("Not now", "quiet carry-later", () => { keep("tutor-carry-hide", k.today + "|" + k.c.from); drawPage(); }));
  return bar;
}

// 2026-10-20f: a task dropped on a block goes after the last one there
// (today's current block: from now), keeping its length; on "Any time" it
// loses its time.
// 2026-10-20d: "esp bc it shuld be this". The laptop hears what she's
// steering by on the Now card, and keeps its own task time cards quiet for a
// few hours after (now_pick).
function nowSteer(text) { sendEdit({ kind: "now_pick", text: String(text || "") }).catch(() => {}); }

function nowMoveTo(day, raw, key, from, to, list, times, nowMin) {
  if (key === "any") { sendTime(day, raw, ""); page.said = "“" + lineLabel(raw) + "” is any time now."; drawPage(); return; }
  const own = timeParts(times[day + "|" + raw]);
  const length = own && own.end !== null ? own.end - own.start : 30;
  const others = list.filter((l) => l.raw !== raw).map((l) => timeParts(times[day + "|" + l.raw])).filter(Boolean);
  let start = Math.max(from, key === nowBlockOf(nowMin) ? Math.ceil(nowMin / 15) * 15 : from, key === "morning" ? 8 * 60 : from);
  others.forEach((p) => { start = Math.max(start, p.end !== null ? p.end : p.start + 30); });
  if (start + length > to) start = Math.max(from, to - length);
  sendTime(day, raw, timeSpan(start, start + length));
  page.said = "“" + lineLabel(raw) + "” is at " + clockWords(hhmm(start)) + " now.";
  drawPage();
}

function pageNowCard(day, lines, times, found) {
  const now = new Date();
  const nowMin = now.getHours() * 60 + now.getMinutes();
  // 2026-10-20f: "why is it red?" The whole card took the task's subject
  // colour. Now the card stays plain; the subject is a small dot.
  // "add a hdie button": Hide folds it to one line (kept on this device).
  const folded = Boolean(recall("tutor-now-folded", false));
  const live = lines.filter((l) => !deleting(day, l.raw));
  const card = el("div", "page-card now-card" + (folded ? " folded" : ""));
  const head = el("div", "now-head");
  head.append(el("span", "page-label", "Now"),
    button(folded ? "Show" : "Hide", "plan-check-fold", () => { keep("tutor-now-folded", !folded); drawPage(); }));
  card.append(head);
  const prio = (state.pages[day] && state.pages[day].prio) || {};   // 2026-10-20h
  const pick = nowPickPrio(live, prio, page.nowRaw);
  const dot = (raw) => {
    const c = subjectColour(subjectFor({ text: raw }));
    const d = el("span", "now-dot");
    if (c) d.style.background = c; else d.classList.add("none");
    return d;
  };
  // 2026-10-22: "i LOVE this so much. i want this to be on the day page-
  // remove the this one, but i like the timer bit tho (that i can also add a
  // custom amt in)". The calendar's "On it" bar is the top of the Day page;
  // before anything's started it's an "Up next" bar with Start it.
  const flowing = state.flow && state.flow.day === day && day === isoDay(now) && live.some((l) => l.raw === state.flow.raw) ? state.flow : null;
  if (flowing) {
    const bar = flowBar(found, now, true);
    if (bar) card.append(bar);
    const on = live.find((l) => l.raw === flowing.raw);
    const timer = doingRow(day, on);
    if (timer) card.append(timer);
  } else if (!pick) {
    card.append(el("p", "now-name", "Nothing left on today. Well done."));
  } else {
    const bar = el("div", "flow-bar flow-idle");
    const what = el("div", "flow-what");
    const name = el("span", "flow-name now-name");
    name.append(document.createTextNode(lineLabel(pick.raw)));
    what.append(dot(pick.raw), el("span", "flow-label muted", "Up next"), name);
    const span = timeParts(times[day + "|" + pick.raw]);
    if (span) what.append(el("span", "flow-till muted", clockWords(hhmm(span.start)) + (span.end !== null ? " to " + clockWords(hhmm(span.end)) : "")));
    bar.append(what);
    const row = el("div", "flow-acts");
    const go = button("Start it", "flow-done now-start", () => flowStart(day, pick.raw));
    go.title = "Start it now. If it runs over it grows and the rest move down; when it's done the next comes up.";
    row.append(go,
      button("Done", "quiet now-done", () => {
        markDone(day, pick.raw, true, true);
        nowSteer(pick.raw);
        page.nowRaw = null;
        page.said = "Ticked off “" + lineLabel(pick.raw) + "”. Next one's up.";
        drawPage();
      }),
      button("Pick something else", "quiet", () => { page.nowChoose = !page.nowChoose; drawPage(); }),
      spinButton(day),
      quickWinButton(day, found, pick.raw),
      button("Not today", "quiet", () => {
        page.nowRaw = null;
        nowSteer(pick.raw);
        moveLine({ text: pick.raw, from: day }, addDayIso(day, 1));
        page.said = "“" + lineLabel(pick.raw) + "” is on tomorrow. That's fine.";
        drawPage();
      }),
      pick.repeat ? "" : button(boxIsArmed(day + "|" + pick.raw) ? "Sure?" : "Back to task box", "quiet now-box-bar" + (boxIsArmed(day + "|" + pick.raw) ? " armed" : ""), (e) => boxSure(day + "|" + pick.raw, e, () => backToBox(day, pick.raw))));
    // (25g: Not today already sends the pick to tomorrow, so no extra button here.)   // 2026-10-25f
    bar.append(row);
    card.append(bar);
    const timer = doingRow(day, pick);              // 2026-10-21: "while doing X"
    if (timer) card.append(timer);
  }
  if (folded) return card;
  // 2026-10-20h: her four columns, least to most needed. Press one to do it
  // now; drag it to another column; x deletes it.
  const cols = nowColumns(live, prio);
  // 2026-10-26: "if they can retain their lists tmrw-ish, if i want i can
  // click (import settings from yesterday)". Only on a press: it puts the
  // lines she hasn't placed on this day in the groups the last day with
  // groups had them, matched on their words. Nothing is read from the cloud.
  const fromDay = prevPrioDay(state.pages, day);
  const imp = fromDay ? importPrio(live, prio, (state.pages[fromDay] || {}).prio) : null;
  if (imp && imp.count > 0) {
    const bar = el("div", "now-import");
    const when = fromDay === addDayIso(day, -1) ? "yesterday" : dayHead(fromDay, new Date());
    const go = button("Use " + (when === "yesterday" ? "yesterday's" : when + "'s") + " groups (" + imp.count + ")", "quiet now-import-go", () => {
      savePage(day, { prio: imp.prio });
      page.said = imp.count + (imp.count === 1 ? " task is" : " tasks are") + " in the same group as on " + (when === "yesterday" ? "yesterday" : when) + ". Drag any you'd put somewhere else.";
      drawPage();
    });
    go.title = "Put the tasks you haven't grouped yet in the groups they were in on " + when;
    bar.append(go);
    card.append(bar);
  }
  // 2026-10-30c: "a quick win option where i can just multiselect quick
  // wins and they have a star". Quick wins: press the easy ones, then Star.
  const stars = quickStars(found, state.quickWaiting, Date.now());
  card.append(quickWinBar(day, live, stars));
  const wrap = el("div", "now-blocks" + (page.qwPick ? " qw-picking" : ""));
  NOW_PRIOS.forEach(([key, label]) => {
    const list = cols[key] || [];
    const b = el("div", "now-block prio-" + key);
    b.append(el("p", "now-block-head", label));
    b.addEventListener("dragover", (e) => { e.preventDefault(); b.classList.add("over"); });
    b.addEventListener("dragleave", () => b.classList.remove("over"));
    b.addEventListener("drop", (e) => {
      e.preventDefault();
      b.classList.remove("over");
      const raw = e.dataTransfer.getData("text/plain");
      if (!raw || nowPrioOf(raw, prio) === key || !live.some((l) => l.raw === raw)) return;   // 2026-10-26: only this day's own tasks
      savePage(day, { prio: { ...prio, [raw]: key } });
      page.said = "“" + lineLabel(raw) + "” is in " + label + " now.";
      drawPage();
    });
    list.forEach((l) => {
      const item = el("div", "now-item");
      const starred = stars.has(String(l.raw).trim().toLowerCase());      // 2026-10-30c
      const chosen = page.qwPick && page.qwSel.has(l.raw);
      const chip = button("", "now-chip" + (pick && l.raw === pick.raw ? " on" : "") + (chosen ? " qw-chosen" : ""), () => {
        if (page.qwPick) {                       // 2026-10-30c: picking quick wins
          if (page.qwSel.has(l.raw)) page.qwSel.delete(l.raw); else page.qwSel.add(l.raw);
          drawPage();
          return;
        }
        page.nowRaw = l.raw; page.nowChoose = false; nowSteer(l.raw); drawPage();
      });
      if (page.qwPick) chip.setAttribute("aria-pressed", String(Boolean(chosen)));
      chip.append(dot(l.raw));
      if (starred) { const st = el("span", "qw-star", "\u2605"); st.title = "Quick win"; st.setAttribute("aria-label", "Quick win"); chip.append(st); }
      chip.append(document.createTextNode(lineLabel(l.raw)));
      chip.draggable = true;
      chip.title = "Press to do it now. Drag it to another column.";
      chip.addEventListener("dragstart", (e) => { e.dataTransfer.setData("text/plain", l.raw); e.dataTransfer.effectAllowed = "move"; });
      // 2026-10-26: "ability to quickly drag them around": the whole row is
      // the handle, not just the words, and it dims while it's being dragged.
      item.draggable = true;
      item.addEventListener("dragstart", (e) => { e.dataTransfer.setData("text/plain", l.raw); e.dataTransfer.effectAllowed = "move"; item.classList.add("dragging"); });
      item.addEventListener("dragend", () => item.classList.remove("dragging"));
      const x = button("×", "now-x", () => {
        if (page.nowRaw === l.raw) page.nowRaw = null;
        deleteLine(day, l.raw);
        page.said = "Deleted “" + lineLabel(l.raw) + "”. Ctrl+Z on the calendar brings it back.";
        drawPage();
      });
      x.setAttribute("aria-label", "Delete " + l.raw);
      x.title = "Delete";
      if (!l.repeat && day >= isoDay(new Date())) item.append(chip, tmrwButton(day, l.raw, true), boxButton(day, l.raw, true), x);   // 2026-10-25f
      else item.append(chip, x);
      b.append(item);
    });
    if (!list.length) b.append(el("p", "muted now-empty", "Drag a task here"));
    // 2026-10-21: "no add tasks button here. should be. adn should sync ofc".
    // A new task goes on this day (the laptop gets it, like Add a task) and
    // into this column.
    if (page.nowAdd === key) {
      const form = el("form", "now-add");
      const field = el("input");
      field.placeholder = "New task";
      field.setAttribute("aria-label", "Add a task to " + label);
      form.append(field, el("button", "", "Add"));
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const text = field.value.trim();
        if (!text) { page.nowAdd = null; drawPage(); return; }
        putBack(day, text, "");
        const keepPrio = (state.pages[day] && state.pages[day].prio) || {};
        savePage(day, { prio: { ...keepPrio, [text]: key } });
        page.nowAdd = key;                 // stays open for the next one
        page.said = "Added “" + text + "” to " + label + ".";
        drawPage();
        setTimeout(() => { const again = document.querySelector(".now-add input"); if (again) again.focus(); }, 0);
      });
      field.addEventListener("keydown", (e) => { if (e.key === "Escape") { page.nowAdd = null; drawPage(); } });
      b.append(form);
      setTimeout(() => { if (document.activeElement === document.body) field.focus(); }, 0);
    } else {
      b.append(button("+ Add", "quiet now-add-go", () => { page.nowAdd = key; drawPage(); setTimeout(() => { const f = document.querySelector(".now-add input"); if (f) f.focus(); }, 0); }));
    }
    wrap.append(b);
  });
  card.append(wrap);
  // Something from another day: it comes to today.
  if (page.nowChoose) {
    const other = el("details", "now-other");
    other.append(el("summary", "", "Something from another day"));
    ((found && found.days) || []).filter((d) => d.day > day && d.day <= addDayIso(day, 7)).forEach((d) => {
      const open = d.lines.filter((l) => !l.done && String(l.text || "").trim() && !String(l.text).trim().startsWith(">"));
      if (!open.length) return;
      other.append(el("p", "now-block-head", dayHead(d.day, now)));
      open.forEach((l) => {
        const t = String(l.text).trim();
        const chip = button(lineLabel(t), "now-chip", () => {
          moveLine({ text: t, from: d.day }, day);
          page.nowRaw = t; page.nowChoose = false; nowSteer(t);
          page.said = "“" + lineLabel(t) + "” is on today now.";
          drawPage();
        });
        const c = subjectColour(subjectFor({ text: t }));
        if (c) { chip.classList.add("subj"); chip.style.setProperty("--subj", c); }
        other.append(chip);
      });
    });
    card.append(other);
  }
  return card;
}

// ---- 2026-10-30c: quick wins. "if im procrastinating/havent done anything
// in ages, or if i just wasted some time, it can just suggest that and ill
// be able to get it off my chest and yk, get into the swing of it". Starred
// here (the laptop keeps them: edit quick_win), suggested by Quick win on
// the Up next bar, and by the laptop on its own.
function quickWinBar(day, live, stars) {
  const bar = el("div", "qw-bar");
  if (!page.qwSel) page.qwSel = new Set();
  if (!page.qwPick) {
    const n = live.filter((l) => stars.has(String(l.raw).trim().toLowerCase())).length;
    const go = button("\u2605 Quick wins" + (n ? " (" + n + ")" : ""), "quiet qw-open", () => {
      page.qwPick = true;
      page.qwSel = new Set(live.filter((l) => stars.has(String(l.raw).trim().toLowerCase())).map((l) => l.raw));
      page.said = "Press the quick, easy ones, then Save. Starred ones get suggested when you're stuck.";
      drawPage();
    });
    go.title = "Pick your quick wins: easy tasks to get you going when you're stuck";
    bar.append(go);
    return bar;
  }
  const n = page.qwSel.size;
  bar.classList.add("on");
  bar.append(el("span", "qw-hint", n ? n + " picked" : "Press the quick, easy ones"),
    button("Save", "qw-save", () => {
      const was = live.filter((l) => stars.has(String(l.raw).trim().toLowerCase())).map((l) => l.raw);
      const on = [...page.qwSel];
      const off = was.filter((r) => !page.qwSel.has(r));
      page.qwPick = false;
      if (laptopQuickOld()) { page.said = LAPTOP_OLD_WORDS; drawPage(); return; }
      const atMs = Date.now();
      if (on.length) { state.quickWaiting.push({ texts: on, on: true, atMs }); sendEdit({ kind: "quick_win", texts: on, on: true }); }
      if (off.length) { state.quickWaiting.push({ texts: off, on: false, atMs }); sendEdit({ kind: "quick_win", texts: off, on: false }); }
      page.said = on.length ? "\u2605 " + on.length + (on.length === 1 ? " quick win" : " quick wins") + ". When you're stuck, press Quick win (or the tutor will hand you one)."
        : "No quick wins starred.";
      drawPage();
    }),
    button("Cancel", "quiet", () => { page.qwPick = false; page.said = ""; drawPage(); }));
  return bar;
}

function laptopQuickOld() {
  if (!state.alldays) return false;
  try { const f = allDays(state.alldays); return Boolean(f) && !f.quickOk; } catch (error) { return false; }
}

function quickWinButton(day, found, onRaw) {
  const stars = quickStars(found, state.quickWaiting, Date.now());
  if (!stars.size) return "";
  const b = button("\u2605 Quick win", "quiet qw-go", () => {
    const now = new Date();
    const hit = quickPick((found && found.days) || [], day, stars, onRaw);
    if (!hit) { page.said = "No quick wins left. Star some more with Quick wins."; drawPage(); return; }
    if (hit.day !== day) moveLine({ text: hit.raw, from: hit.day }, day);
    page.nowRaw = hit.raw; page.nowChoose = false; nowSteer(hit.raw);
    page.said = "Quick win: \u201c" + lineLabel(hit.raw) + "\u201d" + (hit.day !== day ? " (brought over from " + dayHead(hit.day, now) + ")" : "") + ". Get it off your chest, then you're rolling.";
    drawPage();
  });
  b.title = "Stuck, or just wasted some time? One of your starred quick wins to get going";
  return b;
}

// ---- 2026-10-22c: the spinny wheel. Today's open tasks round a wheel; it
// spins and lands on one; "spend at least 5 min" starts the timer on it (the
// laptop's "did you finish?" timer, 5 minutes is its least).
function spinButton(day) {
  const b = button("Spin", "quiet spin-open", () => spinWheel(day));
  b.title = "Spin the wheel for a random task";
  return b;
}
function spinWheel(day, only) {
  const all = pageLines(day).filter((l) => l.kind === "line" && !l.done && !l.sub && !l.repeat && !deleting(day, l.raw));
  if (all.length < 2) { page.said = "There need to be at least 2 tasks left to spin."; drawPage(); return; }
  // 2026-10-23: "you can also categorize it by subjects and then it has the
  // other stuff". By subjects (the default): a slice for each subject and one
  // for Other stuff; landing on one spins again on just its tasks.
  // 2026-10-24b: "no i meant BY groups- not which group! so it would do
  // things that are only within eg 'have to do' so that way it doesnt make me
  // do something thats for fun or due later instead". "Spin from": one of her
  // four columns (most important first) or Everything; the wheel only has
  // what's in that column, still by Subjects or All tasks. Kept in
  // localStorage "tutor-spin-from". (24's Groups wheel, a slice per column, is gone.)
  const prios = spinPrioGroups(all, (state.pages[day] && state.pages[day].prio) || {});
  const fromSaved = recall("tutor-spin-from", "all");
  const fromGroup = prios.find((g) => g.key === fromSaved) || null;
  const fromKey = fromGroup ? fromGroup.key : "all";
  const pool = only ? only.lines : (fromGroup ? fromGroup.lines : all);
  const groups = spinGroups(pool, (l) => subjectFor({ text: l.raw }));
  const asked = only ? "tasks" : (recall("tutor-spin-mode", "subjects") === "tasks" ? "tasks" : "subjects");
  let mode = asked, note = "";
  if (!only && fromSaved !== "all" && !fromGroup) note = "Nothing left in " + (Object.fromEntries(NOW_PRIOS)[fromSaved] || "that one") + ", so it's everything.";
  if (mode === "subjects" && groups.length < 2) { mode = "tasks"; if (!note) note = fromGroup ? "It's all one kind in " + fromGroup.name + ", so the wheel's its tasks." : "It's all one kind today, so the wheel's the tasks."; }
  const slices = mode === "subjects"
    ? groups.map((g, i) => ({ label: g.name + " (" + g.lines.length + ")", colour: (!g.other && subjectColour(g.name)) || SPIN_COLOURS[i % SPIN_COLOURS.length], group: g }))
    : pool.slice(0, SPIN_MOST).map((l, i) => ({ label: lineLabel(l.raw), colour: subjectColour(subjectFor({ text: l.raw })) || SPIN_COLOURS[i % SPIN_COLOURS.length], line: l }));
  document.querySelectorAll(".spin-pop").forEach((x) => x.remove());
  const pop = el("div", "spin-pop");
  pop.setAttribute("role", "dialog");
  pop.setAttribute("aria-label", "Spin for a random task");
  const box = el("div", "spin-box");
  const shut = () => { pop.remove(); document.removeEventListener("keydown", esc); };
  const esc = (e) => { if (e.key === "Escape") shut(); };
  document.addEventListener("keydown", esc);
  pop.addEventListener("click", (e) => { if (e.target === pop) shut(); });
  const top = el("div", "spin-top");
  top.append(el("p", "spin-title", only ? "Spin: " + only.name : fromGroup ? "Spin: " + fromGroup.name : "Spin for a task"), iconButton("close", "Close (Esc)", shut));
  box.append(top);
  if (only) {
    box.append(button("Back to all of them", "quiet spin-back", () => { document.removeEventListener("keydown", esc); spinWheel(day); }));
  } else {
    // 2026-10-24b: which column to spin from, most important first.
    const fromRow = smartChips("Spin from", prios.map((g) => [g.key, g.name + " (" + g.lines.length + ")"]).concat([["all", "Everything (" + all.length + ")"]]), fromKey, (v) => {
      keep("tutor-spin-from", v); document.removeEventListener("keydown", esc); spinWheel(day);
    });
    fromRow.classList.add("spin-from");
    fromRow.title = "Only spin what's in one of your columns, so it won't pick something for fun or due later";
    fromRow.querySelectorAll(".smart-chip").forEach((c, i) => { const g = prios[i]; if (g) { c.dataset.from = g.key; c.style.setProperty("--from", SPIN_PRIO_COLOURS[g.key]); } else c.dataset.from = "all"; });
    box.append(fromRow);
    const by = smartChips("Spin by", [["subjects", "Subjects"], ["tasks", "All tasks"]], asked, (v) => {
      keep("tutor-spin-mode", v); document.removeEventListener("keydown", esc); spinWheel(day);
    });
    by.classList.add("spin-by");
    box.append(by);
  }
  if (note) box.append(el("p", "muted spin-note", note));
  const ns = "http://www.w3.org/2000/svg";
  const wrap = el("div", "spin-wrap");
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "-150 -150 300 300");
  svg.classList.add("spin-wheel");
  svg.dataset.mode = mode;
  const n = slices.length, r = 140;

  const pt = (deg, rad) => [rad * Math.sin(deg * Math.PI / 180), -rad * Math.cos(deg * Math.PI / 180)];
  slices.forEach((sl, i) => {
    const a0 = i * 360 / n, a1 = (i + 1) * 360 / n, mid = (a0 + a1) / 2;
    const [x0, y0] = pt(a0, r), [x1, y1] = pt(a1, r);
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", n === 1 ? "M0 -140 A140 140 0 1 1 -0.01 -140 Z"
      : "M0 0 L" + x0.toFixed(2) + " " + y0.toFixed(2) + " A" + r + " " + r + " 0 " + (a1 - a0 > 180 ? 1 : 0) + " 1 " + x1.toFixed(2) + " " + y1.toFixed(2) + " Z");
    path.setAttribute("fill", sl.colour);
    path.setAttribute("stroke", "#fff");
    path.setAttribute("stroke-width", "2");
    svg.append(path);
    const t = document.createElementNS(ns, "text");
    t.textContent = sl.label.length > 16 ? sl.label.slice(0, 15) + "…" : sl.label;
    // 2026-10-23: words on the left half were upside down; they're turned to read the right way up.
    const flip = mid > 180 && mid < 360;
    t.setAttribute("transform", "rotate(" + (flip ? mid + 90 : mid - 90).toFixed(2) + ") translate(" + (flip ? -r * 0.56 : r * 0.56).toFixed(1) + " 0)");
    t.setAttribute("text-anchor", "middle");
    t.setAttribute("dominant-baseline", "middle");
    t.setAttribute("class", "spin-label");
    svg.append(t);
  });
  const hub = document.createElementNS(ns, "circle");
  hub.setAttribute("r", "16"); hub.setAttribute("fill", "#fff");
  svg.append(hub);
  wrap.append(el("div", "spin-pointer"), svg);
  box.append(wrap);
  const result = el("div", "spin-result");
  const go = button("Spin!", "spin-go", () => {
    go.disabled = true;
    result.replaceChildren();
    const i = spinPick(n);
    const to = spinTurn(i, n, spinWheel.at || 0, 5 + Math.floor(Math.random() * 3));
    spinWheel.at = to;
    const still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    svg.style.transition = still ? "none" : "transform 3.4s cubic-bezier(.12,.68,.18,1)";
    svg.style.transform = "rotate(" + to + "deg)";
    setTimeout(() => (slices[i].group ? landedGroup(slices[i].group) : landed(slices[i].line)), still ? 50 : 3500);
  });
  let mins = 5;
  const landedGroup = (g) => {
    if (g.lines.length === 1) { landed(g.lines[0], g.name); return; }
    go.disabled = false;
    go.textContent = "Spin again";
    cheer();
    result.append(el("p", "spin-got", g.name));
    result.append(el("p", "muted spin-sub", g.lines.length + " to pick from. Spin for one, or just pick it."));
    const row = el("div", "spin-choices");
    g.lines.forEach((l) => {
      const c = button(lineLabel(l.raw), "now-chip spin-choice", () => { result.replaceChildren(); landed(l, g.name); });
      applySubject(c, l);
      row.append(c);
    });
    result.append(row);
    const named = g.other ? "the other stuff" : g.name;
    const inside = fromGroup ? fromGroup.name + ": " + named : named;   // 2026-10-24b
    result.append(button("Spin " + (g.other ? "the other stuff" : g.name + " tasks"), "spin-again-in", () => {
      document.removeEventListener("keydown", esc);
      spinWheel(day, { name: inside, lines: g.lines });
    }));
  };
  const landed = (l, from) => {
    go.disabled = false;
    go.textContent = "Spin again";
    cheer();
    if (from) result.append(el("p", "muted spin-sub", from));
    result.append(el("p", "spin-got", lineLabel(l.raw)));
    const row = el("div", "spin-mins");
    row.append(el("span", "muted", "Spend at least"));
    [5, 10, 15, 20, 30].forEach((m) => {
      const c = button(m + " min", "smart-chip" + (m === mins ? " on" : ""), () => {
        mins = m; row.querySelectorAll(".smart-chip").forEach((x) => x.classList.toggle("on", x === c));
      });
      row.append(c);
    });
    result.append(row);
    const doIt = button("Do it", "spin-do", () => {
      page.nowRaw = l.raw;
      shut();
      startDoing(day, l.raw, mins);
      page.said = "The wheel says “" + lineLabel(l.raw) + "”. At least " + mins + " minutes on it: the timer's going.";
      drawPage();
    });
    doIt.title = "Starts a " + mins + " minute timer on it; at the end the tutor asks if you finished";
    result.append(doIt);
  };
  box.append(go, result);
  pop.append(box);
  document.body.append(pop);
}

function pageNotesCard(day, data) {
  const card = el("div", "page-card page-notes");
  card.append(el("span", "page-label", "Notes"));
  const box = el("textarea", "page-notes-box");
  box.placeholder = "How it went, what you thought about, what you got curious about.";
  box.value = data.notes;
  box.setAttribute("aria-label", "Notes for this day");
  box.addEventListener("input", () => {
    page.notesDirty = true;
    clearTimeout(page.notesTimer);
    page.notesTimer = setTimeout(() => {
      page.notesDirty = false;
      state.pages[day] = { ...(state.pages[day] || {}), notes: box.value };
      if (cloud) setDoc(doc(cloud.db, cloud.base + "pages/" + day), { notes: box.value, at: isoNow(new Date()) }, { merge: true }).catch(() => {});
    }, 800);
  });
  card.append(box);
  return card;
}

function pageCarryCard(day, lines, data) {
  const today = isoDay(new Date());
  const evening = new Date().getHours() >= 18;
  if (!(day < today || (day === today && evening))) return null;
  // 2026-10-23: a day gone by is the laptop's "carry" (it never sends days
  // gone, and a move off one was refused), brought over with carry_all.
  const k = day < today ? carryNow(allDays(state.alldays)) : null;
  const past = Boolean(k && k.c.from === day);
  if (day < today && !past) return null;
  const left = carryList(past ? k.lines.map((raw) => ({ kind: "line", raw, text: raw.replace(/^>\s*/, ""), done: false })) : lines, data.urgent);
  const card = el("div", "page-card page-carry");
  card.append(el("span", "page-label", "Carry over"));
  if (!left.length) { card.append(el("p", "muted", "Nothing left. Everything got done.")); return card; }
  const next = day < today ? today : addDayIso(day, 1);
  const where = next === today ? "today" : "tomorrow";
  card.append(el("p", "muted", "Mark what's urgent (!) so it goes first, then move it to " + where + "."));
  left.forEach((line) => {
    const item = el("div", "page-task" + (line.urgent ? " urgent" : ""));
    applySubject(item, line);
    const hot = button("!", "page-urgent" + (line.urgent ? " on" : ""), () => {
      const urgent = line.urgent ? data.urgent.filter((u) => u !== line.raw) : data.urgent.concat([line.raw]);
      savePage(day, { urgent });
    });
    hot.setAttribute("aria-pressed", String(line.urgent));
    hot.setAttribute("aria-label", "Urgent");
    item.append(hot, el("span", "page-task-name", lineLabel(line.text)),
      button("To " + where, "quiet", () => { if (past) { bringOver([line.raw]); return; } moveLine({ text: line.raw, from: day }, next); drawPage(); }));
    card.append(item);
  });
  card.append(button("Move them all to " + where, "", () => {
    if (past) { bringOver(null); return; }      // 2026-10-23: and its treats
    left.forEach((line) => moveLine({ text: line.raw, from: day }, next));
    page.said = left.length + " moved to " + where + ", urgent ones first.";
    drawPage();
  }));
  return card;
}

function drawPage() {
  const box = $("tab-page");
  if (!box) return;
  if (page.dragging) return;                // 2026-11-10: not in the middle of a drag
  if (page.notesDirty && box.contains(document.activeElement) &&
      (document.activeElement.classList.contains("page-notes-box") || document.activeElement.classList.contains("school-note"))) return;   // she's writing (2026-10-21: school notes too)
  const keepFocus = document.activeElement && box.contains(document.activeElement) && document.activeElement.tagName === "INPUT"
    ? { value: document.activeElement.value, ph: document.activeElement.placeholder } : null;
  const day = pageDayNow();
  const today = isoDay(new Date());
  const found = allDays(state.alldays);
  box.replaceChildren();
  const bar = el("div", "page-bar");
  bar.append(button("‹", "quiet page-step", () => { page.day = addDayIso(day, -1); page.held = null; page.said = ""; drawPage(); }),
             el("h2", "page-date", dayHead(day, new Date())),
             button("›", "quiet page-step", () => { page.day = addDayIso(day, 1); page.held = null; page.said = ""; drawPage(); }));
  if (day !== today) bar.append(button("Today", "quiet", () => { page.day = today; drawPage(); }));
  // 2026-10-21: "make sure the plan is usable, shows up". Tomorrow's plan is
  // one press away at any hour, not only after 7pm.
  if (day === today && new Date().getHours() < 19) bar.append(button("Plan tomorrow", "quiet page-plan-tmrw", () => { page.day = addDayIso(today, 1); page.said = ""; drawPage(); }));
  // 2026-10-19k: split with the calendar, or pop the planner out into its own small window.
  if (!narrow() && !isPopout()) bar.append(button(page.split ? "Just the page" : "Split view", "quiet page-split",
    () => { page.split = !page.split; selectTab("page"); drawPage(); }));
  if (!isPopout()) bar.append(button("Pop out", "quiet page-popout", () => {
    window.open(location.pathname + "?pop=page", "tutor-day", "popup,width=440,height=800");
  }));
  // 2026-10-20c: Doing now.
  bar.append(button(page.nowOpen ? "Close" : "+ Doing now", "quiet doing-now-go", () => { page.nowOpen = !page.nowOpen; drawPage(); }));
  // 2026-10-19o: smart plan.
  bar.append(button(page.smart ? "Close smart plan" : "Smart plan", "page-smart-go", () => {
    page.smart = page.smart ? null : { view: "ask", answers: {}, ...smartDefaults(new Date()), gone: {}, said: "" };   // 2026-10-19r
    smartSave();
    selectTab("page"); drawPage();
  }));
  bar.querySelectorAll(".page-step")[0].setAttribute("aria-label", "Day before");
  bar.querySelectorAll(".page-step")[1].setAttribute("aria-label", "Day after");
  box.append(bar);
  if (page.nowOpen) box.append(doingNowRow(() => { page.nowOpen = false; drawPage(); }));   // 2026-10-20c
  if (!found) { box.append(el("p", "muted", "Waiting for the laptop. Open the tutor and your days show up here.")); return; }
  const leftovers = smartCleanCard(found);                          // 2026-10-20
  if (leftovers) box.append(leftovers);
  if (page.smart) { box.append(pageSmartCard(found)); return; }   // 2026-10-19o
  const lines = pageLines(day);
  const times = pageTimes();
  const data = pageOf(day);
  // The night before: plan tomorrow, three steps.
  const tomorrow = addDayIso(today, 1);
  if (day === tomorrow) {
    const steps = pageSteps(lines, day, times, data.star);
    if (steps.some((s) => !s.done)) {
      const plan = el("div", "page-card page-plan");
      plan.append(el("span", "page-label", "Plan tomorrow tonight"));
      steps.forEach((s, i) => plan.append(el("div", "page-step-row" + (s.done ? " done" : ""),
        (s.done ? "✓ " : (i + 1) + ". ") + s.words + (s.key === "times" && !s.done && s.left ? " (" + s.left + " to go)" : ""))));
      box.append(plan);
    }
  } else if (day === today && new Date().getHours() >= 19) {
    box.append(button("Plan tomorrow", "page-plan-go", () => { page.day = tomorrow; drawPage(); }));
  }
  if (page.said) box.append(el("p", "page-said", page.said));
  if (day === today) { const cb = carryBar(found); if (cb) box.append(cb); }   // 2026-10-23
  if (day === today) { pageRollover(found, today); box.append(pageNowCard(day, lines, times, found)); }   // 2026-10-20d
  // 2026-11-10: "ability to drag around components on screen pls ... and
  // its leaving blank spoaces". Two columns that stack (no gaps), and she
  // drags a card by its grip to where she wants it. Kept on this device.
  const cards = {
    star: () => pageStarCard(day, lines, data),
    track: () => hiding("pagetrack") ? null : pageTrackCard(day, data),   // 2026-11-07b
    school: () => pageSchoolCard(day),                                    // 2026-10-21: school hours, hidden till opened
    tasks: () => pageTaskList(day, lines, times),
    basics: () => pageBasicsCard(day),                                    // 2026-10-21: prayers and meals
    treats: () => pageTreatsCard(day),                                    // 2026-10-20e
    notes: () => pageNotesCard(day, data),
    fun: () => pageFunCard(),                                             // 2026-10-19o
    carry: () => pageCarryCard(day, lines, data),
  };
  const body = el("div", "page-body page-cols");
  const columns = pageLayout().map((keys, side) => {
    const col = el("div", "page-col");
    col.dataset.side = String(side);
    keys.forEach((key) => {
      const made = cards[key] && cards[key]();
      if (!made) return;
      made.dataset.card = key;
      made.classList.add("movable");
      made.append(pageGrip(key));
      col.append(made);
    });
    return col;
  });
  if (narrow()) {
    const one = el("div", "page-col");
    columns.forEach((c) => one.append(...c.children));
    body.append(one);
  } else body.append(...columns);
  box.append(body);
  if (keepFocus) {
    const again = [...box.querySelectorAll("input")].find((i) => i.placeholder === keepFocus.ph);
    if (again) { again.value = keepFocus.value; again.focus(); }
  }
}

// ---- 2026-11-13: Drafts. "I write my to-dos in email drafts. One draft
// for general stuff, and if two subjects are major right now (like DT and
// Maths), each one gets its own draft. Then I pull the bits I'm doing today
// into one big email that's my to-do list for the day. I like it because
// it's just typing: no boxes, no dates, no dragging. Fast, messy, mine."
// A plain box to type in, and beside it how the tutor reads it. Tapping
// lines there, in her order, picks them for Today ("like copying lines from
// a draft into the big email"); a box ticks one. Her words are never
// changed. The drafts ride in live/alldays, so there's no new document to
// read; what she types goes up once she stops (DRAFT_SEND_MS), and is kept
// on this device till the laptop has it.
const DRAFT_SEND_MS = 3000;
const drafts = { current: recall("tutor-draft-open", ""), shown: "", boxes: new Map(), picks: [], built: false,
  pendingTicks: new Map(), pendingSent: new Map(), made: recall("tutor-drafts-made", []), gone: new Map(), names: new Map(),
  symbols: {}, sayOnce: "", naming: "", sure: 0, day: "", lastRange: null,
  lastInputMs: 0, undoFor: null, archived: new Map(), showArchived: false };   // 2026-11-26
// 2026-11-26: "it keeps on when im writing a draft itll save by kinda
// deleting stuff before re-showing it". While she's typing (the box has
// the cursor and she typed in the last DRAFT_HOLD_MS) the box is never
// redrawn: not by the tidy-up, not by the laptop's copy coming back.
const DRAFT_HOLD_MS = 8000;
function draftTyping(ms) {
  return Boolean(drafts.area) && document.activeElement === drafts.area && Date.now() - drafts.lastInputMs < (ms || DRAFT_HOLD_MS);
}
const DRAFT_FIX_IDLE_MS = 2500;   // the tidy-up waits this long after her last key
function draftList() {
  const found = draftsOf(state.alldays);
  const now = Date.now();
  const before = drafts.made.length;
  drafts.made = drafts.made.filter((m) => !found.list.some((d) => d.id === m.id) && now - m.atMs < 7 * 86400000);
  if (drafts.made.length !== before) keep("tutor-drafts-made", drafts.made);
  const list = found.list.filter((d) => !(drafts.gone.has(d.id) && now - drafts.gone.get(d.id) < 120000))
    .concat(drafts.made.map((m) => ({ id: m.id, name: m.name, text: "", version: "", done: new Set(), sent: new Set(), later: {}, marks: [], fresh: true })));
  list.forEach((d) => {
    const flip = drafts.archived.get(d.id);   // 2026-11-26: archived here, laptop not told yet
    if (flip && (d.archived === flip.on || now - flip.atMs > 120000)) drafts.archived.delete(d.id);
    else if (flip) d.archived = flip.on;
    const named = drafts.names.get(d.id);
    if (named && named.name !== d.name && now - named.atMs < 120000) d.name = named.name; else drafts.names.delete(d.id);
  });
  return { known: found.known, list, symbols: { ...found.symbols, ...drafts.symbols } };
}
function draftUnsent(id, value) {
  const all = recall("tutor-draft-unsent", {}) || {};
  if (value) all[id] = value; else delete all[id];
  keep("tutor-draft-unsent", all);
}
function draftBox(d) {
  let box = drafts.boxes.get(d.id);
  if (!box) {
    const unsent = (recall("tutor-draft-unsent", {}) || {})[d.id];
    const unsentMarks = unsent ? draftMarksClean(unsent.marks, unsent.text || "") : [];
    box = unsent && typeof unsent.text === "string" && (unsent.text !== d.text || !draftMarksSame(unsentMarks, d.marks))
      ? { text: unsent.text, marks: unsentMarks, dirty: true, base: String(unsent.base || ""), sent: null, timer: null }
      : { text: d.text, marks: d.marks || [], dirty: false, base: d.version, sent: null, timer: null };
    drafts.boxes.set(d.id, box);
    if (box.dirty) box.timer = setTimeout(() => draftSend(d.id), 1500);
  }
  return box;
}
// 2026-11-19: "it shoudl be able to auto fix it". When she stops typing, a
// ">" in the middle of a line goes on its own line (">>" is a bold literal
// one), in the box too, with the cursor where it was in her words.
function draftFixBox(id, box) {
  // 2026-11-26: not while she's typing (it waits for the next stop), and "Module 1-6" on a step becomes the six steps
  if (drafts.shown === id && draftTyping(DRAFT_FIX_IDLE_MS)) return false;
  // 2026-12-04: the line she's on stays a pill till she moves off it, so Backspace can still keep it as words
  const typedAt = draftCaret(id);
  const nums = draftNumberFix(box.text, box.marks, typedAt >= 0 ? box.text.slice(0, typedAt).split("\n").length - 1 : -1);
  if (nums.changed) {
    box.text = nums.text;
    box.marks = nums.marks;
    if (nums.made.length) {
      const m = nums.made[nums.made.length - 1];
      drafts.undoFor = { id, made: m, atMs: Date.now() };
      drafts.sayOnce = "Made " + m.words.replace("#", m.from) + " to " + m.words.replace("#", m.to) + ".";
    }
    if (drafts.shown === id) {
      draftWrite(drafts.area, box.text, box.marks);
      if (typedAt >= 0) { const c = Math.min(box.text.length, nums.map[Math.min(typedAt, nums.map.length - 1)]); draftSetSel(c, c); }
    }
  }
  const fix = draftSplitFix(box.text, box.marks);
  if (!fix.changed) return nums.changed;
  const shown = drafts.shown === id && drafts.area;
  let caret = -1;
  if (shown) {
    const sel = getSelection();
    if (document.activeElement === drafts.area && sel.rangeCount && drafts.area.contains(sel.anchorNode)) {
      caret = draftScan(drafts.area, { probes: [[sel.anchorNode, sel.anchorOffset]] }).at[0];
    }
  }
  box.text = fix.text;
  box.marks = fix.marks;
  if (shown) {
    draftWrite(drafts.area, box.text, box.marks);
    if (caret >= 0) { const c = fix.map[Math.min(caret, fix.map.length - 1)]; draftSetSel(c, c); }
    drafts.sayOnce = "Put each > on its own line. Type >> for a > that stays.";
  }
  return true;
}
// Where her cursor is in her words, or -1 when it isn't in this draft's box.
function draftCaret(id) {
  if (!drafts.area || drafts.shown !== id || document.activeElement !== drafts.area) return -1;
  const sel = getSelection();
  if (!sel.rangeCount || !drafts.area.contains(sel.anchorNode)) return -1;
  return draftScan(drafts.area, { probes: [[sel.anchorNode, sel.anchorOffset]] }).at[0];
}
// 2026-12-04: "like google docs ... after i write the number, it goes into a
// lil circly rectangle thign and if i clikc backspace itll undo it". While
// she types, a range on a task or step line ("> question 1-19") is a pill.
// It's made into one line a number when she moves off that line (or the box
// saves); Backspace straight after the pill keeps it as words instead.
function draftPillSync() {
  const id = drafts.current;
  const box = drafts.boxes.get(id);
  if (!box || drafts.shown !== id || !drafts.area || drafts.composing) return;
  const pills = draftPills(box.text);
  const drawn = [...drafts.area.querySelectorAll(".draft-pill")];
  if (!pills.length && !drawn.length) return;
  const caret = draftCaret(id);
  const line = caret >= 0 ? box.text.slice(0, caret).split("\n").length - 1 : -1;
  const lineOf = (at) => box.text.slice(0, at).split("\n").length - 1;
  if (caret >= 0 && pills.some(([a]) => lineOf(a) !== line)) {
    // she's moved off a pill's line: make it
    const nums = draftNumberFix(box.text, box.marks, line);
    if (nums.made.length) {
      box.text = nums.text;
      box.marks = nums.marks;
      const m = nums.made[nums.made.length - 1];
      drafts.undoFor = { id, made: m, atMs: Date.now() };
      draftWrite(drafts.area, box.text, box.marks);
      const c = Math.min(box.text.length, nums.map[Math.min(caret, nums.map.length - 1)]);
      draftSetSel(c, c);
      draftEdited(true);
      drafts.sayOnce = "Made " + m.words.replace("#", m.from) + " to " + m.words.replace("#", m.to) + ".";
      drawDrafts();
      return;
    }
  }
  // the pills drawn should be the pills in her words (a space typed into one, a number added to it)
  const want = pills.map(([a, b]) => box.text.slice(a, b)).join("|");
  const have = drawn.map((n) => n.textContent.replace(/\u200B/g, "")).join("|");
  if (want !== have) {
    draftWrite(drafts.area, box.text, box.marks);
    if (caret >= 0) draftSetSel(caret, caret);
  }
  const here = pills.find(([a]) => lineOf(a) === line);
  if (here) {
    const words = box.text.slice(here[0], here[1]).split(/\s*[-\u2013]\s*/);
    drafts.said.textContent = words[0] + " to " + words[1] + " makes one line a number when you go to the next line. Backspace keeps it as words.";
  }
}
// Backspace straight after a pill: the range stays as plain words.
function draftPillBack(e) {
  if (e.inputType !== "deleteContentBackward") return;
  const id = drafts.current;
  const box = drafts.boxes.get(id);
  const sel = getSelection();
  if (!box || !sel.rangeCount || !sel.isCollapsed) return;
  const caret = draftCaret(id);
  if (caret < 0) return;
  const pill = draftPills(box.text).find(([, b]) => b === caret);
  if (!pill) return;
  e.preventDefault();
  box.text = draftUnpill(box.text, pill);
  draftWrite(drafts.area, box.text, box.marks);
  draftSetSel(caret, caret);
  draftEdited();
  drafts.said.textContent = "Kept " + box.text.slice(pill[0], pill[1]) + " as words.";
}
function draftSend(id) {
  const box = drafts.boxes.get(id);
  if (!box) return Promise.resolve(false);
  clearTimeout(box.timer);
  box.timer = null;
  if (!box.dirty || !cloud) return Promise.resolve(false);
  draftFixBox(id, box);
  const d = draftList().list.find((x) => x.id === id);
  const text = box.text.slice(0, DRAFT_TEXT_MAX), base = box.base;
  const marks = draftMarksClean(box.marks, text);
  box.dirty = false;
  box.sent = { text, marks, base, atMs: Date.now() };
  box.past = (box.past || []).concat([{ text, atMs: Date.now() }]).slice(-8);   // 2026-11-26: her own saves, so a late one is only an echo
  box.base = noteVersion(text);
  // marks go as one string: Firestore has no arrays inside arrays
  return sendEdit({ kind: "draft_save", id, name: d ? d.name : "Draft", text, marks: JSON.stringify(marks), base }).then((ok) => {
    if (!ok) { box.dirty = true; box.base = base; box.sent = null; } else draftUnsent(id, null);
    if (state.tab === "drafts") drawDrafts();
    return ok;
  });
}
// Anything typed goes first, so the laptop has the line before a tick or a pick names it.
function draftThen(id, edit) {
  const box = drafts.boxes.get(id);
  return (box && box.dirty ? draftSend(id) : Promise.resolve(true)).then(() => sendEdit(edit));
}
// ---- 2026-11-13c: the draft box is a contenteditable. These read it as her
// words plus [[start, end, "bi"], ...] (draftScan), draw it back (draftWrite),
// and do Tab, B, I, U, S and the strike on ticked lines. The words are the
// same plain text as before: "> task", "'--> step", a tab in front for a
// sublist. Looks are kept beside them.
const DRAFT_BLOCK = new Set(["DIV", "P", "LI", "UL", "OL", "H1", "H2", "H3", "H4", "H5", "H6", "BLOCKQUOTE", "PRE"]);
// {text, marks, at: [offset of each probe [node, offset]], where: [[node, offset] of each target offset]}
function draftScan(root, opts) {
  opts = opts || {};
  const probes = opts.probes || [], targets = opts.locate || [];
  const at = probes.map(() => -1), where = targets.map(() => null), lines = [];
  let cur = null, pos = 0;
  const start = () => { if (!cur) cur = { text: "", runs: [] }; };
  const push = () => { start(); lines.push(cur); cur = null; pos += 1; };
  const add = (txt, fl) => {
    if (!txt) return;
    start();
    const a = cur.text.length;
    cur.text += txt;
    if (fl) cur.runs.push([a, a + txt.length, fl]);
    pos += txt.length;
  };
  const probe = (node, off) => probes.forEach((p, i) => { if (at[i] < 0 && p[0] === node && p[1] === off) at[i] = pos; });
  const flagsOf = (node, fl) => {
    const have = new Set(fl);
    const tag = node.tagName;
    if (tag === "B" || tag === "STRONG") have.add("b");
    if (tag === "I" || tag === "EM") have.add("i");
    if (tag === "U") have.add("u");
    if (tag === "S" || tag === "STRIKE" || tag === "DEL") have.add("s");
    const st = node.style;
    if (st) {
      if (/bold|^[6-9]00$/.test(st.fontWeight)) have.add("b");
      if (st.fontStyle === "italic") have.add("i");
      const line = st.textDecorationLine || st.textDecoration || "";
      if (/underline/.test(line)) have.add("u");
      if (/line-through/.test(line)) have.add("s");
    }
    return [..."bius"].filter((c) => have.has(c)).join("");
  };
  const walk = (node, fl) => {
    const kids = node.childNodes;
    for (let i = 0; i < kids.length; i++) {
      probe(node, i);
      const k = kids[i];
      if (k.nodeType === 3) {
        const raw = k.nodeValue.replace(/ /g, " ").replace(/​/g, "");
        probes.forEach((p, j) => { if (at[j] < 0 && p[0] === k) at[j] = pos + Math.min(p[1], raw.length); });
        const inPill = k.parentNode && k.parentNode.closest && k.parentNode.closest(".draft-pill");   // 2026-12-04: the cursor goes after a pill, not in it
        targets.forEach((t, j) => { if (!where[j] && t >= pos && t <= pos + raw.length && !raw.includes("\n") && !(inPill && t === pos + raw.length)) where[j] = [k, Math.min(t - pos, k.nodeValue.length)]; });
        raw.split("\n").forEach((part, j) => { if (j) push(); add(part, fl); });
        continue;
      }
      if (k.nodeType !== 1) continue;
      const tag = k.tagName;
      if (tag === "BR") {
        if (i === kids.length - 1 && (node === root || DRAFT_BLOCK.has(node.tagName))) continue;
        targets.forEach((t, j) => { if (!where[j] && t === pos && !cur) where[j] = [node, i]; });
        push();
        continue;
      }
      if (DRAFT_BLOCK.has(tag)) {
        if (cur) push();
        targets.forEach((t, j) => { if (!where[j] && t === pos && !k.textContent) where[j] = [k, 0]; });
        const before = lines.length;
        walk(k, flagsOf(k, fl));
        if (cur) push(); else if (lines.length === before) push();
        continue;
      }
      walk(k, flagsOf(k, fl));
    }
    probe(node, kids.length);
  };
  walk(root, "");
  if (cur) { lines.push(cur); cur = null; }
  targets.forEach((t, j) => { if (!where[j]) where[j] = [root, root.childNodes.length]; });
  let off = 0;
  const marks = [];
  lines.forEach((l) => {
    l.runs.forEach(([a, b, f]) => {
      const last = marks[marks.length - 1];
      if (last && last[1] === off + a && last[2] === f) last[1] = off + b; else marks.push([off + a, off + b, f]);
    });
    off += l.text.length + 1;
  });
  return { text: lines.map((l) => l.text).join("\n"), marks, at, where };
}
const DRAFT_TAGS = { b: "b", i: "i", u: "u", s: "s" };
function draftWrite(root, text, marks) {
  const frag = document.createDocumentFragment();
  let off = 0;
  const looks = (marks || []).concat(draftPills(text).map(([a, b]) => [a, b, "p"]));   // 2026-12-04: range pills
  String(text).split("\n").forEach((line) => {
    const div = document.createElement("div");
    if (!line) div.append(document.createElement("br"));
    else draftPieces(line, looks, off).forEach((piece, n, all) => {
      let node = document.createTextNode(piece.text);
      [...piece.flags].forEach((c) => {
        const wrap = document.createElement(c === "p" ? "span" : DRAFT_TAGS[c]);
        if (c === "p") wrap.className = "draft-pill";
        wrap.append(node);
        node = wrap;
      });
      div.append(node);
      // a pill at the end of a line gets a spot after it for the cursor (an invisible space, never in her words)
      if (piece.flags.includes("p") && n === all.length - 1) div.append(document.createTextNode("\u200B"));
    });
    off += line.length + 1;
    frag.append(div);
  });
  root.replaceChildren(frag);
}
function draftSetSel(a, b) {
  const loc = draftScan(drafts.area, { locate: [a, b] }).where;
  if (!loc[0] || !loc[1]) return;
  const range = document.createRange();
  range.setStart(loc[0][0], loc[0][1]);
  range.setEnd(loc[1][0], loc[1][1]);
  const sel = getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
}
function draftEdited(quiet) {
  const id = drafts.current;
  const box = drafts.boxes.get(id);
  if (!box) return;
  const read = draftScan(drafts.area);
  box.text = read.text;
  box.marks = draftMarksClean(read.marks, read.text);
  box.dirty = true;
  drafts.lastInputMs = Date.now();   // 2026-11-26
  drafts.sayOnce = "";
  drafts.area.classList.toggle("empty", !read.text);
  draftUnsent(id, { text: box.text, marks: box.marks, base: box.base });
  clearTimeout(box.timer);
  box.timer = setTimeout(() => draftSend(id), DRAFT_SEND_MS);
  drafts.said.textContent = "Typing. It saves when you stop.";
  drawDraftLook();
  if (quiet !== true) draftPillSync();
}
function draftFormat(command) {
  try { document.execCommand("styleWithCSS", false, false); } catch (error) { /* older browsers */ }
  document.execCommand(command, false, null);
  draftEdited();
}
// Tab: the line goes in by a tab; Shift+Tab takes one back out. Over several lines, each one.
function draftShift(way) {
  const root = drafts.area, sel = getSelection();
  if (!sel.rangeCount || !root.contains(sel.anchorNode)) return;
  const read = draftScan(root, { probes: [[sel.anchorNode, sel.anchorOffset], [sel.focusNode, sel.focusOffset]] });
  if (read.at.some((x) => x < 0)) return;
  const a = Math.min(...read.at), b = Math.max(...read.at);
  const lines = read.text.split("\n"), starts = [];
  let off = 0;
  lines.forEach((l) => { starts.push(off); off += l.length + 1; });
  const lineOf = (o) => { let n = 0; starts.forEach((st, i) => { if (st <= o) n = i; }); return n; };
  const first = lineOf(a), last = lineOf(b > a ? b - 1 : b);
  let took = 0, tookFirst = 0;
  for (let n = last; n >= first; n--) {
    if (way > 0) {
      draftSetSel(starts[n], starts[n]);
      document.execCommand("insertText", false, "\t");
      continue;
    }
    const line = lines[n];
    let take = line.startsWith("\t") ? 1 : 0;
    if (!take) while (take < 2 && line[take] === " ") take += 1;
    if (!take) continue;
    draftSetSel(starts[n], starts[n] + take);
    document.execCommand("delete");
    took += take;
    if (n === first) tookFirst = take;
  }
  if (way > 0) draftSetSel(a + 1, Math.max(a + 1, b + (last - first + 1)));
  else draftSetSel(a - Math.min(tookFirst, a - starts[first]), Math.max(0, b - took));
  draftEdited();
}
// "on the draft part it should be having the strike": a ticked line is drawn
// struck through in her own words. Only drawn (a highlight), never typed into them.
function draftStrike(items, done, text) {
  if (!drafts.area || !window.CSS || !CSS.highlights || typeof Highlight === "undefined") return;
  try {
    const lineDone = new Map();
    items.forEach((it, n) => {
      if (!it.key) return;
      const v = draftDone(items, n, done);
      lineDone.set(it.line, lineDone.has(it.line) ? lineDone.get(it.line) && v : v);
    });
    const rows = text.split("\n"), starts = [];
    let off = 0;
    rows.forEach((r) => { starts.push(off); off += r.length + 1; });
    const lines = [...lineDone].filter(([n, v]) => v && n < rows.length).map(([n]) => n);
    const targets = [];
    lines.forEach((n) => targets.push(starts[n], starts[n] + rows[n].length));
    const where = draftScan(drafts.area, { locate: targets }).where;
    const ranges = [];
    lines.forEach((n, i) => {
      const from = where[2 * i], to = where[2 * i + 1];
      if (!from || !to) return;
      const range = new Range();
      range.setStart(from[0], from[1]);
      range.setEnd(to[0], to[1]);
      ranges.push(range);
    });
    CSS.highlights.set("draft-struck", new Highlight(...ranges));
  } catch (error) { /* a missing strike never stops the page */ }
}
// "Today", "Tomorrow", or "Sat 15 Nov".
function draftDayWords(iso) {
  const left = daysUntil(iso, new Date());
  if (left === 0) return "Today";
  if (left === 1) return "Tomorrow";
  return new Date(iso + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
}
function draftBuild(tab) {
  drafts.chips = el("div", "draft-chips");
  drafts.nameRow = el("div", "draft-name-row");
  drafts.nameRow.hidden = true;
  drafts.nameBox = el("input", "");
  drafts.nameBox.type = "text";
  drafts.nameBox.maxLength = 60;
  drafts.nameBox.setAttribute("aria-label", "Draft name");
  const saveName = () => {
    const name = drafts.nameBox.value.replace(/\s+/g, " ").trim();
    const mode = drafts.naming;
    drafts.naming = "";
    drafts.nameRow.hidden = true;
    if (!name) { drawDrafts(); return; }
    if (mode === "new") {
      const id = "w" + Date.now().toString(36);
      drafts.made.push({ id, name, atMs: Date.now() });
      keep("tutor-drafts-made", drafts.made);
      drafts.current = id;
      keep("tutor-draft-open", id);
      drafts.picks = [];
      sendEdit({ kind: "draft_save", id, name, text: "", base: "" });
      drawDrafts();
      drafts.area.focus();
      return;
    }
    const box = drafts.boxes.get(drafts.current);
    drafts.names.set(drafts.current, { name, atMs: Date.now() });
    if (box) { box.dirty = true; draftSend(drafts.current); }
    drawDrafts();
  };
  drafts.nameBox.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); saveName(); }
    if (e.key === "Escape") { drafts.naming = ""; drafts.nameRow.hidden = true; }
  });
  drafts.nameRow.append(drafts.nameBox, button("Save", "", saveName),
    button("Cancel", "soft", () => { drafts.naming = ""; drafts.nameRow.hidden = true; }));
  // 2026-11-13c: "it shouldnt be markdown-style i can make it bold, itallic,
  // underline, tab etc." A box you type in like an email (bold, italic,
  // underline, strike, Tab), still her plain words with the looks kept
  // beside them. Built once and never rebuilt while she types.
  drafts.area = el("div", "draft-box draft-edit empty");
  drafts.area.contentEditable = "true";
  drafts.area.spellcheck = false;
  drafts.area.setAttribute("role", "textbox");
  drafts.area.setAttribute("aria-multiline", "true");
  drafts.area.setAttribute("aria-label", "Your draft");
  drafts.area.dataset.placeholder = "> a task\n'--> a step under it\n(Tab, then > ) a step too\n> subject ; another task";
  try { document.execCommand("defaultParagraphSeparator", false, "div"); } catch (error) { /* older browsers */ }
  drafts.area.addEventListener("input", (e) => { drafts.composing = Boolean(e && e.isComposing); draftEdited(); });
  drafts.area.addEventListener("compositionend", () => { drafts.composing = false; setTimeout(draftPillSync, 0); });
  drafts.area.addEventListener("beforeinput", draftPillBack);   // 2026-12-04
  drafts.area.addEventListener("keydown", (e) => {
    if (e.key === "Tab" && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); draftShift(e.shiftKey ? -1 : 1); return; }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === "x" || e.key === "X")) { e.preventDefault(); draftFormat("strikeThrough"); }
  });
  drafts.area.addEventListener("paste", (e) => {
    const plain = e.clipboardData && e.clipboardData.getData("text/plain");
    if (plain === undefined || plain === null) return;
    e.preventDefault();
    document.execCommand("insertText", false, plain);
  });
  drafts.area.addEventListener("blur", () => {
    const box = drafts.boxes.get(drafts.current);
    if (box && box.dirty) draftSend(drafts.current);
  });
  document.addEventListener("selectionchange", () => {
    const sel = getSelection();
    if (sel && sel.rangeCount && drafts.area && drafts.area.contains(sel.anchorNode)) {
      drafts.lastRange = sel.getRangeAt(0).cloneRange();
      // 2026-12-04: moving off a pill's line makes it (once the click or arrow has settled)
      if (!drafts.pillTick) drafts.pillTick = requestAnimationFrame(() => { drafts.pillTick = 0; draftPillSync(); });
    }
  });
  drafts.tools = el("div", "draft-tools");
  const tool = (label, cls, tip, run) => {
    const b = button(label, "draft-tool-btn " + cls, () => {
      if (document.activeElement !== drafts.area) {
        drafts.area.focus();
        if (drafts.lastRange) { const sel = getSelection(); sel.removeAllRanges(); sel.addRange(drafts.lastRange); }
      }
      run();
    });
    b.title = tip;
    b.setAttribute("aria-label", tip);
    b.addEventListener("mousedown", (e) => e.preventDefault());
    return b;
  };
  drafts.tools.append(tool("B", "t-b", "Bold", () => draftFormat("bold")), tool("I", "t-i", "Italic", () => draftFormat("italic")),
    tool("U", "t-u", "Underline", () => draftFormat("underline")), tool("S", "t-s", "Strike through", () => draftFormat("strikeThrough")),
    tool("Sublist", "t-wide", "Tab the line in. A tabbed in > is a step of the task above.", () => draftShift(1)),
    tool("Back out", "t-wide", "Tab the line back out", () => draftShift(-1)));
  drafts.said = el("p", "muted draft-said");
  drafts.said.setAttribute("role", "status");
  drafts.ask = el("div", "draft-ask");
  drafts.look = el("div", "note draft-look");
  drafts.bar = el("div", "draft-bar");
  const left = el("div", "draft-write");
  left.append(drafts.tools, drafts.area, drafts.said);
  const right = el("div", "draft-read");
  right.append(el("p", "draft-read-title", "How the tutor reads it"), drafts.ask, drafts.bar, drafts.look);
  const cols = el("div", "draft-cols");
  cols.append(left, right);
  drafts.old = el("p", "muted");
  tab.replaceChildren(drafts.chips, drafts.nameRow, drafts.old, cols);
  drafts.cols = cols;
  drafts.built = true;
}
function draftNow() {
  const found = draftList();
  const open = found.list.filter((x) => !x.archived);   // 2026-11-26: archived ones aren't opened
  if (!open.some((d) => d.id === drafts.current)) drafts.current = open.length ? open[0].id : "";
  return { found, d: open.find((x) => x.id === drafts.current) || null };
}
function draftArchive(id, on) {
  const box = drafts.boxes.get(id);
  if (on && box && box.dirty) draftSend(id);
  drafts.archived.set(id, { on, atMs: Date.now() });
  sendEdit({ kind: "draft_archive", id, archived: on }).catch(() => {});
  if (!on) { drafts.current = id; keep("tutor-draft-open", id); drafts.showArchived = false; }
  drafts.picks = [];
  drafts.sayOnce = on ? "Archived. It's under Archived if you want it back." : "";
  drawDrafts();
}
function drawDrafts() {
  const tab = $("tab-drafts");
  if (!tab) return;
  if (!drafts.built) draftBuild(tab);
  const { found, d } = draftNow();
  drafts.old.textContent = found.known || found.list.length ? "" : LAPTOP_OLD_WORDS + " Your drafts show up here once it has.";
  // The row of drafts, like subjects in a drafts folder.
  drafts.chips.replaceChildren();
  const shelved = found.list.filter((x) => x.archived);   // 2026-11-26
  found.list.filter((x) => !x.archived).forEach((one) => {
    const chip = button(one.name, "draft-chip" + (one.id === drafts.current ? " on" : ""), () => {
      if (one.id === drafts.current) return;
      const was = drafts.boxes.get(drafts.current);
      if (was && was.dirty) draftSend(drafts.current);
      drafts.current = one.id;
      keep("tutor-draft-open", one.id);
      drafts.picks = [];
      drafts.sayOnce = "";
      drawDrafts();
    });
    chip.setAttribute("aria-pressed", String(one.id === drafts.current));
    chip.style.setProperty("--chip", draftColour(one.name));   // 2026-11-19: "colour draft names too"
    drafts.chips.append(chip);
  });
  const naming = (mode, value) => {
    drafts.naming = mode;
    drafts.nameRow.hidden = false;
    drafts.nameBox.value = value;
    drafts.nameBox.placeholder = mode === "new" ? "New draft's name (DT, Maths ...)" : "Draft name";
    drafts.nameBox.focus();
  };
  if (found.list.length < DRAFT_MOST) drafts.chips.append(button("+ New draft", "draft-chip new", () => naming("new", "")));
  if (shelved.length) {
    const shelf = button("Archived (" + shelved.length + ")", "draft-chip shelf" + (drafts.showArchived ? " on" : ""), () => { drafts.showArchived = !drafts.showArchived; drawDrafts(); });
    shelf.setAttribute("aria-expanded", String(drafts.showArchived));
    drafts.chips.append(shelf);
  }
  if (d) {
    drafts.chips.append(button("Archive", "quiet draft-tool", () => draftArchive(d.id, true)));   // 2026-11-26
    drafts.chips.append(button("Rename", "quiet draft-tool", () => naming("rename", d.name)));
    const sure = Date.now() < drafts.sure;
    drafts.chips.append(button(sure ? "Sure? Delete it" : "Delete", "quiet draft-tool" + (sure ? " warn" : ""), () => {
      if (Date.now() >= drafts.sure) { drafts.sure = Date.now() + 4000; drawDrafts(); setTimeout(drawDrafts, 4100); return; }
      drafts.sure = 0;
      drafts.gone.set(d.id, Date.now());
      drafts.made = drafts.made.filter((m) => m.id !== d.id);
      keep("tutor-drafts-made", drafts.made);
      draftUnsent(d.id, null);
      const box = drafts.boxes.get(d.id);
      if (box) clearTimeout(box.timer);
      drafts.boxes.delete(d.id);
      sendEdit({ kind: "draft_del", id: d.id });
      drafts.picks = [];
      drawDrafts();
    }));
  }
  // 2026-11-26: "Archived tab, can bring back": the archived ones, each with Bring back / Delete
  if (!drafts.shelf) { drafts.shelf = el("div", "draft-shelf"); drafts.chips.after(drafts.shelf); }
  drafts.shelf.replaceChildren();
  drafts.shelf.hidden = !(drafts.showArchived && shelved.length);
  if (!drafts.shelf.hidden) {
    shelved.forEach((one) => {
      const row = el("div", "draft-shelf-row");
      const name = el("span", "draft-shelf-name", one.name);
      name.style.setProperty("--chip", draftColour(one.name));
      const lines = one.text.split("\n").filter((l) => l.trim()).length;
      row.append(name, el("span", "muted", lines + " line" + (lines === 1 ? "" : "s")),
        button("Bring back", "soft", () => draftArchive(one.id, false)),
        button("Delete", "quiet", () => {
          drafts.gone.set(one.id, Date.now());
          sendEdit({ kind: "draft_del", id: one.id });
          drawDrafts();
        }));
      drafts.shelf.append(row);
    });
  }
  drafts.cols.hidden = !d;
  if (!d) { drafts.shown = ""; return; }
  const box = draftBox(d);
  const got = draftIncoming(box, d.fresh ? null : { text: d.text, version: d.version, marks: d.marks }, Date.now());
  box.base = got.base;
  box.sent = got.sent;
  if (got.set && draftTyping() && drafts.shown === d.id) {
    // 2026-11-26: she's typing: her box stays as it is, and what she has goes up again
    got.set = false;
    box.dirty = true;
    clearTimeout(box.timer);
    box.timer = setTimeout(() => draftSend(d.id), DRAFT_SEND_MS);
  }
  if (got.set) { box.text = got.text; box.marks = got.marks || []; }
  if (drafts.shown !== d.id || got.set) {
    const here = draftScan(drafts.area);
    if (drafts.shown !== d.id || here.text !== box.text || !draftMarksSame(draftMarksClean(here.marks, here.text), box.marks)) {
      let caret = -1;
      const sel = getSelection();
      if (drafts.shown === d.id && document.activeElement === drafts.area && sel.rangeCount && drafts.area.contains(sel.anchorNode)) {
        caret = draftScan(drafts.area, { probes: [[sel.anchorNode, sel.anchorOffset]] }).at[0];
      }
      draftWrite(drafts.area, box.text, box.marks);
      if (caret >= 0) draftSetSel(Math.min(caret, box.text.length), Math.min(caret, box.text.length));
    }
    drafts.shown = d.id;
    drafts.area.classList.toggle("empty", !box.text);
  }
  drafts.said.textContent = drafts.sayOnce || got.words;
  // 2026-11-26: "when it expands i can click somewhere to be like convert back"
  const undo = drafts.undoFor;
  if (undo && undo.id === d.id && Date.now() - undo.atMs < 120000) {
    drafts.said.append(" ", button("Undo, keep it as " + undo.made.from + "-" + undo.made.to, "quiet draft-undo", () => draftUndoNumbers(d.id)));
  } else drafts.undoFor = null;
  drawDraftLook();
}
function draftUndoNumbers(id) {
  const undo = drafts.undoFor;
  const box = drafts.boxes.get(id);
  drafts.undoFor = null;
  if (!undo || !box || undo.id !== id) return;
  const back = draftNumberUndo(box.text, undo.made);
  if (back === null) { drafts.sayOnce = "Couldn't put that back: the lines have changed."; drawDrafts(); return; }
  box.text = back;
  box.marks = draftMarksClean(box.marks, back);
  if (drafts.shown === id) draftWrite(drafts.area, box.text, box.marks);
  box.dirty = true;
  drafts.sayOnce = "Back to " + undo.made.from + "-" + undo.made.to + ", kept as words.";
  draftSend(id);
  drawDrafts();
}
// The right-hand side only: never touches the box she's typing in.
function drawDraftLook() {
  if (!drafts.built) return;
  const { found, d } = draftNow();
  if (!d) return;
  const box = draftBox(d);
  const now = Date.now();
  const read = draftParse(box.text, found.symbols);
  const items = read.items;
  const done = new Set(d.done);
  [...drafts.pendingTicks].forEach(([k, v]) => {
    if (!k.startsWith(d.id + "|")) return;
    const key = k.slice(d.id.length + 1);
    if (d.done.has(key) === v.done || now - v.atMs > 120000) { drafts.pendingTicks.delete(k); return; }
    if (v.done) done.add(key); else done.delete(key);
  });
  // Where each line went: key -> the day (today's, or a day to come).
  const todayIso = isoDay(new Date());
  const placed = new Map();
  d.sent.forEach((k) => placed.set(k, todayIso));
  Object.entries(d.later || {}).forEach(([k, iso]) => placed.set(k, String(iso)));
  [...drafts.pendingSent].forEach(([k, held]) => {
    if (!k.startsWith(d.id + "|")) return;
    const key = k.slice(d.id.length + 1);
    if (now - held.atMs > 120000 || d.sent.has(key) || (d.later || {})[key]) { drafts.pendingSent.delete(k); return; }
    placed.set(key, held.day);
  });
  const placedOf = (n) => {      // a task whose steps all went to one day went there too
    const own = items[n].key && placed.get(items[n].key);
    if (own) return own;
    const leaves = draftLeaves(items, n);
    const days = new Set(leaves.map((k) => placed.get(items[k].key)));
    return leaves.length && days.size === 1 && !days.has(undefined) ? [...days][0] : "";
  };
  drafts.picks = drafts.picks.filter((k) => items.some((i) => i.key === k));
  // "If a symbol shows up that's not in this list, ask me once what it means."
  drafts.ask.replaceChildren();
  if (read.unknown.length) {
    const q = draftAsk(read.unknown[0]);
    const row = el("div", "choices");
    q.choices.forEach(([words, means]) => row.append(button(words, "soft", () => {
      drafts.symbols = { ...drafts.symbols, [q.symbol]: means };
      sendEdit({ kind: "draft_symbol", symbol: q.symbol, means });
      drawDraftLook();
    })));
    drafts.ask.append(el("p", "draft-ask-words", q.words), row);
  }
  drafts.bar.replaceChildren();
  // 2026-11-20: "there is no longer an add all option for drafts". Every
  // open task in this draft not already on a day, in her order.
  const everyKey = [];
  items.forEach((it, n) => {
    if (it.kind === "task" && it.parent < 0) draftSelectKeys(items, n, done).forEach((k) => { if (!placed.has(k) && !everyKey.includes(k)) everyKey.push(k); });
  });
  const allOn = everyKey.length > 0 && everyKey.every((k) => drafts.picks.includes(k));
  // "obviously a confirm thing before adding all for ENITRE drafts": it
  // only picks them all; nothing goes till she presses Put.
  const pickAll = everyKey.length && !allOn ? button("Add all " + everyKey.length, "soft draft-all", () => {
    everyKey.forEach((k) => { if (!drafts.picks.includes(k)) drafts.picks.push(k); });
    drafts.sayOnce = "All " + drafts.picks.length + " picked. Nothing's added yet: press Put to add them, or Clear.";
    drafts.said.textContent = drafts.sayOnce;
    drawDraftLook();
  }) : null;
  if (drafts.picks.length) {
    // 2026-11-13c: "put till tomorrow etc if im planning for tomorrow"
    const tomorrowIso = isoDay(new Date(Date.now() + 86400000));
    if (drafts.day && drafts.day <= todayIso) drafts.day = "";
    const dayIso = drafts.day || todayIso;
    const when = el("div", "draft-when");
    when.append(el("span", "draft-when-label", "Put on"));
    [["Today", todayIso], ["Tomorrow", tomorrowIso]].forEach(([words, iso]) => {
      const chip = button(words, "draft-day" + (dayIso === iso ? " on" : ""), () => { drafts.day = iso === todayIso ? "" : iso; drawDraftLook(); });
      chip.setAttribute("aria-pressed", String(dayIso === iso));
      when.append(chip);
    });
    const pick = el("input", "draft-date" + (dayIso !== todayIso && dayIso !== tomorrowIso ? " on" : ""));
    pick.type = "date";
    pick.min = todayIso;
    pick.max = isoDay(new Date(Date.now() + 60 * 86400000));
    pick.value = dayIso !== todayIso && dayIso !== tomorrowIso ? dayIso : "";
    pick.setAttribute("aria-label", "Pick another day");
    pick.addEventListener("change", () => { drafts.day = pick.value && pick.value > todayIso ? pick.value : ""; drawDraftLook(); });
    when.append(pick);
    drafts.bar.append(when, button("Put " + drafts.picks.length + " on " + draftDayWords(dayIso), "draft-go", async () => {
      const keys = drafts.picks.slice();
      const sendDay = dayIso === todayIso ? "" : dayIso;
      draftPickText(items, keys, done).went.forEach((k) => drafts.pendingSent.set(d.id + "|" + k, { atMs: Date.now(), day: dayIso }));
      drafts.picks = [];
      drafts.day = "";
      drafts.sayOnce = "Sending to " + draftDayWords(dayIso) + ".";
      drawDrafts();
      const ok = await draftThen(d.id, { kind: "draft_pick", id: d.id, keys, day: sendDay });
      drafts.sayOnce = ok ? "On its way to " + draftDayWords(dayIso) + ". It shows there in a few seconds while the tutor is open." : "Couldn't send that. Are you online?";
      drawDrafts();
    }), button("Clear", "soft", () => { drafts.picks = []; drawDraftLook(); }));
    if (pickAll) drafts.bar.append(pickAll);
  } else if (items.some((i) => i.key)) {
    if (pickAll) drafts.bar.append(pickAll);
    drafts.bar.append(el("p", "muted", "Tap lines to pick them, as many as you like, in the order you want them. A heading picks all its tasks, a task its steps, a step only itself. A box ticks one."));
  }
  drafts.look.replaceChildren();
  if (!items.some((i) => i.kind !== "gap")) {
    drafts.look.append(el("p", "empty", "Nothing in this draft yet. Just type on the left: > a task, '--> a step under it."));
    draftStrike(items, done, box.text);
    return;
  }
  items.forEach((item, n) => {
    if (item.kind === "gap") { drafts.look.append(el("div", "note-gap")); return; }
    const hue = item.subject ? subjectColour(item.subject) : "";
    if (item.kind === "head") {
      const keys = draftSelectKeys(items, n, done);
      const all = keys.length > 0 && keys.every((k) => drafts.picks.includes(k));
      const head = button("", "note-head draft-head" + (all ? " picked" : ""), () => {
        if (!keys.length) return;
        if (all) drafts.picks = drafts.picks.filter((k) => !keys.includes(k));
        else keys.forEach((k) => { if (!drafts.picks.includes(k)) drafts.picks.push(k); });
        drafts.sayOnce = "";
        drafts.said.textContent = "";
        drawDraftLook();
      });
      head.setAttribute("aria-pressed", String(all));
      head.append(el("span", "grow", item.words.replace(/[:;]+$/, "")));
      if (keys.length) head.append(el("span", "side", all ? "all picked" : "pick all " + keys.length));
      if (hue) head.style.color = hue;
      drafts.look.append(head);
      return;
    }
    if (item.kind === "note") { drafts.look.append(el("p", "draft-note", item.words)); return; }
    if (item.kind === "slot") {
      const slot = el("div", "draft-slot", "a step you still need to write");
      slot.style.marginLeft = (item.depth * 22 + 30) + "px";
      drafts.look.append(slot);
      return;
    }
    const ticked = draftDone(items, n, done);
    const row = el("div", "note-line draft-line" + (ticked ? " done" : "") + (item.big ? " bold" : "") +
      (item.waiting ? " waiting" : "") + (item.maybe ? " maybe" : ""));
    row.style.paddingLeft = (8 + item.depth * 22) + "px";
    if (hue) { row.style.setProperty("--line-hue", hue); row.classList.add("hued"); }
    const tick = button("", "box" + (ticked ? " ticked" : ""), () => {
      const target = !ticked;
      const leaves = draftLeaves(items, n);
      (leaves.length ? leaves : [n]).forEach((k) => drafts.pendingTicks.set(d.id + "|" + items[k].key, { done: target, atMs: Date.now() }));
      if (target && !replaying) setTimeout(() => celebrateTick(item.words), 0);
      drafts.sayOnce = "";
      drawDraftLook();
      draftThen(d.id, { kind: "draft_tick", id: d.id, key: item.key, done: target });
    });
    tick.setAttribute("aria-label", (ticked ? "Untick " : "Tick ") + item.words);
    tick.setAttribute("aria-pressed", String(ticked));
    const keys = draftSelectKeys(items, n, done);
    const order = drafts.picks.indexOf(item.key);
    const implied = order < 0 && keys.length > 0 && keys.every((k) => drafts.picks.includes(k));
    const words = button("", "draft-words" + (order >= 0 || implied ? " picked" : ""), () => {
      if (!keys.length) {
        if (item.waiting) drafts.said.textContent = "That one's waiting (NOT POSTED YET), so it stays off Today.";
        return;
      }
      if (keys.every((k) => drafts.picks.includes(k))) drafts.picks = drafts.picks.filter((k) => !keys.includes(k));
      else keys.forEach((k) => { if (!drafts.picks.includes(k)) drafts.picks.push(k); });
      drafts.said.textContent = "";
      drawDraftLook();
    });
    words.setAttribute("aria-pressed", String(order >= 0 || implied));
    if (order >= 0) words.append(el("span", "draft-num", String(order + 1)));
    else if (implied) words.append(el("span", "draft-num soft", "\u2022"));
    else if (keys.length) words.append(el("span", "draft-ring"));
    words.append(el("span", "grow", item.words));
    row.append(tick, words);
    const tags = [];
    const went = placedOf(n);
    if (went) tags.push("on " + draftDayWords(went));
    if (item.waiting) tags.push("waiting");
    if (item.maybe) tags.push("not sure yet");
    if (item.ongoing) tags.push("ongoing");
    if (tags.length) row.append(el("span", "side", tags.join(" \u00b7 ")));
    drafts.look.append(row);
  });
  draftStrike(items, done, box.text);
}

function drawAll() {
  try { drawTaskBar(); } catch (error) { /* never stops the page */ }   // 2026-11-20c
  drawRewards();
  try { drawDrafts(); } catch (error) { /* never stops the page */ }   // 2026-11-13
  drawLessons();
  drawToday(); drawSubjects(); drawSchool();
  drawPage();                           // 2026-10-19i
  drawTasks();                          // the text box itself is never rebuilt
  drawCalendarSoft(); drawNotes();      // 2026-10-10q; 2026-10-18 soft
  drawTalk();                           // 2026-10-17
  drawYoutube(); drawReflect(); drawSync();
  try { drawWonder(); } catch (error) { /* never stops the page */ }   // 2026-11-20f
  // The form and an open paper are left alone while she's using them.
  if (state.chatView !== "new") drawChats();
  if (!state.fileView) drawPapers();
}

// ---- 2026-11-20c: the website catches up. Her pick (20 Nov): "Website
// catch-up (v109)". What the laptop got on the 20th shows here too, from
// live/alldays ("companion"), so no new listener (the cloud's free reads):
//  - the task bar. Her words: "SET FREAKIN TIMERS FOR IT ALL! ... i want it
//    to be a VISUAL timer" / "for the bar on the top, ensure that it is
//    draggable" / "and minimizable like i can make it smaller in width which
//    will change its scale but still show thev visiual represetnation". Here
//    it sits across the top of whatever page she's on. Smaller makes it a
//    thin strip (still drawn, words shorter). Tap it for the buttons; when
//    the time's up they come up by themselves, like the laptop's card.
//  - the cat's and the Clan's projects, and clan mail, on the Rewards page.
//    A new letter gets a little card here too ("Graystripe left you a
//    letter."), read here = read on the laptop.
const BAR_SENT_MS = 90000;
function companionNow() { return companionOf(state.alldays); }
function barSig(bar) { return bar ? [bar.start, bar.est, bar.extra, bar.paused, bar.paused_since, bar.up].join("|") : ""; }
function barHost() {
  let host = $("taskbar");
  if (host) return host;
  const main = $("main");
  if (!main) return null;
  host = el("section", "taskbar");
  host.id = "taskbar";
  host.hidden = true;
  host.setAttribute("aria-label", "Task timer");
  const head = main.querySelector("header");
  if (head && head.nextSibling) main.insertBefore(host, head.nextSibling); else main.prepend(host);
  return host;
}
function barSend(bar, what, minutes) {
  state.barSent = { do: what, atMs: Date.now(), was: barSig(bar) };
  state.barOpen = false;
  if (what === "done") cheer();
  sendEdit({ kind: "task_bar", do: what, minutes: minutes || 0 }).catch(() => {});
  drawTaskBar();
}
function drawTaskBar() {
  const host = barHost();
  if (!host) return;
  const c = companionNow();
  const bar = c && c.bar;
  if (state.barSent && (Date.now() - state.barSent.atMs > BAR_SENT_MS || state.barSent.was !== barSig(bar))) state.barSent = null;
  if (!bar) { host.hidden = true; host.replaceChildren(); state.barOpen = false; return; }
  const small = recall("tutor-bar-small", false) === true;
  host.hidden = false;
  host.className = "taskbar" + (small ? " small" : "");
  host.replaceChildren();
  const track = el("button", "taskbar-track");
  track.type = "button";
  track.setAttribute("aria-expanded", String(Boolean(state.barOpen)));
  track.append(el("span", "taskbar-fill"), el("span", "taskbar-project"), el("span", "taskbar-words"));
  track.addEventListener("click", () => { state.barOpen = !state.barOpen; drawTaskBar(); });
  host.append(track);
  const n = taskBarLeft(bar, Date.now());
  const over = n.left <= 0;
  if (state.barSent) {
    host.append(el("p", "taskbar-note muted", "Telling the laptop. A few seconds while the tutor is open."));
  } else if (over || state.barOpen) {
    const box = el("div", "taskbar-buttons");
    if (over) box.append(el("p", "taskbar-up", "Time's up on " + bar.label + "."));
    const row = el("div", "taskbar-row");
    if (over) {
      row.append(button("Done", "", () => barSend(bar, "done")),
                 button("5 more min", "soft", () => barSend(bar, "more", 5)),
                 button("10 more min", "soft", () => barSend(bar, "more", 10)),
                 button("Switch task", "soft", () => barSend(bar, "switch")));
    } else {
      row.append(button(n.paused ? "Back to it" : "Pause", "soft", () => barSend(bar, n.paused ? "resume" : "pause")),
                 button("+5 min", "soft", () => barSend(bar, "more", 5)),
                 button("+10 min", "soft", () => barSend(bar, "more", 10)),
                 button("Done", "", () => barSend(bar, "done")),
                 button("Switch task", "soft", () => barSend(bar, "switch")));
    }
    row.append(button(small ? "Bigger" : "Smaller", "quiet taskbar-size", () => { keep("tutor-bar-small", !small); drawTaskBar(); }));
    box.append(row);
    host.append(box);
  }
  host.dataset.over = over ? "1" : "";
  paintTaskBar();
  barTicker();
}
function paintTaskBar() {
  const host = $("taskbar");
  if (!host || host.hidden) return;
  const c = companionNow();
  const bar = c && c.bar;
  if (!bar) { drawTaskBar(); return; }
  const n = taskBarLeft(bar, Date.now());
  if ((n.left <= 0) !== (host.dataset.over === "1")) { drawTaskBar(); return; }
  const look = taskBarLook(n);
  const track = host.querySelector(".taskbar-track");
  if (!track) return;
  track.dataset.kind = look.kind;
  track.classList.toggle("paused", n.paused);
  host.querySelector(".taskbar-fill").style.width = (look.frac * 100).toFixed(2) + "%";
  const words = taskBarWords(bar.label, n, track.getBoundingClientRect().width || 400);
  host.querySelector(".taskbar-words").textContent = words;
  track.setAttribute("aria-label", bar.label + ": " + (n.left >= 0 ? taskBarWords(bar.label, n, 300) : "time's up, " + taskBarWords(bar.label, n, 300)));
  const line = host.querySelector(".taskbar-project");
  if (c.cat) {
    line.style.width = "calc((100% - 24px) * " + (projectPct(c.cat) / 100).toFixed(3) + ")";
    line.style.background = c.cat.colour;
    line.hidden = false;
  } else line.hidden = true;
}
let barClock = null;
function barTicker() {
  if (barClock) return;
  barClock = setInterval(() => {
    try {
      if (!$("taskbar") || $("taskbar").hidden) { clearInterval(barClock); barClock = null; return; }
      paintTaskBar();
    } catch (error) { /* never stops the page */ }
  }, 1000);
}

// the projects and the letters, on the Rewards page. Redrawn only when they
// changed, so a box she's typing in there isn't wiped by every list change.
function companionRewards() {
  const c = companionNow();
  const sig = c ? JSON.stringify([c.cat, c.clan, c.letters]) : "";
  if (sig === state.companionSig) return;
  state.companionSig = sig;
  drawRewards();
}
function projectRow(who, colour, words, p) {
  const item = el("div", "project-row");
  const head = el("p", "project-words");
  if (colour) { const dot = el("span", "project-dot"); dot.style.background = colour; head.append(dot); }
  head.append(document.createTextNode(who + " " + words));
  const pct = projectPct(p);
  const track = el("div", "project-track");
  track.setAttribute("role", "progressbar");
  track.setAttribute("aria-valuemin", "0"); track.setAttribute("aria-valuemax", "100"); track.setAttribute("aria-valuenow", String(pct));
  track.setAttribute("aria-label", who + " " + words);
  const fill = el("span", "project-fill");
  fill.style.width = pct + "%";
  if (colour) fill.style.background = colour;
  track.append(fill);
  const side = el("p", "project-side muted", pct + "%" + (p.n ? "  ·  " + p.n + " finished" : ""));
  item.append(head, track, side);
  return item;
}
function letterRead(letter) {
  state.mailOpen = letter.at;
  if (!letter.read && !state.mailRead.has(letter.at)) {
    state.mailRead.add(letter.at);
    sendEdit({ kind: "mail_read", at: letter.at }).catch(() => {});
  }
}
function drawCompanionCards(box) {
  const c = companionNow();
  if (!c) return;
  if (c.cat || c.clan) {
    const card = el("section", "ring-card project-card");
    card.append(el("p", "ring-kicker", "Projects"));
    if (c.cat) card.append(projectRow(c.cat.name, c.cat.colour, "is " + c.cat.what, c.cat));
    if (c.clan) card.append(projectRow("The Clan", "", "is building " + c.clan.what, c.clan));
    // 2026-11-21: "this was going while i wasnt on a timer- and this is odd": lock in alone doesn't move them any more
    card.append(el("p", "muted", "Both only move while you're working: a task running, a timer or revising."));
    box.append(card);
  }
  const card = el("section", "ring-card mail-card");
  const fresh = c.letters.filter((l) => !l.read && !state.mailRead.has(l.at));
  card.append(el("p", "ring-kicker", "Letters" + (fresh.length ? "  ·  " + fresh.length + " new" : "")));
  if (!c.letters.length) card.append(el("p", "muted", "No letters yet. Ticking things off sometimes brings one (3 a day at most)."));
  const list = el("ul", "letters");
  const order = c.letters.slice().reverse().sort((a, b) => Number(a.read || state.mailRead.has(a.at)) - Number(b.read || state.mailRead.has(b.at)));
  order.forEach((letter) => {
    const isNew = !letter.read && !state.mailRead.has(letter.at);
    const item = el("li", "letter" + (isNew ? " new" : ""));
    item.style.setProperty("--cat", letter.colour);
    let when = "";
    try { const [d, t] = letter.at.split(" "); when = (d === isoDay(new Date()) ? "" : d.slice(8) + "/" + d.slice(5, 7) + " ") + clockWords(t.slice(0, 5)); } catch (error) { when = ""; }
    if (state.mailOpen === letter.at) {
      const body = el("div", "letter-body");
      body.append(el("p", "", "Dear Anaya,"), el("p", "", letter.text), el("p", "letter-sign", letter.name));
      item.append(body, button("Close", "quiet", () => { state.mailOpen = null; drawRewards(); }));
    } else {
      const open = button(isNew ? letter.name + " left you a letter. Read it" : letter.name + (when ? "  ·  " + when : ""), isNew ? "" : "quiet", () => { letterRead(letter); drawRewards(); });
      open.classList.add("letter-open");
      item.append(open);
    }
    list.append(item);
  });
  card.append(list);
  box.append(card);
  lettersTabDot(fresh.length);
}
function lettersTabDot(n) {
  document.querySelectorAll('button[data-tab="rewards"]').forEach((b) => {
    b.classList.toggle("has-new", n > 0);
    if (n > 0) b.dataset.count = String(n); else delete b.dataset.count;
  });
}
// A new letter while the page is open: a little card, once per letter.
function mailToast() {
  const c = companionNow();
  if (!c) return;
  const told = recall("tutor-mail-told", []);
  const fresh = c.letters.filter((l) => !l.read && !state.mailRead.has(l.at) && !told.includes(l.at));
  if (!fresh.length || document.querySelector(".mail-toast")) return;
  const letter = fresh[fresh.length - 1];
  keep("tutor-mail-told", told.concat(fresh.map((l) => l.at)).slice(-40));
  const card = el("div", "mail-toast");   // its own, so it never stops the "look at your day" one
  card.setAttribute("role", "status");
  card.style.borderLeft = "4px solid " + letter.colour;
  card.append(el("p", "", letter.name + " left you a letter."));
  const row = el("div", "look-toast-row");
  row.append(button("Read it", "", () => { card.remove(); letterRead(letter); selectTab("rewards"); drawRewards(); }),
             button("Later", "quiet", () => card.remove()));
  card.append(row);
  document.body.append(card);
}

// ------------------------------------------------------- 2026-10-17: Tutor chat
// "is there ni way u can add the api key there so it can use it and have the
// chat like tutor on my laptop?" Asked which way: "Through my laptop". What
// she types goes to the tutor on her laptop as if typed there, the same cats
// answer, and the chat comes back up as live/chat. The box is made once, so
// a redraw never loses what she's typing.
const CHAT_COLOURS = { You: "var(--muted)", Graystripe: "#D9922E", Jayfeather: "var(--accent)",
                       Firestar: "#E0662F", System: "var(--muted)" };

function drawTalk() {
  const box = $("tab-talk");
  if (!box) return;
  if (!box.dataset.built) {
    box.dataset.built = "1";
    const card = el("section", "talk-card");
    card.append(el("p", "muted talk-note", "This goes to the tutor on your laptop. The cats answer while it's on."));
    const list = el("div", "talk-list");
    list.id = "talk-list";
    list.addEventListener("scroll", () => {
      state.chatScrolled = list.scrollHeight - list.scrollTop - list.clientHeight > 40;
    });
    list.setAttribute("aria-live", "polite");
    const form = el("form", "talk-form");
    const input = document.createElement("textarea");
    input.id = "talk-input";
    input.rows = 2;
    input.placeholder = "Say something to the cats";
    input.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey) { event.preventDefault(); form.requestSubmit(); }
    });
    const send = el("button", "", "Send");
    send.type = "submit";
    form.append(input, send);
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      const since = state.chat.reduce((m, r) => Math.max(m, r.id), 0);
      state.chatWaiting = state.chatWaiting.concat([{ text, since, atMs: Date.now() }]);
      input.value = "";
      drawTalk();
      if (!(await sendEdit({ kind: "chat", text }))) {
        state.chatWaiting = state.chatWaiting.filter((w) => w.text !== text);
        input.value = text;
        drawTalk();
      }
    });
    card.append(list, form);
    box.append(card);
  }
  const list = $("talk-list");
  const atBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 40;
  list.replaceChildren();
  if (!state.chat.length && !state.chatWaiting.length) {
    list.append(el("p", "muted", state.chatSeen ? "Nothing said yet." : "Waiting for your laptop to send the chat up."));
  }
  state.chat.forEach((m) => {
    const row = el("div", "talk-row" + (m.who === "You" ? " mine" : "") + (m.who === "System" ? " system" : ""));
    const who = el("span", "talk-who", m.who === "System" ? "" : m.who);
    who.style.color = CHAT_COLOURS[m.who] || "var(--muted)";
    row.append(who, el("p", "talk-body", m.body));
    if (m.stamp) row.append(el("span", "talk-stamp", m.stamp));
    list.append(row);
  });
  const now = Date.now();
  state.chatWaiting.forEach((w) => {
    const row = el("div", "talk-row mine waiting");
    row.append(el("span", "talk-who", "You"), el("p", "talk-body", w.text),
      el("span", "talk-stamp", now - w.atMs > 60000
        ? "Not picked up yet. Is your laptop on, with the tutor open?" : "Sending to your laptop..."));
    list.append(row);
  });
  // 2026-10-18: "it shuld auto scroll to the BOTTOM". New messages, or
  // the page just opened: to the bottom. Only left where it is if she's
  // scrolled up to read and nothing new has come.
  const count = state.chat.length + state.chatWaiting.length;
  const fresh = count !== state.chatCount;
  state.chatCount = count;
  if (atBottom || fresh || state.chatWaiting.length || !state.chatScrolled) {
    requestAnimationFrame(() => { list.scrollTop = list.scrollHeight; });
  }
}

function talkToBottom() {
  const list = $("talk-list");
  if (!list) return;
  state.chatScrolled = false;
  requestAnimationFrame(() => { list.scrollTop = list.scrollHeight; });
}

// ------------------------------------------------------------- the sidebar
// 2026-10-07c: five pages along the top, the rest down the side. One page
// shows at a time, as before, and which one is kept on this device. Menu
// hides the side and brings it back (kept too); narrow, it's a drawer.
const TAB_BUTTONS = "#tabs button[data-tab], #top-tabs button[data-tab]";   // 2026-11-07: not the Show / hide button
const narrow = () => window.matchMedia("(max-width: 819px)").matches;

function selectTab(key, focus) {
  // 2026-10-19k: a pop-out window (?pop=page) is only ever the Day page.
  const popout = isPopout();
  if (popout) key = "page";
  const name = tabName(key);
  if (!name) return;
  // 2026-10-20c: "i cant have the day plan as full screen until i click split
  // then i click just the page". Coming to the Day page from another page
  // always opens it full width; Split view is only while she's on it.
  if (key === "page" && state.tab !== "page") page.split = false;
  state.tab = key;
  if (key === "talk") setTimeout(talkToBottom, 0);     // 2026-10-18
  if (key === "wonder") { try { drawWonder(); } catch (error) { /* never stops the page */ } }   // 2026-11-20f
  if (key === "french") openFrench();   // 2026-12-04
  document.querySelectorAll(TAB_BUTTONS).forEach((other) => {
    const on = other.dataset.tab === key;
    other.setAttribute("aria-selected", String(on));
    other.tabIndex = on ? 0 : -1;
    show("tab-" + other.dataset.tab, on);
    if (on && focus) other.focus();
  });
  // 2026-10-19k: the Day page and the calendar share the screen when split.
  // 2026-10-19n: the width first, so a hiccup below can never leave the
  // Day page squeezed into one thin column.
  document.body.classList.toggle("wide-page", key === "calendar" || key === "page" || key === "drafts");   // 2026-11-13: drafts too
  const split = key === "page" && page.split && !page.smart && !narrow() && Boolean($("pair"));   // 2026-10-19q: smart plan gets the whole width
  if ($("pair")) show("pair", key === "page" || key === "calendar");
  show("tab-calendar", key === "calendar" || split);
  document.body.classList.toggle("split-view", split);
  if (split) drawCalendar();
  // A page off the side says its name; one on the top is already lit there.
  $("page-name").textContent = name;
  show("page-name", !tabOnTop(key));
  // 2026-10-10q: the calendar wants the width; every other page is a column.
  document.body.classList.toggle("wide-page", key === "calendar" || key === "page" || key === "drafts");   // 2026-11-13: drafts too
  document.body.classList.toggle("popout", popout);
  if (!popout) keep("tutor-tab", key);
}

// 2026-10-19k: opened by the Day page's "Pop out" button, in its own small window.
function isPopout() {
  try { return new URLSearchParams(location.search).get("pop") === "page"; } catch (e) { return false; }
}

// 2026-10-19k: once an hour, a small card asks her to look at her planner.
// It shows at most once an hour and never stacks.
function hourlyLook() {
  if ($("app").hidden) return;                          // not signed in yet
  const now = new Date();
  const hour = isoDay(now) + " " + now.getHours();
  if (recall("tutor-look-hour", "") === hour) return;
  if (document.querySelector(".look-toast")) return;
  keep("tutor-look-hour", hour);
  const card = el("div", "look-toast");
  card.setAttribute("role", "status");
  // 2026-10-20i: "I USE AM/PM".
  card.append(el("p", "", "It's " + clockWords(hhmm(now.getHours() * 60 + now.getMinutes())) + ". Look at your day. What's next?"));
  const row = el("div", "look-toast-row");
  row.append(button("Open my day", "quiet", () => { selectTab("page"); card.remove(); }),
             button("Later", "quiet", () => card.remove()));
  card.append(row);
  document.body.append(card);
}

function sideOpen(open) {
  document.body.classList.toggle("side-open", open);
  show("side-shade", open);
  sideSays();
}

function sideSays() {
  const body = document.body.classList;
  const showing = narrow() ? body.contains("side-open") : !body.contains("side-hidden");
  $("side-open").setAttribute("aria-expanded", String(showing));
  $("side-open").textContent = showing && !narrow() ? "Hide menu" : "Menu";
}

function tabButton(key, name) {
  const tab = button(name, "", () => { selectTab(key); sideOpen(false); });
  tab.setAttribute("role", "tab");
  tab.setAttribute("aria-controls", "tab-" + key);
  tab.dataset.tab = key;
  return tab;
}

function buildTabs() {
  const top = $("top-tabs");
  top.replaceChildren(...TOP_TABS.map(([key, name]) => tabButton(key, name)));
  const nav = $("tabs");
  nav.replaceChildren();
  TAB_GROUPS.forEach((group) => {
    const head = el("p", "side-head", group.name);
    head.setAttribute("role", "presentation");
    nav.append(head);
    group.tabs.forEach(([key, name]) => nav.append(tabButton(key, name)));
  });
  nav.append(button("Show / hide", "hide-open", () => hidePanel()));   // 2026-11-07
  const arrows = (forward, back) => (event) => {
    const by = event.key === forward ? 1 : event.key === back ? -1 : 0;
    if (!by || !event.target.dataset || !event.target.dataset.tab) return;
    event.preventDefault();
    selectTab(tabStep(event.target.dataset.tab, by), true);
  };
  nav.addEventListener("keydown", arrows("ArrowDown", "ArrowUp"));
  top.addEventListener("keydown", arrows("ArrowRight", "ArrowLeft"));
  if (recall("tutor-side", "shown") === "hidden") document.body.classList.add("side-hidden");
  $("side-open").addEventListener("click", () => {
    if (narrow()) {
      sideOpen(true);
      const first = document.querySelector('#tabs button[aria-selected="true"]') || document.querySelector("#tabs button");
      if (first) first.focus();
      return;
    }
    const hidden = document.body.classList.toggle("side-hidden");
    keep("tutor-side", hidden ? "hidden" : "shown");
    sideSays();
  });
  $("side-close").addEventListener("click", () => { sideOpen(false); $("side-open").focus(); });
  $("side-shade").addEventListener("click", () => sideOpen(false));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && document.body.classList.contains("side-open")) {
      sideOpen(false);
      $("side-open").focus();
    }
  });
  window.addEventListener("resize", () => { if (!narrow()) sideOpen(false); else sideSays(); });
  selectTab(startTab(location.hash, recall("tutor-tab", "today")));
  applyHides();
  sideSays();
}

// ---------------------------------------------------------------- start
function start() {
  if (String(firebaseConfig.apiKey).includes("PASTE")) { show("setup", true); return; }
  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
  });
  let stops = [];

  $("signin-form").addEventListener("submit", (event) => {
    event.preventDefault();
    $("signin-error").textContent = "";
    signInWithEmailAndPassword(auth, $("email").value.trim(), $("password").value)
      .catch(() => { $("signin-error").textContent = "That email or password isn't right."; });
  });
  $("signout").addEventListener("click", () => signOut(auth));
  $("sync").addEventListener("click", async () => {
    if (!cloud) return;
    try {
      const stamp = isoNow(new Date());
      state.asked = { stamp, atMs: Date.now() };
      drawSync();
      await touchInbox({ sync: stamp });
    } catch (error) {
      state.asked = null;
      $("sync-status").textContent = "Couldn't reach the cloud. Are you online?";
    }
  });
  setInterval(drawSync, 5000);         // so "isn't answering" can show up
  setInterval(hourlyLook, 60000);      // 2026-10-19k: the hourly look
  setInterval(() => { if (state.chatWaiting.length) drawTalk(); }, 10000);   // 2026-10-17
  // 2026-10-10q: "Sent" on the notes gives way once the laptop has answered
  // or stopped answering, and a drag that never arrived goes back.
  setInterval(() => { drawNotes(); if (state.moves.length || state.picksWaiting.length) drawCalendarSoft(); }, 15000);
  state.calView = recall("tutor-cal", "three");
  state.calLayout = recall("tutor-cal-layout", "times");
  state.calFew = Number(recall("tutor-cal-few", "0")) || 0;
  state.calHidePast = recall("tutor-cal-hide-past", false) === true;     // 2026-10-18c
  state.calHoursLocked = recall("tutor-cal-hours-lock", "1") !== "0";   // 2026-10-16e
  setHourPx(Number(recall("tutor-cal-zoom", "48")) || 48);                // 2026-10-19c
  { const g = recall("tutor-gen-pick", null); if (g && typeof g === "object") state.genPick = g; }
  state.bankTab = String(recall("tutor-bank-tab", "") || "");          // 2026-10-16m
  try { state.bankShut = new Set(recall("tutor-bank-shut", []) || []); } catch (e) { state.bankShut = new Set(); }
  try { state.bankGroupsOpen = new Set(recall("tutor-bank-groups", []) || []); } catch (e) { state.bankGroupsOpen = new Set(); }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && (state.calPick || state.calMulti.length)) {
      state.calPick = null; state.calMulti = []; state.calMultiDelete = false; drawCalendar();
    }
  });
  setInterval(drawTimer, 1000);
  $("timer-pause").addEventListener("click", () => {
    const timer = state.timer;
    if (!timer) return;
    if (timer.pausedLeft !== null) {
      timer.endsMs = Date.now() + timer.pausedLeft * 1000;
      timer.pausedLeft = null;
    } else {
      timer.pausedLeft = timerLeft(timer, Date.now());
    }
    drawTimer();
  });
  $("timer-stop").addEventListener("click", () => { state.timer = null; drawTimer(); });
  $("exam-done").addEventListener("click", () => endExam("finished"));
  $("exam-stop").addEventListener("click", () => endExam("stopped"));
  setInterval(drawReflect, 60000);
  document.querySelectorAll("#reflect [data-answer]").forEach((choice) => {
    choice.addEventListener("click", () => answerReflection(choice.dataset.answer));
  });
  buildTabs();                          // 2026-10-07: the sidebar

  onAuthStateChanged(auth, (user) => {
    stops.forEach((stop) => stop());
    stops = [];
    cloud = null;
    cloudGuard.user = null; cloudGuard.on = false; cloudGuard.full = false; cloudGuard.cached = false;   // 2026-10-24d, 30d
    show("signin", !user);
    show("app", Boolean(user));
    if (!user) return;
    const base = "users/" + user.uid + "/";
    cloud = { db, base };
    siteBeat();                           // 2026-10-18e
    // 2026-10-24d: her Firebase usage on Sat 24 Oct: 284K reads in a day,
    // 145K in one hour and 112K the next, while the cloud was already
    // saying 429 (its free 50K a day used up) and only 577 writes. With the
    // limit gone, the page's 30 listeners keep trying again and again, and
    // every try asks for all of their documents. Now a cheap look at one
    // document first (cloudProbe): when the cloud says it's full, every
    // listener is stopped and nothing is asked till it looks again 20
    // minutes later. One read every 5 minutes otherwise.
    cloudGuard.user = user;
    cloudGuard.attach = (fromCache) => attachAll(base, fromCache);
    cloudGuard.detach = () => { stops.forEach((stop) => stop()); stops = []; };
    cloudCheck(true);
  });
  function attachAll(base, fromCache) {
    // 2026-10-30d: "and so NOTHING works? what. i just REFRESHED THE PAGE BY
    // ACCIDENT". With the cloud full, a fresh page had nothing: every
    // listener was kept off. Now they go on reading only what this browser
    // already has (Firestore's own copy on the device), which costs the
    // cloud nothing. When the cloud's back they go on properly again.
    const how = fromCache ? { source: "cache" } : {};
    const listen = (name, key) => stops.push(onSnapshot(collection(db, base + name), how, (snap) => {
      state[key] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      drawAll();
    }, () => { $("status").textContent = "Can't reach the cloud right now"; }));
    listen("tasks", "tasks");
    listen("exams", "exams");
    listen("timetable", "timetable");
    // 2026-10-30d: the cloud ran out again (17:12). These kept every
    // document they'd ever had, read again on every fresh page. Only what
    // the page shows now: five weeks (like her ticks), and two days of
    // 20 minute questions (only today's is ever asked).
    const since = (field, days) => (name, key) => stops.push(onSnapshot(
      query(collection(db, base + name), where(field, ">=", addDayIso(isoDay(new Date()), -days))), how, (snap) => {
        state[key] = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        drawAll();
      }, () => { $("status").textContent = "Can't reach the cloud right now"; }));
    since("day", HISTORY_SITE_DAYS)("youtube_visits", "visits");
    since("day", HISTORY_SITE_DAYS)("reflections", "reflections");
    // 2026-11-20f: Wanderwhy Scroll's one small state document (curious
    // minutes for the ring, the new-to-me count).
    stops.push(onSnapshot(doc(db, base + "scroll/state"), how, (snap) => {
      state.scrollState = snap.exists() ? snap.data() : {};
      drawAll();
    }, () => {}));
    since("at", 2)("review_asks", "asks");
    // Tell the laptop where this web app lives, once per sign in.
    touchInbox().catch(() => {});
    // Opened from the tutor's "Review on the website": go to that tab.
    if (location.hash === "#lessons") {
      const tab = document.querySelector('#tabs button[data-tab="lessons"]');
      if (tab) tab.click();
    }
    // Opened from the tutor's "Answer on the website": go to the question.
    if (location.hash === "#review") {
      setTimeout(() => { if (!$("reflect").hidden) $("reflect-note").focus(); }, 1200);
    }
    listen("gemini_chats", "chats");
    listen("materials", "materials");
    listen("google_events", "events");
    listen("classroom_work", "work");
    listen("calendar_made", "made");
    listen("review_log", "lessons");
    since("day", HISTORY_SITE_DAYS)("usage", "usage");      // 2026-10-30d
    listen("rewards", "rewards");
    stops.push(onSnapshot(doc(db, base + "live/bank"), how, (snap) => {
      state.bank = snap.exists() ? snap.data() : null;
      drawRewards();
    }));
    // 2026-10-23: the cloud started turning the laptop away ("429 Too Many
    // Requests"). Every window opened read all of her ticks back to 120 days
    // (over 1100 of them). The site only ever shows the last few weeks.
    stops.push(onSnapshot(query(collection(db, base + "task_history"), where("day", ">=", addDayIso(isoDay(new Date()), -HISTORY_SITE_DAYS))), how, (snap) => {
      state.history = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      drawAll();
    }, () => { $("status").textContent = "Can't reach the cloud right now"; }));
    listen("task_snapshots", "snapshots");
    listen("calendar_writes", "writes");
    stops.push(onSnapshot(doc(db, base + "live/focus"), how, (snap) => {
      state.focus = snap.exists() ? snap.data() : null;
      drawSubjects();
    }));
    stops.push(onSnapshot(doc(db, base + "live/google"), how, (snap) => {
      state.google = snap.exists() ? snap.data() : null;
      drawSchool();
    }));
    stops.push(onSnapshot(doc(db, base + "days/" + isoDay(new Date())), how, (snap) => {
      state.day = snap.exists() ? snap.data() : null;
      drawAll();
    }));
    stops.push(onSnapshot(doc(db, base + "live/note"), how, (snap) => {
      state.live = snap.exists() ? snap.data() : null;
    }));
    // 2026-10-10q: every day's list, and her notes.
    stops.push(onSnapshot(doc(db, base + "live/alldays"), how, (snap) => {
      state.alldays = snap.exists() ? snap.data() : null;
      drawTasks(); drawCalendarSoft(); drawPage();
      try { refreshAlarmList(); } catch (error) { /* never stops the page */ }   // 2026-11-10e
      try { drawDrafts(); } catch (error) { /* never stops the page */ }   // 2026-11-13: her drafts ride in this document
      try { drawTaskBar(); companionRewards(); mailToast(); } catch (error) { /* never stops the page */ }   // 2026-11-20c: the bar, projects, letters ride here too
      try { treatsFromLaptop(); } catch (error) { /* never stops the page */ }   // 2026-10-21
      try { carryTreatsFromLaptop(); } catch (error) { /* never stops the page */ }   // 2026-10-23
      try { sortFromLaptop(); } catch (error) { /* never stops the page */ }   // 2026-10-24e
    }));
    stops.push(onSnapshot(collection(db, base + "pages"), how, (snap) => {   // 2026-10-19i
      const pages = {};
      snap.docs.forEach((d) => { pages[d.id] = d.data(); });
      state.pages = pages;
      drawPage(); drawToday();
      try { carryTreatsFromLaptop(); } catch (error) { /* never stops the page */ }   // 2026-10-23: the treats may come after the days
      state.pagesIn = true;                 // 2026-10-24e
      try { sortFromLaptop(); } catch (error) { /* never stops the page */ }   // 2026-10-24e
    }));
    stops.push(onSnapshot(doc(db, base + "live/notes"), how, (snap) => {
      state.notes = snap.exists() ? snap.data() : null;
      drawNotes();
    }));
    stops.push(onSnapshot(doc(db, base + "live/chat"), how, (snap) => {   // 2026-10-17
      state.chat = parseChat(snap.exists() ? snap.data() : null);
      state.chatSeen = true;
      state.chatWaiting = chatWaiting(state.chatWaiting, state.chat);
      drawTalk();
    }));
    stops.push(onSnapshot(doc(db, base + "meta/desktop"), how, (snap) => {
      state.meta = snap.exists() ? snap.data() : null;
      drawAll();
    }));
  }
}

// 2026-10-30d: when the free limit comes back: midnight in California,
// in her time.
function cloudResetWords(now) {
  try {
    const la = new Date(now.toLocaleString("en-US", { timeZone: "America/Los_Angeles" }));
    const next = new Date(la); next.setHours(24, 0, 0, 0);
    const back = new Date(now.getTime() + (next - la));
    const h = back.getHours(), m = back.getMinutes();
    return ((h + 11) % 12 + 1) + (m ? ":" + String(m).padStart(2, "0") : "") + (h < 12 ? "am" : "pm") +
      (back.getDate() !== now.getDate() ? " tomorrow" : "");
  } catch (error) { return "tomorrow"; }
}

// ---- 2026-10-24d: the cloud's free limit. See cloudGuard in start().
const CLOUD_PROBE_MS = 5 * 60000;      // a look at one document this often
const CLOUD_PAUSE_MS = 20 * 60000;     // when it's full, wait this long
const cloudGuard = { user: null, attach: null, detach: null, on: false, full: false, next: 0, busy: false, cached: false };
async function cloudProbe(user) {
  // One document, straight from the server: "ok", "full" (429 / quota) or
  // "off" (no network, or it couldn't tell). Never throws.
  try {
    const token = await user.getIdToken();
    const url = "https://firestore.googleapis.com/v1/projects/" + firebaseConfig.projectId +
      "/databases/(default)/documents/users/" + user.uid + "/meta/desktop";
    const stop = new AbortController();
    const late = setTimeout(() => stop.abort(), 8000);
    const got = await fetch(url, { headers: { Authorization: "Bearer " + token }, signal: stop.signal });
    clearTimeout(late);
    if (got.status === 429) return "full";
    if (got.ok || got.status === 404) return "ok";
    const text = await got.text().catch(() => "");
    return /RESOURCE_EXHAUSTED|[Qq]uota/.test(text) ? "full" : "off";
  } catch (error) { return "off"; }
}
async function cloudCheck(first) {
  const g = cloudGuard;
  if (!g.user || g.busy) return;
  if (!first && Date.now() < g.next) return;
  g.busy = true;
  const said = await cloudProbe(g.user);
  g.busy = false;
  if (!g.user) return;
  if (said === "full") {
    // 2026-10-30d: off the cloud, onto this browser's own copy.
    if (!g.cached) {
      if (g.on && g.detach) g.detach();
      g.on = false; g.cached = true;
      if (g.attach) g.attach(true);
    }
    g.full = true; g.next = Date.now() + CLOUD_PAUSE_MS;
  } else {
    g.full = false; g.next = Date.now() + CLOUD_PROBE_MS;
    if (g.cached && g.detach) { g.detach(); g.cached = false; }
    if (!g.on && g.attach) { g.on = true; g.attach(false); }
  }
  drawSync();
}
setInterval(() => { cloudCheck(false); }, 60000);
window.__tutorCloudCheck = () => cloudCheck(true);   // for the site check: look now

start();
