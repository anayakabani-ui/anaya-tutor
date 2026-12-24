// Say it out loud: French speaking practice (23 Dec 2026).
// Built from french-speaking/src with build.sh. Don't edit this copy.
(function () {
'use strict';
// ===== the French =====
// [present: je tu il nous vous ils], past participle, future stem, 1 = goes with être
const regER = (inf) => { const r = inf.slice(0, -2), g = /g$/.test(r) ? 'e' : '';
  return [[r + 'e', r + 'es', r + 'e', (/c$/.test(r) ? r.slice(0, -1) + 'ç' : r + g) + 'ons', r + 'ez', r + 'ent'], r + 'é', inf]; };
const IRR = {
  'être': [['suis', 'es', 'est', 'sommes', 'êtes', 'sont'], 'été', 'ser'],
  'avoir': [['ai', 'as', 'a', 'avons', 'avez', 'ont'], 'eu', 'aur'],
  'aller': [['vais', 'vas', 'va', 'allons', 'allez', 'vont'], 'allé', 'ir', 1],
  'faire': [['fais', 'fais', 'fait', 'faisons', 'faites', 'font'], 'fait', 'fer'],
  'prendre': [['prends', 'prends', 'prend', 'prenons', 'prenez', 'prennent'], 'pris', 'prendr'],
  'comprendre': [['comprends', 'comprends', 'comprend', 'comprenons', 'comprenez', 'comprennent'], 'compris', 'comprendr'],
  'apprendre': [['apprends', 'apprends', 'apprend', 'apprenons', 'apprenez', 'apprennent'], 'appris', 'apprendr'],
  'venir': [['viens', 'viens', 'vient', 'venons', 'venez', 'viennent'], 'venu', 'viendr', 1],
  'pouvoir': [['peux', 'peux', 'peut', 'pouvons', 'pouvez', 'peuvent'], 'pu', 'pourr'],
  'vouloir': [['veux', 'veux', 'veut', 'voulons', 'voulez', 'veulent'], 'voulu', 'voudr'],
  'devoir': [['dois', 'dois', 'doit', 'devons', 'devez', 'doivent'], 'dû', 'devr'],
  'savoir': [['sais', 'sais', 'sait', 'savons', 'savez', 'savent'], 'su', 'saur'],
  'voir': [['vois', 'vois', 'voit', 'voyons', 'voyez', 'voient'], 'vu', 'verr'],
  'croire': [['crois', 'crois', 'croit', 'croyons', 'croyez', 'croient'], 'cru', 'croir'],
  'dire': [['dis', 'dis', 'dit', 'disons', 'dites', 'disent'], 'dit', 'dir'],
  'partir': [['pars', 'pars', 'part', 'partons', 'partez', 'partent'], 'parti', 'partir', 1],
  'sortir': [['sors', 'sors', 'sort', 'sortons', 'sortez', 'sortent'], 'sorti', 'sortir', 1],
  'dormir': [['dors', 'dors', 'dort', 'dormons', 'dormez', 'dorment'], 'dormi', 'dormir'],
  'se sentir': [['sens', 'sens', 'sent', 'sentons', 'sentez', 'sentent'], 'senti', 'sentir', 1],
  'finir': [['finis', 'finis', 'finit', 'finissons', 'finissez', 'finissent'], 'fini', 'finir'],
  'réfléchir': [['réfléchis', 'réfléchis', 'réfléchit', 'réfléchissons', 'réfléchissez', 'réfléchissent'], 'réfléchi', 'réfléchir'],
  'attendre': [['attends', 'attends', 'attend', 'attendons', 'attendez', 'attendent'], 'attendu', 'attendr'],
  'entendre': [['entends', 'entends', 'entend', 'entendons', 'entendez', 'entendent'], 'entendu', 'entendr'],
  'perdre': [['perds', 'perds', 'perd', 'perdons', 'perdez', 'perdent'], 'perdu', 'perdr'],
  'acheter': [['achète', 'achètes', 'achète', 'achetons', 'achetez', 'achètent'], 'acheté', 'achèter'],
  'se lever': [['lève', 'lèves', 'lève', 'levons', 'levez', 'lèvent'], 'levé', 'lèver', 1],
  'appeler': [['appelle', 'appelles', 'appelle', 'appelons', 'appelez', 'appellent'], 'appelé', 'appeller'],
  'préférer': [['préfère', 'préfères', 'préfère', 'préférons', 'préférez', 'préfèrent'], 'préféré', 'préférer'],
  'envoyer': [['envoie', 'envoies', 'envoie', 'envoyons', 'envoyez', 'envoient'], 'envoyé', 'enverr'],
  'essayer': [['essaie', 'essaies', 'essaie', 'essayons', 'essayez', 'essaient'], 'essayé', 'essaier'],
  'pleuvoir': [['', '', 'pleut', '', '', ''], 'plu', 'pleuvr'],
};
const ETRE = ['arriver', 'rester', 'rentrer', 'tomber'];

const TENSES = {
  pr: { n: 'Présent', en: 'now / usually', when: 'What you do now, or usually do. English has "I eat" and "I\'m eating". French has just one: je mange.',
    how: 'The verb changes with the person. Je, tu, il, on and ils often SOUND the same: parle, parles, parle, parlent.',
    ex: ['I\'m waiting for the bus', 'J\'attends le bus.'], trap: 'Don\'t say "je suis attends" for "I\'m waiting". There\'s no "am" in it, just j\'attends.' },
  pc: { n: 'Passé composé', en: 'did / have done', when: 'Something that happened and finished. "I ate" and "I\'ve eaten" are both j\'ai mangé.',
    how: 'Use avoir or être + the past participle. Going, coming, staying, leaving, falling and all the "se" verbs take être: je suis allé(e), je me suis levé(e).',
    ex: ['I went to the shops', 'Je suis allé(e) aux magasins.'], trap: 'You need the little middle word. Not "je mangé", but j\'ai mangé.' },
  im: { n: 'Imparfait', en: 'was doing / used to', when: 'How things were, what was going on, or what you used to do. "I was tired", "I was sleeping", "I used to play".',
    how: 'Take the nous form, drop -ons, add -ais, -ais, -ait, -ions, -iez, -aient. Most of them sound the same.',
    ex: ['It was raining', 'Il pleuvait.'], trap: '"I was sleeping" is one word in French: je dormais. No "étais" in front.' },
  fp: { n: 'Futur proche', en: 'going to', when: 'What you\'re going to do. It\'s the one people use most when chatting.',
    how: 'aller now + the plain verb: je vais manger, tu vas manger, on va manger.',
    ex: ['I\'m going to eat', 'Je vais manger.'], trap: 'The second verb never changes. Je vais mange is wrong, je vais manger is right.' },
  fs: { n: 'Futur simple', en: 'will', when: 'What will happen. Promises, predictions, "one day..."',
    how: 'The whole verb + -ai, -as, -a, -ons, -ez, -ont: je mangerai. A few have odd starts: ser-, aur-, ir-, fer-, viendr-, pourr-, verr-.',
    ex: ['I\'ll be there', 'Je serai là.'], trap: 'After "quand" French uses the future too: quand je serai grand(e), "when I will be older".' },
  co: { n: 'Conditionnel', en: 'would / could / should', when: 'Being polite, or saying what you would do. This is the one that makes you sound nice.',
    how: 'Same start as the future, with -ais, -ais, -ait, -ions, -iez, -aient: je voudrais, tu pourrais, on devrait.',
    ex: ['I would like a coffee', 'Je voudrais un café.'], trap: 'Could = pourrais. Should = devrais. Don\'t add a separate word for "would".' },
};

// [English, who, verb, the rest, {pre, mid, o}]
// mid: "pas", "jamais", "rien" bring their "ne"; anything else just sits there. o: a little word before the verb.
const LINES = {
  pr: [
    ['I live near the sea', 'je', 'habiter', 'près de la mer'],
    ['I\'m hungry', 'je', 'avoir', 'faim'],
    ['I don\'t understand', 'je', 'comprendre', '', { mid: 'pas' }],
    ['I can\'t come tonight', 'je', 'pouvoir', 'venir ce soir', { mid: 'pas' }],
    ['Do you want something to drink?', 'tu', 'vouloir', 'boire quelque chose ?'],
    ['What are you doing?', 'tu', 'faire', 'quoi ?'],
    ['I have to go', 'je', 'devoir', 'y aller'],
    ['I\'m waiting for my friend', 'je', 'attendre', 'mon ami'],
    ['Do you know where it is?', 'tu', 'savoir', 'où c\'est ?'],
    ['I\'ve been learning French for three years', 'je', 'apprendre', 'le français depuis trois ans', { tip: 'Still true now, so French uses the present + depuis.' }],
    ['He says it\'s too expensive', 'il', 'dire', 'que c\'est trop cher'],
    ['I\'m going there now', 'je', 'aller', 'maintenant', { o: 'y' }],
    ['I get up at six', 'je', 'se lever', 'à six heures'],
    ['I don\'t feel well', 'je', 'se sentir', 'bien', { mid: 'pas' }],
    ['She\'s right', 'elle', 'avoir', 'raison', { tip: 'Being right is avoir in French: "she has reason".' }],
    ['They\'re not here', 'ils', 'être', 'là', { mid: 'pas' }],
    ['I think so', 'je', 'penser', 'que oui', { alt: ['croire'] }],
    ['We\'re having lunch together', 'on', 'déjeuner', 'ensemble'],
    ['You look tired', 'tu', 'avoir', 'l\'air fatigué(e)', { tip: 'To look = avoir l\'air.' }],
    ['I\'m just looking, thanks', 'je', 'regarder', 'juste, merci'],
  ],
  pc: [
    ['I went to the beach yesterday', 'je', 'aller', 'à la plage hier'],
    ['I ate too much', 'je', 'manger', '', { mid: 'trop' }],
    ['We watched a film last night', 'on', 'regarder', 'un film hier soir'],
    ['I forgot my phone', 'je', 'oublier', 'mon téléphone'],
    ['What did you do this weekend?', 'tu', 'faire', 'quoi ce week-end ?'],
    ['I stayed at home', 'je', 'rester', 'à la maison'],
    ['She arrived late', 'elle', 'arriver', 'en retard'],
    ['I didn\'t sleep well', 'je', 'dormir', '', { mid: 'pas bien' }],
    ['Have you seen my keys?', 'tu', 'voir', 'mes clés ?'],
    ['I\'ve already eaten', 'je', 'manger', '', { mid: 'déjà' }],
    ['We had a great time', 'on', 's\'amuser', '', { mid: 'bien', tip: 's\'amuser = to have fun.' }],
    ['I woke up late', 'je', 'se réveiller', 'tard'],
    ['They went out together', 'ils', 'sortir', 'ensemble'],
    ['I\'ve never been to Paris', 'je', 'aller', 'à Paris', { mid: 'jamais' }],
    ['I didn\'t understand', 'je', 'comprendre', '', { mid: 'pas' }],
    ['He lost his wallet', 'il', 'perdre', 'son portefeuille'],
    ['I bought a present for my mum', 'je', 'acheter', 'un cadeau pour ma mère'],
    ['My parents left this morning', 'mes parents', 'partir', 'ce matin'],
    ['Have you finished?', 'tu', 'finir', '?'],
    ['I had to wait an hour', 'je', 'devoir', 'attendre une heure'],
    ['We took the bus', 'on', 'prendre', 'le bus'],
    ['I told him the truth', 'je', 'dire', 'la vérité', { o: 'lui' }],
  ],
  im: [
    ['I was tired', 'je', 'être', 'fatigué(e)'],
    ['When I was little, I used to play outside', 'je', 'jouer', 'dehors', { pre: 'Quand j\'étais petit(e), ' }],
    ['It was really good', 'ce', 'être', 'vraiment bien'],
    ['The weather was nice', 'il', 'faire', 'beau'],
    ['I was sleeping when you called', 'je', 'dormir', 'quand tu as appelé'],
    ['We used to live in a flat', 'on', 'habiter', 'dans un appartement'],
    ['There were lots of people', 'il', 'avoir', 'beaucoup de monde', { o: 'y', tip: 'il y a in the past = il y avait.' }],
    ['I didn\'t know', 'je', 'savoir', '', { mid: 'pas' }],
    ['I wanted to ask you something', 'je', 'vouloir', 'te demander quelque chose'],
    ['What were you saying?', 'tu', 'dire', 'quoi ?'],
    ['She had long hair', 'elle', 'avoir', 'les cheveux longs'],
    ['I used to love that series', 'je', 'adorer', 'cette série'],
    ['I thought it was tomorrow', 'je', 'croire', 'que c\'était demain', { alt: ['penser'] }],
    ['They were waiting outside', 'ils', 'attendre', 'dehors'],
    ['I was going to text you', 'je', 'aller', 't\'envoyer un message'],
    ['We were eating when it started raining', 'on', 'manger', 'quand il a commencé à pleuvoir'],
    ['I couldn\'t hear you', 'je', 'entendre', '', { o: 'te', mid: 'pas', tip: 'French just says "I wasn\'t hearing you".' }],
    ['Before, I didn\'t like coffee', 'je', 'aimer', 'le café', { pre: 'Avant, ', mid: 'pas' }],
  ],
  fp: [
    ['I\'m going to call you tonight', 'je', 'appeler', 'ce soir', { o: 'te' }],
    ['We\'re going to be late', 'on', 'être', 'en retard'],
    ['I\'m going to order a pizza', 'je', 'commander', 'une pizza'],
    ['Are you going to come with us?', 'tu', 'venir', 'avec nous ?'],
    ['It\'s going to rain', 'il', 'pleuvoir', ''],
    ['I\'m going to have a shower', 'je', 'prendre', 'une douche'],
    ['He\'s going to help me', 'il', 'aider', '', { o: 'me' }],
    ['I\'m not going to say anything', 'je', 'dire', '', { mid: 'rien' }],
    ['We\'re going to eat out tonight', 'on', 'manger', 'au resto ce soir'],
    ['What are you going to do tomorrow?', 'tu', 'faire', 'quoi demain ?'],
    ['I\'m going to go to bed', 'je', 'se coucher', ''],
    ['She\'s going to miss her train', 'elle', 'rater', 'son train', { tip: 'To miss a train = rater. Manquer is for missing people.' }],
    ['I\'m going to try', 'je', 'essayer', ''],
    ['I\'m going to think about it', 'je', 'réfléchir', ''],
    ['We\'re going to have fun', 'on', 's\'amuser', ''],
    ['I\'m going to revise all weekend', 'je', 'réviser', 'tout le week-end'],
    ['They\'re going to arrive soon', 'ils', 'arriver', 'bientôt'],
  ],
  fs: [
    ['I\'ll be there at eight', 'je', 'être', 'là à huit heures'],
    ['I\'ll send you the address', 'je', 'envoyer', 'l\'adresse', { o: 'te' }],
    ['We\'ll see', 'on', 'voir', ''],
    ['It\'ll be fun', 'ce', 'être', 'sympa'],
    ['I\'ll do it tomorrow', 'je', 'faire', 'demain', { o: 'le' }],
    ['When I\'m older, I\'ll travel a lot', 'je', 'voyager', 'beaucoup', { pre: 'Quand je serai plus grand(e), ' }],
    ['Will you be at home tonight?', 'tu', 'être', 'chez toi ce soir ?'],
    ['You\'ll understand later', 'tu', 'comprendre', 'plus tard'],
    ['I\'ll never forget', 'je', 'oublier', '', { mid: 'jamais' }],
    ['If it rains, we\'ll stay at home', 'on', 'rester', 'à la maison', { pre: 'S\'il pleut, ' }],
    ['They\'ll come next week', 'ils', 'venir', 'la semaine prochaine'],
    ['I\'ll have more time this summer', 'je', 'avoir', 'plus de temps cet été'],
    ['She\'ll be able to help you', 'elle', 'pouvoir', 't\'aider'],
    ['I\'ll go there on Saturday', 'je', 'aller', 'là-bas samedi'],
    ['You\'ll have to wait', 'tu', 'devoir', 'attendre'],
    ['I\'ll tell you everything', 'je', 'dire', 'tout', { o: 'te' }],
    ['One day, I\'ll live in France', 'je', 'habiter', 'en France', { pre: 'Un jour, ' }],
  ],
  co: [
    ['I\'d like a coffee, please', 'je', 'vouloir', 'un café, s\'il vous plaît', { alt: ['aimer'] }],
    ['Could you help me?', 'tu', 'pouvoir', 'm\'aider ?'],
    ['I\'d love to go to Japan', 'je', 'aimer', 'aller au Japon', { alt: ['adorer', 'vouloir'] }],
    ['You should rest', 'tu', 'devoir', 'te reposer'],
    ['It would be great', 'ce', 'être', 'génial'],
    ['Could we sit here?', 'on', 'pouvoir', 's\'asseoir ici ?'],
    ['If I were you, I\'d say yes', 'je', 'dire', 'oui', { pre: 'À ta place, ', tip: 'À ta place = "in your place", if I were you.' }],
    ['I\'d rather stay here', 'je', 'préférer', 'rester ici'],
    ['Would you have a pen?', 'tu', 'avoir', 'un stylo ?'],
    ['We should leave now', 'on', 'devoir', 'partir maintenant'],
    ['If I had the money, I\'d buy that car', 'je', 'acheter', 'cette voiture', { pre: 'Si j\'avais l\'argent, ' }],
    ['Would you like to come with me?', 'tu', 'vouloir', 'venir avec moi ?', { alt: ['aimer'] }],
    ['I wouldn\'t do that', 'je', 'faire', 'ça', { mid: 'pas' }],
    ['It would be better', 'ce', 'être', 'mieux'],
    ['Could you repeat that, please? (to an adult)', 'vous', 'pouvoir', 'répéter, s\'il vous plaît ?'],
    ['He would like to talk to you', 'il', 'vouloir', 'te parler', { alt: ['aimer'] }],
    ['I would have to ask my parents', 'je', 'devoir', 'demander à mes parents'],
    ['What would you do?', 'tu', 'faire', 'quoi ?'],
  ],
};

// The little phrases that keep a conversation alive. [English, French, other ways, when to use it]
const PHRASES = [
  ['Buy time', [
    ['Wait, how do you say...?', 'Attends, comment on dit...', ['Attendez, comment on dit...', 'Attends, comment dit-on...'], 'Use this instead of going quiet.'],
    ['Well, it depends', 'Bah, ça dépend', ['Ça dépend'], 'Bah = well, um. Everyone says it.'],
    ['Good question', 'Bonne question', [], 'Buys you three seconds.'],
    ['Let me think', 'Laisse-moi réfléchir', ['Laissez-moi réfléchir'], ''],
    ['I mean', 'Je veux dire', [], 'For when the first try came out wrong.'],
    ['It\'s like a...', 'C\'est comme un...', ['C\'est comme une...'], 'Forgot a word? Describe it.'],
  ]],
  ['When you\'re lost', [
    ['Sorry, I didn\'t understand', 'Désolé(e), j\'ai pas compris', ['Pardon, j\'ai pas compris', 'Désolé, je n\'ai pas compris'], 'People drop the "ne" when they talk.'],
    ['Can you repeat?', 'Tu peux répéter ?', ['Vous pouvez répéter ?'], ''],
    ['A bit slower, please', 'Un peu plus lentement, s\'il te plaît', ['Un peu plus lentement, s\'il vous plaît', 'Moins vite, s\'il te plaît'], ''],
    ['What does that mean?', 'Ça veut dire quoi ?', ['Qu\'est-ce que ça veut dire ?'], ''],
    ['I\'m still learning French', 'J\'apprends encore le français', ['J\'apprends le français'], 'People get a lot nicer after this one.'],
    ['Is that right?', 'C\'est ça ?', ['C\'est correct ?', 'C\'est bien ça ?'], ''],
  ]],
  ['React', [
    ['No way!', 'C\'est pas vrai !', ['Ce n\'est pas vrai', 'Non mais c\'est pas vrai'], ''],
    ['Really?', 'Ah bon ?', ['C\'est vrai ?', 'Vraiment ?'], 'The easiest way to keep someone talking.'],
    ['That\'s so cool', 'C\'est trop bien', ['C\'est trop cool', 'C\'est super'], 'Trop means "so" here, not "too".'],
    ['Oh no, what a shame', 'Oh non, c\'est dommage', ['C\'est dommage', 'Quel dommage'], ''],
    ['Same here', 'Moi aussi', ['Pareil'], ''],
    ['Me neither', 'Moi non plus', [], ''],
    ['Don\'t worry', 'T\'inquiète pas', ['T\'inquiète', 'Ne t\'inquiète pas'], ''],
    ['It doesn\'t matter', 'C\'est pas grave', ['Ce n\'est pas grave', 'Pas grave'], ''],
  ]],
  ['Say what you think', [
    ['In my opinion', 'À mon avis', ['Selon moi'], ''],
    ['I think it\'s...', 'Je trouve que c\'est...', ['Je pense que c\'est...'], 'Je trouve sounds more natural than je pense for opinions.'],
    ['I quite like it', 'J\'aime bien', ['J\'aime bien ça'], 'Aimer bien is softer than aimer.'],
    ['I don\'t mind', 'Ça me dérange pas', ['Ça ne me dérange pas'], ''],
    ['It\'s up to you', 'C\'est toi qui décides', ['Comme tu veux'], ''],
    ['I agree', 'Je suis d\'accord', ['D\'accord'], ''],
    ['I\'m not sure', 'Je suis pas sûr(e)', ['Je ne suis pas sûr'], ''],
  ]],
  ['Join it up', [
    ['So (that\'s why)', 'Du coup', ['Donc', 'Alors'], 'You\'ll hear this ten times a day.'],
    ['Actually', 'En fait', [], 'Not actuellement, that means "right now".'],
    ['And then', 'Et puis', ['Et après', 'Et ensuite'], ''],
    ['Because', 'Parce que', [], ''],
    ['By the way', 'Au fait', ['D\'ailleurs'], ''],
    ['Anyway', 'Bref', ['Enfin bref'], 'Ends a story nicely.'],
  ]],
  ['Ask it back', [
    ['And you?', 'Et toi ?', ['Et vous ?'], 'The best question in French.'],
    ['What do you think?', 'T\'en penses quoi ?', ['Tu en penses quoi ?', 'Qu\'est-ce que tu en penses ?'], ''],
    ['How was it?', 'C\'était comment ?', ['C\'était bien ?'], ''],
    ['What\'s it like?', 'C\'est comment ?', [], ''],
    ['Do you feel like coming?', 'Ça te dit de venir ?', ['Tu veux venir ?'], ''],
    ['Since when?', 'Depuis quand ?', ['Ça fait longtemps ?'], ''],
  ]],
];

// Conversations. prep: phrases learnt first. turns: what they say, what you're trying to say,
// want = any of these gets understood (accents off), good = nice ways to say it.
const SCENES = [
  { id: 'before', n: 'Where did you live before?', sub: 'Talk about your old home and your new one', who: 'leo', bye: 'Merci de m\'avoir raconté tout ça. À bientôt !',
    prep: [['I used to live in...', 'J\'habitais à...', ['Je vivais à']], ['It was great', 'C\'était génial', ['C\'était super', 'C\'était trop bien']], ['I miss my friends', 'Mes amis me manquent', ['Mes copains me manquent']], ['I\'ve lived here for two years', 'J\'habite ici depuis deux ans', ['Ça fait deux ans que j\'habite ici']], ['I prefer it here', 'Je préfère ici', ['Je préfère être ici']]],
    turns: [
      ['Au fait, tu habitais où avant ?', 'By the way, where did you live before?', 'Say where you used to live', /\b(j ?habit\w+|je viv\w+|je viens|je venais|j ?etais)\b/, ['J\'habitais à Nice, dans le sud de la France.', 'Avant, je vivais à Lyon.'], ['then', 'where']],
      ['Ah bon ? Et c\'était comment, là-bas ?', 'Oh really? And what was it like there?', 'Say what it was like (c\'était, il y avait, j\'adorais)', /\bc ?etait\b|\bil y avait\b|\bj ?(adorais|aimais|avais)\b|\bj ?ai (adore|aime|deteste)\b|\baimais pas\b/, ['C\'était super, j\'adorais vivre là-bas.', 'C\'était calme. Il y avait un grand parc.'], ['like', 'b1']],
      ['Et il faisait quel temps ?', 'And what was the weather like?', 'Say what the weather was like there', /\b(neige\w*|faisait|pleuvait|chaud|froid|beau|soleil|pluie)\b/, ['Il faisait beau, mais ici, il neige.', 'Il pleuvait beaucoup.'], ['wx']],
      ['D\'accord. Et tu habites ici depuis longtemps ?', 'Okay. And have you lived here long?', 'Say how long, with depuis', /\bdepuis\b|\bca fait\b|\b(ans?|mois|annees?)\b/, ['J\'habite ici depuis deux ans.', 'Ça fait six mois.'], ['since']],
      ['Et qu\'est-ce qui te manque le plus ?', 'And what do you miss the most?', 'Say what you miss (... me manque)', /\bmanqu\w+|\b(mes|ma|mon) \w+|\bla neige\b|\brien\b/, ['Mes amis me manquent.', 'Mon ancienne école me manque.']],
      ['Je comprends. Et finalement, tu préfères ici ou là-bas ?', 'I get it. So in the end, do you prefer here or there?', 'Say which one you prefer, and why if you can', /\b(prefere|ici|la bas|les deux|sais pas)\b/, ['Je préfère là-bas, parce que j\'avais plus d\'amis.', 'Je préfère ici, parce qu\'il fait chaud.']],
    ] },
  { id: 'meet', n: 'Meeting someone new', sub: 'Name, where you\'re from, what you like', who: 'friend', bye: 'Trop bien. Allez, à plus !',
    prep: [['Nice to meet you', 'Enchanté(e)', ['Ravi de te rencontrer']], ['My name\'s...', 'Moi, c\'est...', ['Je m\'appelle']], ['I\'m into...', 'J\'aime bien...', ['J\'adore', 'Je suis fan de']], ['And you?', 'Et toi ?', ['Et vous ?']]],
    turns: [
      ['Salut ! On se connaît pas, non ? Tu t\'appelles comment ?', 'Hi! We don\'t know each other, do we? What\'s your name?', 'Say hi and your name', /\bje m ?appelle\b|\bmoi c est\b|\bje suis \w+|\bmon nom\b|\bmon prenom\b/, ['Salut ! Moi, c\'est ... Et toi ?', 'Je m\'appelle ... Enchanté(e) !']],
      ['Enchanté ! Tu viens d\'où ?', 'Nice to meet you! Where are you from?', 'Say where you\'re from or where you live', /\bje viens\b|\bj ?habite\b|\bje suis (d|n)|\bje vis\b|\bde \w+/, ['Je viens de ... Et toi ?', 'J\'habite à ... depuis longtemps.']],
      ['Ah, sympa ! Et tu parles super bien français. T\'apprends depuis quand ?', 'Oh, nice! Your French is really good. How long have you been learning?', 'Say how long, with "depuis"', /\bdepuis\b|\bca fait\b|\b(ans?|mois|annees?)\b/, ['J\'apprends depuis ... ans.', 'Ça fait trois ans. Merci, c\'est gentil !']],
      ['Et sinon, tu aimes faire quoi, le week-end ?', 'So what do you like doing at the weekend?', 'Say something you like doing', /\bj ?aime\b|\bj ?adore\b|\bje (joue|fais|regarde|lis|vais|sors|dors|dessine|prefere|passe)\b|\bon (va|joue|regarde|sort)\b/, ['J\'aime bien lire et regarder des séries. Et toi ?', 'Je sors avec mes amis, ou je dors !']],
      ['Pareil ! Bon, je dois y aller. On se voit demain ?', 'Same! Right, I have to go. See you tomorrow?', 'Say yes and goodbye', /\b(oui|ouais|d accord|ok|okay|carrement|bien sur)\b|\ba (demain|plus|bientot)\b|\bsalut\b|\bavec plaisir\b/, ['Oui, carrément ! À demain !', 'D\'accord, à plus !']],
    ] },
  { id: 'cafe', n: 'At a café', sub: 'Order, change your mind, pay', who: 'waiter', bye: 'Merci à vous, bonne journée !',
    prep: [['I\'ll have...', 'Je vais prendre...', ['Je prends', 'Je voudrais']], ['Do you have...?', 'Vous avez... ?', ['Est-ce que vous avez', 'Avez-vous']], ['Can I pay by card?', 'Je peux payer par carte ?', ['Je peux payer en carte', 'Est-ce que je peux payer par carte']], ['That\'s all, thank you', 'C\'est tout, merci', ['Ce sera tout, merci']]],
    turns: [
      ['Bonjour ! Je vous écoute, qu\'est-ce que je vous sers ?', 'Hello! What can I get you?', 'Order a drink, politely', /\b(je (vais prendre|voudrais|prends|prendrai|veux)|j ?aimerais|un|une)\b/, ['Bonjour ! Je vais prendre un chocolat chaud, s\'il vous plaît.', 'Je voudrais un jus d\'orange, s\'il vous plaît.']],
      ['Très bien. Et quelque chose à manger avec ça ?', 'Great. Anything to eat with that?', 'Ask if they have something you like', /\bvous avez\b|\bavez vous\b|\bil y a\b|\bje (vais prendre|voudrais|prends)\b|\bun\b|\bune\b|\bnon merci\b/, ['Vous avez des croissants ?', 'Oui, je vais prendre une crêpe au sucre.']],
      ['Ah, désolé, il n\'y en a plus. Mais on a de la tarte aux pommes.', 'Oh sorry, there are none left. But we have apple tart.', 'Say that\'s fine and take it, or say no thanks', /\b(d accord|pas grave|ok|tres bien|parfait|je (vais prendre|prends|voudrais)|alors|non merci|oui)\b/, ['C\'est pas grave, je vais prendre la tarte alors.', 'Non merci, c\'est tout.']],
      ['Parfait. C\'est sur place ou à emporter ?', 'Perfect. Eat in or take away?', 'Say which one', /\bsur place\b|\bemporter\b|\bici\b/, ['Sur place, s\'il vous plaît.', 'À emporter, s\'il vous plaît.']],
      ['Ça fait huit euros cinquante.', 'That\'s eight euros fifty.', 'Ask if you can pay by card', /\bcarte\b|\bpayer\b|\bespeces\b|\bliquide\b|\bvoila\b/, ['Je peux payer par carte ?', 'Voilà. Merci beaucoup !']],
    ] },
  { id: 'plans', n: 'Making plans', sub: 'Invite, suggest, agree on a time', who: 'friend', bye: 'Parfait, j\'ai hâte ! À samedi !',
    prep: [['Are you free on Saturday?', 'T\'es libre samedi ?', ['Tu es libre samedi']], ['Do you feel like...?', 'Ça te dit de... ?', ['Tu veux']], ['What time shall we meet?', 'On se retrouve à quelle heure ?', ['On se voit à quelle heure']], ['I can\'t wait!', 'J\'ai hâte !', ['J\'ai trop hâte']]],
    turns: [
      ['Coucou ! Tu fais quoi ce week-end ?', 'Hey! What are you up to this weekend?', 'Say you\'re free, or what you\'re doing', /\bje (suis|vais|fais|dois|reste|revise)\b|\brien\b|\blibre\b|\bpas grand chose\b/, ['Rien de spécial, je suis libre. Et toi ?', 'Je vais réviser samedi matin, mais après je suis libre.']],
      ['Moi non plus, rien. On fait un truc ensemble ?', 'Nothing either. Shall we do something together?', 'Say yes and suggest something', /\bon (peut|pourrait|va|fait|irait)\b|\bca te dit\b|\btu veux\b|\bcinema\b|\bcine\b|\bplage\b|\bcentre commercial\b|\bresto\w*|\bj ?aimerais\b|\bje voudrais\b/, ['Oui ! Ça te dit d\'aller au cinéma ?', 'Carrément. On pourrait aller à la plage.']],
      ['Ah oui, bonne idée ! On se retrouve à quelle heure ?', 'Oh yes, good idea! What time shall we meet?', 'Suggest a time', /\bheures?\b|\bmidi\b|\bmatin\b|\bsoir\b|\bapres midi\b|\bvers\b/, ['Vers trois heures ?', 'On peut se retrouver à midi.']],
      ['Hmm, c\'est un peu tôt pour moi. Une heure plus tard, ça te va ?', 'Hmm, that\'s a bit early for me. An hour later, does that work?', 'Say that works for you', /\b(ca (me )?va|d accord|ok|okay|pas de probleme|parfait|oui|tres bien|pas de souci|ca marche)\b/, ['Oui, ça marche !', 'Pas de problème, ça me va.']],
      ['Super. J\'invite ma cousine aussi, ça te dérange pas ?', 'Great. I\'ll invite my cousin too, do you mind?', 'Say you don\'t mind', /\bnon\b|\bpas du tout\b|\bderange pas\b|\bau contraire\b|\bpas de (souci|probleme)\b|\bbien sur\b|\bplus on est\b/, ['Non, pas du tout. Au contraire !', 'Ça me dérange pas, c\'est sympa.']],
    ] },
  { id: 'weekend', n: 'How was your weekend?', sub: 'Tell a little story in the past', who: 'friend', bye: 'Haha, j\'adore. Bon, à demain !',
    prep: [['I went to...', 'Je suis allé(e) à...', ['Je suis allé au', 'Je suis allé en']], ['It was great', 'C\'était génial', ['C\'était super', 'C\'était trop bien']], ['And then', 'Et puis', ['Et après', 'Et ensuite']], ['Nothing special', 'Rien de spécial', ['Pas grand-chose']]],
    turns: [
      ['Alors, ce week-end, t\'as fait quoi ?', 'So, what did you do this weekend?', 'Say one thing you did (passé composé)', /\b(j ?ai|on a|nous avons) \w+|\bje (me )?suis \w+|\bon (est|s est) \w+|\brien\b/, ['Je suis allé(e) à la plage avec ma famille.', 'J\'ai regardé un film et j\'ai dormi.']],
      ['Ah, sympa ! Et c\'était comment ?', 'Oh nice! And how was it?', 'Say how it was (c\'était...)', /\bc ?etait\b|\bj ?ai (adore|aime|deteste)\b|\bgenial\b|\bsuper\b/, ['C\'était trop bien, il faisait beau.', 'C\'était un peu ennuyeux, en fait.']],
      ['T\'étais avec qui ?', 'Who were you with?', 'Say who you were with', /\bavec\b|\bseule?\b|\bmes?\b|\bma\b|\bmon\b|\bpersonne\b/, ['J\'étais avec ma cousine.', 'Tout(e) seul(e), et c\'était très bien !']],
      ['Et après, vous avez fait quoi ?', 'And what did you do after that?', 'Say what happened next', /\b(j ?ai|on a|nous avons) \w+|\bje (me )?suis \w+|\bon (est|s est) \w+|\bnous sommes\b/, ['Et puis on a mangé une glace.', 'Après, je suis rentré(e) à la maison.']],
      ['Trop bien ! Moi, j\'ai perdu mon téléphone...', 'So good! Me, I lost my phone...', 'React, and ask if they found it', /\boh non\b|\bah bon\b|\bdommage\b|\bpas vrai\b|\btrouve\b|\bmince\b|\bou\b|\bzut\b|\bserieux\b|\bdesole\b/, ['Oh non ! Tu l\'as retrouvé ?', 'C\'est pas vrai ! T\'as cherché où ?']],
    ] },
  { id: 'lost', n: 'Finding your way', sub: 'Ask, follow, check you got it', who: 'stranger', bye: 'Je vous en prie. Bonne journée !',
    prep: [['Excuse me, I\'m looking for...', 'Excusez-moi, je cherche...', ['Pardon, je cherche']], ['Is it far?', 'C\'est loin ?', ['Est-ce que c\'est loin']], ['On the left / on the right', 'À gauche / à droite', ['À gauche, à droite']], ['Straight on', 'Tout droit', ['C\'est tout droit']]],
    turns: [
      ['Oui ? Je peux vous aider ?', 'Yes? Can I help you?', 'Say you\'re looking for the station', /\bje cherche\b|\bou (est|se trouve)\b|\bpour aller\b|\bla gare\b/, ['Bonjour, excusez-moi, je cherche la gare.', 'Pardon, où est la gare, s\'il vous plaît ?']],
      ['La gare ? Alors, vous allez tout droit, puis à gauche après la banque.', 'The station? Go straight on, then left after the bank.', 'Check it back: straight on, then left', /\btout droit\b|\bgauche\b/, ['Donc tout droit, puis à gauche. C\'est ça ?', 'Tout droit, et à gauche après la banque, d\'accord.']],
      ['Voilà, c\'est ça !', 'Yes, that\'s it!', 'Ask if it\'s far', /\bloin\b|\bcombien de (temps|minutes)\b|\ba pied\b|\bpres\b/, ['C\'est loin ?', 'C\'est à combien de minutes à pied ?']],
      ['Non, dix minutes à pied. Mais il y a un bus, si vous voulez.', 'No, ten minutes on foot. But there\'s a bus if you like.', 'Say you\'ll walk, or take the bus', /\ba pied\b|\bmarcher\b|\ble bus\b|\bje (vais|prends|prefere)\b/, ['Merci, je vais y aller à pied.', 'Je vais prendre le bus. Il est où, l\'arrêt ?']],
      ['Très bien. Vous êtes en vacances ici ?', 'Very good. Are you on holiday here?', 'Say yes or no, and thank them', /\boui\b|\bnon\b|\bvacances\b|\bmerci\b|\bje (suis|viens|visite)\b/, ['Oui, avec ma famille. Merci beaucoup pour votre aide !', 'Non, je suis ici pour l\'école. Merci !']],
    ] },
  { id: 'clothes', n: 'Shopping for clothes', sub: 'Sizes, trying on, too expensive', who: 'shop', bye: 'Merci, au revoir, bonne soirée !',
    prep: [['I\'m just looking', 'Je regarde juste', ['Je regarde, merci']], ['Can I try it on?', 'Je peux l\'essayer ?', ['Est-ce que je peux l\'essayer']], ['It\'s too big', 'C\'est trop grand', ['Il est trop grand']], ['Do you have it in...?', 'Vous l\'avez en... ?', ['Vous avez ça en']]],
    turns: [
      ['Bonjour ! Vous cherchez quelque chose ?', 'Hello! Are you looking for something?', 'Say what you\'re looking for, or just looking', /\bje (cherche|regarde|voudrais|veux)\b|\bj ?aimerais\b|\bnon merci\b/, ['Bonjour, je cherche une veste.', 'Je regarde juste, merci.']],
      ['On a celle-ci, elle est très jolie. Elle vous plaît ?', 'We have this one, it\'s lovely. Do you like it?', 'Say you like it and ask to try it on', /\bessayer\b|\bj ?aime\b|\bplait\b|\bjolie?\b|\bbelle\b|\boui\b/, ['Oui, je l\'aime bien. Je peux l\'essayer ?', 'Elle est jolie, mais je préfère le bleu.']],
      ['Bien sûr, les cabines sont au fond... Alors, ça va, la taille ?', 'Of course, the changing rooms are at the back... So, how\'s the size?', 'Say it\'s too big or too small', /\btrop\b|\bgrande?\b|\bpetite?\b|\btaille\b|\bca (me )?va\b|\bparfait\w*/, ['Elle est un peu trop grande. Vous l\'avez en plus petit ?', 'C\'est trop petit. Vous avez une taille au-dessus ?']],
      ['Oui, voilà une taille en dessous. Elle vous va super bien !', 'Yes, here\'s a size down. It really suits you!', 'Say thanks and ask how much it is', /\bcombien\b|\bprix\b|\bcoute\b/, ['Merci ! Elle coûte combien ?', 'Merci, c\'est gentil. C\'est combien ?']],
      ['Elle est à soixante euros.', 'It\'s sixty euros.', 'Say you\'ll take it, or it\'s too expensive', /\bje la prends\b|\bje (vais|prends)\b|\bcher\b|\breflechir\b|\bd accord\b|\bpromo\w*|\bparfait\b/, ['Hmm, c\'est un peu cher. Je vais réfléchir.', 'D\'accord, je la prends !']],
    ] },
  { id: 'late', n: 'Phone call: you\'re late', sub: 'Say sorry, explain, sort it out', who: 'friend', bye: 'T\'inquiète, à tout de suite !',
    prep: [['I\'m sorry, I\'m late', 'Désolé(e), je suis en retard', ['Pardon, je suis en retard']], ['I\'m on my way', 'Je suis en route', ['J\'arrive']], ['I\'ll be there in ten minutes', 'J\'arrive dans dix minutes', ['Je serai là dans dix minutes']], ['It won\'t happen again', 'Ça n\'arrivera plus', ['Ça arrivera plus']]],
    turns: [
      ['Allô ? T\'es où ? Je t\'attends depuis vingt minutes !', 'Hello? Where are you? I\'ve been waiting twenty minutes!', 'Say sorry, and that you\'re late', /\bdesolee?\b|\bpardon\b|\bexcuse\b|\ben retard\b|\bj arrive\b|\ben route\b/, ['Allô ? Désolé(e), je suis en retard !', 'Pardon, pardon, je suis en route !']],
      ['Mais qu\'est-ce qui s\'est passé ?', 'But what happened?', 'Give a reason (passé composé)', /\b(j ?ai|on a) \w+|\bje (me )?suis \w+|\ble bus\b|\bil y avait\b|\bmon \w+ (a|est)\b/, ['J\'ai raté le bus.', 'Je me suis réveillé(e) tard, et il y avait des embouteillages.']],
      ['Pff, d\'accord. Et t\'arrives quand ?', 'Pff, okay. And when will you get here?', 'Say how long you\'ll be', /\bminutes?\b|\bbientot\b|\bheures?\b|\btout de suite\b|\bj arrive\b|\bje (serai|vais)\b/, ['J\'arrive dans dix minutes.', 'Je serai là dans un quart d\'heure, promis.']],
      ['Bon, je commence à avoir faim, moi. Je commande sans toi ?', 'Well, I\'m starting to get hungry. Shall I order without you?', 'Tell them what to order you, or to go ahead', /\b(oui|vas y|commande|prends|non|attends|je (veux|voudrais|vais prendre|prends)|pour moi)\b/, ['Oui, vas-y ! Et prends une pizza pour moi, s\'il te plaît.', 'Non, attends-moi, j\'arrive !']],
      ['Haha, ok. Mais c\'est toi qui paies !', 'Haha, okay. But you\'re paying!', 'Agree, and joke or say thanks', /\b(d accord|ok|okay|oui|promis|ca marche|pas de probleme|merci|bien sur|non)\b/, ['Ça marche, c\'est promis !', 'D\'accord, je paie. Merci de m\'attendre !']],
    ] },
  { id: 'pharmacy', n: 'Not feeling well', sub: 'Say what hurts, since when, get help', who: 'pharm', bye: 'Reposez-vous bien. Au revoir !',
    prep: [['I have a headache', 'J\'ai mal à la tête', ['J\'ai mal à la tête']], ['I feel ill', 'Je me sens pas bien', ['Je ne me sens pas bien', 'Je suis malade']], ['Since yesterday', 'Depuis hier', ['Ça fait un jour']], ['I\'m allergic to...', 'Je suis allergique à...', ['Je suis allergique aux']]],
    turns: [
      ['Bonjour. Qu\'est-ce qui ne va pas ?', 'Hello. What\'s wrong?', 'Say what hurts (j\'ai mal à...)', /\bmal\b|\bmalade\b|\bfievre\b|\bsens pas\b|\btousse\b|\brhume\b|\bvomi\b/, ['Bonjour, j\'ai mal à la tête.', 'Je me sens pas bien, j\'ai mal au ventre.']],
      ['Ah, je vois. Et ça dure depuis quand ?', 'I see. How long has it been going on?', 'Say since when', /\bdepuis\b|\bhier\b|\bce matin\b|\bca fait\b|\bjours?\b/, ['Depuis hier soir.', 'Ça a commencé ce matin.']],
      ['Vous avez de la fièvre ?', 'Do you have a temperature?', 'Say no, or a little', /\bnon\b|\boui\b|\bun peu\b|\bje (crois|pense|sais)\b/, ['Non, je crois pas.', 'Oui, un peu.']],
      ['Est-ce que vous êtes allergique à quelque chose ?', 'Are you allergic to anything?', 'Say yes or no', /\bnon\b|\boui\b|\ballergique\b|\brien\b/, ['Non, à rien.', 'Oui, je suis allergique aux noix.']],
      ['D\'accord. Buvez beaucoup d\'eau et reposez-vous. Il y a quelqu\'un avec vous ?', 'Okay. Drink lots of water and rest. Is someone with you?', 'Say who you\'re with, and thank them', /\bavec\b|\bseule?\b|\bmerci\b|\bma mere\b|\bmon pere\b|\boui\b|\bnon\b/, ['Oui, je suis avec ma mère. Merci beaucoup.', 'Non, mais ma sœur m\'attend dehors.']],
    ] },
];

// Little lessons: taught from nothing, one idea a card, then said out loud.
// cards: h, p, ex [[English, French]], ask {q, opts, a, why}.
// lines: ['pr', ...a tense line] or {en, fr, alt, need, watch, use, hint}. need/watch look at the words with accents off.
const LESSONS = [
  { id: 'me', n: 'Tell people about yourself', sub: 'Where you used to live, where you live now, and what changed', tease: 'Could you tell someone where you used to live, and what it was like?',
    cards: [
      { h: 'Used to: change the ending', p: 'For how life used to be, use the imparfait. Take the nous form, drop -ons, add -ais. So nous habitons becomes j\'habitais. For now, it\'s just the present.',
        ex: [['I used to live in Nice', 'J\'habitais à Nice.'], ['Now I live in Oslo', 'Maintenant, j\'habite à Oslo.'], ['There was a park', 'Il y avait un parc.'], ['It was great', 'C\'était génial.']],
        ask: { q: 'You moved away years ago. "I used to live in Nice."', opts: ['J\'habite à Nice.', 'J\'habitais à Nice.'], a: 1, why: 'The first one says you still live there.' } },
      { h: 'Say where it is', p: 'Near is près de. For which part of a country, use dans le nord, sud, est or ouest, then de. De changes with the country: de la France, but du Portugal (de + le = du), and des États-Unis.',
        ex: [['It\'s close to Cannes', 'C\'est près de Cannes.'], ['in the south of France', 'dans le sud de la France'], ['in the north of Portugal', 'dans le nord du Portugal']],
        ask: { q: 'It\'s le Japon. So "in the north of Japan" is...', opts: ['dans le nord de le Japon', 'dans le nord du Japon'], a: 1, why: 'De and le always squash together into du.' } },
      { h: 'For six years: over, or still going?', p: 'If it\'s over, use the passé composé with pendant. If you\'re still there, use the present with depuis. English says "I\'ve lived here", French says "I live here since". And y means "there".',
        ex: [['I lived there for six years', 'J\'y ai habité pendant six ans.'], ['I\'ve lived here for two years', 'J\'habite ici depuis deux ans.']],
        ask: { q: '"I\'ve lived here for two years", and you still do.', opts: ['J\'habite ici depuis deux ans.', 'J\'ai habité ici pendant deux ans.'], a: 0, why: 'You\'re still here, so present + depuis. The other one sounds like you\'ve left.' } },
      { h: 'What it was like', p: 'Il y avait means there was, or there were. Beaucoup de is lots of, très peu de is very few, and it\'s always de, never des. Watch out: a librairie is a bookshop.',
        ex: [['There was a library with lots of books', 'Il y avait une bibliothèque avec beaucoup de livres.'], ['I loved living there', 'J\'adorais vivre là-bas.'], ['There are very few books', 'Il y a très peu de livres.']],
        ask: { q: 'Where do you borrow books for free?', opts: ['à la bibliothèque', 'à la librairie'], a: 0, why: 'A librairie sells them.' } },
      { h: 'Compare then and now', p: 'Put the imparfait next to the present: là-bas (over there) and ici (here). For numbers of things, use moins (fewer), plus (more) or autant (as many). En means "of them", so you don\'t repeat the word.',
        ex: [['There the weather was nice, but here it snows', 'Là-bas, il faisait beau, mais ici, il neige.'], ['I had lots of friends', 'J\'avais beaucoup d\'amis.'], ['Now I have fewer', 'Maintenant, j\'en ai moins.']],
        ask: { q: 'How do you say "there, it used to snow"?', opts: ['Là-bas, il neige.', 'Là-bas, il neigeait.'], a: 1, why: 'Used to again, so -ait on the end. The e in neigeait keeps the g soft.' } },
    ],
    lines: [] },
  { id: 'town', n: 'Say what a place is like', sub: 'What there is, what you can do, too much of this, not enough of that', tease: 'Could you describe your town in French, good and bad?',
    cards: [
      { h: 'Il y a, il n\'y a pas de', p: 'Il y a is there is and there are, both. For "there isn\'t any", un, une and des all shrink to de: il n\'y a pas de cinéma. People often drop the ne when they talk.',
        ex: [['There\'s a big park', 'Il y a un grand parc.'], ['There are lots of shops', 'Il y a beaucoup de magasins.'], ['There\'s no cinema', 'Il n\'y a pas de cinéma.']],
        ask: { q: '"There isn\'t a beach."', opts: ['Il n\'y a pas une plage.', 'Il n\'y a pas de plage.'], a: 1, why: 'After pas, un, une and des turn into de.' } },
      { h: 'On peut + what you can do', p: 'On here means people in general, so on peut is "you can". The next verb stays whole, no changes: on peut nager.',
        ex: [['You can swim', 'On peut nager.'], ['You can go out in the evening', 'On peut sortir le soir.'], ['You can\'t walk everywhere', 'On ne peut pas aller partout à pied.']],
        ask: { q: '"You can see the mountains."', opts: ['On peut voir les montagnes.', 'On peut voit les montagnes.'], a: 0, why: 'After peut, the second verb stays in its plain form.' } },
      { h: 'C\'est + a word', p: 'C\'est never changes for the place. Calme is quiet, animé is lively, bruyant is noisy. Add un peu (a bit), assez (quite) or trop (too).',
        ex: [['It\'s quite quiet', 'C\'est assez calme.'], ['It\'s a bit noisy', 'C\'est un peu bruyant.'], ['It\'s too hot in summer', 'Il fait trop chaud en été.']],
        ask: { q: 'Which one is about the weather?', opts: ['C\'est chaud.', 'Il fait chaud.'], a: 1, why: 'Weather uses il fait. C\'est chaud is for your tea.' } },
      { h: 'What I like about it', p: 'Ce que j\'aime, c\'est... means "what I like is...". It makes you sound fluent, and gives you a second to think.',
        ex: [['What I like is the sea', 'Ce que j\'aime, c\'est la mer.'], ['What I don\'t like is the traffic', 'Ce que je n\'aime pas, c\'est la circulation.']] },
    ],
    lines: [
      { en: 'There are lots of shops', fr: 'Il y a beaucoup de magasins', alt: ['Il y a plein de magasins'], use: 'Beaucoup de, never beaucoup des here.' },
      { en: 'There\'s no cinema', fr: 'Il n\'y a pas de cinéma', alt: ['Il y a pas de cinéma', 'Y a pas de cinéma', 'Il n\'y a pas de cinémas'], watch: [/\bpas un\b/, 'After pas, un turns into de: pas de cinéma.'], need: [/\bpas\b/, 'Don\'t lose the pas.'] },
      { en: 'You can swim in the sea', fr: 'On peut nager dans la mer', alt: ['On peut se baigner dans la mer', 'Tu peux nager dans la mer'], use: 'On peut + the plain verb.' },
      { en: 'You can\'t go everywhere on foot', fr: 'On ne peut pas aller partout à pied', alt: ['On peut pas aller partout à pied', 'Tu peux pas aller partout à pied'], need: [/\bpas\b/, 'Don\'t lose the pas.'] },
      { en: 'It\'s quite quiet', fr: 'C\'est assez calme', alt: ['C\'est plutôt calme', 'C\'est assez tranquille'], use: 'Plutôt works too.' },
      { en: 'It\'s too noisy', fr: 'C\'est trop bruyant', alt: ['Il y a trop de bruit'], use: 'Il y a trop de bruit is just as good.' },
      { en: 'It\'s too hot in summer', fr: 'Il fait trop chaud en été', alt: ['En été, il fait trop chaud'], watch: [/\bc est trop chaud\b/, 'For weather, use il fait.'], use: 'Weather is il fait.' },
      { en: 'What I like is the sea', fr: 'Ce que j\'aime, c\'est la mer', alt: ['Ce que j\'aime bien, c\'est la mer', 'Ce qui me plaît, c\'est la mer'], hint: 'Start with <b>Ce que...</b>' },
      { en: 'What I don\'t like is the traffic', fr: 'Ce que je n\'aime pas, c\'est la circulation', alt: ['Ce que j\'aime pas, c\'est la circulation', 'Ce que je n\'aime pas, c\'est les embouteillages'], need: [/\bpas\b/, 'Don\'t lose the pas.'], hint: 'Start with <b>Ce que...</b>' },
      { en: 'There\'s nothing to do', fr: 'Il n\'y a rien à faire', alt: ['Il y a rien à faire', 'Y a rien à faire'], use: 'Rien goes where pas would go.' },
    ] },
  { id: 'cmp', n: 'Compare two places', sub: 'Bigger, quieter, better, not as many', tease: 'Which one is right: plus bon, or meilleur?',
    cards: [
      { h: 'Plus, moins, aussi... que', p: 'Plus is more, moins is less, aussi is as. Then the describing word, then que. The describing word matches the thing: la ville est plus grande. Before a vowel, que is qu\'.',
        ex: [['It\'s bigger than here', 'C\'est plus grand qu\'ici.'], ['The city is less quiet than the village', 'La ville est moins calme que le village.'], ['It\'s as hot as there', 'Il fait aussi chaud que là-bas.']],
        ask: { q: '"Paris is bigger than Nice."', opts: ['Paris est plus grand que Nice.', 'Paris est plus grand de Nice.'], a: 0, why: 'Than is always que in these.' } },
      { h: 'Better is meilleur, or mieux', p: 'You can\'t say plus bon. For a thing, use meilleur(e): la plage est meilleure. For how something goes, or with c\'est, use mieux: c\'est mieux ici. Worse is pire.',
        ex: [['The food is better here', 'La nourriture est meilleure ici.'], ['It was better before', 'C\'était mieux avant.'], ['It\'s worse in summer', 'C\'est pire en été.']],
        ask: { q: '"The bread is better."', opts: ['Le pain est plus bon.', 'Le pain est meilleur.'], a: 1, why: 'Plus bon doesn\'t exist, just like "more good".' } },
      { h: 'More of, fewer of, as many', p: 'Counting things? Plus de, moins de, autant de, then the thing. Say the s in plus when it means more.',
        ex: [['There are more shops', 'Il y a plus de magasins.'], ['There are fewer cars than before', 'Il y a moins de voitures qu\'avant.'], ['I have as many friends', 'J\'ai autant d\'amis.']],
        ask: { q: '"There are fewer people here."', opts: ['Il y a moins de monde ici.', 'Il y a moins que monde ici.'], a: 0, why: 'De before the thing, que before what you\'re comparing it to.' } },
      { h: 'Join the two halves', p: 'Alors que is "whereas". Par contre is "on the other hand", and starts a new sentence. With before and now, mix your tenses: imparfait, then present.',
        ex: [['Here it\'s hot, whereas there it used to rain', 'Ici, il fait chaud, alors que là-bas, il pleuvait.'], ['It\'s expensive. On the other hand, it\'s lively', 'C\'est cher. Par contre, c\'est animé.']] },
    ],
    lines: [
      { en: 'It\'s bigger than here', fr: 'C\'est plus grand qu\'ici', alt: [], need: [/\bplus\b/, 'Bigger = plus grand.'], use: 'Plus + word + que.' },
      { en: 'It\'s less noisy than before', fr: 'C\'est moins bruyant qu\'avant', alt: ['Il y a moins de bruit qu\'avant'], need: [/\bmoins\b/, 'Less = moins.'] },
      { en: 'It\'s as hot as there', fr: 'Il fait aussi chaud que là-bas', alt: [], watch: [/\bc est aussi chaud\b/, 'For weather, use il fait.'], need: [/\baussi\b/, 'As... as is aussi... que.'] },
      { en: 'It was better before', fr: 'C\'était mieux avant', alt: [], watch: [/\bmeilleur\b|\bplus bien\b|\bplus bon\b/, 'With c\'était, better is mieux.'], need: [/\betait\b/, 'It was, so c\'était.'], use: 'You\'ll hear older people say this a lot.' },
      { en: 'The food is better here', fr: 'La nourriture est meilleure ici', alt: ['Ici, la nourriture est meilleure', 'On mange mieux ici'], watch: [/\bplus bonne?\b/, 'Plus bon doesn\'t exist. It\'s meilleure.'], use: 'On mange mieux ici is what people really say.' },
      { en: 'There are fewer cars', fr: 'Il y a moins de voitures', alt: ['Y a moins de voitures'], need: [/\bmoins\b/, 'Fewer = moins de.'] },
      { en: 'There were more trees before', fr: 'Il y avait plus d\'arbres avant', alt: ['Avant, il y avait plus d\'arbres'], need: [/\bavait\b/, 'There were, so il y avait.'], use: 'Say the s in plus here.' },
      { en: 'It\'s expensive. On the other hand, it\'s lively', fr: 'C\'est cher. Par contre, c\'est animé', alt: ['C\'est cher, mais c\'est animé', 'C\'est cher. Par contre, c\'est vivant'], use: 'Par contre = on the other hand.' },
      { en: 'Here it\'s hot, whereas there it used to rain', fr: 'Ici, il fait chaud, alors que là-bas, il pleuvait', alt: ['Ici, il fait chaud, mais là-bas, il pleuvait'], need: [/\bpleuvai/, 'Used to rain, so il pleuvait.'], hint: 'Join them with <b>alors que</b>' },
      { en: 'I prefer it here because it\'s quieter', fr: 'Je préfère ici parce que c\'est plus calme', alt: ['Je préfère être ici parce que c\'est plus calme', 'Je préfère ici parce que c\'est plus tranquille'], need: [/\bparce qu/, 'Join the two halves with parce que.'] },
    ] },
  { id: 'y', tab: 'tense', n: 'Nous allons or nous y allons?', sub: 'The tiny word "y", and why aller needs it', tease: 'One of these sounds unfinished. Do you know which?',
    cards: [
      { h: 'Aller always wants a place', p: 'In English you can just say "we\'re going". In French, aller feels unfinished until you say where. "Nous allons..." leaves people waiting for the rest.',
        ex: [['We\'re going to the beach', 'Nous allons à la plage.'], ['We\'re going to the cinema', 'Nous allons au cinéma.']] },
      { h: 'Already said the place? Use y', p: 'Y means "there". It stands in for the place, so you don\'t have to say it twice. That\'s the whole trick: nous y allons = we\'re going there.',
        ex: [['Are you going to the beach?', 'Vous allez à la plage ?'], ['Yes, we\'re going (there)', 'Oui, nous y allons.']],
        ask: { q: 'Someone asks "Vous allez au cinéma ?" You say yes, you\'re going.', opts: ['Oui, nous allons.', 'Oui, nous y allons.'], a: 1, why: 'The place has been said already, so y stands in for it. On its own, "nous allons" sounds cut off.' } },
      { h: 'It goes right before the verb', p: 'Not at the end like "there" in English. Je becomes j\' in front of it, and ne becomes n\'. If there are two verbs, y sits before the second one.',
        ex: [['I\'m going there', 'J\'y vais.'], ['I\'m not going', 'Je n\'y vais pas.'], ['I went there', 'J\'y suis allé(e).'], ['I\'m going to go there', 'Je vais y aller.']],
        ask: { q: 'How do you say "I\'m not going" (there)?', opts: ['Je ne vais pas y.', 'Je n\'y vais pas.'], a: 1, why: 'Y goes before the verb, and ne and pas wrap round both.' } },
      { h: 'When you don\'t need y', p: 'You\'ve named the place: nous allons à la plage. Or allons is only helping another verb: nous allons manger, "we\'re going to eat". And "I\'ll go" is just j\'irai, because y + irai is too hard to say.',
        ex: [['We\'re going to eat', 'Nous allons manger.'], ['I\'ll go tomorrow', 'J\'irai demain.']],
        ask: { q: 'Which one is right for "we\'re going to eat"?', opts: ['Nous allons manger.', 'Nous y allons manger.'], a: 0, why: 'Allons is helping manger here. There\'s no place to stand in for.' } },
      { h: 'The one you\'ll use every day', p: 'With friends, "on" takes over from "nous". So "on y va" is "let\'s go", and with a question in your voice, "shall we go?". Y also covers things after à: penser à quelque chose becomes j\'y pense.',
        ex: [['Let\'s go!', 'On y va !'], ['I\'m thinking about it', 'J\'y pense.']] },
    ],
    lines: [
      ['pr', 'We\'re going there now', 'nous', 'aller', 'maintenant', { o: 'y' }],
      ['pr', 'We\'re going to the beach', 'nous', 'aller', 'à la plage', { tip: 'You said where, so no y.' }],
      { en: 'Let\'s go!', fr: 'On y va !', alt: ['Allons-y', 'Allez, on y va'], need: [/\by\b|\bi va\b/, 'Without y it sounds unfinished: on y va.'], use: 'Allons-y works too.', hint: 'Use <b>on</b>, <b>y</b> and <b>aller</b>' },
      ['pr', 'Are you going? (to the party)', 'tu', 'aller', '?', { o: 'y', tip: 'The party\'s been mentioned, so y stands in for it.' }],
      ['pr', 'I\'m not going (there)', 'je', 'aller', '', { o: 'y', mid: 'pas' }],
      ['fp', 'We\'re going to eat', 'nous', 'manger', '', { tip: 'Allons is just helping manger, so no y.' }],
      ['pr', 'I go there every Saturday', 'je', 'aller', 'tous les samedis', { o: 'y' }],
      ['pc', 'We went there yesterday', 'on', 'aller', 'hier', { o: 'y' }],
      ['pc', 'I\'ve already been there', 'je', 'aller', '', { o: 'y', mid: 'déjà' }],
      ['fp', 'I\'m going to go there tomorrow', 'je', 'aller', 'demain', { o: 'y', tip: 'Two verbs, so y goes before the second one.' }],
      ['im', 'We used to go there every summer', 'on', 'aller', 'tous les étés', { o: 'y' }],
      ['pr', 'I\'m thinking about it', 'je', 'penser', '', { o: 'y', tip: 'Penser à something, so à + thing becomes y.' }],
    ] },
  { id: 'feel', n: 'Say how you feel, and why', sub: 'Thrilled, relieved, fed up, and "we don\'t have to any more"', tease: 'Could you say "I\'m thrilled because we don\'t have to take any more pictures"?',
    cards: [
      { h: 'Je suis + the feeling', p: 'Ravi(e) is thrilled. With friends you\'ll hear trop content(e) more, where trop means "so". For "I\'m so excited", say j\'ai hâte (I can\'t wait). Skip "excité(e)", it can sound a bit rude.',
        ex: [['I\'m thrilled', 'Je suis ravi(e).'], ['I\'m so happy', 'Je suis trop content(e).'], ['I\'m relieved', 'Je suis soulagé(e).'], ['I\'m annoyed', 'Je suis énervé(e).'], ['I\'m disappointed', 'Je suis déçu(e).']] },
      { h: 'Parce que, then a whole sentence', p: 'Say the feeling, then parce que, then what happened. Before il, elle or on it shortens to parce qu\'. If it\'s just a verb, use de: content(e) de partir, happy to leave.',
        ex: [['I\'m relieved because it\'s over', 'Je suis soulagé(e) parce que c\'est fini.'], ['I\'m happy to see you', 'Je suis content(e) de te voir.']],
        ask: { q: 'Finish it: Je suis content(e) ... on part demain.', opts: ['parce que', 'parce qu\''], a: 1, why: 'On starts with a vowel, so que shortens: parce qu\'on part.' } },
      { h: '"Don\'t have to" is not "on ne doit pas"', p: 'On ne doit pas means "we mustn\'t". For "we don\'t have to", say on n\'a pas besoin de, "we don\'t need to". On n\'est pas obligé(e)s de works too.',
        ex: [['We don\'t have to come', 'On n\'a pas besoin de venir.'], ['We mustn\'t come', 'On ne doit pas venir.']],
        ask: { q: 'It\'s Friday and there\'s no school tomorrow. "I don\'t have to get up early."', opts: ['Je ne dois pas me lever tôt.', 'Je n\'ai pas besoin de me lever tôt.'], a: 1, why: 'The first one says you\'re not allowed to get up early.' } },
      { h: 'Not any more: swap pas for plus', p: 'Ne... plus means not any more. Don\'t say the s in plus here. And after a "not", des shrinks to de: prendre des photos becomes plus besoin de prendre de photos.',
        ex: [['We don\'t have to take any more pictures', 'On n\'a plus besoin de prendre de photos.']] },
      { h: 'Now stick it together', p: 'Feeling, parce que, reason. That\'s all it is.',
        ex: [['I\'m thrilled because we don\'t have to take any more pictures', 'Je suis ravi(e) parce qu\'on n\'a plus besoin de prendre de photos.']] },
    ],
    lines: [
      { en: 'I\'m thrilled', fr: 'Je suis ravi(e)', alt: ['Je suis trop content(e)', 'Je suis super content(e)', 'Je suis très content(e)'], use: 'With friends, je suis trop content(e) is even more common.' },
      { en: 'I\'m relieved because it\'s over', fr: 'Je suis soulagé(e) parce que c\'est fini', alt: ['Je suis soulagé(e) parce que c\'est terminé'], need: [/\bparce qu/, 'Join the two halves with parce que.'] },
      { en: 'I\'m happy to see you', fr: 'Je suis content(e) de te voir', alt: ['Je suis content(e) de vous voir', 'Je suis ravi(e) de te voir'], use: 'Feeling + de + verb.' },
      { en: 'I\'m annoyed because the bus is late', fr: 'Je suis énervé(e) parce que le bus est en retard', alt: ['Ça m\'énerve parce que le bus est en retard'], need: [/\bparce qu/, 'Join the two halves with parce que.'], use: 'To be late = être en retard.' },
      { en: 'We don\'t have to come', fr: 'On n\'a pas besoin de venir', alt: ['On n\'est pas obligé(e)s de venir', 'On n\'a pas à venir', 'Nous n\'avons pas besoin de venir', 'Nous ne sommes pas obligé(e)s de venir'], watch: [/\b(doit|devons|dois) pas\b/, 'That says "we mustn\'t come". For "don\'t have to", use pas besoin de.'], need: [/\bpas\b/, 'Don\'t lose the pas.'], hint: 'Use <b>avoir besoin de</b>' },
      { en: 'I don\'t have to get up early', fr: 'Je n\'ai pas besoin de me lever tôt', alt: ['Je ne suis pas obligé(e) de me lever tôt', 'J\'ai pas à me lever tôt'], watch: [/\bdois pas\b/, 'That says "I mustn\'t get up early". For "don\'t have to", use pas besoin de.'], need: [/\bpas\b/, 'Don\'t lose the pas.'], hint: 'Use <b>avoir besoin de</b> and <b>se lever</b>' },
      { en: 'I\'m disappointed because we can\'t go', fr: 'Je suis déçu(e) parce qu\'on ne peut pas y aller', alt: ['Je suis déçu(e) parce que nous ne pouvons pas y aller'], need: [/\bpas\b/, 'Don\'t lose the pas.'], use: 'There\'s that y again, because aller wants a place.' },
      { en: 'We don\'t have to take any more pictures', fr: 'On n\'a plus besoin de prendre de photos', alt: ['On n\'a plus besoin de prendre des photos', 'On n\'a plus à prendre de photos', 'On n\'est plus obligé(e)s de prendre des photos', 'Nous n\'avons plus besoin de prendre de photos'], watch: [/\b(doit|devons) (plus|pas)\b/, 'That says "we mustn\'t". For "don\'t have to", use besoin de.'], need: [/\bplus?\b/, 'For "any more", swap pas for plus.'], use: 'You don\'t hear the s in plus.', hint: '<b>ne... plus</b> with <b>avoir besoin de</b>' },
      { en: 'I\'m thrilled because we don\'t have to take any more pictures', fr: 'Je suis ravi(e) parce qu\'on n\'a plus besoin de prendre de photos', alt: ['Je suis trop content(e) parce qu\'on n\'a plus besoin de prendre de photos', 'Je suis ravi(e) parce qu\'on n\'a plus à prendre de photos', 'Je suis ravi(e) parce qu\'on n\'est plus obligé(e)s de prendre des photos', 'Je suis ravi(e) parce que nous n\'avons plus besoin de prendre de photos'], watch: [/\b(doit|devons) (plus|pas)\b/, 'That says "we mustn\'t". For "don\'t have to", use besoin de.'], need: [/\bplus?\b/, 'For "any more", swap pas for plus.'], hint: 'Feeling, <b>parce qu\'on</b>, then <b>ne... plus besoin de</b>' },
      { en: 'I can\'t wait for the holidays', fr: 'J\'ai hâte d\'être en vacances', alt: ['Vivement les vacances', 'J\'ai trop hâte d\'être en vacances'], use: 'Avoir hâte de = to be looking forward to.' },
      { en: 'I\'m fed up', fr: 'J\'en ai marre', alt: ['J\'en ai assez'], use: 'Add de: j\'en ai marre de réviser, "I\'m fed up of revising".' },
    ] },
];

// Before or now? Two sentences that only differ by the tense: [who, verb, rest, now in English, before in English].
const EAR = [
  ['je', 'habiter', 'à la campagne', 'I live in the countryside', 'I used to live in the countryside'], ['il', 'neiger', 'en hiver', 'It snows in winter', 'It used to snow in winter'], ['je', 'avoir', 'un chat', 'I have a cat', 'I used to have a cat'],
  ['on', 'aller', 'à la plage le samedi', 'We go to the beach on Saturdays', 'We used to go to the beach on Saturdays'], ['ce', 'être', 'très calme', 'It\'s very quiet', 'It was very quiet'], ['tu', 'aimer', 'l\'école', 'You like school', 'You used to like school'],
  ['elle', 'travailler', 'dans une banque', 'She works in a bank', 'She used to work in a bank'], ['je', 'jouer', 'au foot avec mes amis', 'I play football with my friends', 'I used to play football with my friends'], ['il', 'faire', 'chaud', 'It\'s hot', 'It was hot'],
  ['ils', 'être', 'très gentils', 'They\'re very kind', 'They were very kind'], ['je', 'regarder', 'la télé le soir', 'I watch TV in the evening', 'I used to watch TV in the evening'], ['mes parents', 'parler', 'anglais à la maison', 'My parents speak English at home', 'My parents used to speak English at home'],
  ['on', 'manger', 'ensemble', 'We eat together', 'We used to eat together'], ['on', 'prendre', 'le bus', 'We take the bus', 'We used to take the bus'],
];

// Word cousins: a French word and its fancy English relative. Origins checked 23 Dec 2026 (CNRTL, Merriam-Webster, Etymonline).
const COUSINS = [
 {
  "id": "sky",
  "n": "Night and sky",
  "words": [
   {
    "fr": "la lune",
    "en": "the moon",
    "line": "La lune est pleine ce soir.",
    "le": "The moon is full tonight.",
    "note": "",
    "ew": "lunar",
    "say": "LOO-ner",
    "em": "to do with the moon",
    "ex": "We watched the lunar eclipse from the roof.",
    "ask": "What do you think Luna Lovegood's first name means?",
    "link": "Moon. Lune and lunar both come from luna, the Latin for moon. Lunatic does too, because people used to think the moon could send you mad.",
    "alt": []
   },
   {
    "fr": "l'étoile",
    "en": "the star",
    "line": "Je vois une étoile dans le ciel.",
    "le": "I can see a star in the sky.",
    "note": "É with an accent at the start. That accent is where an s used to be: estoile.",
    "ew": "constellation",
    "say": "kon-stuh-LAY-shun",
    "em": "a group of stars that makes a picture",
    "ex": "Orion is the easiest constellation to find.",
    "ask": "Can you find stella hiding inside constellation? What do you think it means?",
    "link": "Star. Con- means together, so a constellation is stars together. Étoile comes from stella as well.",
    "alt": [
     "une étoile"
    ]
   },
   {
    "fr": "la nuit",
    "en": "the night",
    "line": "Je lis toute la nuit.",
    "le": "I read all night.",
    "note": "You don't say the t.",
    "ew": "nocturnal",
    "say": "nok-TUR-nul",
    "em": "awake and busy at night",
    "ex": "Owls are nocturnal, so Hedwig sleeps in the day.",
    "ask": "When does a nocturnal animal wake up?",
    "link": "At night. Nuit and nocturnal both come from nox, Latin for night. The spell Nox puts your wand light out, so it goes dark like la nuit.",
    "alt": []
   },
   {
    "fr": "dormir",
    "en": "to sleep",
    "line": "Je veux dormir jusqu'à midi.",
    "le": "I want to sleep until midday.",
    "note": "",
    "ew": "dormant",
    "say": "DOR-munt",
    "em": "not active right now, but it could wake up",
    "ex": "The volcano has been dormant for 200 years.",
    "ask": "What is a dormant volcano doing?",
    "link": "Sleeping. Dormant is old French for sleeping, from dormir. It's basically a French word that English kept. You can see it in dormitory as well.",
    "alt": []
   }
  ]
 },
 {
  "id": "wild",
  "n": "Out in the wild",
  "words": [
   {
    "fr": "l'araignée",
    "en": "the spider",
    "line": "Il y a une araignée dans ma chambre !",
    "le": "There's a spider in my bedroom!",
    "note": "It's feminine: une araignée. One g, one n, then -ée.",
    "ew": "arachnid",
    "say": "uh-RAK-nid",
    "em": "the science word for spiders and their eight-legged relatives, like scorpions and ticks",
    "ex": "A scorpion isn't an insect, it's an arachnid.",
    "ask": "Ignore the l'. What are the first three letters of each word?",
    "link": "Both start with ara-. Araignée comes from the Latin word for spider and arachnid from the Greek one, and those two are probably the same old word. Think Aragog, the giant spider in Harry Potter. Same start again.",
    "alt": [
     "une araignée"
    ]
   },
   {
    "fr": "le loup",
    "en": "the wolf",
    "line": "Le loup hurle la nuit.",
    "le": "The wolf howls at night.",
    "note": "You don't say the p. It sounds like 'loo'.",
    "ew": "lupine",
    "say": "LOO-pine",
    "em": "like a wolf",
    "ex": "He gave a lupine grin, all teeth.",
    "ask": "Which Hogwarts teacher has a name that gives his secret away?",
    "link": "Professor Lupin. Loup and lupine both come from lupus, Latin for wolf. The silent p in loup is the one you can hear in lupine.",
    "alt": []
   },
   {
    "fr": "l'arbre",
    "en": "the tree",
    "line": "Le chat est dans l'arbre.",
    "le": "The cat is in the tree.",
    "note": "It ends in -bre, like octobre and novembre.",
    "ew": "arboreal",
    "say": "ar-BOR-ee-ul",
    "em": "living in trees, or to do with trees",
    "ex": "Sloths are arboreal, they hardly ever come down.",
    "ask": "Where would you look for an arboreal animal?",
    "link": "Up a tree. Arbre and arboreal both come from arbor, the Latin for tree.",
    "alt": [
     "un arbre"
    ]
   },
   {
    "fr": "l'hiver",
    "en": "the winter",
    "line": "En hiver, il fait froid.",
    "le": "In winter, it's cold.",
    "note": "It starts with a silent h, so it's l'hiver and en hiver.",
    "ew": "hibernate",
    "say": "HY-ber-nayt",
    "em": "to spend the winter in a deep sleep",
    "ex": "Hedgehogs hibernate until spring.",
    "ask": "When do hedgehogs hibernate?",
    "link": "In winter. Hiver and hibernate both come from the Latin for wintry. In French the b turned into a v: hiber, hiver.",
    "alt": []
   }
  ]
 },
 {
  "id": "body",
  "n": "Your body",
  "words": [
   {
    "fr": "le bras",
    "en": "the arm",
    "line": "J'ai mal au bras.",
    "le": "My arm hurts.",
    "note": "There's an s even for one arm: un bras, deux bras. You don't say it.",
    "ew": "embrace",
    "say": "im-BRAYSS",
    "em": "to hug someone, or to accept something happily",
    "ex": "He embraced the idea straight away.",
    "ask": "What do you put around someone when you hug them?",
    "link": "Your arms. Bras is hiding in the middle of em-bra-ce. It came into English from old French, and it means to take someone into your arms.",
    "alt": []
   },
   {
    "fr": "le poing",
    "en": "the fist",
    "line": "Il serre le poing.",
    "le": "He clenches his fist.",
    "note": "Poing with a g is a fist. Point with a t is a point.",
    "ew": "pugnacious",
    "say": "pug-NAY-shus",
    "em": "always ready for a fight",
    "ex": "Curley is pugnacious, he picks on anyone bigger than him.",
    "ask": "What does a pugnacious person want to use on you?",
    "link": "Their fists. Poing comes from pugnus, Latin for fist. The Latin verb for fight came from pugnus too, and that gave English pugnacious. It's made for Curley.",
    "alt": [
     "le point"
    ]
   },
   {
    "fr": "le pied",
    "en": "the foot",
    "line": "J'ai mal au pied.",
    "le": "My foot hurts.",
    "note": "You don't say the d.",
    "ew": "impede",
    "say": "im-PEED",
    "em": "to slow something down or get in its way",
    "ex": "Heavy snow impeded the rescue team.",
    "ask": "If someone tied your feet together, how fast would you go?",
    "link": "Not very. Impede comes from Latin for tying up the feet. Pied is from pes, pedis, the Latin for foot, and so are pedal and pedestrian. The silent d in pied is the d you hear in pedal.",
    "alt": []
   },
   {
    "fr": "la main",
    "en": "the hand",
    "line": "Lève la main.",
    "le": "Put your hand up.",
    "note": "It ends in -ain but it's feminine: la main.",
    "ew": "manuscript",
    "say": "MAN-yoo-skript",
    "em": "a book or document written by hand, or an author's copy before it's printed",
    "ex": "The library keeps a 900-year-old manuscript behind glass.",
    "ask": "Before printers, how did people make a book?",
    "link": "By hand. Manuscript is Latin for written by hand, and main comes from that same Latin word for hand, manus. Manual is another one.",
    "alt": []
   }
  ]
 },
 {
  "id": "bite",
  "n": "Bite, blood, drink, read",
  "words": [
   {
    "fr": "mordre",
    "en": "to bite",
    "line": "Attention, le chien peut mordre !",
    "le": "Careful, the dog might bite!",
    "note": "",
    "ew": "remorse",
    "say": "ri-MORSS",
    "em": "feeling really guilty about something you did",
    "ex": "He broke her phone and he was full of remorse.",
    "ask": "When you feel guilty, what does it keep doing to you?",
    "link": "It bites you again. Remorse is re- (again) plus the Latin for bite, and mordre comes from that same Latin verb.",
    "alt": []
   },
   {
    "fr": "le sang",
    "en": "the blood",
    "line": "Il y a du sang sur ta main.",
    "le": "There's blood on your hand.",
    "note": "You don't say the g.",
    "ew": "sanguine",
    "say": "SANG-gwin",
    "em": "cheerful and hopeful, even when things look bad",
    "ex": "She was sanguine about the test, even though she hadn't revised.",
    "ask": "Why would a word about blood end up meaning cheerful?",
    "link": "Doctors used to think your mood came from the liquids in your body, and people with lots of blood were confident and rosy. Sang and sanguine both come from the Latin for blood.",
    "alt": [
     "le sans",
     "le cent",
     "le sens"
    ]
   },
   {
    "fr": "boire",
    "en": "to drink",
    "line": "Je voudrais boire de l'eau.",
    "le": "I'd like to drink some water.",
    "note": "",
    "ew": "imbibe",
    "say": "im-BYBE",
    "em": "to drink something, or to soak up ideas",
    "ex": "She imbibed every word of the lesson.",
    "ask": "Which letter do boire and imbibe both have, and what are both of them about?",
    "link": "The b, and drinking. Boire comes from bibere, Latin for drink. Put im- (in) at the front and you get imbibe, to drink in. Beverage is from the same family.",
    "alt": []
   },
   {
    "fr": "lire",
    "en": "to read",
    "line": "J'aime lire au lit.",
    "le": "I like reading in bed.",
    "note": "",
    "ew": "legible",
    "say": "LEJ-uh-bul",
    "em": "clear enough to read",
    "ex": "Please make your handwriting legible.",
    "ask": "If nobody can read your writing, what isn't it?",
    "link": "Legible. Lire and legible both come from legere, Latin for read. Stick il- on the front and illegible means you can't read it.",
    "alt": [
     "lyre"
    ]
   }
  ]
 }
];
// ===== building the right answer =====
const SLOT = { je: 0, tu: 1, il: 2, elle: 2, on: 2, ce: 2, nous: 3, vous: 4, ils: 5, elles: 5, 'mes parents': 5 };
const vowel = (w) => /^[aeiouyhàâéèêîôûœ]/i.test(w);
const reflOf = (v) => /^s(e |')/.test(v);
const bare = (v) => v.replace(/^s(e |')/, '');
function verb(v) {
  const e = IRR[v] || IRR[bare(v)] || regER(bare(v));
  return { p: e[0], pp: e[1], f: e[2], etre: !!(e[3] || reflOf(v) || ETRE.includes(v)) };
}
function form(v, slot, t) {
  const e = verb(v);
  if (t === 'pr') return e.p[slot];
  const ends = ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'];
  if (t === 'im') {
    if (v === 'pleuvoir') return slot === 2 ? 'pleuvait' : '';
    let st = v === 'être' ? 'ét' : e.p[3].replace(/ons$/, '');
    if (slot === 3 || slot === 4) st = st.replace(/ge$/, 'g').replace(/ç$/, 'c');
    return st + ends[slot];
  }
  if (t === 'fs') return e.f + ['ai', 'as', 'a', 'ons', 'ez', 'ont'][slot];
  if (t === 'co') return e.f + ends[slot];
  return '';
}
function glue(ws) {                      // je + ai = j'ai
  const out = [];
  ws.filter(Boolean).forEach((w) => {
    const last = out[out.length - 1];
    if (last && /(^|\s)(je|ne|me|te|se|le|ce)$/.test(last) && vowel(w)) out[out.length - 1] = last.slice(0, -1) + "'" + w;
    else out.push(w);
  });
  return out.join(' ');
}
function agree(pp, who) {
  return pp + ({ je: '(e)', tu: '(e)', elle: 'e', on: '(e)s', nous: '(e)s', vous: '(e)(s)', ils: 's', elles: 'es', 'mes parents': 's' }[who] || '');
}
// The part that matters: who + verb, in tense t.
function chunk(who, v, t, x = {}, opt = {}) {
  const s = SLOT[who], e = verb(v), refl = reflOf(v) ? ['me', 'te', 'se', 'nous', 'vous', 'se'][s] : '';
  const neg = x.mid && /^(pas|jamais|rien|plus)\b/.test(x.mid), ne = neg && !opt.casual ? 'ne' : '', mid = x.mid || '', o = x.o || '';
  const inv = opt.inv ? who : '', sub = opt.inv || opt.bare ? '' : who;
  if (t === 'pc') {
    const etre = opt.swap ? !e.etre : e.etre;
    return glue([sub, ne, refl, o, form(etre ? 'être' : 'avoir', s, 'pr'), inv, mid, etre ? agree(e.pp, who) : e.pp]);
  }
  if (t === 'fp') return glue([sub, ne, form('aller', s, 'pr'), inv, mid, glue([refl, o, bare(v)])]);
  const f = form(v, s, t);
  return f ? glue([sub, ne, refl, o, f, inv, mid]) : '';
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
function build(t, L) {
  const [en, who, v, rest, x = {}] = L, c = chunk(who, v, t, x);
  const tail = rest ? (rest === '?' ? ' ?' : ' ' + rest) : '';
  let fr = cap((x.pre || '') + c + tail);
  if (!/[?!.]$/.test(fr)) fr += '.';
  return { id: 't:' + t + ':' + en.toLowerCase().replace(/[^a-z]+/g, '-').slice(0, 40), t, en, who, v, x, rest, chunk: c, fr, q: /\?$/.test(fr) };
}
const ITEMS = Object.entries(LINES).filter(([t]) => window.COURSE !== 7 || t === 'pr').flatMap(([t, l]) => l.map((L) => build(t, L)));
const PH = PHRASES.flatMap(([g, l]) => l.map(([en, fr, alt, use]) => ({ id: 'p:' + fr.toLowerCase().slice(0, 40), g, en, fr, alt, use, phrase: true })));
SCENES.filter((s) => window.COURSE !== 7 || ['meet', 'cafe'].includes(s.id)).forEach((s) => s.prep.forEach(([en, fr, alt]) => { const id = 'p:' + fr.toLowerCase().slice(0, 40); if (!PH.some((p) => p.id === id)) PH.push({ id, g: s.n, en, fr, alt, use: '', phrase: true, scene: s.id }); }));

LESSONS.forEach((l) => { l.items = l.lines.map((L) => Array.isArray(L) ? { ...build(L[0], L.slice(1)), g: l.id, id: 'l:' + build(L[0], L.slice(1)).id } : { ...L, id: 'l:' + L.fr.toLowerCase().slice(0, 60), g: l.id, phrase: true }); });
COUSINS.forEach((c) => { c.items = [
  ...c.words.map((w) => ({ id: 'c:' + w.fr, g: 'c:' + c.id, en: w.en, fr: w.fr, alt: w.alt, use: 'English cousin: ' + w.ew + ', ' + w.em + '.', phrase: true })),
  ...c.words.map((w) => ({ id: 'cs:' + w.fr, g: 'c:' + c.id, en: w.le, fr: w.line, alt: [], use: w.note, phrase: true }))]; });
const TAUGHT = (st) => [...LESSONS.filter((l) => st.met['l:' + l.id]), ...COUSINS.filter((c) => st.met['c:' + c.id])].flatMap((l) => l.id === 'me' ? mine(st) : l.items);   // these join the mix once learnt

// ===== listening: compare how things SOUND =====
// The mic can't hear the difference between parle and parles, so neither do we.
const NUM = ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize'];
const num = (n) => n <= 16 ? NUM[n] : n < 20 ? 'dix ' + NUM[n - 10] : n < 70 ? ['vingt', 'trente', 'quarante', 'cinquante', 'soixante'][Math.floor(n / 10) - 2] + (n % 10 ? (n % 10 === 1 ? ' et un' : ' ' + NUM[n % 10]) : '') : String(n);
function words(t) {
  return String(t || '').toLowerCase().replace(/\((e|s)\)/g, '').replace(/[’`´]/g, "'")
    .replace(/(\d+) ?h(eures?)?(?: ?(\d+))?\b/g, (m, a, b, c) => num(+a) + ' heures' + (c ? ' ' + num(+c) : ''))
    .replace(/\d+/g, (n) => num(+n)).replace(/œ/g, 'oe').replace(/[^a-zàâäçéèêëîïôöùûüÿ']+/g, ' ')
    .replace(/'/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/\bt (as|es|étais|avais|aurais|auras|seras)\b/g, 'tu $1').replace(/\b(j|je) suis\b|\bchuis\b/g, 'je suis')
    .replace(/(^|\s)(?<!il )y (a|avait|aura) /g, '$1il y $2 ')
    .split(' ').filter(Boolean);
}
const SMALL = { je: 'j', ne: 'n', me: 'm', te: 't', se: 's', le: 'l', de: 'd', ce: 's', c: 's', s: 's', que: 'k', qu: 'k', il: 'il', ils: 'il', elle: 'El', elles: 'El', y: 'i', a: 'a', 'à': 'a', as: 'a',
  est: 'E', es: 'E', et: 'E', ai: 'E', aie: 'E', les: 'lE', des: 'dE', mes: 'mE', tes: 'tE', ses: 'sE', ces: 'sE', eu: 'u', on: '4', tu: 'tu', la: 'la', 'là': 'la', un: '5', en: '3', plus: 'plu', tous: 'tu' };
function sound(w) {
  if (SMALL[w]) return SMALL[w];
  if (w.length === 1) return w;
  let end = '', m;
  if ((m = w.match(/^(.+?)(aient|ais|ait|ai|ez|ées|ée|és|é|et|êts?)$/)) || (w.length > 3 && (m = w.match(/^(.+)(er)$/)))) { w = m[1]; end = 'E'; }
  else if (w.length > 2 && (m = w.match(/^(.+?)(ent|es|e)$/))) { w = m[1]; if (!/[aeiouéèàâîôûy]$/.test(w) || /qu$|gu$/.test(w)) end = "'"; }
  else w = w.replace(/[sxtdzp]+$/, '');
  w = w.replace(/eau|au/g, 'o').replace(/ph/g, 'f').replace(/qu/g, 'k').replace(/ch/g, 'S').replace(/gn/g, 'N').replace(/^h/, '').replace(/ç/g, 's')
    .replace(/ou|oû/g, 'W').replace(/oi/g, 'wa').replace(/g(?=[eiéèêy])/g, 'j').replace(/je(?=[ao])/g, 'j').replace(/c(?=[eiéèêy])/g, 's').replace(/[cq]/g, 'k');
  if (end === 'E') w = w.replace(/je$/, 'j').replace(/g$/, 'j').replace(/k$/, 'k');
  w = w.replace(/(ain|ein|aim|in|im|un)(?![aeiouéèynm])/g, '5').replace(/(an|en|am|em)(?![aeiouéèynm])/g, '3').replace(/(on|om)(?![aeiouéèynm])/g, '4')
    .replace(/[éèêë]|ai|ei/g, 'E').replace(/[àâ]/g, 'a').replace(/[îïy]/g, 'i').replace(/[ôö]/g, 'o').replace(/[ûùü]/g, 'u').replace(/h/g, '').replace(/(.)\1/g, '$1');
  return w + end;
}
const keys = (t) => words(t).map(sound);
// Is needle in there, starting and ending on whole words? (The mic glues words together sometimes.)
function has(hay, needle) {
  const n = needle.join('');
  if (!n) return false;
  for (let i = 0; i < hay.length; i++) { let s = ''; for (let j = i; j < hay.length && s.length < n.length; j++) { s += hay[j]; if (s === n) return true; } }
  return false;
}
function lev(a, b) {
  const d = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const q = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } }
  return d[b.length];
}
const near = (a, b) => a === b || (Math.min(a.length, b.length) >= 4 && lev(a, b) <= 1);
function share(want, heard) {            // how much of it was there, 0 to 1
  if (!want.length) return 1;
  const left = [...heard];
  return want.filter((w) => { const i = left.findIndex((h) => near(w, h)); if (i < 0) return false; left.splice(i, 1); return true; }).length / want.length;
}
const SWAP = { tu: ['vous'], vous: ['tu'], on: ['nous'], nous: ['on'], ce: ['ça'] };
SLOT['ça'] = 2;
function shapes(it, t, opt = {}) {
  const whos = [it.who, ...(SWAP[it.who] || [])], out = [];
  [it.v, ...(it.x.alt || [])].forEach((v) => whos.forEach((w) => [false, true].forEach((casual) => {
    const o = { ...opt, casual };
    out.push(chunk(w, v, t, it.x, o));
    if (it.q && ['tu', 'vous', 'on'].includes(w)) out.push(chunk(w, v, t, it.x, { ...o, inv: true }));
  })));
  return [...new Set(out.filter(Boolean))];
}
const TWIN = { fp: 'fs', fs: 'fp' };
function judgeOne(it, said) {
  const h = keys(said);
  if (!h.length) return { ok: false, kind: 'none', said };
  if (it.phrase) {
    const p = plain(said);
    if (it.watch && it.watch[0].test(p)) return { ok: false, kind: 'watch', why: it.watch[1], score: 0.8, said };
    const all = [it.fr, ...it.alt], skip = keys((it.loose || []).join(' '));   // the mic can't spell every town, so names don't count
    const best = Math.max(...[...all, ...all.filter((f) => /\(e\)/.test(f)).map((f) => f.replace(/\(e\)/g, 'e'))].map((f) => { const k = keys(f).filter((x) => !skip.includes(x)); return Math.min(share(k, h), has(h, k) ? 1 : 0.95); }));
    if (best >= 0.6 && it.need && !it.need[0].test(p)) return { ok: false, kind: 'watch', why: it.need[1], score: 0.7, said };
    const lost = best >= 0.6 && (it.needs || []).find(([re]) => !re.test(p));
    if (lost) return { ok: false, kind: 'watch', why: lost[1], score: 0.7, said };
    return { ok: best >= 0.75, kind: best >= 0.75 ? 'right' : 'other', score: best, said };
  }
  const rest = share([...keys(it.x.pre || ''), ...keys(it.rest)], h);
  const hit = shapes(it, it.t).map(keys).filter((k) => has(h, k)).sort((a, b) => b.length - a.length)[0];
  // "j'ai eu faim" has "j'ai" in it, but it isn't "j'ai faim"
  const longer = hit && ['pc', 'fp'].find((t) => t !== it.t && shapes(it, t).map(keys).some((k) => k.length > hit.length && k.join('').startsWith(hit.join('')) && has(h, k)));
  if (longer) return { ok: false, kind: 'tense', got: longer, score: 0.7, said };
  if (hit) return { ok: true, kind: 'right', rest, score: 1 + rest, said };
  const tw = TWIN[it.t];
  if (tw && shapes(it, tw).some((c) => has(h, keys(c)))) return { ok: false, kind: 'twin', got: tw, score: 0.9, said };
  for (const t of ['pr', 'im', 'pc', 'co', 'fs', 'fp']) if (t !== it.t && shapes(it, t).some((c) => has(h, keys(c)))) return { ok: false, kind: 'tense', got: t, score: 0.7, said };
  if (it.t === 'pc' && shapes(it, 'pc', { swap: true }).some((c) => has(h, keys(c)))) return { ok: false, kind: 'aux', score: 0.6, said };
  if (it.x.mid && shapes({ ...it, x: { ...it.x, mid: '' } }, it.t).some((c) => has(h, keys(c)))) return { ok: false, kind: 'mid', score: 0.6, said };
  if (it.x.o && shapes({ ...it, x: { ...it.x, o: '' } }, it.t).some((c) => has(h, keys(c)))) return { ok: false, kind: 'obj', score: 0.6, said };
  if (!it.x.o && shapes({ ...it, x: { ...it.x, o: 'y' } }, it.t).some((c) => has(h, keys(c)))) return { ok: false, kind: 'extra', score: 0.6, said };
  const pp = keys(verb(it.v).pp);
  if (it.t === 'pc' && has(h, pp)) return { ok: false, kind: 'noaux', score: 0.5, said };
  for (const w of ['je', 'tu', 'il', 'nous', 'vous', 'ils']) { for (const o of [it.x.o || '', '']) { const f = chunk(w, it.v, it.t, { ...it.x, mid: '', o }, { bare: true }); if (f && has(h, keys(f))) return { ok: false, kind: 'person', score: 0.5, said }; } }
  if (has(h, keys(bare(it.v)))) return { ok: false, kind: 'inf', score: 0.4, said };
  return { ok: false, kind: 'other', score: 0.1 * rest, said };
}
function judge(it, said) {               // the mic offers a few guesses, take the kindest
  const all = (Array.isArray(said) ? said : [said]).filter(Boolean).map((s) => judgeOne(it, s));
  return all.sort((a, b) => (b.score || 0) - (a.score || 0))[0] || { ok: false, kind: 'none', said: '' };
}
function whyNot(it, r) {
  const T = TENSES[it.t], v = bare(it.v), pp = verb(it.v).pp;
  switch (r.kind) {
    case 'none': return 'I didn\'t hear anything that time.';
    case 'twin': return r.got === 'fs' ? 'People would get you! That was "will". For "going to", use aller + the verb.' : 'People would get you! That was "going to". For "will", change the end of the verb.';
    case 'tense': return `That was the ${TENSES[r.got].n.toLowerCase()} (${TENSES[r.got].en}). This one's the ${T.n.toLowerCase()} (${T.en}).`;
    case 'aux': return verb(it.v).etre ? `Right idea, wrong helper. ${cap(it.v)} takes être, not avoir.` : `Right idea, wrong helper. ${cap(it.v)} takes avoir, not être.`;
    case 'noaux': return `You've got "${pp}". It needs its helper in front: ${it.chunk}.`;
    case 'mid': return `The verb's right, but "${it.x.mid}" went missing.`;
    case 'obj': return `The verb's right. Don't forget the little "${it.x.o}" before it.`;
    case 'extra': return 'The verb\'s right, but leave out the y this time.';
    case 'person': return 'Right tense, but check who\'s doing it. Listen to the start.';
    case 'inf': return `That's the plain verb, "${v}". It still needs changing for this tense.`;
    default: return T.how;
  }
}
const plain = (t) => words(t).join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const EN = /\b(the|and|you|what|yes|please|want|would|hello|thanks|my name|with)\b/;
function gets(turn, said) {              // did the other person understand?
  const all = (Array.isArray(said) ? said : [said]).filter(Boolean);
  const hit = all.find((s) => turn[3].test(plain(s)));
  if (hit) return { ok: true, said: hit };
  const s = all[0] || '';
  return { ok: false, said: s, en: EN.test(plain(s)) };
}

// ===== remembering =====
const DAY = 864e5, GAPS = [0, 1, 3, 7, 14, 30, 60];
function mark(st, id, ok, helped, now) {
  const r = st.w[id] || { b: 0, n: 0, r: 0, x: 0 };
  const b = ok && !helped ? Math.min(6, r.b + 1) : ok ? Math.max(1, Math.min(r.b, 2)) : 0;
  st.w[id] = { b, n: r.n + 1, r: r.r + (ok ? 1 : 0), x: r.x + (ok ? 0 : 1), at: now, due: now + (b ? GAPS[b] * DAY - 3 * 36e5 : 6e5) };
}
const dueList = (st, list, now) => list.filter((i) => st.w[i.id] && st.w[i.id].due <= now).sort((a, b) => st.w[a.id].due - st.w[b.id].due);
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// Old ones due first (at most 6 in 10), then new ones, taking turns round the tenses.
function deal(st, list, n, now) {
  const due = dueList(st, list, now), out = due.slice(0, Math.ceil(n * 0.6)), rest = [];
  const by = {};
  shuffle(list.filter((i) => !st.w[i.id])).forEach((i) => (by[i.t || i.g] = by[i.t || i.g] || []).push(i));
  let ks = shuffle(Object.keys(by));
  while (ks.length) { ks.forEach((k) => rest.push(by[k].shift())); ks = ks.filter((k) => by[k].length); }
  const more = [...rest, ...due.slice(out.length), ...shuffle(list.filter((i) => st.w[i.id] && st.w[i.id].due > now)).sort((a, b) => st.w[a.id].b - st.w[b.id].b)];
  for (const i of more) { if (out.length >= n) break; if (!out.includes(i)) out.push(i); }
  return shuffle(out);
}
function blend(a, b) {                   // two saves of the same person: newest wins, card by card
  a = a || {}; b = b || {};
  const w = { ...(a.w || {}) };
  Object.entries(b.w || {}).forEach(([k, v]) => { if (!w[k] || (v.at || 0) > (w[k].at || 0)) w[k] = v; });
  const max = (x, y) => { const o = { ...(x || {}) }; Object.entries(y || {}).forEach(([k, v]) => { o[k] = Math.max(o[k] || 0, v); }); return o; };
  const me = ((b.me || {}).at || 0) > ((a.me || {}).at || 0) ? b.me : a.me;
  return { ...(me ? { me } : {}), w, scenes: max(a.scenes, b.scenes), met: max(a.met, b.met), said: Math.max(a.said || 0, b.said || 0) };
}
// ===== a general introduction: where you used to live, where you live now =====
// The app only ships made-up people. Someone's own details are typed in and kept in their save (st.me), never in this file.
// [English, French, kind]: f = la (en, de la), v = l' (en, de l'), m = le (au, du), p = les (aux, des), n = no "the" (à, de)
const LANDS = `Albania|Albanie|v;Algeria|Algérie|v;Argentina|Argentine|v;Armenia|Arménie|v;Australia|Australie|v;Austria|Autriche|v;Bahrain|Bahreïn|n;Bangladesh|Bangladesh|m;Belgium|Belgique|f;Bosnia|Bosnie|f;Brazil|Brésil|m;Bulgaria|Bulgarie|f;Cameroon|Cameroun|m;Canada|Canada|m;Chile|Chili|m;China|Chine|f;Colombia|Colombie|f;Congo|Congo|m;Croatia|Croatie|f;Cuba|Cuba|n;Cyprus|Chypre|n;Czech Republic|République tchèque|f;Denmark|Danemark|m;Egypt|Égypte|v;England|Angleterre|v;Ethiopia|Éthiopie|v;Finland|Finlande|f;France|France|f;Germany|Allemagne|v;Ghana|Ghana|m;Greece|Grèce|f;Hungary|Hongrie|f;Iceland|Islande|v;India|Inde|v;Indonesia|Indonésie|v;Iran|Iran|v;Iraq|Irak|v;Ireland|Irlande|v;Italy|Italie|v;Ivory Coast|Côte d'Ivoire|f;Jamaica|Jamaïque|f;Japan|Japon|m;Jordan|Jordanie|f;Kenya|Kenya|m;Kuwait|Koweït|m;Lebanon|Liban|m;Libya|Libye|f;Luxembourg|Luxembourg|m;Madagascar|Madagascar|n;Malaysia|Malaisie|f;Malta|Malte|n;Mauritius|Maurice|n;Mexico|Mexique|m;Morocco|Maroc|m;Nepal|Népal|m;Netherlands|Pays-Bas|p;New Zealand|Nouvelle-Zélande|f;Nigeria|Nigeria|m;Northern Ireland|Irlande du Nord|v;Norway|Norvège|f;Oman|Oman|n;Pakistan|Pakistan|m;Palestine|Palestine|f;Peru|Pérou|m;Philippines|Philippines|p;Poland|Pologne|f;Portugal|Portugal|m;Qatar|Qatar|m;Romania|Roumanie|f;Russia|Russie|f;Rwanda|Rwanda|m;Saudi Arabia|Arabie saoudite|v;Scotland|Écosse|v;Senegal|Sénégal|m;Serbia|Serbie|f;Singapore|Singapour|n;Somalia|Somalie|f;South Africa|Afrique du Sud|v;South Korea|Corée du Sud|f;Spain|Espagne|v;Sri Lanka|Sri Lanka|m;Sudan|Soudan|m;Sweden|Suède|f;Switzerland|Suisse|f;Syria|Syrie|f;Tanzania|Tanzanie|f;Thailand|Thaïlande|f;Tunisia|Tunisie|f;Turkey|Turquie|f;Uganda|Ouganda|v;Ukraine|Ukraine|v;United Arab Emirates|Émirats arabes unis|p;United Kingdom|Royaume-Uni|m;United States|États-Unis|p;Vietnam|Vietnam|m;Wales|pays de Galles|m;Yemen|Yémen|m;Zambia|Zambie|f;Zimbabwe|Zimbabwe|m`.split(';').map((x) => x.split('|'));
const LAND_AKA = { usa: 'United States', us: 'United States', america: 'United States', uk: 'United Kingdom', 'great britain': 'United Kingdom', britain: 'United Kingdom', uae: 'United Arab Emirates', ksa: 'Saudi Arabia', holland: 'Netherlands', korea: 'South Korea', 'the netherlands': 'Netherlands', 'the philippines': 'Philippines', 'the uk': 'United Kingdom', 'the us': 'United States', 'the usa': 'United States', 'the uae': 'United Arab Emirates' };
// Big cities with their own French name.
const TOWNS = Object.fromEntries("Algiers|Alger;Athens|Athènes;Baghdad|Bagdad;Barcelona|Barcelone;Beijing|Pékin;Beirut|Beyrouth;Brussels|Bruxelles;Cairo|Le Caire;Cape Town|Le Cap;Copenhagen|Copenhague;Damascus|Damas;Dubai|Dubaï;Edinburgh|Édimbourg;Florence|Florence;Geneva|Genève;Havana|La Havane;Jerusalem|Jérusalem;Kuwait City|Koweït;Lisbon|Lisbonne;London|Londres;Manila|Manille;Mecca|La Mecque;Mexico City|Mexico;Montreal|Montréal;Moscow|Moscou;Munich|Munich;Muscat|Mascate;New Delhi|New Delhi;New Orleans|La Nouvelle-Orléans;Philadelphia|Philadelphie;Quebec City|Québec;Riyadh|Riyad;Rome|Rome;Seoul|Séoul;Singapore|Singapour;Tehran|Téhéran;The Hague|La Haye;Tunis|Tunis;Venice|Venise;Vienna|Vienne;Warsaw|Varsovie".split(';').map((x) => { const [a, b] = x.split('|'); return [a.toLowerCase(), b]; }));
const tidy = (s) => { s = String(s || '').replace(/[<>&"|]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40); if (s && s === s.toLowerCase()) s = s.replace(/(^|[ -])(\S)/g, (x, a, b) => a + b.toUpperCase()); return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''; };
const town = (s) => TOWNS[tidy(s).toLowerCase()] || tidy(s);
const land = (s) => { const k = tidy(s).toLowerCase(), n = (LAND_AKA[k] || k).toLowerCase(), p = plain(k); return LANDS.find((l) => l[0].toLowerCase() === n || plain(l[1]) === p) || null; };
const starts = (w) => /^[aeiouàâéèêëîïôûœ]/i.test(w);
const toTown = (c) => /^Le /.test(c) ? 'au ' + c.slice(3) : /^La /.test(c) ? 'à la ' + c.slice(3) : /^Les /.test(c) ? 'aux ' + c.slice(4) : 'à ' + c;
const ofTown = (c) => /^Le /.test(c) ? 'du ' + c.slice(3) : /^La /.test(c) ? 'de la ' + c.slice(3) : /^Les /.test(c) ? 'des ' + c.slice(4) : (starts(c) ? 'd\'' : 'de ') + c;
const ofLand = (l) => ({ f: 'de la ', v: 'de l\'', m: 'du ', p: 'des ', n: starts(l[1]) ? 'd\'' : 'de ' }[l[2]]) + l[1];
const inLand = (l) => ({ f: 'en ', v: 'en ', m: 'au ', p: 'aux ', n: 'à ' }[l[2]]) + l[1];
const SIDES = { n: ['north', 'nord'], s: ['south', 'sud'], e: ['east', 'est'], w: ['west', 'ouest'], c: ['middle', 'centre'] };
const enLand = (l) => (l[2] === 'p' || /^(United|Czech)/.test(l[0]) ? 'the ' : '') + l[0];
// Where in the country: "dans le sud du Portugal", or just "au Portugal".
function spot(side, country) {
  const l = land(country);
  if (!l) return null;
  const s = SIDES[side];
  return s ? { en: `in the ${s[0]} of ${enLand(l)}`, fr: `dans le ${s[1]} ${ofLand(l)}`, alt: s[1] === 'centre' ? `au centre ${ofLand(l)}` : `au ${s[1]} ${ofLand(l)}` } : { en: 'in ' + enLand(l), fr: inLand(l) };
}
const SKY = {   // then, now
  snow: ['it used to snow', 'il neigeait', /neigeai/, 'it snows', 'il neige'], cold: ['it was cold', 'il faisait froid', /faisai/, 'it\'s cold', 'il fait froid'], hot: ['it was hot', 'il faisait chaud', /faisai/, 'it\'s hot', 'il fait chaud'],
  rain: ['it used to rain a lot', 'il pleuvait beaucoup', /pleuvai/, 'it rains a lot', 'il pleut beaucoup'], nice: ['the weather was nice', 'il faisait beau', /faisai/, 'the weather\'s nice', 'il fait beau'],
};
const TONGUES = { ar: ['Arabic', 'arabe'], en: ['English', 'anglais'], fr: ['French', 'français'], es: ['Spanish', 'espagnol'], de: ['German', 'allemand'], no: ['Norwegian', 'norvégien'], ur: ['Urdu', 'ourdou'], hi: ['Hindi', 'hindi'], zh: ['Chinese', 'chinois'] };
// A made-up person, for anyone who hasn't filled theirs in.
const SAMPLE = { name: 'Alex', age: '15', c1: 'Nice', near: 'Cannes', s1: 's', l1: 'France', y1: '6', like: 'love', sch: 'both', b1: 'lots', w1: 'nice', f1: 'lots', c2: 'Oslo', s2: 's', l2: 'Norway', y2: '2', b2: 'few', bt: 'kids', lang: 'no', w2: 'snow', f2: 'less' };
const yrs = (n) => { n = Math.round(+n); return n > 0 && n < 100 ? n : 0; };
const aYear = (n) => n === 1 ? ['a year', 'un an'] : [n + ' years', n + ' ans'];
// Their details in, their own introduction out: one item per sentence, in four parts.
function intro(m) {
  const out = [], add = (part, k, en, fr, x = {}) => out.push({ id: 'me:' + k, k, part, g: 'me', en, fr, alt: [], use: '', phrase: true, cue: en, ...x });
  const name = tidy(m.name), age = yrs(m.age), c1 = town(m.c1), c2 = town(m.c2), near1 = town(m.near), p1 = spot(m.s1, m.l1), p2 = spot(m.s2, m.l2), y1 = yrs(m.y1), y2 = yrs(m.y2);
  const e1 = tidy(m.c1), e2 = tidy(m.c2), eN = tidy(m.near);
  const THEN = 'Used to = imparfait.', faded = (re, ex) => [re, `That's how things used to be, so use the imparfait: ${ex}.`];
  if (name) add('hi', 'name', `My name's ${name}`, `Je m'appelle ${name}.`, { alt: [`Moi, c'est ${name}`], loose: [name], cue: 'your name' });
  if (age) add('hi', 'age', `I'm ${age}`, `J'ai ${age} ans.`, { use: 'You "have" your age in French: j\'ai, not je suis.', watch: [/\bje suis\b/, 'In French you "have" your age: j\'ai.'], cue: 'your age' });
  if (c1) add('then', 'then', `Before, I used to live in ${e1}`, `Avant, j'habitais ${toTown(c1)}.`, { alt: [`J'habitais ${toTown(c1)} avant`, `Avant, je vivais ${toTown(c1)}`], loose: [c1], needs: [faded(/\b(habitai|vivai)/, 'j\'habitais')], use: THEN + ' Je vivais works too.', hint: 'Start with <b>Avant, j\'habitais...</b>', cue: 'where you used to live' });
  if (near1 || p1) {
    const n = near1 && `près ${ofTown(near1)}`, bits = [n, p1 && p1.fr].filter(Boolean).join(', '), ens = [near1 && 'close to ' + eN, p1 && p1.en].filter(Boolean).join(', ');
    add('then', 'where', `It's ${ens}`, `C'est ${bits}.`, { alt: p1 && p1.alt ? [`C'est ${[n, p1.alt].filter(Boolean).join(', ')}`] : [], loose: [near1].filter(Boolean), use: near1 ? 'Près always needs de. The place is still there, so it\'s c\'est, not c\'était.' : 'The place is still there, so c\'est, not c\'était.', cue: near1 && p1 ? 'what it\'s near, and which part of the country' : near1 ? 'what it\'s near' : 'where that is' });
  }
  if (c1 && y1) add('then', 'dur', `I lived there for ${aYear(y1)[0]}`, `J'y ai habité pendant ${aYear(y1)[1]}.`, { alt: [`J'ai habité là-bas pendant ${aYear(y1)[1]}`, `J'ai vécu là-bas pendant ${aYear(y1)[1]}`, `J'y ai vécu pendant ${aYear(y1)[1]}`, `J'ai habité là-bas ${aYear(y1)[1]}`], watch: [/\bdepuis\b/, 'Depuis is for things that are still going on. This is over, so pendant.'], use: 'It\'s finished and you\'re counting the years, so passé composé + pendant. Y = there.', hint: 'Use <b>y</b>, <b>avoir</b> and <b>pendant</b>', cue: 'how long for' });
  if (m.like) add('life', 'like', ...{
    love: ['I loved living there', 'J\'adorais vivre là-bas.', { alt: ['J\'adorais habiter là-bas', 'J\'adorais y vivre', 'J\'adorais y habiter', 'J\'ai adoré vivre là-bas', 'J\'adorais cet endroit', 'J\'aimais beaucoup vivre là-bas'], needs: [faded(/\b(adorai|aimai|ai adore)/, 'j\'adorais')] }],
    ok: ['I liked living there', 'J\'aimais bien vivre là-bas.', { alt: ['J\'aimais bien habiter là-bas', 'J\'aimais bien y vivre', 'J\'aimais vivre là-bas'], needs: [faded(/\baimai/, 'j\'aimais')] }],
    no: ['I didn\'t really like living there', 'Je n\'aimais pas trop vivre là-bas.', { alt: ['J\'aimais pas trop vivre là-bas', 'Je n\'aimais pas vraiment vivre là-bas', 'Je n\'aimais pas trop habiter là-bas'], needs: [faded(/\baimai/, 'je n\'aimais pas')] }],
  }[m.like] || []);
  if (out.length && out[out.length - 1].k === 'like') Object.assign(out[out.length - 1], { use: 'Là-bas = over there.', cue: 'what you thought of it' });
  const S = { prim: ['primary school', 'à l\'école primaire'], mid: ['middle school', 'au collège'], both: ['primary school and middle school', 'à l\'école primaire et au collège'] }[m.sch];
  if (S) add('life', 'sch', `I went to ${S[0]} there`, `Je suis allé(e) ${S[1]} là-bas.`, { alt: [`J'allais ${S[1]} là-bas`, `J'y allais ${S[1]}`, `Là-bas, je suis allé(e) ${S[1]}`], use: 'Finished, so passé composé, and aller takes être.', watch: [/\bai alle\b/, 'Aller takes être: je suis allé(e).'], cue: 'which schools you went to' });
  const shop = [/\blibrairie/, 'Careful, a librairie is a bookshop. A library is une bibliothèque.'];
  if (m.b1) { const b = m.b1 === 'lots' ? ['lots of', 'beaucoup de'] : ['very few', 'très peu de'];
    add('life', 'b1', `There was a library with ${b[0]} books`, `Il y avait une bibliothèque avec ${b[1]} livres.`, { watch: shop, needs: [faded(/\bavait\b/, 'il y avait')], use: 'Il y avait = there was, or there were. After beaucoup and peu it\'s always de.', hint: 'Start with <b>Il y avait...</b>', cue: 'the library' }); }
  if (c2) { const x = p2 ? ', ' + p2.fr : '';
    add('now', 'now', `But now I live in ${e2}${p2 ? ', ' + p2.en : ''}`, `Mais maintenant, j'habite ${toTown(c2)}${x}.`, { alt: [`Mais maintenant, je vis ${toTown(c2)}${x}`, ...(p2 && p2.alt ? [`Mais maintenant, j'habite ${toTown(c2)}, ${p2.alt}`] : [])], loose: [c2], watch: [/\bhabitai[st]/, 'That\'s "used to live". For now, it\'s j\'habite.'], use: 'Still true, so back to the present.', cue: 'where you live now' }); }
  if (c2 && y2) add('now', 'since', `I've lived here for ${aYear(y2)[0]}`, `J'habite ici depuis ${aYear(y2)[1]}.`, { alt: [`Je vis ici depuis ${aYear(y2)[1]}`, `Ça fait ${aYear(y2)[1]} que j'habite ici`], watch: [/\bai (habite|vecu)\b|\bpendant\b/, 'You still live here, so it\'s the present with depuis: j\'habite ici depuis...'], use: 'English says "have lived", French says "I live here since".', hint: '<b>Present</b> tense + <b>depuis</b>', cue: 'how long you\'ve been here' });
  if (m.b2) { const b = m.b2 === 'lots' ? ['has lots of', 'beaucoup de'] : ['has very few', 'très peu de'];
    add('now', 'b2', `Here, the library ${b[0]} books`, `Ici, la bibliothèque a ${b[1]} livres.`, { alt: [`Ici, il y a ${b[1]} livres à la bibliothèque`, `Ici, la bibliothèque avait ${b[1]} livres`, `Ici, à la bibliothèque, il y a ${b[1]} livres`], watch: shop, use: 'Très peu de = very few.', cue: 'the library here' });
    const L = TONGUES[m.lang], kids = m.bt === 'kids', E = [kids && 'for children', L && 'in ' + L[0]].filter(Boolean), F = [kids && 'pour les enfants', L && 'en ' + L[1]].filter(Boolean);
    if (E.length) add('now', 'bt', `They're mostly ${E.join(' or ')}`, `Ils sont surtout ${F.join(' ou ')}.`, { alt: [`C'est surtout ${F.join(' ou ')}`, `Ils étaient surtout ${F.join(' ou ')}`, `Ce sont surtout des livres ${F.join(' ou ')}`], use: 'Surtout = mostly. Languages take en: en français.', cue: 'what the books are like' }); }
  const a = SKY[m.w1], b = SKY[m.w2];
  if (a && b) { const same = m.w1 === m.w2;
    add('cmp', 'wx', same ? `There, ${a[0]}, and here too` : `There, ${a[0]}, but here ${b[3]}`, same ? `Là-bas, ${a[1]}, et ici aussi.` : `Là-bas, ${a[1]}, mais ici, ${b[4]}.`, { needs: [faded(a[2], a[1])], use: 'Imparfait for there, present for here.', hint: 'Start with <b>Là-bas...</b>, then <b>mais ici...</b>', cue: 'the weather, there and here' }); }
  if (m.f1) add('cmp', 'f1', ...(m.f1 === 'lots' ? ['I had lots of friends there', 'J\'avais beaucoup d\'amis là-bas.', { alt: ['J\'avais plein d\'amis là-bas', 'Là-bas, j\'avais beaucoup d\'amis'] }] : ['I didn\'t have many friends there', 'Je n\'avais pas beaucoup d\'amis là-bas.', { alt: ['J\'avais pas beaucoup d\'amis là-bas', 'Là-bas, je n\'avais pas beaucoup d\'amis'] }]));
  if (m.f1) Object.assign(out[out.length - 1], { needs: [faded(/\bavais?t?\b/, 'j\'avais')], use: 'Beaucoup de, then d\' before a vowel.', cue: 'your friends there' });
  if (m.f1 && m.f2) add('cmp', 'f2', ...{
    less: ['Now I don\'t have as many', 'Maintenant, j\'en ai moins.', { alt: ['Maintenant, j\'ai moins d\'amis', 'Maintenant, je n\'en ai pas autant', 'Maintenant, j\'en ai pas autant', 'Maintenant, je n\'ai pas autant d\'amis'], watch: [/\bplus\b/, 'Plus is more. For fewer, use moins.'], use: 'En = of them. "I have fewer of them."', hint: 'Use <b>en</b> and <b>moins</b>' }],
    more: ['Now I have more', 'Maintenant, j\'en ai plus.', { alt: ['Maintenant, j\'ai plus d\'amis', 'Maintenant, j\'en ai davantage'], watch: [/\bmoins\b/, 'Moins is fewer. For more, use plus, and say the s.'], use: 'Say the s in plus here. Without it, people hear "I don\'t have any left".', hint: 'Use <b>en</b> and <b>plus</b>' }],
    same: ['Now I have just as many', 'Maintenant, j\'en ai autant.', { alt: ['Maintenant, j\'ai autant d\'amis'], use: 'Autant = as many. En = of them.', hint: 'Use <b>en</b> and <b>autant</b>' }],
  }[m.f2]);
  if (m.f1 && m.f2) out[out.length - 1].cue = 'your friends now';
  add('cmp', 'you', 'And you, where did you live before?', 'Et toi, tu habitais où avant ?', { alt: ['Et toi, où est-ce que tu habitais avant ?', 'Et vous, vous habitiez où avant ?', 'Et toi, tu vivais où avant ?'], use: 'Ask it back and it turns into a conversation.', cue: 'ask them the same thing' });
  return out;
}
const PARTS = [['hi', 'Hello'], ['then', 'Before'], ['life', 'What it was like'], ['now', 'Now'], ['cmp', 'Then and now']];
const mine = (st) => intro(st.me && st.me.c1 && st.me.c2 ? st.me : SAMPLE);
LESSONS.find((l) => l.id === 'me').items = intro(SAMPLE);
// Was this sentence somewhere in a longer bit of talking? Look through a window about its size.
function inside(it, said) {
  const p = plain(said), h = keys(said), skip = keys((it.loose || []).join(' '));
  if ((it.needs || []).some(([re]) => !re.test(p))) return false;
  return [it.fr, ...it.alt].some((f) => {
    const k = keys(f).filter((x) => !skip.includes(x)), n = k.length + skip.length + 3;
    for (let i = 0; i === 0 || i < h.length - k.length + 2; i++) if (share(k, h.slice(i, i + n)) >= 0.75) return true;
    return false;
  });
}
// ===== voice out =====
let voice = null, sayTok = 0, keepU = null;
function pickVoice() {
  try {
    const all = speechSynthesis.getVoices().filter((v) => /^fr/i.test(v.lang));
    const rank = (v) => (/fr.FR/i.test(v.lang) ? 4 : 0) + (/natural|online|google|premium|enhanced/i.test(v.name) ? 3 : 0) + (/hortense|compact/i.test(v.name) ? -1 : 0);
    voice = all.sort((a, b) => rank(b) - rank(a))[0] || null;
  } catch (e) { voice = null; }
}
if (window.speechSynthesis) { pickVoice(); try { speechSynthesis.addEventListener('voiceschanged', pickVoice); } catch (e) { /* old browser */ } }
const spoken = (t) => t.replace(/\((e|s)\)/g, '').replace(/<[^>]+>/g, '').replace(/\s*\/\s*/g, ', ').replace(/\.\.\./g, '').trim();
function talk(t, o = {}) {
  const tok = ++sayTok, end = () => { if (tok === sayTok) { sayTok++; o.end && o.end(); } };
  if (!window.speechSynthesis) { setTimeout(end, 300); return; }
  try {
    const u = keepU = new SpeechSynthesisUtterance(spoken(t));
    u.lang = o.en ? 'en-GB' : 'fr-FR'; if (voice && !o.en) u.voice = voice;
    u.rate = o.slow ? 0.6 : o.rate || 0.95; u.pitch = o.pitch || 1;
    u.onend = end; u.onerror = end;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
    setTimeout(end, 2500 + spoken(t).length * (o.slow ? 190 : 120));   // some phones never say they've finished
  } catch (e) { end(); }
}
function hush() { sayTok++; try { speechSynthesis.cancel(); } catch (e) { /* fine */ } }

// ===== voice in =====
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null, noMic = SR ? '' : 'This browser can\'t listen (Chrome and Edge can). Say it out loud, then check yourself.';
function deaf() { const r = rec; rec = null; if (r) { try { r.abort(); } catch (e) { /* already off */ } } }
function listen(on, long) {
  deaf(); hush();
  const r = new SR(); rec = r;
  let got = null, live = '', err = '';
  r.lang = 'fr-FR'; r.interimResults = true; r.maxAlternatives = 3; r.continuous = !!long;
  r.onstart = () => rec === r && on.start && on.start();
  r.onresult = (e) => {
    if (rec !== r) return;
    const res = e.results[e.results.length - 1];
    const before = [...e.results].slice(0, -1).filter((x) => x.isFinal).map((x) => x[0].transcript).join(' ');
    live = (long && before && !res[0].transcript.startsWith(before) ? before + ' ' : '') + res[0].transcript;
    if (res.isFinal) {
      got = [...res].map((a) => a.transcript);
      if (before && !live.startsWith(before)) got = [...got.map((g) => before + ' ' + g), ...got];   // laptops send it in bits
    }
    on.live && on.live(live);
  };
  r.onerror = (e) => { err = e.error; };
  r.onend = () => {
    if (rec !== r) return;
    rec = null;
    if (got || live) return on.done(got || [live]);
    if (err === 'not-allowed') noMic = 'The mic is blocked for this page. Tap the lock by the web address to allow it. For now, say it out loud and check yourself.';
    else if (['network', 'service-not-allowed', 'language-not-supported', 'audio-capture'].includes(err)) noMic = navigator.onLine === false || err === 'network' ? 'Listening needs internet. Say it out loud and check yourself.' : 'The mic isn\'t working here. Say it out loud and check yourself.';
    on.fail && on.fail(err || 'no-speech');
  };
  try { r.start(); } catch (e) { rec = null; on.fail && on.fail('start'); }
}
function quiet() { deaf(); hush(); }
window.addEventListener('online', () => { if (/internet/.test(noMic)) noMic = ''; });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') quiet(); });

// ===== bits =====
const ICO = {
  mic: '<path d="M12 15a3.5 3.5 0 0 0 3.5-3.5v-6a3.5 3.5 0 0 0-7 0v6A3.5 3.5 0 0 0 12 15Z"/><path d="M6 11.5a6 6 0 0 0 12 0M12 17.5V21M9 21h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  ear: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  back: '<path d="M14.5 5 8 12l6.5 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  ok: '<path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
};
const ico = (n) => `<svg viewBox="0 0 24 24" width="1.25em" height="1.25em" fill="currentColor" aria-hidden="true">${ICO[n]}</svg>`;
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/ ([?!:])/g, '\u00a0$1');   // no lonely ? on a new line
const CSS = `
.spk{--sa:var(--spk-a,#6E2585);--son:var(--spk-on,#FFCB05);--ssoft:var(--spk-soft,#f3ecf8);--sline:var(--spk-line,#BDABCC);--stx:var(--spk-tx,#2a2238);--smu:var(--spk-mu,#6b5a78);--scard:var(--spk-card,#fff);
 --sok:#2f7a3f;--sokb:color-mix(in srgb,#4caf50 16%,var(--scard));--sno:#b3452f;--snob:color-mix(in srgb,#e8704f 16%,var(--scard));color:var(--stx);text-align:left;max-width:660px;margin:0 auto;font-size:16px;line-height:1.45}
.spk [hidden]{display:none!important}.spk *{box-sizing:border-box}.spk h2,.spk h3,.spk p{margin:0}.spk h3{font-size:16px;font-weight:700;margin:20px 0 8px;color:var(--stx)}
.spk button{font-family:inherit;cursor:pointer;touch-action:manipulation}
.spk .st{display:flex;align-items:center;gap:12px;margin-bottom:14px}.spk .st h2{flex:1;font-size:21px;line-height:1.2;color:var(--stx)}
.spk .sic{width:42px;height:42px;flex:none;border-radius:50%;border:0;box-shadow:none;background:var(--ssoft);color:var(--sa);display:inline-flex;align-items:center;justify-content:center;padding:0;font-size:17px}
.spk .sb{border:0;border-radius:999px;min-height:46px;padding:10px 20px;font-size:16px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;gap:8px;background:var(--ssoft);color:var(--sa);box-shadow:none;transition:filter .15s}
.spk .sb.go{background:var(--sa);color:var(--son)}.spk .sb.ln{background:none;min-height:42px;padding:8px 12px;font-size:15px;color:var(--smu);text-decoration:underline;text-underline-offset:3px;text-decoration-color:var(--sline)}
.spk button:hover{filter:brightness(.95);transform:none}.spk button:focus-visible{outline:3px solid var(--sa);outline-offset:2px}
.spk .srow{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.spk .srow.mid{justify-content:center}
.spk .tabs{margin-bottom:12px;gap:6px}.spk .tabs .c{padding:7px 12px}@media (max-width:420px){.spk .tabs .c{padding:7px 9.5px;font-size:14px}}.spk .sbt{color:var(--smu);font-size:15px;margin:0 0 10px}.spk .hero{background:var(--ssoft);border-radius:18px;padding:16px 18px;display:grid;gap:12px}.spk .hero p{color:var(--smu);font-size:15px}.spk .hero b.t{font-size:18px;color:var(--stx)}
.spk .chs{display:flex;flex-wrap:wrap;gap:7px}.spk .c{border:1.5px solid var(--sline);background:var(--scard);color:var(--stx);border-radius:999px;padding:7px 13px;min-height:40px;font-size:14.5px;font-weight:600;box-shadow:none}
.spk .c.on{background:var(--sa);border-color:var(--sa);color:var(--son)}
.spk .scs{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px}
.spk .sc{display:flex;align-items:center;gap:12px;text-align:left;border:1.5px solid var(--sline);background:var(--scard);color:var(--stx);border-radius:14px;padding:9px 12px;box-shadow:none;min-height:64px;font-size:15px;font-weight:400;width:100%}
.spk .sc span{flex:1;min-width:0}.spk .sc b{display:block;font-size:15.5px;line-height:1.25}.spk .sc small{color:var(--smu);font-size:13px;line-height:1.3;display:block;margin-top:1px}.spk .sc .dn{color:var(--sok);flex:none;font-size:18px;display:flex}
.spk .av{width:44px;height:44px;border-radius:50%;flex:none;background:var(--ssoft);object-fit:cover;object-position:50% 0;display:inline-flex;align-items:center;justify-content:center;font-weight:700;color:var(--sa);font-style:normal}
.spk .prog{flex:1;height:8px;border-radius:4px;background:var(--ssoft);overflow:hidden}.spk .prog i{display:block;height:100%;background:var(--sa);border-radius:4px;transition:width .3s}
.spk .cnt{font-size:14px;color:var(--smu);font-variant-numeric:tabular-nums}
.spk .ask{text-align:center;padding:14px 0 4px}.spk .ask .lab{color:var(--smu);font-size:14.5px}.spk .ask .en{font-size:clamp(23px,5.6vw,31px);font-weight:700;line-height:1.22;margin:6px auto 0;max-width:20em;text-wrap:balance}
.spk .hint{margin-top:10px;font-size:15px;color:var(--smu)}.spk .hint b{color:var(--sa)}
.spk .tm{height:5px;width:150px;border-radius:3px;background:var(--ssoft);overflow:hidden;margin:16px auto 0}.spk .tm i{display:block;height:100%;background:var(--sa);transform-origin:0 50%;animation:spkt var(--d,12s) linear forwards}@keyframes spkt{to{transform:scaleX(0)}}
.spk .mic{width:92px;height:92px;border-radius:50%;border:0;padding:0;background:var(--sa);color:var(--son);font-size:34px;display:flex;align-items:center;justify-content:center;margin:18px auto 8px;position:relative;box-shadow:none}
.spk .mic.on{animation:spkp 1.3s ease-out infinite}@keyframes spkp{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--sa) 45%,transparent)}100%{box-shadow:0 0 0 24px transparent}}
.spk .mic.sml{width:66px;height:66px;font-size:25px;margin:10px auto 6px}
.spk .live{text-align:center;min-height:26px;color:var(--smu);font-size:16px}.spk .live.w{color:var(--stx);font-weight:600}
.spk .typ{display:flex;gap:8px;margin:10px auto 0;max-width:460px}.spk .typ input{flex:1;min-width:0;margin:0;font:inherit;font-size:16px;padding:10px 14px;border:1.5px solid var(--sline);border-radius:999px;background:var(--scard);color:var(--stx)}
.spk .fb2{border-radius:18px;padding:16px 18px;margin:10px 0 14px;background:var(--sokb)}.spk .fb2.no{background:var(--snob)}.spk .fb2.sh{background:var(--ssoft)}.spk .fb2 .v{font-weight:700;color:var(--sok)}.spk .fb2.no .v{color:var(--sno)}.spk .fb2.sh .v{color:var(--sa)}
.spk .fb2 .hd{font-size:14.5px;color:var(--smu);margin-top:2px}.spk .fb2 .fr{font-size:clamp(20px,5vw,25px);font-weight:600;line-height:1.3;margin:10px 0 10px}.spk .fb2 .fr mark{background:none;color:var(--sa);font-weight:800}.spk .fb2 .why{margin-top:10px;font-size:15px}.spk .fb2 .sb{background:var(--scard);min-height:42px;padding:8px 16px;font-size:15px}
.spk .teach{background:var(--ssoft);border-radius:18px;padding:16px 18px;display:grid;gap:10px}.spk .teach .exf{font-size:20px;font-weight:700;color:var(--sa)}.spk .teach .lb{display:block;font-size:14px;color:var(--smu)}
.spk .teach .exs{display:grid;gap:8px}.spk .teach .exs div{display:flex;gap:12px;align-items:center;background:var(--scard);border-radius:14px;padding:8px 12px}.spk .teach .exs b{display:block;font-size:17px;color:var(--sa)}.spk .teach .exs small{color:var(--smu);font-size:14px}
.spk .qk{margin-top:14px;border-radius:18px;padding:14px 18px;background:color-mix(in srgb,#FFCB05 18%,var(--scard));display:grid;gap:10px}.spk .c.yes{background:var(--sok)!important;color:#fff!important;border-color:var(--sok)}.spk .c.nope{opacity:.55;text-decoration:line-through}.spk .qa:empty{display:none}.spk .sc .nw{color:var(--sa);font-weight:700;margin:0}
.spk .teach .sb{background:var(--scard)}.spk .teach .wd{font-size:30px;line-height:1.15;color:var(--sa)}.spk .teach .exl{font-style:italic}.spk .cz{display:flex;gap:10px;align-items:baseline;background:var(--scard);border-radius:14px;padding:8px 14px;justify-self:start}.spk .cz b{color:var(--sa);font-size:17px}.spk .cz small{color:var(--smu);font-size:14px}.spk .opl{display:grid;gap:8px}.spk .opl .c{text-align:left;border-radius:14px;white-space:normal;line-height:1.35;padding:10px 14px}
.spk .fm{display:grid;gap:14px}.spk .fm fieldset{border:0;margin:0;min-width:0;background:var(--ssoft);border-radius:18px;padding:14px 16px;display:grid;gap:12px}.spk .fm legend{float:left;font-weight:700;font-size:18px;padding:0;color:var(--stx)}.spk .fm legend+*{clear:both}
.spk .fm .f2{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px 12px}.spk .fm label,.spk .fm .q{display:grid;gap:5px;font-size:14.5px;font-weight:600;color:var(--stx);align-content:start}.spk .fm input{width:100%;min-width:0;margin:0;font:inherit;font-weight:400;font-size:16px;min-height:46px;padding:9px 14px;border:1.5px solid var(--sline);border-radius:14px;background:var(--scard);color:var(--stx)}.spk .fm input.bad{border-color:var(--sno)}.spk .fm .er{color:var(--sno);font-weight:600}
.spk .own{display:grid;gap:14px}.spk .own>div{background:var(--ssoft);border-radius:18px;padding:12px 16px}.spk .own h4{margin:0 0 4px;font-size:15px;color:var(--smu);font-weight:700}.spk .own .ls div{border-color:color-mix(in srgb,var(--sline) 45%,transparent)}.spk .own .ls div:last-child{border:0}.spk .own .ls .sic{background:var(--scard)}.spk .cue{display:grid;gap:6px;list-style:none;margin:0;padding:0}.spk .cue li{display:flex;gap:10px;align-items:flex-start;background:var(--ssoft);border-radius:14px;padding:10px 14px;font-size:16.5px}.spk .cue li i{flex:none;width:22px;height:22px;border-radius:50%;border:2px solid var(--sline);display:inline-flex;align-items:center;justify-content:center;font-size:13px;margin-top:1px}.spk .cue li.got{background:var(--sokb)}.spk .cue li.got i{background:var(--sok);border-color:var(--sok);color:#fff}.spk .cue li small{display:block;color:var(--smu);font-size:15px}
.spk .log{display:flex;flex-direction:column;gap:10px;margin-bottom:12px}
.spk .m{display:flex;gap:8px;max-width:92%;align-items:flex-end}.spk .m .av{width:36px;height:36px;font-size:14px}.spk .m .bb{background:var(--ssoft);border-radius:18px 18px 18px 5px;padding:10px 14px}.spk .m .bb p{font-size:17px}
.spk .m .bb small{display:block;color:var(--smu);font-size:14px;margin-top:3px}.spk .m .tl{display:flex;gap:2px;margin:4px 0 -4px -8px}.spk .m .tl button{background:none;border:0;box-shadow:none;color:var(--sa);font-weight:600;font-size:13.5px;padding:6px 8px;min-height:36px;display:inline-flex;gap:5px;align-items:center}
.spk .m.me{align-self:flex-end}.spk .m.me .bb{background:var(--sa);color:var(--son);border-radius:18px 18px 5px 18px}.spk .als{align-self:flex-end;display:flex;gap:8px;align-items:center;font-size:14px;color:var(--smu);text-align:right;margin-top:-4px;max-width:92%}.spk .als .sic{width:36px;height:36px;font-size:14px}
.spk .turn{border-top:1.5px solid var(--ssoft);padding-top:12px;text-align:center}.spk .turn .gl{font-weight:700;font-size:17px}.spk .turn .gl small{display:block;font-weight:400;color:var(--smu);font-size:14px}
.spk .spkhelp{background:var(--ssoft);border-radius:14px;padding:10px 14px;margin:10px auto 0;display:flex;gap:10px;align-items:center;text-align:left;max-width:460px}.spk .spkhelp span{flex:1}
.spk .ls{display:flex;flex-direction:column}.spk .ls div{display:flex;align-items:center;gap:12px;padding:9px 0;border-bottom:1px solid var(--ssoft)}.spk .ls span{flex:1}.spk .ls b{display:block}.spk .ls small{color:var(--smu);font-size:14px}
.spk .set{display:flex;align-items:center;gap:10px;margin:18px 0 0;font-size:15px;color:var(--stx);font-weight:400;cursor:pointer;min-height:44px}.spk .set input{appearance:none;-webkit-appearance:none;width:44px;height:26px;border-radius:13px;background:var(--sline);position:relative;margin:0;flex:none;cursor:pointer;padding:0;border:0;display:inline-block;transition:background .15s}
.spk .set input::after{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .15s}.spk .set input:checked{background:var(--sa)}.spk .set input:checked::after{transform:translateX(18px)}
.spk .note{font-size:14.5px;color:var(--smu);text-align:center;margin:12px auto 0;max-width:32em}.spk .big{font-size:26px;font-weight:700;margin:6px 0 2px}
.spk .ile{display:block;width:100%;aspect-ratio:2/1;object-fit:cover;border-radius:18px;margin:0 0 12px}.spk .pass{background:var(--ssoft);border-radius:18px;padding:14px 16px;margin-top:18px;display:grid;gap:4px}.spk .pass small{color:var(--smu);font-size:14px}.spk .pass .chs{margin-top:6px}.spk .pass .c{display:inline-flex;gap:6px;align-items:center}.spk .c.got{background:var(--sokb);border-color:var(--sok);color:var(--sok)}
@media (prefers-reduced-motion:reduce){.spk .mic.on{animation:none;outline:5px solid var(--sline)}}
@media (max-height:520px){.spk .mic{width:66px;height:66px;font-size:25px;margin:8px auto 4px}.spk .ask{padding-top:0}.spk .tm{margin-top:8px}}
`;
function css() { if (document.getElementById('spk-css')) return; const s = document.createElement('style'); s.id = 'spk-css'; s.textContent = CSS; document.head.append(s); }

// ===== what's been learnt (shared by mPower and Wanderwhy on the same phone) =====
const KEY = window.COURSE === 7 ? 'parle.y7' : 'parle.v1', KSET = 'parle.set';
const read = (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* full */ } };
const setts = () => ({ auto: true, ...read(KSET) });

function mount(root, host) {
  css();
  root.classList.add('spk');
  let run = 0;                                   // goes up on every screen, so old timers do nothing
  let st = blend(read(KEY), host.load && host.load());
  const keep = () => { st = blend(st, read(KEY)); write(KEY, st); host.store && host.store(st); };
  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
  const sfx = (k) => host.sfx && host.sfx(k);
  const on = (s, f) => $$(s).forEach((b) => { b.onclick = f; });
  function screen(html) { run++; if (!host.mini || run > 1) quiet(); root.innerHTML = html; if (!host.mini) { const sc = host.scroller ? host.scroller() : root; if (sc) sc.scrollTop = 0; } return run; }
  const alive = (r) => r === run && root.isConnected;
  const head = (t) => `<div class="st"><button class="sic" data-back aria-label="Back">${ico('back')}</button><h2>${t}</h2></div>`;
  const hear = (label = 'Hear it') => `<button class="sb" data-hear>${ico('ear')} ${label}</button><button class="sb" data-slow>Slower</button>`;
  const cast = (k) => { try { return host.who(k) || host.who('friend'); } catch (e) { return host.who('friend'); } };   // Wanderwhy hasn't got a Léo
  const face = (kind) => { const w = cast(kind); return w.img ? `<img class="av" src="${esc(w.img)}" alt="">` : `<i class="av">${esc(w.n.replace(/^(Le|La|Une|Un) /, '').charAt(0).toUpperCase())}</i>`; };

  // ---------- first page
  let pick = [], tab = '';
  const TABS = { you: 'About you', tense: 'Tenses', talk: 'Talk', words: 'Words' };
  // In Wanderwhy this page is the French island itself: the same four parts, as places. (mPower has the island you walk round.)
  const PLACES = { you: ['La place', 'The square. Meet people and tell them about you.'], tense: ["L'école", 'The school. Tenses and a little grammar.'], talk: ['Le café', 'The café. Sit down and talk to somebody.'], words: ['Le marché', 'The market. Words and phrases to take home.'] };
  const land = !window.__G && !host.mini && window.COURSE !== 7;
  const STAMPS = [['Je me présente', 'me', () => st.met['l:me'] && st.me], ['Avant, ici', 'scene:before', () => st.scenes.before], ['Avant ou maintenant', 'ear', () => st.met.ear], ['Ma ville', 'town', () => st.met['l:town']], ['Plus grand, plus calme', 'cmp', () => st.met['l:cmp']], ['Trop content', 'feel', () => st.met['l:feel']], ['Au café', 'scene:cafe', () => st.scenes.cafe], ['À la boutique', 'scene:clothes', () => st.scenes.clothes]];
  function passport() {
    const n = STAMPS.filter((s) => s[2]()).length;
    return `<div class="pass"><b>Mon passeport</b><small>${n === STAMPS.length ? 'Every page is stamped.' : `${n} of ${STAMPS.length} stamps`}</small><div class="chs">${STAMPS.map(([t, id, f]) => `<button class="c ${f() ? 'got' : ''}" data-go="${id}" lang="fr">${f() ? ico('ok') : ''}${esc(t)}</button>`).join('')}</div></div>`;
  }
  function home() {
    if (SR) noMic = '';                          // give the mic another chance
    st = blend(st, read(KEY));
    const now = Date.now(), due = dueList(st, [...ITEMS, ...TAUGHT(st)], now).length, s = setts();
    const y7 = window.COURSE === 7, on7 = (t) => (tab || (y7 ? 'tense' : 'you')) === t, little = (t) => `<div class="scs">${LESSONS.filter((l) => (l.tab || 'you') === t).map(lbtn).join('')}`;
    const lbtn = (l) => `<button class="sc" data-ls="${l.id}"><span><b>${esc(l.id === 'me' && st.me ? 'Your introduction' : l.n)}</b><small>${esc(l.id === 'me' && st.me ? 'Practise it, or change your details' : l.sub)}</small></span>${st.met['l:' + l.id] ? `<i class="dn" title="Done">${ico('ok')}</i>` : '<small class="nw">New</small>'}</button>`;
    screen(`<div class="st">${host.exit ? `<button class="sic" data-back aria-label="Close">${ico('back')}</button>` : ''}<h2>${land ? 'La Belle Île' : 'Say it out loud'}</h2></div>${land ? '<img class="ile" src="ile.webp" alt="" onerror="this.remove()">' : ''}
     <div class="chs tabs" role="tablist">${Object.entries(TABS).filter(([k]) => !y7 || k !== 'you').map(([k, n]) => `<button class="c ${on7(k) ? 'on' : ''}" role="tab" aria-selected="${on7(k)}" data-tab="${k}">${land ? PLACES[k][0] : n}</button>`).join('')}</div>${land ? `<p class="sbt">${PLACES[Object.keys(TABS).find(on7)][1]}</p>` : ''}
     ${!on7('you') ? '' : `${land ? '' : `<p class="sbt">Where you've lived, what it's like, how it's changed.</p>`}${little('you')}<button class="sc" data-ear><span><b>Before or now?</b><small>Listen, then say which one you heard</small></span>${st.met.ear ? `<i class="dn" title="Done">${ico('ok')}</i>` : '<small class="nw">New</small>'}</button></div>`}
     ${!on7('tense') ? '' : `<div class="hero"><div><b class="t">${window.COURSE === 7 ? 'Quickfire French' : 'Quickfire tenses'}</b><p>You get English, you say it in French. 10 goes, about 4 minutes.${due ? ` ${due} old one${due > 1 ? 's' : ''} to check.` : ''}</p></div>
      <div class="chs"><button class="c ${pick.length ? '' : 'on'}" data-t="" aria-pressed="${!pick.length}">Mix them all</button>${Object.entries(TENSES).filter(([k]) => window.COURSE !== 7 || k === 'pr').map(([k, t]) => `<button class="c ${pick.includes(k) ? 'on' : ''}" data-t="${k}" aria-pressed="${pick.includes(k)}">${t.n}</button>`).join('')}</div>
      <div class="srow"><button class="sb go" data-start>Start</button>${pick.length === 1 ? '<button class="sb" data-teach style="background:var(--scard)">How it works</button>' : ''}</div></div>
     ${y7 ? '' : `<h3>A little grammar</h3>${little('tense')}</div>`}`}
     ${!on7('words') ? '' : `<h3>Word cousins</h3><p style="color:var(--smu);font-size:14.5px;margin:-4px 0 8px">A French word and its fancy English relative, two for one.</p><div class="scs">${COUSINS.map((c) => `<button class="sc" data-co="${c.id}"><span><b>${esc(c.n)}</b><small>${esc(c.words.map((w) => w.fr.replace(/^(l'|le |la )/, '')).join(', '))}</small></span>${st.met['c:' + c.id] ? `<i class="dn" title="Done">${ico('ok')}</i>` : '<small class="nw">New</small>'}</button>`).join('')}</div>
     <h3>Phrases people really use</h3><div class="scs">${PHRASES.map(([g, l]) => { const n = l.filter(([, fr]) => (st.w['p:' + fr.toLowerCase().slice(0, 40)] || {}).b >= 2).length; return `<button class="sc" data-ph="${esc(g)}"><span><b>${g}</b><small>${esc(l.slice(0, 2).map((p) => spoken(p[1])).join(', '))}...</small></span><small>${n}/${l.length}</small></button>`; }).join('')}</div>`}
     ${!on7('talk') ? '' : `<div class="scs">${SCENES.filter((c) => window.COURSE !== 7 || ['meet', 'cafe'].includes(c.id)).map((c) => `<button class="sc" data-sc="${c.id}">${face(c.who)}<span><b>${c.n}</b><small>${c.sub}</small></span>${st.scenes[c.id] ? `<i class="dn" title="Done">${ico('ok')}</i>` : ''}</button>`).join('')}</div>`}
     ${land ? passport() : ''}<label class="set"><input type="checkbox" ${s.auto ? 'checked' : ''} data-auto> Open the mic by itself</label>
     ${noMic ? `<p class="note">${noMic}</p>` : ''}${st.said ? `<p class="note">You've said ${st.said} things out loud so far.</p>` : ''}`);
    on('[data-back]', leave);
    on('[data-t]', (e) => { const k = e.currentTarget.dataset.t; pick = !k ? [] : pick.includes(k) ? pick.filter((x) => x !== k) : [...pick, k]; home(); });
    on('[data-tab]', (e) => { tab = e.currentTarget.dataset.tab; home(); }); on('[data-ear]', ear);
    on('[data-start]', () => begin(pick)); on('[data-go]', (e) => go(e.currentTarget.dataset.go));
    on('[data-teach]', () => teach(pick[0], home));
    on('[data-sc]', (e) => scene(SCENES.find((c) => c.id === e.currentTarget.dataset.sc)));
    on('[data-ls]', (e) => lesson(e.currentTarget.dataset.ls));
    on('[data-co]', (e) => cousins(e.currentTarget.dataset.co));
    on('[data-ph]', (e) => phrases(e.currentTarget.dataset.ph));
    $('[data-auto]').onchange = (e) => write(KSET, { ...setts(), auto: e.target.checked });
  }
  function leave() { run++; quiet(); host.exit && host.exit(); }

  // ---------- quick lesson, before the first go at a tense
  function teach(k, then) {
    const t = TENSES[k];
    screen(`${head(t.n)}<div class="teach"><p><span class="lb">When</span>${t.when}</p><p><span class="lb">How</span>${t.how}</p>
      <div><span class="lb">${t.ex[0]}</span><div class="exf">${t.ex[1]}</div><div class="srow" style="margin-top:8px"><button class="sb" data-hear style="background:var(--scard)">${ico('ear')} Hear it</button></div></div>
      <p><span class="lb">Watch out</span>${t.trap}</p></div><div class="srow" style="margin-top:14px"><button class="sb go" data-next>Got it</button></div>`);
    st.met[k] = 1; keep();
    on('[data-back]', home); on('[data-hear]', () => talk(t.ex[1])); on('[data-next]', then);
  }
  function begin(ks) {
    const fresh = ks.length === 1 && !st.met[ks[0]];
    const go = () => play(deal(st, [...ITEMS, ...TAUGHT(st)].filter((i) => !ks.length || ks.includes(i.t)), 10, Date.now()), { again: () => begin(ks), name: 'tenses' });
    fresh ? teach(ks[0], go) : go();
  }
  // ---------- a little lesson: cards first, then say it
  function lesson(id, again) {
    const L = LESSONS.find((l) => l.id === id), key = 'l:' + id; let k = 0;
    if (!L) return home();
    if (id === 'me' && st.met[key] && !again) return own();
    const go = id === 'me' ? () => { st.met[key] = 1; keep(); st.me ? own() : form(); } : () => { const old = st.met[key]; st.met[key] = 1; keep(); play(old ? shuffle(L.items) : L.items, { again: () => go(), name: 'lesson' }); };
    const card = () => {
      const c = L.cards[k], last = k === L.cards.length - 1;
      screen(`<div class="st"><button class="sic" data-back aria-label="Back">${ico('back')}</button><div class="prog"><i style="width:${Math.round(100 * (k + 1) / L.cards.length)}%"></i></div><span class="cnt">${k + 1} of ${L.cards.length}</span></div>
        <div class="teach"><b class="big" style="margin:0;font-size:22px;line-height:1.25">${esc(c.h)}</b><p>${esc(c.p)}</p><div class="exs">${c.ex.map(([en, fr], i) => `<div><button class="sic" data-i="${i}" aria-label="Hear it">${ico('ear')}</button><span><b lang="fr">${esc(fr)}</b><small>${esc(en)}</small></span></div>`).join('')}</div></div>
        ${c.ask ? `<div class="qk"><p><b>Quick check.</b> ${esc(c.ask.q)}</p><div class="srow">${c.ask.opts.map((o, i) => `<button class="c" data-o="${i}" lang="fr">${esc(o)}</button>`).join('')}</div><p class="qa" aria-live="polite"></p></div>` : ''}
        <div class="srow" style="margin-top:14px"><button class="sb go" data-next data-key>${last ? (id === 'me' ? 'Now make it about you' : 'Now say it out loud') : 'Next'}</button>${st.met[key] && !last ? '<button class="sb ln" data-skip>Skip to speaking</button>' : ''}</div>`);
      on('[data-back]', () => { if (k) { k--; card(); } else home(); });
      on('[data-i]', (e) => talk(c.ex[+e.currentTarget.dataset.i][1]));
      on('[data-skip]', go);
      on('[data-next]', () => { if (last) return go(); k++; card(); });
      on('[data-o]', (e) => {
        const i = +e.currentTarget.dataset.o, ok = i === c.ask.a;
        $$('[data-o]').forEach((b) => { b.classList.toggle('yes', +b.dataset.o === c.ask.a); b.classList.toggle('nope', !ok && +b.dataset.o === i); });
        $('.qa').textContent = (ok ? 'Yes. ' : 'Not that one. ') + c.ask.why; sfx(ok ? 'ok' : 'bad');
      });
    };
    card();
  }
  // ---------- their own introduction: fill it in, hear it, say it line by line, then from memory
  const FORM = [
    ['You', [['name', 'First name', 'Alex'], ['age', 'Age', '15', 'num']]],
    ['Before', [['c1', 'Where did you use to live?', 'Nice', 'must'], ['near', 'Close to where? (a place people know)', 'Cannes'], ['l1', 'Which country?', 'France', 'land'], ['y1', 'How many years?', '6', 'num'],
      ['s1', 'Which part of the country?', { n: 'North', s: 'South', e: 'East', w: 'West', c: 'Middle' }], ['like', 'Did you like it?', { love: 'Loved it', ok: 'It was good', no: 'Not really' }], ['sch', 'School there', { prim: 'Primary (elementary)', mid: 'Middle', both: 'Both' }], ['b1', 'Books in the library', { lots: 'Lots', few: 'Very few' }]]],
    ['Now', [['c2', 'Where do you live now?', 'Oslo', 'must'], ['l2', 'Which country?', 'Norway', 'land'], ['y2', 'How many years so far?', '2', 'num'],
      ['s2', 'Which part of the country?', { n: 'North', s: 'South', e: 'East', w: 'West', c: 'Middle' }], ['b2', 'Books in the library', { lots: 'Lots', few: 'Very few' }], ['bt', 'Are they mostly for children?', { kids: 'Yes' }], ['lang', 'Or mostly in another language?', Object.fromEntries(Object.entries(TONGUES).map(([k, t]) => [k, t[0]]))]]],
    ['Then and now', [['w1', 'Weather there', { snow: 'Snow', cold: 'Cold', rain: 'Rain', nice: 'Nice', hot: 'Hot' }], ['w2', 'Weather here', { snow: 'Snow', cold: 'Cold', rain: 'Rain', nice: 'Nice', hot: 'Hot' }], ['f1', 'Friends there', { lots: 'Lots', few: 'Not many' }], ['f2', 'Friends now', { less: 'Not as many', same: 'The same', more: 'More' }]]],
  ];
  function form() {
    const m = { ...(st.me || {}) };
    screen(`${head('Make it about you')}<p style="color:var(--smu);margin:-4px 0 12px">Write it in English, I'll sort out the French. Skip anything you like. It's only kept in your own save.</p>
      <form class="fm" autocomplete="off">${FORM.map(([t, fs]) => `<fieldset><legend>${t}</legend><div class="f2">${fs.filter((f) => typeof f[2] === 'string').map(([k, q, ph, kind]) => `<label>${esc(q)}<input name="${k}" placeholder="${esc(ph)}" value="${esc(m[k] || '')}" maxlength="40" ${kind === 'num' ? 'inputmode="numeric"' : ''} ${kind === 'land' ? 'list="spk-lands"' : ''}></label>`).join('')}</div>
        ${fs.filter((f) => typeof f[2] !== 'string').map(([k, q, o]) => `<div class="q" role="group" aria-label="${esc(q)}">${esc(q)}<div class="chs">${Object.entries(o).map(([v, n]) => `<button type="button" class="c ${m[k] === v ? 'on' : ''}" data-f="${k}" data-v="${v}" aria-pressed="${m[k] === v}">${esc(n)}</button>`).join('')}</div></div>`).join('')}</fieldset>`).join('')}
      <datalist id="spk-lands">${LANDS.map((l) => `<option value="${esc(l[0])}">`).join('')}</datalist><p class="er" role="alert" hidden></p>
      <div class="srow"><button class="sb go">Write my introduction</button>${st.me ? '' : '<button type="button" class="sb ln" data-ex>Use the made-up one for now</button>'}</div></form>`);
    on('[data-back]', home); on('[data-ex]', own);
    on('[data-f]', (e) => { const b = e.currentTarget, k = b.dataset.f; m[k] = m[k] === b.dataset.v ? '' : b.dataset.v; $$(`[data-f="${k}"]`).forEach((x) => { const y = x.dataset.v === m[k]; x.classList.toggle('on', y); x.setAttribute('aria-pressed', y); }); });
    $('.fm').onsubmit = (e) => {
      e.preventDefault(); $$('.fm input').forEach((i) => { m[i.name] = i.value.trim(); i.classList.remove('bad'); });
      const bad = !m.c1 ? ['c1', 'Where did you use to live?'] : !m.c2 ? ['c2', 'Where do you live now?'] : m.l1 && !land(m.l1) ? ['l1', `I don't know the country "${m.l1}". Pick one from the list, or leave it empty.`] : m.l2 && !land(m.l2) ? ['l2', `I don't know the country "${m.l2}". Pick one from the list, or leave it empty.`] : null;
      if (bad) { const i = $(`[name="${bad[0]}"]`); i.classList.add('bad'); $('.er').textContent = bad[1]; $('.er').hidden = false; i.focus(); return; }
      st.me = { ...m, at: Date.now() }; st.met['l:me'] = 1; keep(); own();
    };
  }
  function own() {
    const l = mine(st), made = !(st.me && st.me.c1);
    screen(`${head(made ? 'A made-up introduction' : 'Your introduction')}<div class="srow" style="margin-bottom:14px"><button class="sb go" data-line data-key>Practise line by line</button><button class="sb" data-whole>Say it from memory</button><button class="sb" data-all>${ico('ear')} Hear it all</button></div>
      <div class="own">${PARTS.map(([p, t]) => { const x = l.filter((i) => i.part === p); return x.length ? `<div><h4>${t}</h4><div class="ls">${x.map((i) => `<div><button class="sic" data-i="${l.indexOf(i)}" aria-label="Hear it">${ico('ear')}</button><span><b lang="fr">${esc(i.fr)}</b><small>${esc(i.en)}</small></span></div>`).join('')}</div></div>` : ''; }).join('')}</div>
      <div class="srow" style="margin-top:14px"><button class="sb" data-form>${made ? 'Make it about you' : 'Change my details'}</button><button class="sb" data-talk>Chat about it</button><button class="sb ln" data-cards>See the lesson again</button></div>`);
    const r = run;
    on('[data-back]', home); on('[data-i]', (e) => talk(l[+e.currentTarget.dataset.i].fr)); on('[data-form]', form); on('[data-cards]', () => lesson('me', true));
    on('[data-line]', () => play(l, { again: own, name: 'lesson' })); on('[data-whole]', () => whole()); on('[data-talk]', () => scene(SCENES.find((s) => s.id === 'before')));
    on('[data-all]', () => { let i = 0; const go = () => alive(r) && i < l.length && talk(l[i++].fr, { end: () => setTimeout(go, 250) }); go(); });
  }
  function whole() {                             // only the ideas on screen, a part at a time, as many sentences as they like in one go
    const l = mine(st), ps = PARTS.filter(([p]) => l.some((i) => i.part === p)), got = new Set(), shown = new Set(); let k = 0;
    const part = () => {
      const x = l.filter((i) => i.part === ps[k][0]), all = x.every((i) => got.has(i.id)), last = k === ps.length - 1;
      screen(`<div class="st"><button class="sic" data-back aria-label="Stop">${ico('back')}</button><div class="prog"><i style="width:${Math.round(100 * (k + 1) / ps.length)}%"></i></div><span class="cnt">${k + 1} of ${ps.length}</span></div>
        <b class="big" style="display:block;font-size:22px;margin-bottom:8px">${ps[k][1]}</b><ul class="cue">${x.map((i) => `<li class="${got.has(i.id) ? 'got' : ''}"><i>${got.has(i.id) ? ico('ok') : ''}</i><span>${esc(cap(i.cue))}${got.has(i.id) || shown.has(i.id) ? `<small lang="fr">${esc(i.fr)}</small>` : ''}</span></li>`).join('')}</ul>
        ${all ? '' : noMic ? `<div class="srow mid" style="margin:16px 0 4px"><button class="sb go" data-said>I've said it out loud</button></div><p class="live"></p>` : `<button class="mic sml" data-mic aria-label="Speak">${ico('mic')}</button><p class="live">Say all of it, then tap again to stop</p>`}
        <div class="srow mid" style="margin-top:8px"><button class="sb ${all ? 'go' : ''}" data-next data-key>${last ? 'Finish' : 'Next part'}</button>${all ? '' : '<button class="sb ln" data-show>Show me the French</button>'}</div>`);
      micUp((said) => { x.forEach((i) => { if (!got.has(i.id) && said.some((s) => inside(i, s))) { got.add(i.id); mark(st, i.id, true, shown.has(i.id), Date.now()); } }); keep(); sfx(x.every((i) => got.has(i.id)) ? 'ok' : 'bad'); part();
        const left = x.filter((i) => !got.has(i.id)).length; if (left) { const v = $('.live'); if (v) { v.className = 'live w'; v.textContent = `${left} still to go. Tap and say ${left > 1 ? 'those' : 'that one'}.`; } } }, part, true);
      on('[data-back]', own); on('[data-show]', () => { x.forEach((i) => shown.add(i.id)); part(); });
      on('[data-said]', () => { st.said++; x.forEach((i) => shown.add(i.id)); x.forEach((i) => got.add(i.id)); keep(); part(); });
      on('[data-next]', () => { if (!last) { k++; return part(); } end(); });
    };
    const end = () => {
      const paid = got.size && host.reward ? host.reward(Math.min(12, got.size), 'introduced yourself in French') : '', miss = l.filter((i) => !got.has(i.id));
      screen(`${head(miss.length ? 'Good practice' : 'You said the whole thing')}<p class="big">${got.size} of ${l.length} things said</p><p style="color:var(--smu)">${paid}</p>${miss.length ? `<h3>You left these out</h3><div class="ls">${miss.map((m, i) => `<div><button class="sic" data-i="${i}" aria-label="Hear it">${ico('ear')}</button><span><b lang="fr">${esc(m.fr)}</b><small>${esc(m.en)}</small></span></div>`).join('')}</div>` : ''}
        <div class="srow" style="margin-top:18px"><button class="sb go" data-again data-key>Do it again</button><button class="sb" data-back2>My introduction</button></div>`);
      on('[data-i]', (e) => talk(miss[+e.currentTarget.dataset.i].fr)); on('[data-again]', whole); on('[data-back]', own); on('[data-back2]', own);
    };
    part();
  }
  // ---------- word cousins: the French word, its English relative, why, a check, then say it
  function cousins(id) {
    const C = COUSINS.find((c) => c.id === id), key = 'c:' + id, W = C.words; let k = 0;
    const total = W.length * 3, checks = shuffle(W);        // two cards a word, then a check on each
    const say = () => { st.met[key] = 1; keep(); play([...shuffle(C.items.slice(0, W.length)), ...shuffle(C.items.slice(W.length))], { again: say, name: 'cousins' }); };
    const top = () => `<div class="st"><button class="sic" data-back aria-label="Back">${ico('back')}</button><div class="prog"><i style="width:${Math.round(100 * (k + 1) / total)}%"></i></div><span class="cnt">${k + 1} of ${total}</span></div>`;
    const wire = () => { on('[data-back]', () => { if (k) { k--; step(); } else home(); }); on('[data-next]', () => { k++; if (k < total) step(); else say(); }); on('[data-skip]', say); };
    function french(w) {
      const r = screen(`${top()}<div class="teach"><span class="lb">In French</span><b class="wd" lang="fr">${esc(w.fr)}</b><p>means <b>${esc(w.en)}</b></p><div class="srow">${hear()}</div>
        <div class="exs"><div><button class="sic" data-line aria-label="Hear it">${ico('ear')}</button><span><b lang="fr">${esc(w.line)}</b><small>${esc(w.le)}</small></span></div></div>${w.note ? `<p>${esc(w.note)}</p>` : ''}</div>
        <div class="srow" style="margin-top:14px"><button class="sb go" data-next data-key>Meet its English cousin</button>${st.met[key] ? '<button class="sb ln" data-skip>Skip to speaking</button>' : ''}</div>`);
      on('[data-hear]', () => talk(w.fr)); on('[data-slow]', () => talk(w.fr, { slow: 1 })); on('[data-line]', () => talk(w.line));
      setTimeout(() => alive(r) && talk(w.fr), 350);
    }
    function english(w) {
      screen(`${top()}<div class="teach"><div class="cz"><b lang="fr">${esc(w.fr)}</b><small>${esc(w.en)}</small></div><span class="lb">Its English cousin</span><b class="wd">${esc(w.ew)}</b><p>Say it ${esc(w.say)}. It means <b>${esc(w.em)}</b>.</p><div class="srow"><button class="sb" data-hear>${ico('ear')} Hear it</button></div><p class="exl">${esc(w.ex)}</p></div>
        <div class="qk"><p><b>What links them?</b> ${esc(w.ask)}</p><div class="srow"><button class="c" data-why>Show me the link</button></div><p class="qa" aria-live="polite"></p></div>
        <div class="srow" style="margin-top:14px"><button class="sb go" data-next data-key>Next</button></div>`);
      on('[data-hear]', () => talk(w.ew, { en: 1 }));
      on('[data-why]', (e) => { e.currentTarget.parentElement.hidden = true; $('.qa').textContent = w.link; });
    }
    function check(w) {
      const opts = shuffle([w, ...shuffle(W.filter((x) => x !== w)).slice(0, 2)]);
      screen(`${top()}<div class="qk" style="margin-top:0"><p style="font-size:19px"><b>${esc(cap(w.ew))}</b> means...</p><p>Think of <b lang="fr">${esc(w.fr)}</b>.</p><div class="opl">${opts.map((o) => `<button class="c" data-o="${o === w ? 1 : 0}">${esc(cap(o.em))}</button>`).join('')}</div><p class="qa" aria-live="polite"></p></div>
        <div class="srow" style="margin-top:14px"><button class="sb go" data-next data-key hidden>${k === total - 1 ? 'Now say them out loud' : 'Next'}</button></div>`);
      on('[data-o]', (e) => {
        const b0 = e.currentTarget, ok = b0.dataset.o === '1';
        $$('[data-o]').forEach((b) => { b.classList.toggle('yes', b.dataset.o === '1'); b.classList.toggle('nope', !ok && b === b0); b.disabled = true; });
        $('.qa').textContent = (ok ? 'Yes. ' : 'Not that one. ') + cap(w.fr) + ' is ' + w.en + ', and ' + w.ew + ' is its cousin.';
        sfx(ok ? 'ok' : 'bad'); $('[data-next]').hidden = false;
      });
    }
    function step() {
      if (k >= W.length * 2) check(checks[k - W.length * 2]);
      else if (k % 2) english(W[(k - 1) / 2]);
      else french(W[k / 2]);
      wire();
    }
    step();
  }
  // ---------- before or now? hear one sentence, say which tense it was
  function ear() {
    const L = shuffle(EAR).slice(0, 10).map(([who, v, rest, now, then]) => { const was = Math.random() < 0.5, mk = (t) => cap(chunk(who, v, t)) + ' ' + rest + '.'; return { was, pr: mk('pr'), im: mk('im'), now, then }; }); let k = 0, good = 0;
    const step = () => {
      const q = L[k], fr = q.was ? q.im : q.pr, can = !!window.speechSynthesis;
      const r = screen(`<div class="st"><button class="sic" data-back aria-label="Stop">${ico('back')}</button><div class="prog"><i style="width:${10 * k}%"></i></div><span class="cnt">${k + 1} of 10</span></div>
        <div class="ask"><div class="lab">Listen. Is it how things were, or how they are now?</div><div class="en" lang="fr">${can ? '' : esc(fr)}</div><div class="srow mid" style="margin:18px 0">${hear('Again')}</div><div class="srow mid"><button class="sb go" data-a="1">Before</button><button class="sb go" data-a="0">Now</button></div></div><div class="res" aria-live="polite"></div>`);
      const say = (o) => talk(fr, o);
      setTimeout(() => alive(r) && say(), 300);
      on('[data-back]', home); on('[data-hear]', () => say()); on('[data-slow]', () => say({ slow: 1 }));
      on('[data-a]', (e) => {
        const ok = (e.currentTarget.dataset.a === '1') === q.was; if (ok) good++; sfx(ok ? 'ok' : 'bad'); hush();
        $$('[data-a]').forEach((b) => { b.disabled = true; b.style.opacity = (b.dataset.a === '1') === q.was ? 1 : 0.35; });
        const row = (f, en, t) => `<div><button class="sic" data-p="${t}" aria-label="Hear it">${ico('ear')}</button><span><b lang="fr">${esc(f)}</b><small>${esc(en)}</small></span></div>`;
        $('.res').innerHTML = `<div class="fb2 ${ok ? '' : 'no'}"><div class="v">${ok ? 'Yes' : 'Not quite'}, that was ${q.was ? 'before' : 'now'}</div><div class="ls">${q.was ? row(q.im, q.then, 'im') + row(q.pr, q.now, 'pr') : row(q.pr, q.now, 'pr') + row(q.im, q.then, 'im')}</div><p class="why">Listen for the "eh" sound on the end. That's the imparfait.</p></div><div class="srow mid"><button class="sb go" data-next data-key>${k < 9 ? 'Next' : 'Finish'}</button></div>`;
        on('[data-p]', (x) => talk(q[x.currentTarget.dataset.p])); on('[data-next]', () => { k++; k < 10 ? step() : end(); });
        const n = $('[data-next]'); n.scrollIntoView({ block: 'nearest' });
      });
    };
    const end = () => {
      st.met.ear = 1; keep(); const paid = good && host.reward ? host.reward(good, 'listened to French') : '';
      screen(`${head(good >= 8 ? 'Good ears' : 'Good practice')}<p class="big">${good} of 10 right</p><p style="color:var(--smu)">${paid}</p><div class="srow" style="margin-top:18px"><button class="sb go" data-again data-key>Another round</button><button class="sb" data-back2>Pick something else</button></div>`);
      on('[data-again]', ear); on('[data-back]', home); on('[data-back2]', home);
    };
    step();
  }
  function phrases(g) {
    const l = PH.filter((p) => p.g === g && !p.scene);
    learn(g, l, () => play(shuffle(l), { again: () => phrases(g), name: 'phrases' }));
  }
  function learn(title, l, then, label = 'Now test me', extra = '') {
    screen(`${head(title)}<p style="color:var(--smu);margin-bottom:6px">Tap one to hear it, and say it back.</p><div class="ls">${l.map((p, i) => `<div><button class="sic" data-i="${i}" aria-label="Hear it">${ico('ear')}</button><span><b>${esc(p.fr)}</b><small>${esc(p.en)}${p.use ? '. ' + esc(p.use) : ''}</small></span></div>`).join('')}</div>
      <div class="srow" style="margin-top:14px"><button class="sb go" data-next>${label}</button>${extra}</div>`);
    on('[data-back]', home); on('[data-i]', (e) => talk(l[+e.currentTarget.dataset.i].fr)); on('[data-next]', then);
  }

  // ---------- the mic, in any screen that has [data-mic] and .live
  function micUp(done, idle, long) {
    const b = $('[data-mic]'), live = $('.live'), r = run;
    if (!b) return;
    const off = () => { b.classList.remove('on'); b.setAttribute('aria-label', 'Speak'); };
    const start = () => {
      if (rec) { try { rec.stop(); } catch (e) { deaf(); } return; }      // tap again = I've finished
      listen({
        start: () => { if (!alive(r)) return; b.classList.add('on'); b.setAttribute('aria-label', 'Stop'); live.className = 'live'; live.textContent = 'Listening...'; },
        live: (t) => { if (!alive(r)) return; live.className = 'live w'; live.textContent = t; },
        done: (all) => { if (!alive(r)) return; off(); st.said++; done(all); },
        fail: () => { if (!alive(r)) return; off(); if (noMic) return idle(); live.className = 'live'; live.textContent = 'Didn\'t catch that. Tap the mic when you\'re ready.'; },
      }, long);
    };
    b.onclick = start;
    return start;
  }
  function typeBox(send) {
    if ($('.typ')) return;
    const f = document.createElement('form'); f.className = 'typ';
    f.innerHTML = '<input autocomplete="off" autocapitalize="off" spellcheck="false" lang="fr" aria-label="Type it in French" placeholder="Type it in French"><button class="sb go">Check</button>';
    f.onsubmit = (e) => { e.preventDefault(); const v = f.firstChild.value.trim(); if (v) send([v]); };
    ($('[data-type]') || $('.live')).closest('.srow, .live').before(f); deaf(); f.firstChild.focus();
  }

  // ---------- a round: one English line at a time
  function play(list, o) {
    const q = list.map((it) => ({ it })), res = []; let i = 0;
    const bar = () => host.mini ? '' : `<div class="st"><button class="sic" data-back aria-label="Stop">${ico('back')}</button><div class="prog"><i style="width:${Math.round(100 * i / q.length)}%"></i></div><span class="cnt">${i + 1} of ${q.length}</span></div>`;
    const out = () => { if (res.length && !host.mini) return finish(); home(); };
    function ask() {
      if (i >= q.length) return finish();
      const { it, again } = q[i], t0 = Date.now(); let helped = 0;
      const r = screen(`${bar()}<div class="ask"><div class="lab">${again ? 'One more time' : it.phrase ? 'How do you say...' : 'Say it in French'}</div><div class="en">${esc(it.en)}</div><div class="hint" aria-live="polite"></div>${noMic || host.mini ? '' : '<div class="tm"><i></i></div>'}</div>
        ${noMic ? `<div class="srow mid" style="margin:22px 0 6px"><button class="sb go" data-said>I've said it out loud</button></div><p class="live"></p><p class="note">${noMic}</p>` : `<button class="mic" data-mic data-key aria-label="Speak">${ico('mic')}</button><p class="live">Tap and say it</p>`}
        <div class="srow mid" style="margin-top:8px"><button class="sb ln" data-hint>Hint</button><button class="sb ln" data-type>Type it</button><button class="sb ln" data-show>Show me</button></div>`);
      const done = (said) => mark1(judge(it, said), true);
      const mark1 = (j, viaMic) => answer(it, j, { helped, viaMic, again, quick: Date.now() - t0 < 12000 });
      on('[data-back]', out);
      on('[data-hint]', () => { helped = 1; $('.hint').innerHTML = it.hint ? it.hint : it.phrase ? `Starts with <b>${esc(it.fr.split(' ').slice(0, it.fr.split(' ').length > 3 ? 2 : 1).join(' '))}...</b>` : `<b>${TENSES[it.t].n}</b> of <b>${esc(it.v)}</b>, with <b>${it.who === 'ce' ? 'c\' / ce' : it.who}</b>${it.x.o === 'y' ? ', and don\'t forget <b>y</b>' : ''}`; });
      on('[data-type]', () => typeBox((s) => mark1(judge(it, s), false)));
      on('[data-show]', () => mark1({ ok: false, kind: 'shown', said: '' }, false));
      on('[data-said]', () => { st.said++; self(it, again, helped); });
      const start = micUp(done, () => ask());
      if (start && setts().auto && !host.mini) setTimeout(() => alive(r) && !rec && !$('.typ') && start(), 350);
    }
    const frHTML = (it) => { if (it.phrase) return esc(it.fr); const k = it.fr.toLowerCase().indexOf(it.chunk.toLowerCase()); return k < 0 ? esc(it.fr) : esc(it.fr.slice(0, k)) + '<mark>' + esc(it.fr.slice(k, k + it.chunk.length)) + '</mark>' + esc(it.fr.slice(k + it.chunk.length)); };
    function log(it, ok, x) {
      if (!x.again) { res.push({ it, ok, helped: x.helped, quick: x.quick && ok }); mark(st, it.id, ok, x.helped, Date.now()); if (!ok && !host.mini) q.push({ it, again: 1 }); }
      keep();
    }
    function self(it, again, helped) {
      screen(`${bar()}<div class="fb2"><div class="hd">It's</div><div class="fr">${frHTML(it)}</div><div class="srow">${hear()}</div></div><p style="text-align:center;font-weight:700;margin-bottom:10px">How did you do?</p><div class="srow mid"><button class="sb go" data-y data-key>I got it</button><button class="sb" data-n>Not quite</button></div>`);
      sounds(it); talk(it.fr);
      on('[data-back]', out);
      on('[data-y]', () => { log(it, true, { again, helped }); next(); });
      on('[data-n]', () => { log(it, false, { again, helped }); next(); });
    }
    const sounds = (it) => { on('[data-hear]', () => { deaf(); talk(it.fr); }); on('[data-slow]', () => { deaf(); talk(it.fr, { slow: 1 }); }); };
    const next = () => { i++; host.mini ? finish() : ask(); };
    function answer(it, j, x) {
      let ok = j.ok, saved = false;
      const file = () => { if (!saved) { saved = true; log(it, ok, x); } };
      const loose = ok && !it.phrase && j.rest < 0.5;
      const we = it.who === 'on' ? 'People say "on" for "we" when they talk. Nous is right too.' : '';
      const why = ok ? (loose ? 'Verb\'s spot on. The rest was a bit different, so have a listen.' : it.x && it.x.tip || it.use || we) : j.kind === 'shown' ? (it.phrase ? it.use : (it.x.tip || TENSES[it.t].how)) : it.phrase ? j.why || it.use : [whyNot(it, j), it.x.tip].filter(Boolean).join(' ');
      const head1 = ok ? (x.helped ? 'Yes, that\'s it' : pickOne(['Yes!', 'Spot on', 'Exactly', 'Perfect'])) : j.kind === 'shown' ? 'Here it is' : j.kind === 'twin' ? 'Nearly' : 'Not quite';
      screen(`${bar()}<div class="lab" style="text-align:center;color:var(--smu)">${esc(it.en)}</div>
        <div class="fb2 ${ok ? '' : j.kind === 'shown' ? 'sh' : 'no'}"><div class="v">${head1}</div>${j.said ? `<div class="hd">I heard: ${esc(j.said)}</div>` : ''}<div class="fr" lang="fr">${frHTML(it)}</div><div class="srow">${hear()}</div>${why ? `<p class="why">${esc(why)}</p>` : ''}</div>
        ${ok || noMic ? '' : `<p style="text-align:center;font-weight:700">Now you say it</p><button class="mic sml" data-mic aria-label="Speak">${ico('mic')}</button><p class="live"></p>`}
        <div class="srow mid"><button class="sb ${ok || noMic ? 'go' : ''}" data-next data-key>${host.mini ? 'Done' : 'Next'}</button>${!ok && x.viaMic ? '<button class="sb ln" data-mis>I did say it right</button>' : ''}</div>`);
      const r = run;
      sounds(it); if (j.kind !== 'shown') sfx(ok ? 'ok' : 'bad');
      setTimeout(() => alive(r) && !rec && talk(it.fr), ok ? 450 : 700);
      on('[data-back]', () => { file(); out(); });
      on('[data-next]', () => { file(); next(); });
      on('[data-mis]', () => { ok = true; file(); next(); });
      if (!ok) micUp((said) => {
        const j2 = judge(it, said), l = $('.live');
        l.className = 'live w'; l.textContent = j2.ok ? 'That\'s it!' : 'I heard: ' + said[0] + '. Listen once more.';
        if (j2.ok) { sfx('ok'); $('[data-next]').classList.add('go'); } else talk(it.fr, { slow: 1 });
      }, () => { $('.live').textContent = noMic; });
    }
    function finish() {
      const good = res.filter((x) => x.ok).length, quick = res.filter((x) => x.quick && !x.helped).length, miss = res.filter((x) => !x.ok);
      const paid = good && host.reward ? host.reward(Math.min(12, good), 'spoke French') : '';
      if (host.mini) return host.done && host.done();
      screen(`${head(good >= 8 ? 'Très bien !' : good >= 5 ? 'Pas mal !' : 'Good practice')}<p class="big">${good} of ${res.length} right first time</p><p style="color:var(--smu)">${[quick ? quick + ' said quickly' : '', paid].filter(Boolean).join('. ')}</p>
        ${miss.length ? `<h3>These come back soon</h3><div class="ls">${miss.map((m, k) => `<div><button class="sic" data-i="${k}" aria-label="Hear it">${ico('ear')}</button><span><b>${esc(m.it.fr)}</b><small>${esc(m.it.en)}</small></span></div>`).join('')}</div>` : ''}
        <div class="srow" style="margin-top:18px"><button class="sb go" data-again data-key>Another round</button><button class="sb" data-back2>Pick something else</button></div>`);
      on('[data-i]', (e) => talk(miss[+e.currentTarget.dataset.i].it.fr)); on('[data-again]', o.again); on('[data-back]', home); on('[data-back2]', home);
    }
    ask();
  }
  const pickOne = (a) => a[Math.floor(Math.random() * a.length)];

  // ---------- a conversation
  function scene(sc) {
    const l = sc.prep.map(([, fr]) => PH.find((p) => p.fr === fr));
    learn(sc.n, l, () => chat(sc), 'Start talking', '<button class="sb" data-drill>Practise these first</button>');
    on('[data-drill]', () => play(shuffle(l), { again: () => scene(sc), name: 'phrases' }));
  }
  function chat(sc0) {
    const sc = { ...sc0, turns: sc0.turns.map((T) => { const o = T[5] && st.me && st.me.c1 ? mine(st).filter((i) => T[5].includes(i.k)).map((i) => i.fr) : []; return o.length ? [...T.slice(0, 4), o] : T; }) };
    const who = cast(sc.who), v = { pitch: who.pitch, rate: who.rate }; let i = 0, miss = 0, said = [], hits = 0, blind = false; const vous = sc.who !== 'friend' && sc.who !== 'leo';
    screen(`${head(esc(sc.n))}<label class="set" style="margin:-6px 0 8px"><input type="checkbox" data-blind> Hide their words, I'll just listen</label><div class="log" aria-live="polite"></div><div class="turn"></div>`);
    const r = run, log = $('.log'), turn = $('.turn');
    $('[data-blind]').onchange = (e) => { blind = e.target.checked; };
    on('[data-back]', home);
    const down = () => turn.scrollIntoView({ block: 'end', behavior: 'smooth' });
    function them(fr, en, then) {
      const d = document.createElement('div'); d.className = 'm';
      d.innerHTML = `${face(sc.who)}<div class="bb"><p lang="fr" ${blind ? 'hidden' : ''}>${esc(fr)}</p><small hidden>${esc(en)}</small><div class="tl"><button data-a>${ico('ear')} Again</button><button data-s>Slower</button>${blind ? '<button data-w>Show words</button>' : ''}<button data-e>English</button></div></div>`;
      const p = d.querySelector('p'), sm = d.querySelector('small');
      d.querySelector('[data-a]').onclick = () => { deaf(); talk(fr, v); }; d.querySelector('[data-s]').onclick = () => { deaf(); talk(fr, { ...v, slow: 1 }); };
      d.querySelector('[data-e]').onclick = () => { sm.hidden = !sm.hidden; };
      const w = d.querySelector('[data-w]'); if (w) w.onclick = () => { p.hidden = false; w.remove(); };
      log.append(d); down(); talk(fr, { ...v, end: () => alive(r) && then && then() });
    }
    function me(t, alt) {
      const d = document.createElement('div'); d.className = 'm me'; d.innerHTML = `<div class="bb"><p lang="fr">${esc(t)}</p></div>`; log.append(d);
      if (alt) { const a = document.createElement('div'); a.className = 'als'; a.innerHTML = `<span>You could also say: <b lang="fr">${esc(alt)}</b></span><button class="sic" aria-label="Hear it">${ico('ear')}</button>`; a.lastChild.onclick = () => { deaf(); talk(alt); }; log.append(a); }
    }
    function step() {
      if (i >= sc.turns.length) { turn.innerHTML = ''; return them(sc.bye, 'Goodbye!', () => setTimeout(() => alive(r) && end(), 900)); }
      miss = 0; const T = sc.turns[i]; box(T); them(T[0], T[1], () => go());
    }
    let go = () => {};
    function box(T) {
      turn.innerHTML = `<p class="gl"><small>Your turn</small>${esc(T[2])}</p>${noMic ? `<div class="srow mid" style="margin:12px 0 4px"><button class="sb go" data-said>I've said it out loud</button></div><p class="live"></p>` : `<button class="mic sml" data-mic data-key aria-label="Speak">${ico('mic')}</button><p class="live">Tap and answer</p>`}<div class="spkhp"></div><div class="srow mid"><button class="sb ln" data-help>Help me say it</button><button class="sb ln" data-type>Type it</button></div>`;
      const start = micUp((a) => heard(T, a), () => box(T));
      go = () => { if (start && setts().auto && !rec && !turn.querySelector('.typ')) start(); };
      on('[data-type]', () => typeBox((s) => heard(T, s))); on('[data-help]', () => help(T));
      on('[data-said]', () => { st.said++; me('...', T[4][0]); said.push(T[4][0]); hits++; i++; keep(); talk(T[4][0], { end: () => alive(r) && step() }); });
      down();
    }
    function help(T) {
      deaf(); turn.querySelector('.spkhp').innerHTML = T[4].map((g, k) => `<div class="spkhelp"><span lang="fr">${esc(g)}</span><button class="sic" data-g="${k}" aria-label="Hear it">${ico('ear')}</button></div>`).join('');
      on('[data-g]', (e) => { deaf(); talk(T[4][+e.currentTarget.dataset.g]); }); talk(T[4][0]); down();
    }
    function heard(T, a) {
      const g = gets(T, a);
      if (g.ok) {
        const near1 = T[4].reduce((b, x) => share(keys(x), keys(g.said)) > share(keys(b), keys(g.said)) ? x : b);
        me(g.said, T[4].find((x) => x !== near1) || null); said.push(near1); if (!miss) hits++; i++; sfx('ok'); keep(); turn.innerHTML = ''; return setTimeout(() => alive(r) && step(), 700);
      }
      miss++; me(g.said || '...');
      if (miss >= 3) { said.push(T[4][0]); i++; keep(); return them('D\'accord, pas grave !', 'Okay, never mind!', step); }
      box(T); if (miss === 2) { const h = () => help(T); return them(vous ? 'Pardon ? Je n\'ai pas compris.' : 'Pardon ? J\'ai pas compris.', 'Sorry? I didn\'t get that.', h); }
      them(g.en ? `En français, s'il ${vous ? 'vous' : 'te'} plaît !` : vous ? 'Pardon ? Vous pouvez répéter ?' : 'Pardon ? Tu peux répéter ?', g.en ? 'In French, please!' : 'Sorry? Can you say that again?', () => go());
    }
    function end() {
      const first = !st.scenes[sc.id]; st.scenes[sc.id] = (st.scenes[sc.id] || 0) + 1; keep();
      const paid = host.reward ? host.reward(first ? 10 : 5, 'conversation in French') : '';
      const l = [...new Set(said)];
      screen(`${head('You had a conversation')}<p class="big">${hits} of ${sc.turns.length} understood first time</p><p style="color:var(--smu)">${paid || ''}</p><h3>Worth keeping</h3><div class="ls">${l.map((f, k) => `<div><button class="sic" data-i="${k}" aria-label="Hear it">${ico('ear')}</button><span><b lang="fr">${esc(f)}</b></span></div>`).join('')}</div>
        <div class="srow" style="margin-top:18px"><button class="sb go" data-again data-key>Do it again</button><button class="sb" data-back2>Pick something else</button></div>`);
      on('[data-i]', (e) => talk(l[+e.currentTarget.dataset.i])); on('[data-again]', () => chat(sc)); on('[data-back]', home); on('[data-back2]', home);
    }
    step();
  }

  // 'me' or any lesson, 'ear', 'scene:cafe', 'tab:talk'
  function go(id) { const [k, v] = String(id).split(':'); if (k === 'ear') return ear(); if (k === 'tab') { tab = v; return home(); } const s = k === 'scene' && SCENES.find((x) => x.id === v); return s ? scene(s) : lesson(k); }
  return { home, lesson, go, stop: () => { run++; quiet(); }, one: () => play(deal(st, [...ITEMS, ...TAUGHT(st), ...PH.filter((p) => !p.scene)], 1, Date.now()), {}), visible: () => root.isConnected && root.offsetParent !== null };
}
// Laptop: space or Enter works the mic / Next, Esc goes back.
let open1 = null;
window.addEventListener('keydown', (e) => {
  if (!open1 || !open1.app.visible()) return;
  const t = e.target;
  if (e.key === 'Escape') { const b = open1.root.querySelector('[data-back]'); if (b) { e.preventDefault(); e.stopImmediatePropagation(); b.click(); } return; }
  if (t.closest && t.closest('input,textarea,select')) { e.stopPropagation(); return; }
  if ((e.key === ' ' || e.key === 'Enter') && !(t.closest && t.closest('button') && open1.root.contains(t) && !t.matches('[data-key]'))) {
    const b = open1.root.querySelector('[data-key]'); if (b) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) b.click(); }
  }
}, true);
setInterval(() => { if (open1 && !open1.app.visible()) { const h = open1.host; open1.app.stop(); open1 = null; h.shut && h.shut(); } }, 600);   // closed some other way: mic off
function show(root, host, id) { const app = mount(root, host); open1 = { root, app, host }; host.begin && host.begin(); id ? app.go(id) : app.home(); return app; }
// The first little lesson that hasn't been done on this device, for the Wanderwhy feed.
const newLesson = () => { if (window.COURSE === 7) return null; const m = read(KEY).met || {}, l = LESSONS.find((x) => !m['l:' + x.id]); return l ? { id: l.id, n: l.n, tease: l.tease } : null; };
window.SPEAK = { show, mount, newLesson, open: () => {} };

// ===== in mPower: Madame Laurent runs it, islanders are who you talk to =====
(function mp(n) {
  const G = window.__G;
  if (!G || !G.TALK || !G.over) { if (n < 100 && document.getElementById('over')) setTimeout(() => mp(n + 1), 150); return; }
  const CAST = { friend: ['rosa', 'Rosa', 1.15], leo: ['leo', 'Léo', 0.95], waiter: ['pierre', 'Pierre', 0.85], stranger: ['coco', 'Madame Coco', 1.05], shop: ['mo', 'Mo', 0.8], pharm: ['laurent', 'Madame Laurent', 1] };
  const host = {
    who: (k) => (k === 'leo' && !window.FRLAND ? host.who('friend') : { img: 'img/' + CAST[k][0] + '.webp', n: CAST[k][1], pitch: CAST[k][2] }),
    load: () => G.S.speak, store: (st) => { G.S.speak = st; G.save(); }, sfx: (k) => G.sfx(k),
    reward: (n, why) => { const g = window.EARN ? EARN(n) : n; G.gems(g, why); return '+' + g + ' gems'; }, exit: () => G.close(),
    begin: () => G.musStop && G.musStop(), shut: () => G.S.music !== false && G.musStart && G.musStart(),   // the mic would hear the music
    scroller: () => document.getElementById('over'),
  };
  const open = (id) => { const o = G.over('<div></div>'); show(o.firstElementChild, host, typeof id === 'string' ? id : ''); };
  window.SPEAK.open = open;
  const was = G.TALK.laurent;
  G.TALK.laurent = (a) => G.say('laurent', null, 'Bonjour ! Want to talk? You say it out loud, I listen, and you hear how it should sound. The more you do it, the less you freeze.', [
    { t: 'Say it out loud: tenses, phrases, conversations', f: () => open() }, { t: 'Réponse rapide (answer before the timer)', f: () => was(a) }, { t: 'Plus tard', f: G.close }]);
  if (location.hash === '#parler') setTimeout(open, 1200);
  window.addEventListener('hashchange', () => { if (location.hash === '#parler') open(); });
})(0);
})();
