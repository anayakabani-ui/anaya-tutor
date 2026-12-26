// School at home phone page, plain logic (2026-12-18). No DOM, no Firebase,
// so it can be tested with node.

export function leftNow(live, atMs, nowMs) {
  // seconds left in the current phase, counting down from the laptop's push
  if (!live || live.left === null || live.left === undefined) return null;
  if (live.paused) return Math.max(0, Math.round(live.left));
  const gone = Math.max(0, (nowMs - (atMs == null ? nowMs : atMs)) / 1000);
  return Math.max(0, Math.round(live.left - gone));
}

export function clockText(secs) {
  if (secs === null || secs === undefined) return "";
  secs = Math.max(0, Math.round(secs));
  const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), s = secs % 60;
  if (h) return h + ":" + String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  return m + ":" + String(s).padStart(2, "0");
}

export function phaseWords(live) {
  if (!live || !live.phase) return "";
  if (live.paused) return "Paused" + (live.pause_why ? " (" + live.pause_why + ")" : "");
  if (live.phase === "lesson" && live.stage === "warm") return "Warm-up in mPower";
  if (live.phase === "lesson" && live.stage === "ready") return "Get your desk ready";
  return { change: live.room ? "Beat the bell! Get to the " + live.room : "Up you get, then back to your desk",
           lesson: "Lesson on", break: { admin: "Before lessons", friends: "Midday", make: "On now", offer: "Only if you want" }[live.kind] || "Break", done: "School's done for today" }[live.phase] || "";
}

export function readyWords(live) {
  // 2026-12-22: the start of a lesson, warm-up then checklist and desk photo
  if (!live || live.phase !== "lesson" || live.paused) return null;
  if (live.stage === "warm") {
    return { title: "Warm-up: " + live.subject, say: "It's open on your laptop. You can do it here instead." };
  }
  if (live.stage !== "ready") return null;
  const left = (live.kit || []).filter((x) => !x.ok).length;
  return { title: "Get ready for " + live.subject,
           say: live.photo ? "Photo's in. Tick what's left." :
                left ? "Tick what's on your desk, then send a photo of it." : "All there. Just the photo left." };
}

export function photoSize(w, h, most) {
  // the longest side becomes `most`, never bigger than it was
  const k = Math.min(1, most / Math.max(w, h));
  return [Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))];
}

export function resultBadge(row) {
  if (!row) return { text: "", cls: "" };
  if (row.status === "skipped") return { text: "Skipped", cls: "bad" };
  const r = row.result || "";
  if (r === "done") return { text: "Done" + (row.grade ? " · " + row.grade : ""), cls: "good" };
  if (r === "partly") return { text: "Partly" + (row.grade ? " · " + row.grade : ""), cls: "mid" };
  if (r === "not done") return { text: "Not done" + (row.grade ? " · " + row.grade : ""), cls: "bad" };
  if (row.status) return { text: row.status, cls: "mid" };
  return { text: "", cls: "" };
}

export function parseRatio(text) {
  // "3", "1.8", "1/6", "1 1/2" -> a number, else null. Same rules as the laptop.
  const low = String(text || "").trim().replace(/\s*([./])\s*/g, "$1").replace(",", ".");
  const m = low.match(/^(?:(\d+)\s+)?(\d+)\/(\d+)$/);
  const got = m ? Number(m[1] || 0) + Number(m[2]) / Number(m[3]) : /^\d*\.?\d+$/.test(low) ? Number(low) : NaN;
  return got > 0 && got < 1000 ? got : null;
}

export function afterStep(hw, next) {
  // the homework as it'll look once the laptop has taken "I'm on question N"
  const at = Math.max(1, Math.min(hw.total + 1, next));
  const over = at > hw.total;
  return { ...hw, at, marked: Math.min(hw.marked || 0, at - 1), stage: over ? "mark" : "do",
           line: over ? "all answered" : "on Q" + at + " of " + hw.total,
           share: Math.round(80 * (at - 1) / hw.total) };
}

export function afterMark(hw, got) {
  // the same for "I've marked up to question N"
  const marked = Math.max(0, Math.min(hw.at - 1, hw.total, got));
  if (hw.stage !== "mark") return { ...hw, marked };
  return { ...hw, marked, share: 80 + Math.floor(10 * marked / hw.total),
           line: marked >= hw.total ? "all marked, which were wrong?" :
                 marked ? "all answered, marked up to Q" + marked + " of " + hw.total : "all answered, now mark it" };
}

export function versionNews(mine, live, seen) {
  // 2026-12-23 (Salman): "say exactly once cool ur on the latest version and
  // give it a small Pin number". live is what the site says right now, or
  // null with no signal: then nothing is claimed.
  if (!live) return "";
  if (String(live) !== String(mine)) return "old";
  return String(seen || "") === String(mine) ? "" : "say";
}

export function goalLine(row) {
  // what this lesson's goal box will say at the bell
  if (!row) return "";
  if (row.goal) return row.goal;
  if (row.carry && row.mini) return "First finish: " + row.carry + ". Then: " + row.mini;
  return row.carry || row.mini || "";
}

export function staleWords(updated, nowMs) {
  // "2026-12-18 10:00:00" (laptop local time) -> "3 min ago"
  if (!updated) return "Your laptop hasn't sent anything yet.";
  const t = Date.parse(String(updated).replace(" ", "T"));
  if (isNaN(t)) return "";
  const mins = Math.round((nowMs - t) / 60000);
  if (mins < 1) return "Laptop: just now";
  if (mins < 60) return "Laptop: " + mins + " min ago";
  const hrs = Math.round(mins / 60);
  if (hrs < 48) return "Laptop: " + hrs + " h ago (is it on?)";
  return "Laptop: " + Math.round(hrs / 24) + " days ago (is it on?)";
}

export function dayTotals(day) {
  const lessons = (day.slots || []).filter((s) => s.kind === "lesson");
  return { lessons: lessons.length, done: lessons.filter((s) => s.result === "done").length };
}

export function subjectsWithoutBig(subjects) {
  return (subjects || []).filter((s) => !String(s.big || "").trim()).map((s) => s.name);
}

export function slotName(row) {
  // 2026-12-25: namaz, breaks, and one-off blocks like replies or helping friends
  if (row.kind === "namaz") return row.subject + " namaz";
  if (row.kind === "break") return "Break";
  if (!row.kind) return row.subject === "Break" ? "Break" : row.subject + " namaz";
  return row.subject;
}
