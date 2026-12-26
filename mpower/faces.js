/* mPower faces (24 Dec 2026, Salman Kabani): when someone talks, their face matches what they're saying.
   Pictures: img/fx_<id>_<happy|sad|shock|cross>.webp, made with Gemini. No picture for someone? They keep their normal face.
   Another file can add its own person with FX.add('ray'). Start a line with [sad], [happy], [shock], [cross] or [calm] to choose the face yourself. */
(() => {
const M = ['happy', 'sad', 'shock', 'cross'], TAG = /^\s*\[(happy|sad|shock|cross|calm)\]\s*/;
const WHO = new Set('bo ken rosa archie pierre jingle pip mo coco laurent bram drift wil fizz ivy mabel juniper surd percy keeper helm gunner purser poppy george lennie candy crooks cwife slim curley carlson whit marchand'.split(' '));
const VEC = new Set(['drift']); // people whose faces are vectors (.svg)
const MORE = { drift: ['calm', 'sad2', 'sad3', 'sad4'] }; // extra pictures. The first sad one is Salman's favourite, so it comes up most
const PIC = {}; let now = '', cur = null;
const as = (id) => (FX.as ? FX.as(id) : id); // somebody in a work uniform has their own set of faces
const load = (id) => { id = as(id); if (PIC[id] || !WHO.has(id)) return; PIC[id] = {}; [...M, ...(MORE[id] || [])].forEach((m) => { const i = new Image(); i.onload = () => { PIC[id][m] = i; if (cur && as(cur) === id && now === m && again) again(); }; i.onerror = () => { i.onerror = null; i.src = `img/fx_${id}_${m}.webp`; }; i.src = `img/fx_${id}_${m}.${VEC.has(id) ? 'svg' : 'webp'}`; }); };
let again = null;
// A guess from the words. Careful ones first, and plain talk stays calm.
const RULES = [
  ['shock', /\?!|!\?|\b(whoa|woah|wow|no way|blimey|crikey|goodness|good heavens|oh là là|gosh|what on earth|i can't believe)\b/i],
  ['sad', /\b(sorry|sadly|lost (him|her|it|them|my|the)|i miss|missing|worried|worry|scared|afraid|stuck|broke|broken|ruined|nobody('s)? (left|here|came)|on my own|gone wrong|never found|unfortunately|oh dear|oh no|poor (thing|lad)|so tired|désolée?|dommage)\b/i],
  ['cross', /\b(hmph|oi\b|how dare|i told you|don't touch|stop that|get off|nonsense|rubbish|who did this|ridiculous|not funny|clear off|leave me alone)\b/i],
  ['happy', /\b(thanks|thank you|great|brilliant|lovely|perfect|welcome|well done|nice one|yes!|hooray|cheers|amazing|fantastic|excellent|delicious|good (job|work|call)|you did it|love it|legend|spot on|exactly|merci|bravo|parfait|super|bienvenue|bonjour|ahoy|haha|ha!|congratulations|darling)\b|!\s*$/i],
];
const mood = (t) => { t = String(t || ''); if (/^(what|which|how|why|who|where|when|combien|comment|quel)\b[^!]*\?$/i.test(t.trim())) return ''; for (const [m, r] of RULES) if (r.test(t)) return m; return ''; };
window.FX = {
  add(...ids) { ids.flat().forEach((i) => WHO.add(i)); }, mood, load, WHO, VEC,
  // called with every line somebody says: sets the face and hands the words back without the tag
  say(id, text) { const s = String(text), m = s.match(TAG); now = m ? (m[1] === 'calm' ? '' : m[1]) : mood(s); if (now === 'sad' && MORE[id] && Math.random() < .4) now = 'sad' + (2 + Math.floor(Math.random() * 3)); if (!now && MORE[id] && MORE[id].includes('calm')) now = 'calm'; cur = id; load(id); return m ? s.replace(TAG, '') : text; },
  // draws the face. False means "use the normal one"
  draw(c, id) {
    again = () => { const d = document.getElementById('dlg'); if (cur === id && d && d.style.display !== 'none') { c.clearRect(0, 0, 240, 240); FX.draw(c, id); } };
    const i = cur === id && now && PIC[as(id)] && PIC[as(id)][now]; if (!i) return false;
    const k = Math.min(232 / i.naturalWidth, 228 / i.naturalHeight), w = i.naturalWidth * k, h = i.naturalHeight * k; c.drawImage(i, (240 - w) / 2, 240 - h, w, h); return true;
  },
  get now() { return now; },
};
})();
