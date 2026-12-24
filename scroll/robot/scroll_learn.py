"""Wanderwhy Scroll: Learn cards and French stories (2026-12-16).

Salman: "create useful bits of knowledge i can learn and absorb for each
subject! esp sciences, d&t, business, math and heck even french like cool
phrases i can hover on words to tell me the definition like a classic
duolingo story and store cool vocab".

Learn cards follow the WanderWhy curator rules from Salman's Copilot chat:
not trivia, not motivation, ideas that change how you think or act. Every
card answers "why should I care?" and has to pass the 30-day test
(remember it, tell a friend, use it, changes a decision). Cards that don't
pass are dropped here, in code, not trusted to the AI.

Nothing here touches Qt or the internet. scroll_feed.ScrollBuilder calls
learn_targets / learn_prompt / take_learn and story_* with its own ask_llm.
"""

import json
import os
import re
import urllib.request
import time
import urllib.parse
from datetime import datetime, timedelta

LEARN_SUBJECTS = ("Biology", "Chemistry", "Physics", "Design Technology", "Business", "Maths", "Geography")
LEARN_SCHOOL = 6                 # school Learn cards a batch, one per subject in turn
LEARN_LIFE = 2                   # mental models / psychology / communication a batch
LEARN_CHUNK = 4                  # Learn cards written per AI call
STORY_SLOTS = 1                  # French stories a batch (0 = off)
STORY_WORDS = 8                  # unit words worked into one story
MIN_SCORE = 6                    # memorable / usable / thinking upgrade, out of 10
GLOSS_COVER = 0.85               # share of a story's French words that must have a meaning

# Ideas that become part of how you think. One is used at a time, never twice
# until the whole list has gone round.
LIFE_SEEDS = (
    "sunk cost fallacy", "opportunity cost", "Hanlon's razor", "Parkinson's law", "inversion (thinking backwards)",
    "survivorship bias", "confirmation bias", "the spacing effect", "the testing effect (active recall)",
    "the two-minute rule for starting tasks", "implementation intentions (if-then plans)", "anchoring",
    "loss aversion", "compound interest", "Goodhart's law", "second-order thinking", "the Zeigarnik effect",
    "the foot-in-the-door technique", "reciprocity", "asking 'would you be open-minded to...'",
    "the Pareto principle (80/20)", "first principles thinking", "Occam's razor", "circle of competence",
    "the planning fallacy", "the IKEA effect", "the spotlight effect", "regression to the mean",
    "base rates", "the availability heuristic", "the curse of knowledge", "the Feynman technique",
    "interleaving practice", "the generation effect", "Chesterton's fence", "Hofstadter's law",
    "the Lindy effect", "network effects", "social proof", "the default effect", "the framing effect",
    "the endowment effect", "the peak-end rule", "the halo effect", "the Matthew effect",
    "the Streisand effect", "the cobra effect (perverse incentives)", "tragedy of the commons",
    "comparative advantage", "assets vs liabilities", "cash flow vs profit", "economies of scale",
    "the 5 whys", "the pre-mortem", "the Eisenhower matrix", "the Ben Franklin effect",
    "naming your emotions to calm them down", "mirroring in conversation", "the decoy effect",
    "the mere exposure effect", "pre-commitment (Ulysses contracts)", "the bandwagon effect",
)

# 2026-12-22: everyday whys ("why do they use persons vs people"), one a batch.
CURIOUS_SEEDS = (
    "why we say people most of the time but persons on lift signs and in law",
    "why your voice sounds wrong on a recording", "why we yawn when someone else yawns",
    "why the keyboard isn't in alphabetical order", "why cold water sounds different from hot water when you pour it",
    "why onions make you cry", "why time feels faster as you get older", "why songs get stuck in your head",
    "why we call it a pair of trousers when it's one thing", "why toast seems to land butter side down",
    "why the sea is salty but rivers aren't", "why we say 'the' internet", "why your fingers wrinkle in the bath",
    "why pizza boxes are square", "why the snooze button is about nine minutes", "why cats knead blankets",
    "why English spelling is so odd (knight, though, enough)", "why traffic jams happen with no crash",
    "why you can't tickle yourself", "why pigeons bob their heads", "why the other queue always seems faster",
    "why rain smells the way it does", "why we knock on wood", "why pencils are often yellow",
    "why aeroplane windows are round", "why mirrors swap left and right but not up and down",
    "why bubbles are always round", "why a week has seven days", "why February is so short",
    "why some words sound like what they mean (fizz, thud)", "why we shake hands", "why ice is slippery",
    "why a flat battery sometimes comes back for a minute", "why manhole covers are round",
    "why you feel your phone buzz when it didn't", "why bread goes hard but biscuits go soft",
    "why the moon looks huge near the horizon", "why we say 'um'", "why hot showers give you ideas",
    "why the price ends in 99", "why colours of the same dye look different under shop lights",
)

# 2026-12-22: the same people in every text convo and every French story, so
# there's someone to be invested in.
CAST = (
    ("Zayd", "sends facts nobody asked for, usually at the worst moment. Completely sincere about it."),
    ("Noor", "dry and unbothered. Asks why she's being told this, then ends up making the best point."),
    ("Lucas", "French, sixteen, very dramatic. Always has a new business idea and it always fails."),
    ("Mamie", "Lucas's gran. Texts like a telegram. Convinced someone keeps stealing her chair."),
)
CAST_NOTES = ("Running jokes: Mamie's missing chair. Gérard, the pigeon on the balcony, who Mamie suspects. "
              "Lucas's failed businesses. Zayd saying \"fun fact\" and Noor saying \"is it though\". Only use one if it really "
              "fits what's being talked about. Never drop one in at the end. None is fine.")

STYLE = ("Plain, friendly, spoken English for a 15 year old in the UK. Short sentences. Contractions. "
         "No hype words, no emojis, never a dash as punctuation, never 'Did you know'. "
         "Never write a link or a website name.")

CURATOR = """You are the Head Curator of WanderWhy. WanderWhy is NOT a trivia app, NOT a facts app, NOT a motivational quotes app.
The goal: ideas a person still remembers weeks later because the idea changed how they think, act, decide, communicate, learn, or see the world.
Every card must pass at least ONE of these: changes behaviour; installs a useful mental model; reveals a hidden incentive; corrects a common misconception; makes a surprising connection between two things; explains why something matters in real life; sparks an irresistible rabbit hole; gives a small high-leverage action to try.
Avoid: random trivia, celebrity facts, generic textbook summaries, motivational fluff, obvious facts, Wikipedia-style explanations, facts that don't matter.
The Dinner Test: would someone mention it at dinner, text a friend, use it, or think about it tomorrow? If not, don't write it.
Then the 30-day check, answer each honestly with yes / probably / no: remember it in 30 days? tell a friend? use it? change a decision?"""


def _clean(text, limit=400):
    text = re.sub(r"\s+", " ", str(text or "")).strip()
    text = text.replace("—", ", ").replace("–", "-").replace(" - ", ", ")
    return text[:limit].strip()


def _state(conn, key, default):
    try:
        row = conn.execute("SELECT value FROM app_state WHERE key = ?", (key,)).fetchone()
        return json.loads(row[0]) if row else default
    except Exception:
        return default


def _set_state(conn, key, value):
    conn.execute("INSERT OR REPLACE INTO app_state (key, value) VALUES (?, ?)", (key, json.dumps(value)))


def _norm_subject(name):
    low = str(name or "").lower()
    if "design" in low or low in ("dt", "d&t", "d and t"):
        return "Design Technology"
    if low.startswith("math"):
        return "Maths"
    if low.startswith("english"):        # 2026-12-19: English lit / language
        return "English"
    for s in LEARN_SUBJECTS + ("French", "English"):
        if low == s.lower():
            return s
    return ""


def _boring(said):
    said = (said or "").strip()
    return len(said) < 4 or bool(re.fullmatch(
        r"(?i)(not sure|nothing|idk|no|none|n/?a|coursework|project( work)?|went through the test|"
        r"did a practice test|.*finished.*)\.?", said))


# ------------------------------------------------------------------ Learn targets
CLASSROOM_FILE = "classroom_topics.json"   # 2026-12-16: lessons read off Google Classroom
CLASSROOM_DAYS = 60                         # Classroom lessons older than this are left out


def read_classroom(folder, conn=None, now=None):
    """Classroom lessons per subject, newest first: {subject: [(day, title)]}.
    From classroom_topics.json in the tutor folder (Claude fills it from the
    school Classroom) plus any rows in the classroom_work table."""
    now = now or datetime.now()
    since = (now.date() - timedelta(days=CLASSROOM_DAYS)).isoformat()
    got = {}

    def add(subject, day, title):
        s = _norm_subject(subject)
        title = _clean(title, 160)
        day = str(day or "")[:10]
        if s and title and not _boring(title) and (not day or day >= since):
            if title.lower() not in [t.lower() for _, t in got.get(s, [])]:
                got.setdefault(s, []).append((day or since, title))

    try:
        with open(os.path.join(folder or "", CLASSROOM_FILE), encoding="utf-8") as f:
            data = json.load(f)
        for subject, lessons in (data.get("subjects") or {}).items():
            for x in lessons or []:
                if isinstance(x, dict):
                    add(subject, x.get("date"), x.get("title"))
                elif isinstance(x, str):
                    add(subject, "", x)
    except Exception:
        pass
    if conn is not None:
        try:
            for subject, course, title, updated in conn.execute(
                    "SELECT subject, course, title, updated FROM classroom_work"):
                add(subject or course, updated, title)
        except Exception:
            pass
    for s in got:
        got[s].sort(key=lambda x: x[0], reverse=True)
    return got


def learn_targets(conn, now, rng, exams=(), school=LEARN_SCHOOL, life=LEARN_LIFE, classroom=None):
    """Who the Learn cards are about: a school subject each (in turn, so
    every subject gets its go), then a couple of life ideas.
    Each target: {"subject", "topic", "spec", "why_now"}.
    Topic: the newest lesson not used yet, from the tutor's lesson log or
    Google Classroom (classroom = read_classroom(...)), else a test, else a
    spec point."""
    out = []
    turn = int(_state(conn, "scroll_learn_turn", 0) or 0)
    since = (now.date() - timedelta(days=21)).isoformat()
    reviews = {}
    try:
        for day, subject, said in conn.execute(
                "SELECT day, subject, said FROM review_log WHERE day >= ? ORDER BY day DESC, id DESC", (since,)):
            s = _norm_subject(subject)
            if s and not _boring(said):
                reviews.setdefault(s, []).append((day, _clean(said, 160)))
    except Exception:
        pass
    tests = {}
    for e in exams or []:
        s = _norm_subject(e.get("subject"))
        if s:
            tests.setdefault(s, e)
    used = set(_state(conn, "scroll_learn_topics", []))
    for k in range(min(school, len(LEARN_SUBJECTS))):
        subject = LEARN_SUBJECTS[(turn + k) % len(LEARN_SUBJECTS)]
        target = {"subject": subject, "topic": "", "spec": "", "why_now": ""}
        lessons = [(day, said, "in a lesson on %s" % day) for day, said in reviews.get(subject, [])]
        lessons += [(day, title, "Classroom lesson, %s" % day) for day, title in (classroom or {}).get(subject, [])]
        lessons.sort(key=lambda x: x[0], reverse=True)
        for day, said, why in lessons:
            if (subject + "|" + said).lower() not in used:
                target.update(topic=said, why_now=why)
                break
        if not target["topic"] and subject in tests:
            e = tests[subject]
            target["why_now"] = "test on %s" % str(e.get("exam_date") or "")[:10]
            target["topic"] = _clean(e.get("topics") or e.get("notes") or "", 160)
        # a spec point always comes along so the card stays on the course
        try:
            rows = conn.execute(
                "SELECT code, text FROM spec_points WHERE subject = ? AND (rest_until = '' OR rest_until <= ?) "
                "ORDER BY used, RANDOM() LIMIT 6", (subject, now.strftime("%Y-%m-%dT%H:%M:%S"))).fetchall()
        except Exception:
            rows = []
        if not rows:                     # all resting: any of them will do
            try:
                rows = conn.execute("SELECT code, text FROM spec_points WHERE subject = ? ORDER BY used, RANDOM() "
                                    "LIMIT 6", (subject,)).fetchall()
            except Exception:
                rows = []
        rows = [r for r in rows if (subject + "|" + r[1]).lower() not in used] or rows
        if rows:
            code, text = rows[rng.randrange(len(rows))] if len(rows) > 1 else rows[0]
            target["spec"] = _clean("%s %s" % (code, text), 220)
            if not target["topic"]:
                target["topic"] = _clean(text, 160)
        if target["topic"]:
            out.append(target)
    # 2026-12-19: one French Learn card every batch too, so French never runs dry
    # (2026-12-22: and one English)
    for subject in ("French", "English"):
        try:
            out += subject_targets(conn, now, rng, subject, 1, classroom)
        except Exception:
            pass
    _set_state(conn, "scroll_learn_turn", (turn + school) % len(LEARN_SUBJECTS))
    seeds_used = _state(conn, "scroll_learn_seeds", [])
    left = [s for s in LIFE_SEEDS if s not in seeds_used] or list(LIFE_SEEDS)
    rng.shuffle(left)
    for seed in left[:life]:
        out.append({"subject": "", "topic": seed, "spec": "", "why_now": ""})
    had = _state(conn, "scroll_curious_used", [])
    curious = [s for s in CURIOUS_SEEDS if s not in had] or list(CURIOUS_SEEDS)
    out.append({"subject": "", "topic": curious[rng.randrange(len(curious))], "spec": "", "why_now": "", "curious": True})
    return out


# 2026-12-19: "generate cards per subject/language". Topics when the course
# sheets and Classroom don't have any for that subject yet.
MAKE_SUBJECTS = LEARN_SUBJECTS + ("French", "English")
SUBJECT_SEEDS = {
    "English": (
        "Of Mice and Men: loneliness and why every character is isolated",
        "Of Mice and Men: the American Dream and why it never comes true",
        "Of Mice and Men: Steinbeck's foreshadowing (Candy's dog, the dead mouse, the puppy)",
        "Of Mice and Men: power and who has it on the ranch (Curley, Crooks, Curley's wife)",
        "Of Mice and Men: the circular structure, starting and ending at the pool",
        "micro vs macro themes: how one small detail carries a big idea",
        "writing about context: 1930s Great Depression and itinerant workers",
        "analysing language: zooming in on a single word choice",
        "structure in fiction: how the order of events builds tension",
        "persuasive writing: rhetorical questions, rule of three, direct address",
        "descriptive writing: show don't tell with the senses",
        "unseen poetry: how to find the tone and the turn",
        "writing a thesis statement that answers the question",
        "using short, embedded quotations in an essay",
        "comparing two texts: linking ideas instead of listing them",
        # 2026-12-22: "structures, words, plots"
        "Of Mice and Men: what each chapter's setting does (pool, bunkhouse, Crooks's room, barn, pool)",
        "Of Mice and Men: George and Lennie's friendship and what each gets from it",
        "Of Mice and Men: why the shooting of Candy's dog matters for the ending",
        "Of Mice and Men: hands as a pattern (Lennie's paws, Curley's glove, Candy's stump)",
        "Of Mice and Men: Slim as the moral voice of the ranch",
        "Of Mice and Men: why Curley's wife never gets a name",
        "Of Mice and Men: animal imagery and what it says about Lennie",
        "Of Mice and Men: light and dark in the settings",
        "essay structure: point, evidence, zoom in, link back to the question",
        "sharper words than 'shows': implies, exposes, undercuts, hints at",
        "connotation vs denotation: thin, slim, scrawny",
        "cyclical structure and why writers end where they began",
        "sentence length as a tool: short for shock, long for overwhelm",
        "pathetic fallacy, and how to write about it without just naming it",
        "tone words that go beyond happy and sad: wistful, bitter, detached",
        "dramatic irony: when the reader knows more than the character",
        "enjambment and caesura: what line breaks do to a poem",
    ),
    "French": (
        "the passé composé with avoir vs être (the DR MRS VANDERTRAMP verbs)",
        "the imperfect tense: habits and descriptions in the past",
        "passé composé vs imparfait: one-off events vs background",
        "the near future: aller + infinitive",
        "giving opinions with reasons: je pense que, parce que, car",
        "negatives: ne...pas, ne...jamais, ne...plus, ne...rien",
        "adjective agreement and position (BANGS adjectives go before)",
        "reflexive verbs in daily routine: je me lève, je me couche",
        "the conditional for polite requests and wishes: je voudrais, j'aimerais",
        "time phrases that boost a GCSE answer: d'abord, ensuite, après, finalement",
        "si clauses: si j'avais de l'argent, j'irais...",
        "using on instead of nous in everyday French",
    ),
}


def subject_name(name):
    """A subject the phone may ask cards for, or ""."""
    got = _norm_subject(name)
    return got if got in MAKE_SUBJECTS else ""


# 2026-12-22: for French group chats that link grammar up. The fact comes ready
# made, so the AI only has to make it funny.
FRENCH_LINKS = (
    "Tu nearly always ends in -s: tu parles, tu finis, tu vends, tu as. Je and tu sound the same in -er verbs but only tu has the s. In regular -ir verbs they're spelled the same: je finis, tu finis.",
    "The future is the whole infinitive plus the endings of avoir: je parlerai, tu parleras, il parlera, ils parleront, like j'ai, tu as, il a, ils ont. For -re verbs drop the e first: je vendrai.",
    "Aller + infinitive is exactly 'going to': je vais manger, I'm going to eat. Only aller changes.",
    "Son, sa and ses match the thing, not the owner. Sa sœur is his sister or her sister. You can't tell which from the word.",
    "Ma, ta and sa turn into mon, ton and son before a vowel sound: mon amie, son école. It's only so the two vowels don't crash.",
    "After a negative, un, une, du, de la and des all turn into de: j'ai une chaise, je n'ai pas de chaise. Not after être: ce n'est pas une chaise.",
    "Negatives are a sandwich with the verb in the middle: je ne mange pas. In the passé composé the sandwich goes round avoir or être: je n'ai pas mangé.",
    "Qui is followed by a verb, que is followed by a person: la fille qui chante, la fille que je connais.",
    "Il y a means 'there is' but with a length of time it means 'ago': il y a deux ans, two years ago.",
    "Sports with a ball or a game use jouer à (je joue au foot). Instruments use jouer de (je joue du piano).",
    "A circumflex often marks a lost s that English kept: forêt is forest, hôpital is hospital, île is isle, côte is coast.",
    "Most -ment words are -ly words, made from the feminine adjective: lente gives lentement, slowly. Heureuse gives heureusement, luckily.",
    "Si plus the imperfect goes with the conditional: si j'avais une chaise, je serais content. The si half never takes the conditional.",
    "En plus -ant means 'while doing': en mangeant, while eating. Take the nous form, drop -ons, add -ant, the same stem as the imperfect.",
    "À + le makes au and de + le makes du, but à la and de la stay apart: au cinéma, à la plage, du pain, de la confiture.",
)


def subject_targets(conn, now, rng, subject, n, classroom=None, skip=()):
    """2026-12-19: n Learn targets all on one subject, for "make cards for
    Maths". Newest unused lessons first (her lesson log, then Classroom),
    then course points she hasn't had, then a fixed list for subjects with
    no course points yet (English, French). skip: topics already tried in
    this build, so a card that failed the checks isn't tried twice."""
    subject = _norm_subject(subject) or subject
    used = set(_state(conn, "scroll_learn_topics", []))
    since = (now.date() - timedelta(days=60)).isoformat()
    topics = []
    try:
        for day, subj, said in conn.execute(
                "SELECT day, subject, said FROM review_log WHERE day >= ? ORDER BY day DESC, id DESC", (since,)):
            if _norm_subject(subj) == subject and not _boring(said):
                topics.append((_clean(said, 160), "in a lesson on %s" % day))
    except Exception:
        pass
    for day, title in (classroom or {}).get(subject, []):
        topics.append((title, "Classroom lesson, %s" % day))
    specs = []
    try:
        specs = [(code, text) for code, text in conn.execute(
            "SELECT code, text FROM spec_points WHERE subject = ? AND (rest_until = '' OR rest_until <= ?) "
            "ORDER BY used, RANDOM() LIMIT 60", (subject, now.strftime("%Y-%m-%dT%H:%M:%S")))]
    except Exception:
        pass
    seeds = list(SUBJECT_SEEDS.get(subject, ()))
    rng.shuffle(seeds)
    out, seen = [], {(subject + "|" + t).lower() for t in skip}

    def add(topic, why, spec=""):
        key = (subject + "|" + topic).lower()
        if not topic or key in used or key in seen:
            return
        seen.add(key)
        out.append({"subject": subject, "topic": _clean(topic, 160), "spec": spec, "why_now": why})

    spec_left = list(specs)
    for topic, why in topics:
        spec = ""
        if spec_left:
            code, text = spec_left.pop(0)
            spec = _clean("%s %s" % (code, text), 220)
        add(topic, why, spec)
    for code, text in spec_left:
        add(_clean(text, 160), "", _clean("%s %s" % (code, text), 220))
    for seed in seeds:
        add(seed, "")
    if len(out) < n:                     # everything's been used: go round again
        used = set()
        for seed in seeds:
            add(seed, "")
        for code, text in specs:
            add(_clean(text, 160), "", _clean("%s %s" % (code, text), 220))
    k = 0
    while len(out) < n and k < 200:      # no topics left at all: the AI picks one she hasn't had
        k += 1
        add("your pick no. %d: a GCSE %s idea that isn't on the had-already list" % (k, subject), "")
    return out[:n]


# 2026-12-22: the AI got the plot and a poetry term wrong on English cards
# ("the boss orders Candy's dog shot"). So it's told what really happens, and
# every new card gets a second look before it's sent.
BOOK_FACTS = (
    (("mice and men", "omam", "steinbeck", "lennie", "candy's dog", "curley", "crooks"),
     "TRUE FACTS, Of Mice and Men (nothing on a card may go against these): It starts and ends at the pool by the Salinas "
     "River. George and Lennie ran from Weed after Lennie wouldn't let go of a woman's red dress. Lennie strokes soft things "
     "too hard: he has killed mice, then his puppy, then he breaks Curley's wife's neck in the barn without meaning to. He "
     "never harms a horse. He crushes Curley's hand after Curley attacks him. Carlson is the one who pushes to shoot Candy's "
     "old dog, Slim agrees, and Carlson shoots it with his Luger. The boss has nothing to do with it. Candy says later he "
     "should have shot the dog himself. Candy lost a hand in a ranch accident. No wife or children of Candy's are mentioned. "
     "Curley is the boss's son. Curley's wife is never named and dreamed of being in films. Crooks is the Black stable hand, "
     "has a crooked back from a horse's kick, and has to live apart in the harness room. George shoots Lennie at the pool "
     "with Carlson's Luger so Curley's men don't get to him first. Curley wears a work glove full of vaseline on one hand. "
     "Candy's missing hand is there from when we first meet him. The first pool scene is a hot evening going into night, the "
     "last is late afternoon and has no hope in it. The barn scene is a Sunday afternoon."),
    (("poem", "poet", "caesura", "enjambment", "line break", "stanza", "verse"),
     "TRUE FACTS, poetry terms: enjambment is a sentence running over the end of a line. A caesura is a pause INSIDE a line, "
     "usually made by punctuation. A line ending is never a caesura."),
    (("poison tree",),
     "TRUE FACTS, A Poison Tree: he tells his friend he's angry and it ends. He hides it from his foe and it grows into a tree "
     "with an apple. The foe steals in at night, and in the morning is found outstretched beneath the tree, usually read as "
     "dead. So they can't meet years later."),
)


def book_facts(text):
    low = str(text or "").lower()
    got = [fact for keys, fact in BOOK_FACTS if any(re.search(r"\b" + re.escape(k), low) for k in keys)]
    return "\n".join(got) + "\n" if got else ""


FACT_FIELDS = (("title", 90), ("hook", 260), ("why", 360), ("core", 520), ("joins", 480), ("example", 360), ("try", 240),
               ("practice", 280), ("scene", 420), ("ask", 240), ("point", 360))
# 2026-12-22: 35 of 72 cards were wrong, and two said to shut vinegar and baking
# soda in a bottle, which can burst. Things to try at home go if they match this.
UNSAFE = re.compile(
    r"(?i)(?=.*\b(vinegar|baking soda|bicarb\w*|dry ice|yeast|fizz\w*|mentos)\b)(?=.*\b(seal\w*|closed?|lid|cap|cork\w*|cover\w*|"
    r"airtight|shut|balloon|bottle)\b)|\b(bleach|ammonia|drain cleaner|peroxide|petrol|lighter|(strike|light) a match|set (it )?(on fire|alight)|"
    r"naked flame|mains|plug socket|power outlet|open (up )?(a|the|your) battery|while (you're )?driving|about to drive|boiling)\b")
SLIPS = (
    "Mistakes this writer keeps making, look for each one: a reactant called a catalyst (baking soda in a cake is used up); "
    "things backwards (which way water moves in osmosis, charging and discharging, above or below 0 degrees, g gets smaller "
    "higher up); sums not worked out (work out every number again yourself, weight is mass x 9.8 on Earth and x 1.6 on the "
    "Moon); stopping distances (73 m at 60 mph on a dry road); Newton's third law pairs put on one object; momentum called a "
    "force; neutrons said to balance charge; old models told with modern ideas in them; examples that show a different idea.\n")
FACT_MAY_GO = ("example", "try", "practice")        # the card still works without these


def _fact_parts(card):
    parts = {k: card[k] for k, _lim in FACT_FIELDS if isinstance(card.get(k), str) and card[k]}
    for i, r in enumerate(card.get("reveal") or [], 1):
        parts["reveal%d" % i] = r.get("p", "")
    return parts


def fact_prompt(cards):
    """A second look at finished cards, only for facts."""
    blocks = []
    for i, c in enumerate(cards, 1):
        b = ["CARD %d (%s)" % (i, c.get("subject") or "everyday life")]
        if c.get("about") or c.get("topic"):
            b.append("about: %s" % (c.get("about") or c.get("topic")))
        if c.get("form") == "scenario":
            b.append("(the scene is invented on purpose, that's fine. What the reveals say happens in the book must be true.)")
        if c.get("form") == "hook":
            b.append("(a French word and a way to remember it. The link has to be a real shared root, or a picture that truly works. "
                     "If it only sounds a bit like an English word that has nothing to do with it, fix it with a real link or drop it. "
                     "Check the meaning, spelling, silent letters and grammar: homework is mes devoirs.)")
            if c.get("origins"):              # 2026-12-24: the English relative's been looked up
                b.append("(what the dictionary says about where both words come from. The link can't say more than this: " + c["origins"] + ")")
        if c.get("verse"):
            b.append("the real lines of the poem: " + " / ".join(c["verse"]))
        if c.get("lines"):
            b.append(("the French story (made up, that's fine. But the French must be right: the right word for the thing, "
                      "accents, agreements, and English that matches. Anything told as a fact must be true. Drop it if a line doesn't "
                      "follow from the one before):\n" if c.get("kind") == "story" else
                     "the chat (a joke or a mix-up is fine only if someone puts it right, else drop it. Also drop it if a message doesn't "
                     "answer the one before it, if a line comes from nowhere, if they "
                     "say he or she about someone who's in the chat instead of talking to them, or if you couldn't explain the fact from the chat alone. If they "
                     "mention Harry Potter, it must be true in the books):\n") + "\n".join(
                "  line%d %s: %s%s" % (n, ln.get("who", ""), ln.get("text") or ln.get("fr", ""), " = " + ln["en"] if ln.get("en") else "")
                for n, ln in enumerate(c["lines"], 1)))
            b.append("(to fix a line give \"line3\", and \"line3_en\" for its English)")
        for p in c.get("phrases") or []:
            b.append("phrase taught: %s = %s (%s)" % (p.get("fr", ""), p.get("en", ""), p.get("why", "")))
        for i_r, r in enumerate(c.get("reveal") or [], 1):
            b.append("(reveal%d answers: %s)" % (i_r, r.get("h", "")))
        b += ["%s: %s" % kv for kv in _fact_parts(c).items()]
        blocks.append("\n".join(b))
    text = "\n\n".join(blocks)
    return ("You are a strict GCSE examiner. A student is about to revise from these cards, so check every fact.\n" + STYLE + "\n"
            + book_facts(text) + SLIPS +
            "About half of these cards have a real mistake in them, so don't wave them through. But only real mistakes count: "
            "leave wording, tone and missing extras alone. The 'about' line is the exam board's, only there to help you. Never "
            "judge it or fix it. For each card go through: Did every event really happen, done by the person named? Is every quote real, word for "
            "word? Is every term used the right way, in the example too? Are the numbers, names and causes right? Is an example told "
            "like a true story when it's made up (a speech that 'won the vote')? Then it must start with 'Say' or 'Imagine', "
            "or be a real one you're certain of. Does the example really show this idea? Does the title promise something false? Is "
            "everything it tells the student to do safe alone at home, and does it really show the idea? If not, make it \"\".\n"
            "Then give a verdict: \"right\" if it's all true, \"fix\" if a few words put it right, \"drop\" if the main "
            "idea is wrong or you can't be sure of it. For \"fix\" give the corrected parts only, whole, with the same names. "
            "An example, try or practice can be \"\" to take it off. Don't change things that are only style.\n\n"
            + text + "\n\n"
            'Reply with JSON only: {"facts":[{"n":1,"wrong":"what is wrong, or empty","verdict":"right|fix|drop",'
            '"fix":{"example":"..."}}]}')


def take_facts(cards, got, is_clean=None):
    """The cards that passed, with their fixes in. A card nobody vouched for
    doesn't go out."""
    is_clean = is_clean or (lambda *t: True)
    said = {}
    for e in (got or {}).get("facts") or []:
        if isinstance(e, dict):
            try:
                said.setdefault(int(e.get("n")), e)
            except (TypeError, ValueError):
                continue
    out = []
    limits = dict(FACT_FIELDS)
    for i, c in enumerate(cards, 1):
        e = said.get(i) or {}
        verdict = str(e.get("verdict") or "").strip().lower()
        if verdict == "right":
            out.append(c)
            continue
        fix = e.get("fix")
        if verdict != "fix" or not isinstance(fix, dict) or not fix:
            continue
        if c.get("form") == "hook":          # 2026-12-24: the meaning's from the word list. It once "fixed" castle to castellan
            fix = {k: v for k, v in fix.items() if not any(k == "reveal%d" % n and r.get("h") == "It means" for n, r in enumerate(c.get("reveal") or [], 1))}
        if set(fix) <= {"about"}:            # it marked the exam board's wording, not the card
            out.append(c)
            continue
        parts, new, ok = _fact_parts(c), dict(c), True
        new["reveal"] = [dict(r) for r in c.get("reveal") or []]
        if c.get("lines"):
            new["lines"] = [dict(ln) for ln in c["lines"]]
        done = 0
        for k, v in fix.items():
            m = re.match(r"line(\d+)(_en)?$", str(k))
            if m and isinstance(v, str) and 1 <= int(m.group(1)) <= len(new.get("lines") or []):
                ln, v = new["lines"][int(m.group(1)) - 1], _clean(v, 260)
                if not v or BANNED.search(v) or not is_clean(v):
                    ok = False
                    break
                ln["en" if m.group(2) else "text" if "text" in ln else "fr"] = v
                done += 1
                continue
            if k not in parts or not isinstance(v, str):
                continue
            v = _clean(v, limits.get(k, 420))
            if k in ("try", "practice") and UNSAFE.search(v):
                v = ""
            if (not v and k not in FACT_MAY_GO) or (v and (BANNED.search(v) or not is_clean(v))):
                ok = False
                break
            if k.startswith("reveal"):
                new["reveal"][int(k[6:]) - 1]["p"] = v
            else:
                new[k] = v
            done += 1
        if not ok or not done:
            continue
        if not c.get("reveal"):
            new.pop("reveal")
        if "headline" in c:
            new["headline"] = new["title"]
        if new.get("phrases"):               # a phrase whose line was put right goes
            said_now = " ".join(ln.get("fr", "") for ln in new["lines"]).lower()
            new["phrases"] = [p for p in new["phrases"]
                              if p["fr"].lower().strip(" .!?") in said_now or new["lines"] == c["lines"]]
        out.append(new)
    return out


def learn_prompt(targets, avoid=(), gripes=()):
    lines = []
    for i, t in enumerate(targets, 1):
        if t["subject"]:
            bit = "%d. SCHOOL, %s: %s" % (i, t["subject"], t["topic"])
            if t["spec"]:
                bit += " | course point: " + t["spec"]
            if t["why_now"]:
                bit += " | (%s)" % t["why_now"]
        elif t.get("curious"):
            bit = "%d. CURIOUS: %s" % (i, t["topic"])
        else:
            bit = "%d. LIFE: %s" % (i, t["topic"])
        lines.append(bit)
    return (CURATOR + "\n\n" + STYLE + "\n\n"
            "Write one card for each item below, for a Year 10 student (UK GCSE).\n"
            "SCHOOL items: connect what they're learning to why it matters in the real world (the graphene and "
            "Scotch tape kind of moment). Stay true to the course point, and teach the idea properly, so it helps "
            "in the exam too. LIFE items: a mental model, psychology idea or tactic, explained through a situation "
            "a teenager actually meets (school, friends, family, money, gaming, sport). "
            "CURIOUS items: a random everyday why. Give the real answer, and say so if nobody's certain.\n"
            "Only well-established facts. If you're not sure of a number, name or date, leave it out.\n"
            "Never quote a book, film or speech unless you're certain of the exact words. Don't tell a made-up example like it "
            "really happened, start it with 'Say' or 'Imagine'.\n" + book_facts(" ".join(lines)) +
            "Always explain the actual reason something is true. Don't skip the step that makes it click "
            "(e.g. not just 'triangles are rigid' but 'the side lengths fix the angles, so the shape can't change').\n"
            + ("Do NOT repeat any of these ideas she's already had, even reworded: " + "; ".join(list(avoid)[:80]) + "\n"
               if avoid else "")
            + ("Things the reader complained about on earlier cards. Don't do these again: " + "; ".join(list(gripes)[:8]) + "\n"
               if gripes else "") + "\n"
            + "\n".join(lines) + "\n\n"
            "For each card give:\n"
            '- "title": curiosity-inducing, under 9 words\n'
            '- "hook": 1-2 sentences that create instant interest\n'
            '- "why": why you should care, in everyday life\n'
            '- "core": the idea itself, short and clear (2-4 sentences)\n'
            '- "joins": THE MOST IMPORTANT PART. The chain of reasoning that links the idea to the hook and the '
            'real-life example, step by step with "so" and "because" (2-3 sentences). The click moment. E.g. '
            '"Three fixed side lengths only fit together one way, so the angles are locked. Angles can\'t change, '
            'so the shape can\'t change, so a triangle is rigid."\n'
            '- "example": one memorable real-life example\n'
            '- "try": one small thing to try within 24 hours, or "" if nothing fits. It has to be safe for a 15 year old alone '
            'at home (nothing sealed that fizzes, no flames, no cleaning products, no mains, no driving) and really show the idea\n'
            '- "practice": a short real situation to practise it in (one or two sentences), or ""\n'
            '- "rabbit": 2 to 5 plain words to search next for the rabbit hole\n'
            '- "keyword": the one key term this card teaches\n'
            '- "also": usually []. Only when the very same idea is taught in another subject, add '
            '{"subject":"Physics","why":"the shared idea, in one sentence"}, 2 at most. A loose likeness is not a link '
            '(a French tense is not Maths). Never for French or English items. Subjects: '
            'Biology, Chemistry, Physics, Design Technology, Business, Maths, Geography\n'
            '- "memorable", "actionable", "upgrade": scores 1-10, be strict\n'
            '- "check": the 30-day check, {"remember":"yes|probably|no","tell":"...","use":"...","decide":"..."}\n'
            'Reply with JSON only: {"learn":[{"n":1,"title":"...","hook":"...","why":"...","core":"...",'
            '"joins":"...","example":"...","try":"...","practice":"...","rabbit":"...","keyword":"...","also":[],"memorable":8,'
            '"actionable":7,"upgrade":8,"check":{"remember":"yes","tell":"probably","use":"yes","decide":"probably"}}]}')


def _score(v):
    try:
        return max(0, min(10, int(v)))
    except (TypeError, ValueError):
        return 0


def passes_check(entry):
    """The validation prompt from the Copilot chat, applied in code: all
    four at least "probably", and no weak scores."""
    check = entry.get("check") if isinstance(entry.get("check"), dict) else {}
    for key in ("remember", "tell", "use", "decide"):
        if str(check.get(key) or "").strip().lower() not in ("yes", "probably"):
            return False
    best = max(_score(entry.get("actionable")), _score(entry.get("upgrade")))
    return _score(entry.get("memorable")) >= MIN_SCORE and best >= MIN_SCORE


BANNED = re.compile(r"(?i)\bdid you know\b|https?://|www\.|\.com\b|you can achieve anything|believe in yourself")


def rabbit_link(words):
    words = _clean(words, 60)
    if not words:
        return ""
    return "https://en.wikipedia.org/w/index.php?search=" + urllib.parse.quote(words)


def title_key(text):
    return re.sub(r"[^a-z0-9]+", " ", str(text or "").lower()).strip()


def known_titles(conn, pwa_folder=None, limit=150):
    """2026-12-18: titles of Learn cards she's already got (laptop-made and
    packs), so new ones don't repeat an idea."""
    out = []
    try:
        out += [r[0] for r in conn.execute("SELECT headline FROM scroll_cards WHERE kind = 'learn' "
                                           "ORDER BY made_at DESC LIMIT ?", (limit,))]
    except Exception:
        pass
    try:
        folder = os.path.join(pwa_folder or "", "scroll", "packs")
        for name in sorted(os.listdir(folder)):
            if name.startswith("pack-") and name.endswith(".json"):
                with open(os.path.join(folder, name), encoding="utf-8") as f:
                    out += [c.get("title", "") for c in json.load(f).get("cards", []) if c.get("kind") == "learn"]
    except Exception:
        pass
    return [t for t in out if t]


NO_LINKS_FROM = ("French", "English")


def read_also(entry, subject):
    """2026-12-22: "linking french grammar with math? seriously?!" A link to
    another subject only counts with a reason, and never from a language."""
    out = {}
    if subject in NO_LINKS_FROM:
        return out
    for a in (entry.get("also") or [])[:5] if isinstance(entry.get("also"), list) else []:
        if not isinstance(a, dict):
            continue
        name, why = _norm_subject(a.get("subject")), _clean(a.get("why"), 200)
        if name and name != subject and name not in NO_LINKS_FROM and len(why) >= 20 and len(out) < 2:
            out[name] = why
    return out


def take_learn(targets, got, is_clean=None):
    """The AI's answer -> Learn cards. Anything that fails a check is
    dropped, never patched up."""
    is_clean = is_clean or (lambda *t: True)
    out = []
    for entry in (got or {}).get("learn") or []:
        if not isinstance(entry, dict):
            continue
        try:
            t = targets[int(entry.get("n")) - 1]
        except (TypeError, ValueError, IndexError):
            continue
        card = {k: _clean(entry.get(k), lim) for k, lim in (
            ("title", 90), ("hook", 260), ("why", 360), ("core", 520), ("joins", 480), ("example", 360), ("try", 240),
            ("practice", 280), ("rabbit", 60), ("keyword", 50))}
        if not all(card[k] for k in ("title", "hook", "why", "core", "joins")):   # 2026-12-18: joins is a must
            continue
        texts = [card[k] for k in card]
        if any(BANNED.search(x) for x in texts) or not is_clean(*texts):
            continue
        for k in ("try", "practice"):
            if UNSAFE.search(card[k]):
                card[k] = ""
        if not passes_check(entry) and not (t.get("curious") and _score(entry.get("memorable")) >= MIN_SCORE):
            continue
        also = read_also(entry, t["subject"])
        card.update({
            "kind": "learn", "cat": "learn", "subject": t["subject"], "life": not t["subject"],
            "topic": t["topic"], "spec_text": t["spec"], "headline": card["title"],
            "link": rabbit_link(card["rabbit"] or card["keyword"] or card["title"]),
            "src_kind": "wiki", "source": ("Classroom: " + t["topic"]) if t["why_now"].startswith("Classroom") else "",
            "also": list(also), "also_why": also,
            "scores": {"memorable": _score(entry.get("memorable")), "actionable": _score(entry.get("actionable")),
                       "upgrade": _score(entry.get("upgrade"))},
        })
        if t.get("curious"):
            card.update({"curious": True, "life": False})
        out.append(card)
    return out


def note_learn_used(conn, cards):
    used = _state(conn, "scroll_learn_topics", [])
    seeds = _state(conn, "scroll_learn_seeds", [])
    curious = _state(conn, "scroll_curious_used", [])
    for c in cards:
        if c.get("curious"):
            curious.append(c.get("topic", ""))
        elif c.get("subject"):
            used.append((c["subject"] + "|" + c.get("topic", "")).lower())
        elif c.get("topic"):
            seeds.append(c["topic"])
    _set_state(conn, "scroll_learn_topics", used[-300:])
    _set_state(conn, "scroll_curious_used", [] if len(set(curious)) >= len(CURIOUS_SEEDS) else curious)
    _set_state(conn, "scroll_learn_seeds", seeds[-len(LIFE_SEEDS) + 1:] if len(seeds) >= len(LIFE_SEEDS) else seeds)


# ------------------------------------------------------------------ French stories
def read_vocab(pwa_folder):
    """The French tab's word list (tutor-pwa/french-vocab.js) as a list of
    units, or []."""
    path = os.path.join(pwa_folder, "french-vocab.js")
    try:
        with open(path, encoding="utf-8") as handle:
            text = handle.read()
    except OSError:
        return []
    start, end = text.find("["), text.rfind("]")
    if start < 0 or end < start:
        return []
    try:
        units = json.loads(text[start:end + 1])
    except ValueError:
        return []
    return [u for u in units if isinstance(u, dict) and u.get("words")]


def story_unit(conn, units, now, rng):
    """The unit the story practises: the one her latest French lesson was
    about, else one she hasn't had a story for lately."""
    if not units:
        return None
    since = (now.date() - timedelta(days=21)).isoformat()
    said = ""
    try:
        for (text,) in conn.execute("SELECT said FROM review_log WHERE subject LIKE 'French%' AND day >= ? "
                                    "ORDER BY day DESC, id DESC LIMIT 4", (since,)):
            if not _boring(text):
                said += " " + text
    except Exception:
        pass
    words = set(re.findall(r"[a-z]{4,}", said.lower()))
    stems = {w[:5] for w in words} - {"vocab", "lesso", "about", "learn", "stuff", "words"}
    recent = _state(conn, "scroll_story_units", [])
    best, best_hits = None, 0
    for u in units:
        blob = (u.get("title", "") + " " + " ".join(w.get("en", "") for w in u["words"])).lower()
        hits = sum(1 for s in stems if s and s in blob)
        if hits > best_hits and u.get("n") not in recent[-1:]:
            best, best_hits = u, hits
    if best is None:
        pool = [u for u in units if u.get("n") not in recent] or units
        best = pool[rng.randrange(len(pool))]
    return best


def saved_words(conn, limit=3):
    try:
        return [{"fr": fr, "en": en} for fr, en in conn.execute(
            "SELECT fr, en FROM scroll_vocab WHERE removed = 0 ORDER BY RANDOM() LIMIT ?", (limit,))]
    except Exception:
        return []


# ------------------------------------------------------------------ 2026-12-23: chats and stories, written in steps
# The AI used to do the idea, the jokes, the French, the word list and the JSON
# in one go, on the "be careful" setting, off a page of rules. Now it picks from
# a few ideas, writes it as a plain script with good ones to copy from, goes back
# over it message by message, and does the word list last.
EXAMPLE_PACKS = ("p20261222180000", "p20261223050000")       # chats and stories that read well
STORY_TWISTS = (
    "the person complaining turns out to have caused it", "the thing they're looking for was there the whole time",
    "someone says yes before hearing what it is", "a small lie that gets found out by one simple question",
    "someone suddenly changes their mind when they hear what's in it for them", "two of them mean different things by the same word",
    "a good plan that works too well", "someone's hiding a nice surprise, badly",
)


def script_line(ln):
    fr = ln.get("fr") if isinstance(ln.get("fr"), str) else ln.get("text", "")
    return "%s: %s%s" % (ln.get("who", ""), fr, " | " + ln["en"] if ln.get("en") else "")


def as_script(card):
    """A chat or story card in the plain form the AI writes in."""
    out = ["TITLE: " + card.get("title", "") + (" | " + card["title_en"] if card.get("title_en") else "")]
    out += [script_line(ln) for ln in card.get("lines") or []]
    if card.get("kind") == "story":
        out += ["PHRASE: %s | %s | %s" % (p.get("fr", ""), p.get("en", ""), p.get("why", "")) for p in card.get("phrases") or []]
        out += ["QUESTION: " + card.get("question", ""), "ANSWER: " + card.get("answer", "")]
    else:
        out += ["POINT: " + card.get("point", ""), "KEYWORD: " + card.get("keyword", "")]
        if card.get("recap"):
            out.append("RECAP: " + card["recap"])
    return "\n".join(out)


def good_ones(pwa_folder, kind, french, rng, n=2, potter=False):
    """A few good chats or stories to copy the feel of, as scripts."""
    folder, found = os.path.join(pwa_folder or "", "scroll", "packs"), []
    try:
        with open(os.path.join(folder, "index.json"), encoding="utf-8") as handle:
            index = json.load(handle)
        for p in index.get("packs") or []:
            if p.get("id") in EXAMPLE_PACKS:
                with open(os.path.join(folder, p["file"]), encoding="utf-8") as handle:
                    found += [c for c in json.load(handle).get("cards") or [] if c.get("kind") == kind
                              and (c.get("subject") == "French") == french and c.get("id") not in (index.get("pulled") or [])
                              and len({ln.get("who") for ln in c.get("lines") or []}) <= 3]
    except (OSError, ValueError, KeyError, AttributeError):
        pass
    rng.shuffle(found)
    if potter:                           # one that does Harry Potter well goes first
        found.sort(key=lambda c: not re.search(r"(?i)harry|hermione|polyjuice", " ".join(ln.get("text", "") for ln in c["lines"])))
    return [as_script(c) for c in found[:n]]


HEADS = ("TITLE", "POINT", "KEYWORD", "RECAP", "PHRASE", "QUESTION", "ANSWER")


def parse_script(text, kind):
    """The plain script back into {"convo": ...} or {"story": ...}, or {}."""
    text = str(text or "")
    try:                                 # an AI that sent JSON anyway is fine too
        got = json.loads(text[text.index("{"):text.rindex("}") + 1])
        if isinstance(got, dict) and isinstance(got.get(kind), dict):
            return got
    except ValueError:
        pass
    text = re.split(r"(?m)^\W*FINAL\b.*$", text)[-1].replace("*", "")
    names, head, lines, phrases = {n.lower(): n for n, _w in CAST}, {}, [], []
    for row in text.splitlines():
        m = re.match(r"^\W*(?:\d+[.)]\s*)?([A-Za-z]+)\s*:\s*(.+)$", row.strip())
        if not m:
            continue
        who, said = m.group(1), m.group(2).strip()
        bits = [b.strip() for b in said.split(" | ")]
        if who.upper() == "PHRASE":
            if len(bits) >= 2:
                phrases.append({"fr": bits[0], "en": bits[1], "why": bits[2] if len(bits) > 2 else ""})
        elif who.upper() in HEADS:
            head[who.upper()] = said
        elif who.lower() in names and "TITLE" in head and "POINT" not in head and "QUESTION" not in head:
            ln = {"who": names[who.lower()], "text": bits[0], "en": bits[1] if len(bits) > 1 else ""}
            lines.append(ln if kind == "convo" else {"who": ln["who"], "fr": ln["text"], "en": ln["en"]})
    if not lines:
        return {}
    title = [b.strip() for b in head.get("TITLE", "").split(" | ")]
    return {kind: {"title": title[0], "title_en": title[1] if len(title) > 1 else "", "lines": lines, "phrases": phrases,
                   "point": head.get("POINT", ""), "keyword": head.get("KEYWORD", ""), "recap": head.get("RECAP", ""),
                   "question": head.get("QUESTION", ""), "answer": head.get("ANSWER", ""), "glossary": {}}}


def script_problems(card, french=False):
    """What plain code can see is off, in words, for the second go."""
    out, lines = [], card.get("lines") or []
    said = [ln.get("text") or ln.get("fr") or "" for ln in lines]
    for n, (ln, t) in enumerate(zip(lines, said), 1):
        if re.search(r"\b[A-ZÀ-Þ]{4,}\b", t):
            out.append("Message %d shouts in capitals." % n)
        if len(t.split()) > (16 if card.get("kind") == "story" else 26):
            out.append("Message %d is too long for a text." % n)
        if n > 1 and lines[n - 2].get("who") == ln.get("who"):
            out.append("Messages %d and %d are the same person twice running." % (n - 1, n))
        if n > 1 and re.search(r"(?i)\b(is|did|has|does|was) (she|he)\b|\b(she|he)('s| is| has) (ok|fine|hurt|fallen|right|wrong)\b", t):
            out.append("Message %d says he or she. If that's someone in this chat, talk to them: you." % n)
        if n > 1 and n == len(lines):
            for word in ("chair", "chaise", "Gérard", "pigeon"):
                if word in t and not any(word in x for x in said[:-1]):
                    out.append("The last message brings up %s from nowhere." % word)
        if t.endswith("?") and n == len(lines):
            out.append("It ends on a question nobody answers.")
    if len({ln.get("who") for ln in lines}) > 3:
        out.append("Four people is too many. Use 2 or 3.")
    for n, ln in enumerate(lines, 1):
        if re.search(r"(?i)\((he|she) (needs|means)", ln.get("en") or "") and ln.get("who") in ("Lucas", "Mamie"):
            out.append("!Message %d has %s getting French wrong. They're French. Give that mistake to Noor or Zayd." % (n, ln["who"]))
    if french and card.get("kind") != "story":
        for n, ln in enumerate(lines, 1):
            if not ln.get("en") and len(re.findall(r"(?i)\b(je|tu|est|suis|une|les|dans|c'est|j'ai|pas|mais)\b", ln.get("text", ""))) > 3:
                out.append("Message %d looks French but has no English after it." % n)
    return out


def polish_prompt(card, problems):
    story = card.get("kind") == "story"
    rows = card.get("lines") or []
    return ("You edit " + ("short French dialogues for GCSE students" if story else "group chats that teach GCSE students one thing")
            + ". A friend wrote this draft. Read it like someone who's never seen it.\n\nTHE DRAFT\n" + as_script(card) + "\n\n"
            + ("ALREADY SPOTTED\n" + "\n".join("- " + p.lstrip("!") for p in problems) + "\n\n" if problems else "") +
            "Put right what's been spotted, and anything like this you see in the %d messages:\n"
            "- a question that never gets a straight answer\n"
            "- a line you could take out without anyone noticing, or one that comes from nowhere\n"
            "- people talking about someone who's in the chat instead of to them\n"
            "- a joke that doesn't make sense, or a reply that ignores what just happened\n"
            "- a line that sounds like a textbook\n" % len(rows)
            + ("- French that's wrong, unnatural or too hard, a wrong accent or agreement, English that doesn't match\n"
               "- a twist that isn't set up earlier, or that you'd have to explain\n" if story else
               "- anything untrue, or true but only the what and never the why\n"
               "- a mistake someone makes that nobody puts right\n"
               "- French that's wrong, or a wrong accent or agreement. Lucas and Mamie are French so they never get it wrong\n")
            + "Change as few words as you can. Every message that already works stays exactly as it is. If a message sounds like a textbook, "
            "say it shorter and looser, the way a friend would, don't explain more. Same people, same idea, no longer than it was. If the idea itself makes no sense, write only BIN.\n\n"
            "Write a line that says FINAL, then the finished thing in exactly the same form as the draft, TITLE: and all.")


def glossary_prompt(card, missing=()):
    rows = "\n".join(script_line(ln) for ln in card.get("lines") or [] if ln.get("en"))
    return ("A GCSE student taps a French word to see what it means here.\n\n" + rows + "\n\n"
            + "Give each of these words, lower case, exactly as written, with what it means in these lines in 1 to 4 words: "
            + ", ".join(missing) + '\nReply with JSON only: {"glossary":{"mot":"meaning"}}')


def fill_glossary(card, ask, parse):
    """Every French word gets a meaning. True if there are enough of them."""
    gloss = dict(card.get("glossary") or {})
    words = []
    for ln in card.get("lines") or []:
        if ln.get("en"):
            words += fr_tokens(ln["fr"] if isinstance(ln.get("fr"), str) else ln.get("text"))
    names = {n.lower() for n, _w in CAST}
    todo = lambda: [w for w in dict.fromkeys(words) if w not in names and not gloss_for(w, gloss)]
    for _go in (1, 2):
        if not todo():
            break
        got = parse(ask(glossary_prompt(card, todo()), "words")).get("glossary")
        for k, v in (got.items() if isinstance(got, dict) else ()):
            if isinstance(v, str) and _clean(v, 80):
                gloss[_clean(k, 40).lower().replace("’", "'")] = _clean(v, 80)
    card["glossary"] = gloss
    return not words or 1 - len(todo()) / float(len(set(words))) >= GLOSS_COVER


# Best writer first. Each has its own small free daily limit, so one that's
# used up or busy is left alone for a while and the next one has a go.
GOOD = ("gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash", "gemini-3.5-flash", "gemma-4-31b-it")
LITE = "gemini-flash-lite-latest"
WRITERS = {"creative": GOOD, "edit": GOOD, "judge": GOOD, "words": (LITE,) + GOOD[::-1]}   # Lite marks its own work too kindly
GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/models/%s:generateContent"
_RESTING = {}


def gemini_write(key, prompt, effort, post=None, now=None, said=None, sleep=None):
    """Text from the first writer that answers. They're often busy for a
    minute or two, so it waits and goes round again. Raises if none do."""
    if not key:
        raise RuntimeError("No Gemini key, so no chats or stories")
    now, said, last = now or time.time, said or (lambda text: None), "all resting"
    body = {"contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {"temperature": 1.0 if effort == "creative" else 0.3, "maxOutputTokens": 12000}}
    rounds = [(WRITERS.get(effort, GOOD), 0)] + [(WRITERS.get(effort, GOOD), w) for w in ((60,) if effort == "creative" else (60, 120))]
    if effort != "words" and all(_RESTING.get(m, 0) > now() + 600 for m in GOOD[:4]):
        raise RuntimeError("Gemini, used up for now")      # a draft nobody can judge is no use
    if effort == "creative":             # better a Lite draft for the good ones to judge than none
        rounds.append(((LITE,), 0))
    for models, wait in rounds:
        if wait:
            if all(_RESTING.get(m, 0) > now() + 600 for m in models):
                continue                 # used up for the day, not just busy
            (sleep or time.sleep)(wait)
        for model in models:
            if _RESTING.get(model, 0) > now():
                continue
            try:
                got = (post or _gemini_post)(GEMINI_URL % model, body, key)
                best = (got.get("candidates") or [{}])[0]
                text = "".join(p.get("text", "") for p in (best.get("content") or {}).get("parts") or [] if not p.get("thought"))
                if text.strip() and best.get("finishReason") in (None, "STOP"):
                    said(model)
                    return text
                last = "%s: %s" % (model, best.get("finishReason") or "nothing back")
            except Exception as exc:
                code, why = getattr(exc, "code", 0), ""
                try:
                    why = exc.read().decode("utf-8", "ignore") if code else ""
                except Exception:
                    pass
                last = "%s: %s" % (model, code or type(exc).__name__)
                _RESTING[model] = now() + ((7200 if "PerDay" in why else 90) if code == 429 else 86400 if code in (400, 404) else 45 if code else 300)
            said(last)
    raise RuntimeError("Gemini, " + last)


def _gemini_post(url, body, key):
    request = urllib.request.Request(url, data=json.dumps(body).encode("utf-8"), headers={
        "x-goog-api-key": key, "Content-Type": "application/json", "User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(request, timeout=120) as handle:
        return json.loads(handle.read().decode("utf-8"))


# 2026-12-24: a chat said extruded poles snap sideways because of their grain. They don't.
DT_SLIPS = ("Design Technology slips to look for: a made up reason why something broke or bent; grain direction used to explain a metal "
            "or plastic part (that's for wood); an extrusion called weak (it's hot material pushed through a shaped hole, chosen "
            "because it makes long lengths with the same cross-section cheaply); hardwood and softwood told apart by how hard they "
            "are; thermosets that melt again. Any of these is a mistake.")


def judge_prompt(card):
    story, french = card.get("kind") == "story", card.get("subject") == "French"
    return ("You're two people at once: a 15 year old who gets bored fast, and a strict GCSE examiner. Read this "
            + ("French dialogue" if story else "group chat") + " once, cold.\n\n" + as_script(card) + "\n\n"
            + (SLIPS + "\n" if card.get("subject") in ("Biology", "Chemistry", "Physics") else "") +
            (DT_SLIPS + "\n" if card.get("subject") == "Design Technology" else "") +
            "The 15 year old marks, out of 10:\n"
            "- sense: could you retell what happened, and does every message properly answer the one before? 10 means yes, all of them. "
            "One line that makes you go huh is 5 at most.\n"
            "- real: do they sound like actual friends texting, or like a worksheet with names on it?\n"
            "- fun: did anything make you smile, and does the ending land?\n"
            "The examiner lists only what would teach a student something wrong. Style, tone and other ways of putting it aren't mistakes, "
            "and an empty list is normal. What counts: a wrong or half right fact, the wrong word for something (in osmosis it's the "
            "cell membrane that's partially permeable, not the wall), "
            + ("French that's wrong or that no French person would say, English that doesn't match it, a French person (Lucas, Mamie) making "
               "the mistake, " if french else "")
            + "a reason that isn't really the reason, a mistake in the chat nobody puts right. A mistake that someone in it corrects is fine, "
            "and so is anything clearly made up for the story.\n"
            'Reply with JSON only: {"judge":{"sense":0,"real":0,"fun":0,"mistakes":["..."],"fix":"what to change, in 1 or 2 sentences, or empty"}}')


def judged(card, ask, parse):
    """[] if it's good to go, else what's wrong with it. None if nobody could look."""
    got = parse(ask(judge_prompt(card), "judge")).get("judge")
    if not isinstance(got, dict):
        return None
    bad = [_clean(m, 300) for m in got.get("mistakes") or [] if str(m).strip()]
    low = [k for k, least in (("sense", 8), ("real", 6), ("fun", 5)) if _score(got.get(k)) < least]
    if low:
        bad.append("Low marks for: %s. %s" % (", ".join(low), _clean(got.get("fix"), 400)))
    return bad


def write_in_steps(prompt, take, ask, parse, kind, french, start=None, keep=None):
    """Draft, second go, a cold read, and one more go if that finds something.
    Then the word list. ask(prompt, effort) gives text. A card, or None.
    2026-12-24: when the AI stops answering half way, keep(card, go) gets what
    there is, and start=(card, go) carries on from there another time."""
    keep = keep or (lambda card, go: None)
    card, first = start or (take(parse_script(ask(prompt, "creative"), kind)), 1)
    if not card:
        return None
    for go in range(first, 4):
        wrong = judged(card, ask, parse)
        if wrong is None:                # nobody could look at it, so it doesn't go out yet
            keep(card, go)
            return None
        spotted = script_problems(card, french)
        if not wrong and (go > 1 or not spotted) and not any(p.startswith("!") for p in spotted):
            break
        said = ask(polish_prompt(card, wrong + spotted), "edit") if go < 3 else ""
        if go < 3 and not str(said or "").strip():
            keep(card, go)
            return None
        if not str(said).strip() or re.search(r"(?m)^\W*BIN\W*$", str(said)):
            return None
        old = as_script(card).splitlines()
        new = re.split(r"(?m)^\W*FINAL\b.*$", str(said))[-1]
        for row in old:                  # it left out the title or the point: they're still the same
            head = row.split(":")[0]
            if head in ("TITLE", "POINT", "KEYWORD", "RECAP", "QUESTION", "ANSWER") and not re.search(r"(?m)^\W*%s\W*:" % head, new):
                new = row + "\n" + new if head == "TITLE" else new + "\n" + row
        card = take(parse_script(new, kind))
        if not card:
            return None
    else:
        if first < 4:                    # 4 means it passed before and only the word list was missing
            return None
    if french and not fill_glossary(card, ask, parse):
        keep(card, 4)
        return None
    return card


def story_prompt(unit, picks, extra, examples=(), twist=""):
    words = "; ".join("%s (%s)" % (w["fr"], w["en"]) for w in picks + extra)
    return ("Write a very short French comedy scene for a 15 year old learning GCSE French. Two or three people talking, and it has "
            "to actually make sense and be a bit funny.\n\nTHE PEOPLE\n"
            + "\n".join("- %s: %s" % row for row in CAST) + "\n"
            "Mamie and Lucas say tu to each other. Everyone's kind underneath.\n\n"
            "FIRST, THREE IDEAS. Write three different ideas, one line each: who wants what, what's in the way, and how it turns "
            "out. Everyday things at home, at school, in a shop. The topic to stay near is \"" + unit.get("title", "") + "\". The kind of ending: "
            + (twist or "a small surprise that was set up earlier") + ". Then write PICK and the number of the one a stranger would follow "
            "and smile at.\n\n"
            "THEN WRITE IT, 8 to 10 lines:\n"
            "- One place, one problem. By line 2 we know what it is.\n"
            "- Each line is a direct reply to the line before. A question gets answered in the very next line.\n"
            "- The last line or two is the turn, and something earlier made it possible.\n"
            "- Short lines, 3 to 10 words. Present tense mostly, a bit of passé composé or future is fine. Correct, natural French "
            "that Lucas would really say.\n"
            "- These words are there if they help. Use one to three, and only where that person would say it: " + words + "\n"
            "- No pigeon, no stolen chair, no fun facts, no narrator.\n\n"
            + ("GOOD ONES, to copy the feel of. Don't reuse their ideas.\n\n" + "\n\n".join(examples) + "\n\n" if examples else "") +
            "FORM, plain text, no JSON. After your ideas write a line that says FINAL, then:\n"
            "TITLE: French title | English title\nLucas: French line | English line\n(and so on, one per line)\n"
            "PHRASE: a phrase from the scene worth stealing | English | when to use it, in a few plain words\n(2 or 3 of those)\n"
            "QUESTION: one easy question in English about what happened\nANSWER: its answer")


TOKEN = re.compile(r"[a-zA-ZÀ-ſœŒ]+(?:['’][a-zA-ZÀ-ſœ]+)?")
ELIDE = re.compile(r"^(l|d|j|qu|n|s|c|m|t|jusqu|lorsqu|puisqu)['’]", re.I)


def fr_tokens(text):
    out = []
    for m in TOKEN.finditer(text or ""):
        w = m.group(0).lower().replace("’", "'")
        out.append(w)
    return out


def gloss_for(word, glossary):
    """Same rule the website uses: the word, or the word without its l' / d'."""
    w = word.lower().replace("’", "'")
    if w in glossary:
        return glossary[w]
    bare = ELIDE.sub("", w)
    if bare in glossary:
        return glossary[bare]
    head = ELIDE.match(w)
    if head and head.group(0) in glossary:
        return glossary[head.group(0)]
    return ""


def take_story(got, unit, picks, is_clean=None, need_words=True):
    is_clean = is_clean or (lambda *t: True)
    s = (got or {}).get("story")
    if not isinstance(s, dict):
        return None
    lines = []
    for ln in s.get("lines") or []:
        if not isinstance(ln, dict):
            continue
        fr, en = _clean(ln.get("fr"), 200), _clean(ln.get("en"), 220)
        if fr and en:
            lines.append({"who": _clean(ln.get("who"), 24), "fr": fr, "en": en})
    if not 5 <= len(lines) <= 16:
        return None
    glossary = {}
    for k, v in (s.get("glossary") or {}).items():
        k2, v2 = _clean(k, 40).lower().replace("’", "'"), _clean(v, 80)
        if k2 and v2:
            glossary[k2] = v2
    for w in picks:                      # the unit's own meanings win
        for form in re.split(r"\s*/\s*", w["fr"].lower()):
            if form and " " not in form:
                glossary[form] = w["en"]
    tokens = [t for ln in lines for t in fr_tokens(ln["fr"])]
    if not tokens:
        return None
    covered = sum(1 for t in tokens if gloss_for(t, glossary))
    if need_words and covered / float(len(tokens)) < GLOSS_COVER:
        return None
    texts = [ln["fr"] + " " + ln["en"] for ln in lines]
    if not is_clean(*texts):
        return None
    phrases = []
    for p in s.get("phrases") or []:
        if isinstance(p, dict) and p.get("fr") and p.get("en"):
            phrases.append({"fr": _clean(p["fr"], 120), "en": _clean(p["en"], 140), "why": _clean(p.get("why"), 160)})
    return {
        "kind": "story", "cat": "story", "subject": "French", "title": _clean(s.get("title"), 80) or "Une histoire",
        "title_en": _clean(s.get("title_en"), 80), "headline": _clean(s.get("title"), 80),
        "lines": lines, "glossary": glossary, "phrases": phrases[:3],
        "question": _clean(s.get("question"), 200), "answer": _clean(s.get("answer"), 200),
        "unit": unit.get("title", ""), "unit_n": unit.get("n"), "words": [w["fr"] for w in picks],
        "link": "", "comments": [],
    }


def make_story(ask, parse, unit, picks, extra, pwa_folder, rng, is_clean=None, start=None, keep=None):
    """One French story, start to finish, checked, or None."""
    prompt = story_prompt(unit, picks, extra, good_ones(pwa_folder, "story", True, rng), rng.choice(STORY_TWISTS))
    return write_in_steps(prompt, lambda got: take_story(got, unit, [], is_clean, need_words=False), ask, parse, "story", True,
                          start, keep)


def take_draft(conn, kind, subject=""):
    """A chat or story the AI didn't get to finish, off the shelf. Or None."""
    shelf = _state(conn, "scroll_drafts", [])
    for d in shelf:
        if d.get("kind") == kind and (not subject or d.get("subject") == subject):
            shelf.remove(d)
            _set_state(conn, "scroll_drafts", shelf)
            conn.commit()                       # never keep the database locked while the AI thinks
            return d
    return None


def shelve_draft(conn, draft):
    """Kept for next time. Six goes and it's let go."""
    draft["tries"] = int(draft.get("tries") or 0) + 1
    if draft["tries"] <= 6:
        _set_state(conn, "scroll_drafts", (_state(conn, "scroll_drafts", []) + [draft])[-8:])
        conn.commit()


def note_story_used(conn, unit):
    recent = _state(conn, "scroll_story_units", [])
    _set_state(conn, "scroll_story_units", (recent + [unit.get("n")])[-6:])
