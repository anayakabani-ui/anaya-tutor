// French grammar trainer: the thinking, no screen. (2026-12-15)
//
// Salman: "past perfect, imperfect, future simple and the one using aller and
// present and the irregulars that go with it and esp dr mrs vandertramp and
// ... instead of stuff like my windows u say 'mine'".
// So: présent (regular + irregulars), passé composé (avoir and être, DR MRS
// VANDERTRAMP, agreement), imparfait, futur simple, futur proche, and the
// possessive pronouns (le mien, la mienne...).
//
// Desirable difficulties: topics are MIXED in one round (not one tense at a
// time), each "skill" (topic + verb) is spaced out like the vocab, and the
// rule is only shown AFTER a go, never before.
//
// State lives inside the French doc as state.grammar:
//   { items: { "pc:aller": { b, due, right, miss, last } }, sessions: [{ day, n, right }] }

import { addDays, checkAnswer, daysBetween } from "./french-logic.js";

export const PERSONS = ["je", "tu", "il", "elle", "nous", "vous", "ils", "elles"];
const SLOT = { je: 0, tu: 1, il: 2, elle: 2, nous: 3, vous: 4, ils: 5, elles: 5 };
export const G_INTERVALS = [0, 1, 3, 7, 14, 30, 60];
export const G_SESSION = 15;     // questions in a round
export const G_NEW = 5;          // new skills brought in per round at most
export const G_GAP_DAYS = 3;

// ---------------------------------------------------------------- verbs
// present: je, tu, il/elle, nous, vous, ils/elles. pp: past participle.
const IRREG = {
  "être": { en: "to be", present: ["suis", "es", "est", "sommes", "êtes", "sont"], pp: "été", fut: "ser", imp: "ét" },
  "avoir": { en: "to have", present: ["ai", "as", "a", "avons", "avez", "ont"], pp: "eu", fut: "aur" },
  "aller": { en: "to go", present: ["vais", "vas", "va", "allons", "allez", "vont"], pp: "allé", fut: "ir", etre: true },
  "faire": { en: "to do / make", present: ["fais", "fais", "fait", "faisons", "faites", "font"], pp: "fait", fut: "fer" },
  "prendre": { en: "to take", present: ["prends", "prends", "prend", "prenons", "prenez", "prennent"], pp: "pris" },
  "venir": { en: "to come", present: ["viens", "viens", "vient", "venons", "venez", "viennent"], pp: "venu", fut: "viendr", etre: true },
  "pouvoir": { en: "to be able to", present: ["peux", "peux", "peut", "pouvons", "pouvez", "peuvent"], pp: "pu", fut: "pourr" },
  "vouloir": { en: "to want", present: ["veux", "veux", "veut", "voulons", "voulez", "veulent"], pp: "voulu", fut: "voudr" },
  "devoir": { en: "to have to", present: ["dois", "dois", "doit", "devons", "devez", "doivent"], pp: "dû", fut: "devr" },
  "savoir": { en: "to know (a fact)", present: ["sais", "sais", "sait", "savons", "savez", "savent"], pp: "su", fut: "saur" },
  "voir": { en: "to see", present: ["vois", "vois", "voit", "voyons", "voyez", "voient"], pp: "vu", fut: "verr" },
  "mettre": { en: "to put", present: ["mets", "mets", "met", "mettons", "mettez", "mettent"], pp: "mis" },
  "dire": { en: "to say", present: ["dis", "dis", "dit", "disons", "dites", "disent"], pp: "dit" },
  "sortir": { en: "to go out", present: ["sors", "sors", "sort", "sortons", "sortez", "sortent"], pp: "sorti", etre: true },
  "partir": { en: "to leave", present: ["pars", "pars", "part", "partons", "partez", "partent"], pp: "parti", etre: true },
  "lire": { en: "to read", present: ["lis", "lis", "lit", "lisons", "lisez", "lisent"], pp: "lu" },
  "écrire": { en: "to write", present: ["écris", "écris", "écrit", "écrivons", "écrivez", "écrivent"], pp: "écrit" },
  "boire": { en: "to drink", present: ["bois", "bois", "boit", "buvons", "buvez", "boivent"], pp: "bu" },
  "devenir": { en: "to become", present: ["deviens", "deviens", "devient", "devenons", "devenez", "deviennent"], pp: "devenu", fut: "deviendr", etre: true },
  "revenir": { en: "to come back", present: ["reviens", "reviens", "revient", "revenons", "revenez", "reviennent"], pp: "revenu", fut: "reviendr", etre: true },
  "mourir": { en: "to die", present: ["meurs", "meurs", "meurt", "mourons", "mourez", "meurent"], pp: "mort", fut: "mourr", etre: true },
  "naître": { en: "to be born", present: ["nais", "nais", "naît", "naissons", "naissez", "naissent"], pp: "né", etre: true },
};
const REGULAR = {
  "parler": "to speak", "jouer": "to play", "regarder": "to watch", "aimer": "to like", "habiter": "to live",
  "finir": "to finish", "choisir": "to choose", "vendre": "to sell", "attendre": "to wait for",
  // DR MRS VANDERTRAMP verbs that are regular
  "descendre": "to go down", "monter": "to go up", "rester": "to stay", "entrer": "to go in",
  "rentrer": "to go home", "tomber": "to fall", "retourner": "to return", "arriver": "to arrive",
};
const ETRE_REGULAR = new Set(["descendre", "monter", "rester", "entrer", "rentrer", "tomber", "retourner", "arriver"]);
// DR MRS VANDERTRAMP, letter by letter
export const VANDERTRAMP = [
  ["D", "devenir"], ["R", "revenir"], ["M", "monter"], ["R", "rester"], ["S", "sortir"],
  ["V", "venir"], ["A", "aller"], ["N", "naître"], ["D", "descendre"], ["E", "entrer"],
  ["R", "rentrer"], ["T", "tomber"], ["R", "retourner"], ["A", "arriver"], ["M", "mourir"], ["P", "partir"],
];

export function verbInfo(inf) {
  if (IRREG[inf]) return { inf, ...IRREG[inf], etre: Boolean(IRREG[inf].etre) };
  if (REGULAR[inf]) return { inf, en: REGULAR[inf], etre: ETRE_REGULAR.has(inf) };
  return null;
}
export function allVerbs() { return [...Object.keys(IRREG), ...Object.keys(REGULAR)]; }

function regularPresent(inf) {
  const stem = inf.slice(0, -2), end = inf.slice(-2);
  if (end === "er") return ["e", "es", "e", "ons", "ez", "ent"].map((e) => stem + e);
  if (end === "ir") return ["is", "is", "it", "issons", "issez", "issent"].map((e) => stem + e);
  return ["s", "s", "", "ons", "ez", "ent"].map((e) => stem + e);   // -re
}
export function presentForms(inf) { const v = verbInfo(inf); return v.present || regularPresent(inf); }
export function participle(inf) {
  const v = verbInfo(inf);
  if (v.pp) return v.pp;
  const stem = inf.slice(0, -2), end = inf.slice(-2);
  return stem + (end === "er" ? "é" : end === "ir" ? "i" : "u");
}
function futureStem(inf) { const v = verbInfo(inf); return v.fut || (inf.endsWith("re") ? inf.slice(0, -1) : inf); }
function imperfectStem(inf) { const v = verbInfo(inf); return v.imp || presentForms(inf)[3].replace(/ons$/, ""); }

// je + vowel or h = j'
function withPronoun(p, verb) {
  if (p === "je" && /^[aeéèêiîoôuh]/i.test(verb)) return "j'" + verb;
  return p + " " + verb;
}

// ---------------------------------------------------------------- the topics
export const TOPICS = {
  present: { name: "Présent", en: "present", rule: "Regular: -er drops -er and adds e, es, e, ons, ez, ent. -ir: is, is, it, issons, issez, issent. -re: s, s, -, ons, ez, ent. Irregulars just have to be learned." },
  pc: { name: "Passé composé", en: "perfect (I did / I have done)", rule: "avoir or être in the present + past participle. DR MRS VANDERTRAMP verbs use être, and the participle agrees: +e for her, +s for them, +es for them (all girls)." },
  imp: { name: "Imparfait", en: "imperfect (I was doing / I used to)", rule: "Take the nous form of the present, drop -ons, add ais, ais, ait, ions, iez, aient. Only irregular one: être (ét-)." },
  fut: { name: "Futur simple", en: "future (I will)", rule: "Infinitive (drop the e of -re) + ai, as, a, ons, ez, ont. Irregular stems: ser-, aur-, ir-, fer-, viendr-, pourr-, voudr-, devr-, saur-, verr-." },
  proche: { name: "Futur proche", en: "near future (I'm going to)", rule: "aller in the present (vais, vas, va, allons, allez, vont) + the infinitive." },
  poss: { name: "Le mien, la mienne", en: "possessive pronouns (mine, yours...)", rule: "le/la/les + mien, tien, sien (adds e, s, es to match the THING, not the owner). Ours/yours: le nôtre, la nôtre, les nôtres. Theirs: le leur, la leur, les leurs." },
};

// the right answer(s) for a verb in a tense. Several when agreement allows it.
export function conjugate(topic, inf, p) {
  const i = SLOT[p];
  if (topic === "present") return [withPronoun(p, presentForms(inf)[i])];
  if (topic === "imp") return [withPronoun(p, imperfectStem(inf) + ["ais", "ais", "ait", "ions", "iez", "aient"][i])];
  if (topic === "fut") return [withPronoun(p, futureStem(inf) + ["ai", "as", "a", "ons", "ez", "ont"][i])];
  if (topic === "proche") return [p + " " + IRREG["aller"].present[i] + " " + inf];
  if (topic === "pc") {
    const v = verbInfo(inf), pp = participle(inf);
    if (!v.etre) return [withPronoun(p, IRREG["avoir"].present[i] + " " + pp)];
    const aux = IRREG["être"].present[i];
    const ends = { je: ["", "e"], tu: ["", "e"], il: [""], elle: ["e"], nous: ["s", "es"], vous: ["", "e", "s", "es"], ils: ["s"], elles: ["es"] }[p];
    return ends.map((e) => withPronoun(p, aux + " " + pp + e));
  }
  return [];
}

// possessive pronouns
const OWNERS = [
  { key: "mine", en: "mine", m: "le mien", f: "la mienne", mp: "les miens", fp: "les miennes" },
  { key: "yours-tu", en: "yours (tu)", m: "le tien", f: "la tienne", mp: "les tiens", fp: "les tiennes" },
  { key: "his", en: "his / hers", m: "le sien", f: "la sienne", mp: "les siens", fp: "les siennes" },
  { key: "ours", en: "ours", m: "le nôtre", f: "la nôtre", mp: "les nôtres", fp: "les nôtres" },
  { key: "yours-vous", en: "yours (vous)", m: "le vôtre", f: "la vôtre", mp: "les vôtres", fp: "les vôtres" },
  { key: "theirs", en: "theirs", m: "le leur", f: "la leur", mp: "les leurs", fp: "les leurs" },
];
const THINGS = [
  { fr: "le stylo", g: "m" }, { fr: "la maison", g: "f" }, { fr: "les livres", g: "mp" }, { fr: "les chaussures", g: "fp" },
  { fr: "le portable", g: "m" }, { fr: "la chambre", g: "f" }, { fr: "les clés", g: "fp" }, { fr: "les jeux", g: "mp" },
];

// ---------------------------------------------------------------- skills
// One skill = topic + verb (or topic + owner). The person is picked fresh each time.
const TOPIC_VERBS = {
  present: [...Object.keys(IRREG), "parler", "finir", "vendre", "choisir", "attendre"],
  pc: [...VANDERTRAMP.map((x) => x[1]), "faire", "prendre", "avoir", "être", "voir", "boire", "lire", "écrire", "mettre", "dire", "pouvoir", "vouloir", "parler", "finir", "attendre", "jouer", "regarder"],
  imp: ["être", "avoir", "faire", "aller", "prendre", "jouer", "regarder", "aimer", "habiter", "finir", "vendre", "boire", "lire", "pouvoir", "vouloir", "dire"],
  fut: ["être", "avoir", "aller", "faire", "venir", "pouvoir", "vouloir", "devoir", "savoir", "voir", "parler", "finir", "vendre", "prendre", "écrire", "jouer"],
  proche: ["manger", "jouer", "regarder", "faire", "sortir", "partir", "finir", "prendre", "voir", "lire"],
};
export function allSkills() {
  const out = [];
  Object.entries(TOPIC_VERBS).forEach(([t, list]) => [...new Set(list)].forEach((v) => out.push(t + ":" + v)));
  OWNERS.forEach((o) => out.push("poss:" + o.key));
  return out;
}

// A question for a skill. rand is Math.random (tests pass their own).
export function makeQuestion(skill, rand = Math.random) {
  const [topic, what] = skill.split(":");
  const pickOne = (list) => list[Math.floor(rand() * list.length)];
  if (topic === "poss") {
    const o = OWNERS.find((x) => x.key === what);
    const t = pickOne(THINGS);
    return { skill, topic, prompt: o.en, cue: t.fr, answers: [o[t.g]], hint: TOPICS.poss.rule };
  }
  const p = pickOne(PERSONS);
  const v = verbInfo(what) || { inf: what, en: what === "manger" ? "to eat" : what };
  let hint = TOPICS[topic].rule;
  if (topic === "pc" && verbInfo(what)?.etre) hint = "DR MRS VANDERTRAMP verb: être + participle, and it agrees with the subject (+e her, +s them, +es all girls).";
  else if (topic === "pc") hint = "Not a DR MRS VANDERTRAMP verb, so avoir + participle. No agreement.";
  return { skill, topic, prompt: TOPICS[topic].name, cue: p + " + " + what, en: v.en, person: p, answers: conjugate(topic, what, p), hint };
}

// Right if it matches one answer exactly (accents count). Leaving out the
// pronoun is fine: "suis allée" for "je suis allée".
export function checkGrammar(typed, answers) {
  typed = String(typed || "").replace(/^\s*j\s+(?=[aeéèêiîoôuh])/i, "j'");   // "j ai" counts as "j'ai"
  let best = "wrong";
  for (const a of answers) {
    const bare = a.replace(/^(j'|je |tu |il |elle |nous |vous |ils |elles )/, "");
    for (const form of [a, bare]) {
      const v = checkAnswer(typed, form);
      if (v === "right") return "right";
      if (v === "accent") best = "accent";
      if (v === "blank" && best === "wrong") best = "blank";
    }
  }
  return best;
}

// ---------------------------------------------------------------- spacing
export function cleanGrammar(g) {
  const s = g && typeof g === "object" ? g : {};
  return {
    items: s.items && typeof s.items === "object" ? s.items : {},
    sessions: Array.isArray(s.sessions) ? s.sessions.slice(-120) : [],
  };
}

// The round: skills that are due (most overdue first), plus up to G_NEW new
// ones, then mixed so the same topic never comes twice in a row.
export function grammarRound(g, today, rand = Math.random) {
  const due = Object.entries(g.items).filter(([, e]) => e.due <= today).sort((a, b) => (a[1].due < b[1].due ? -1 : 1)).map(([k]) => k);
  const fresh = allSkills().filter((k) => !g.items[k]);
  // new ones: spread over the topics
  const byTopic = {};
  fresh.forEach((k) => { const t = k.split(":")[0]; (byTopic[t] = byTopic[t] || []).push(k); });
  const topics = Object.keys(byTopic).sort(() => rand() - 0.5);
  const news = [];
  const newMax = Object.keys(g.items).length ? G_NEW : 10;   // first ever round: a bigger taster
  for (let i = 0; news.length < newMax && topics.some((t) => byTopic[t].length); i += 1) {
    const t = topics[i % topics.length];
    if (byTopic[t].length) news.push(byTopic[t].splice(Math.floor(rand() * byTopic[t].length), 1)[0]);
  }
  const pick = [...due.slice(0, G_SESSION - news.length), ...news].slice(0, G_SESSION);
  // top up with not-yet-solid skills if it's short
  if (pick.length < G_SESSION) {
    Object.entries(g.items).filter(([k, e]) => e.b < 3 && !pick.includes(k)).forEach(([k]) => { if (pick.length < G_SESSION) pick.push(k); });
  }
  return interleave(pick, rand);
}

export function interleave(skills, rand = Math.random) {
  const left = skills.slice().sort(() => rand() - 0.5);
  const out = [];
  while (left.length) {
    const lastT = out.length ? out[out.length - 1].split(":")[0] : "";
    let at = left.findIndex((k) => k.split(":")[0] !== lastT);
    if (at < 0) at = 0;
    out.push(left.splice(at, 1)[0]);
  }
  return out;
}

export function gradeSkill(g, skill, right, today) {
  const old = g.items[skill] || { b: 0, due: today, right: 0, miss: 0 };
  if (old.last === today) return g;
  const b = right ? Math.min(old.b + 1, G_INTERVALS.length - 1) : 1;
  const next = { b, due: addDays(today, right ? G_INTERVALS[b] : 1), right: old.right + (right ? 1 : 0), miss: old.miss + (right ? 0 : 1), last: today };
  return { ...g, items: { ...g.items, [skill]: next } };
}

export function isGrammarGap(g, skill, today) {
  const e = g.items[skill];
  return Boolean(e && e.last && daysBetween(e.last, today) >= G_GAP_DAYS);
}

export function finishGrammar(g, today, summary) {
  return { ...g, sessions: [...g.sessions, { day: today, ...summary }].slice(-120) };
}

export function grammarDueCount(g, today) { return Object.values(g.items).filter((e) => e.due <= today).length; }
export function grammarSolid(g) { return Object.values(g.items).filter((e) => e.b >= 4).length; }
export function grammarDoneToday(g, today) { return g.sessions.some((s) => s.day === today); }
export function grammarTopicStatus(g) {
  const out = {};
  Object.keys(TOPICS).forEach((t) => { out[t] = { seen: 0, solid: 0, total: 0 }; });
  allSkills().forEach((k) => {
    const t = k.split(":")[0], e = g.items[k];
    out[t].total += 1;
    if (e) { out[t].seen += 1; if (e.b >= 4) out[t].solid += 1; }
  });
  return out;
}
