"""Wanderwhy robot (2026-12-18). Runs in GitHub's cloud on a timer, so new
Learn cards and a French story keep coming when the laptop is off.

    python scroll/robot/robot.py <repo root>

Reads scroll/robot/inputs.json (the laptop writes it: Classroom topics,
course points, card titles she already has) and uses the same card rules as
the laptop (scroll_learn.py, copied here by the laptop). Writes packs to
scroll/robot/out/, which the phone picks up. Needs GROQ_API_KEY.
It does nothing while the laptop is busy making cards itself."""
import datetime as dt
import json
import os
import random
import re
import sys
import time
import urllib.request

ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else ".")
HERE = os.path.join(ROOT, "scroll", "robot")
OUT = os.path.join(HERE, "out")
sys.path.insert(0, HERE)
import scroll_learn as sl  # noqa: E402

GROQ_URL = "https://api.groq.com/openai/v1/chat/completions"
MODELS = ("openai/gpt-oss-120b", "llama-3.3-70b-versatile", "openai/gpt-oss-20b", "llama-3.1-8b-instant")
LAPTOP_BUSY_HOURS = 10       # laptop made cards this recently: leave it to the laptop
KEEP_PACKS = 40
MAKE_STORIES = False         # 2026-12-23: stories need the laptop's better writer
SCHOOL, LIFE = 6, 2
BAD = re.compile(r"(?i)\b(fuck|shit|bitch|porn|sex|nude|kill yourself|suicide)\b")


def clean(*texts):
    return not any(BAD.search(str(t or "")) for t in texts)


def load(path, default):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


def save(path, data):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)


def parse_json(text):
    text = re.sub(r"<think>.*?</think>", "", text or "", flags=re.S | re.I)
    text = re.sub(r"```(?:json)?", "", text)
    a, b = text.find("{"), text.rfind("}")
    if a < 0 or b <= a:
        return {}
    for t in (text[a:b + 1], re.sub(r",\s*([}\]])", r"\1", text[a:b + 1])):
        try:
            got = json.loads(t)
            return got if isinstance(got, dict) else {}
        except ValueError:
            pass
    return {}


def ask(prompt, key, post=None, effort=""):
    """One answer from Groq, trying the next model if one's busy or gone."""
    post = post or _post
    for model in MODELS:
        for attempt in range(2):
            try:
                body = {"model": model, "temperature": 0.2 if effort else 0.7, "max_tokens": 6000,
                        "messages": [{"role": "user", "content": prompt}]}
                if effort and "gpt-oss" in model:
                    body["reasoning_effort"] = effort
                got = post(body, key)
                if effort and got["choices"][0].get("finish_reason") == "length":
                    effort = "medium" if effort == "high" else "low"      # thought too long: think a bit less
                    time.sleep(60)
                    continue
                return got["choices"][0]["message"]["content"]
            except Exception as exc:
                print("model", model, "failed:", str(exc)[:120])
                time.sleep(4 * (attempt + 1))
    return ""


def _post(body, key):
    req = urllib.request.Request(GROQ_URL, data=json.dumps(body).encode(), method="POST",
                                 headers={"Authorization": "Bearer " + key, "Content-Type": "application/json",
                                          "User-Agent": "wanderwhy-robot"})
    with urllib.request.urlopen(req, timeout=90) as r:
        return json.loads(r.read().decode())


def targets(inputs, state, rng):
    out = []
    turn = int(state.get("turn", 0))
    used = set(state.get("used", []))
    for k in range(SCHOOL):
        subject = sl.LEARN_SUBJECTS[(turn + k) % len(sl.LEARN_SUBJECTS)]
        t = {"subject": subject, "topic": "", "spec": "", "why_now": ""}
        for day, title in (inputs.get("classroom") or {}).get(subject, []):
            if (subject + "|" + title).lower() not in used:
                t.update(topic=title, why_now="Classroom lesson, %s" % day)
                break
        specs = [s for s in (inputs.get("spec") or {}).get(subject, []) if (subject + "|" + s).lower() not in used] \
            or (inputs.get("spec") or {}).get(subject, [])
        if specs:
            t["spec"] = rng.choice(specs)
            if not t["topic"]:
                t["topic"] = t["spec"]
        if t["topic"]:
            out.append(t)
    state["turn"] = (turn + SCHOOL) % len(sl.LEARN_SUBJECTS)
    seeds = [s for s in sl.LIFE_SEEDS if s not in state.get("seeds", [])] or list(sl.LIFE_SEEDS)
    rng.shuffle(seeds)
    out += [{"subject": "", "topic": s, "spec": "", "why_now": ""} for s in seeds[:LIFE]]
    return out


def packs_titles():
    titles = []
    for p in load(os.path.join(OUT, "index.json"), {"packs": []})["packs"]:
        titles += [c.get("title", "") for c in load(os.path.join(OUT, p["file"]), {}).get("cards", [])]
    return titles


def status(text):
    """2026-12-18: say what happened in out/status.json, so the workflow's
    "git add scroll/robot/out" always has something to add (it failed when
    out/ didn't exist yet) and the reason can be read on GitHub."""
    print(text)
    os.makedirs(OUT, exist_ok=True)
    save(os.path.join(OUT, "status.json"), {"said": text})


def run(now=None, key=None, post=None, rng=None, force=False):
    now = now or dt.datetime.now(dt.timezone.utc)
    rng = rng or random.Random()
    key = key if key is not None else os.environ.get("GROQ_API_KEY", "")
    force = force or os.environ.get("FORCE") == "1"
    if not key:
        status("No GROQ_API_KEY secret yet. Nothing to do.")
        return None
    inputs = load(os.path.join(HERE, "inputs.json"), {})
    if not inputs:
        status("No inputs.json from the laptop yet.")
        return None
    made = inputs.get("made", "")
    try:
        age_h = (now - dt.datetime.fromisoformat(made.replace("Z", "+00:00"))).total_seconds() / 3600
    except ValueError:
        age_h = 999
    if age_h < LAPTOP_BUSY_HOURS and not force:
        status("Laptop made cards in the last %d hours. Leaving it to the laptop." % LAPTOP_BUSY_HOURS)
        return None
    os.makedirs(OUT, exist_ok=True)
    state = load(os.path.join(OUT, "state.json"), {})
    known = list(inputs.get("known") or []) + packs_titles()
    have = {sl.title_key(t) for t in known}
    cards = []
    ts = targets(inputs, state, rng)
    for i in range(0, len(ts), sl.LEARN_CHUNK):
        chunk = ts[i:i + sl.LEARN_CHUNK]
        drafts = sl.take_learn(chunk, parse_json(ask(sl.learn_prompt(chunk, known), key, post)), clean)
        # 2026-12-22: a second look for facts before they go out
        checked = []
        for d in drafts:
            if post is None:
                time.sleep(60)               # the free minute limit
            checked += sl.take_facts([d], parse_json(ask(sl.fact_prompt([d]), key, post, "high")), clean)
        for c in checked:
            k = sl.title_key(c["title"])
            if k in have:
                continue
            have.add(k)
            cards.append(c)
            if c["subject"]:
                state.setdefault("used", []).append((c["subject"] + "|" + c["topic"]).lower())
            else:
                state.setdefault("seeds", []).append(c["topic"])
    # one French story on the unit the laptop says she's on (or one not done lately)
    units = sl.read_vocab(ROOT)
    if MAKE_STORIES and units and sl.STORY_SLOTS > 0:
        want = inputs.get("french_unit")
        recent = state.get("units", [])
        unit = next((u for u in units if u.get("n") == want and want not in recent[-1:]), None) \
            or rng.choice([u for u in units if u.get("n") not in recent] or units)
        words = list(unit["words"])
        rng.shuffle(words)
        picks = words[:sl.STORY_WORDS]
        story = sl.take_story(parse_json(ask(sl.story_prompt(unit, picks, []), key, post)), unit, picks, clean)
        if story:                              # 2026-12-22: stories get checked too
            story = (sl.take_facts([story], parse_json(ask(sl.fact_prompt([story]), key, post, "high")), clean) or [None])[0]
        if story and sl.title_key(story.get("title")) not in have:
            cards.insert(min(len(cards), 3), story)
            state["units"] = (recent + [unit.get("n")])[-6:]
    if not cards:
        status("No cards passed the checks this time.")
        save(os.path.join(OUT, "state.json"), state)
        return None
    stamp = now.strftime("%Y%m%d%H%M")
    pid = "pr" + stamp
    for n, c in enumerate(cards, 1):
        c["id"] = "%s-%02d" % (pid, n)
        c["by"] = "robot"
        c.setdefault("comments", [])
    name = "pack-%s.json" % stamp
    save(os.path.join(OUT, name), {"id": pid, "made": now.isoformat(timespec="seconds"),
                                   "by": "Wanderwhy robot, while the laptop was off", "cards": cards})
    index = load(os.path.join(OUT, "index.json"), {"packs": []})
    index["packs"] = (index["packs"] + [{"id": pid, "file": name, "v": 1}])[-KEEP_PACKS:]
    keep = {p["file"] for p in index["packs"]}
    for f in os.listdir(OUT):
        if f.startswith("pack-") and f not in keep:
            os.remove(os.path.join(OUT, f))
    save(os.path.join(OUT, "index.json"), index)
    state["used"] = state.get("used", [])[-300:]
    state["seeds"] = state.get("seeds", [])[-(len(sl.LIFE_SEEDS) - 1):]
    save(os.path.join(OUT, "state.json"), state)
    status("Made %d cards: %s" % (len(cards), name))
    return name


if __name__ == "__main__":
    run()
