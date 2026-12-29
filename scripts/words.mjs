/* Translates what the app shows, with Sarvam 105B, and checks the translations.

   npm run words                  fills in what a language does not have yet
   npm run words -- live.rest     translates these again, in every language
   npm run words -- --only=hi,ta  only these languages
   npm run words -- --check       changes nothing, and fails if something is missing or broken

   A translation that was corrected by hand stays, until it is asked for again. */

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { ACTIVITIES, COMPANY, GOALS, HOW_OFTEN, PLACES, TIMES } from '../app/about-you/data.ts';
import { FOODS } from '../app/food/foods.ts';
import { CITIES } from '../app/location/data.ts';
import { EXPERIENCE, GOALS as PROFILE_GOALS } from '../app/profile/data.ts';
import { QUEST_NAMES } from '../app/quests/goals.ts';
import { en } from '../app/words/en.ts';
import { LANGUAGES } from '../app/words/languages.ts';
import { WORKOUTS, titleOf } from '../app/workout/data.ts';

const FOLDER = new URL('../app/words/translations/', import.meta.url);
const AT_ONCE = 4;

/* What is saved in English, and only translated to show it. */
const lifts = WORKOUTS.flatMap((w) => w.exercises);
const portions = FOODS.map((f) => (f.portion.includes(' dry)') ? f.portion : f.portion.replace(/ \(.*/, ''))).filter((p) => !/^\d+ g$/.test(p));
const NAMES = {
  'Names of gym exercises. Write them the way gym-goers say them, which is the English name in the script of the language': lifts.map((e) => e.name),
  'Very short names of the same gym exercises, for a small space. Write the English word in the script of the language': lifts.map((e) => e.short),
  'Kinds of workout: push exercises, pull exercises and leg exercises. "Push Day" is a day of push exercises. Write push, pull and leg in the script of the language': WORKOUTS.flatMap((w) => [w.name, titleOf(w)]),
  'Fitness goals somebody can pick': [...GOALS, ...PROFILE_GOALS],
  'Sports and activities somebody can pick': ACTIVITIES,
  'Answers somebody can pick: how many days a week, where they train, when, with whom, and their experience': [...HOW_OFTEN.filter((x) => /[a-z]/i.test(x)), ...PLACES, ...TIMES, ...COMPANY, ...EXPERIENCE],
  'Daily missions, and places on the map': [...Object.values(QUEST_NAMES), 'Your gym', 'Demo gym'],
  'Indian cities. Use the usual spelling': Object.keys(CITIES),
  'Portions of food, next to the name of the food': [...portions, 'Calories only', 'bowl', 'bowls', 'cup', 'cups', 'glass', 'glasses', 'plate', 'plates', 'slice', 'slices'],
};

/* The words the app uses all the time, so that they are the same everywhere. "Rep" is said as "times": written in
   an Indian script, it is the word for rape. */
const TERMS = ['quest', 'level', 'workout', 'set (of an exercise)', 'reps, after a number', 'coach', 'gym', 'to log (food)', 'street', 'to colour in', 'account', 'breakfast', 'lunch', 'snack', 'dinner'];
const GLOSSARY = {
  hi: ['मिशन', 'लेवल', 'वर्कआउट', 'सेट', 'बार', 'कोच', 'जिम', 'दर्ज करें', 'गली', 'रंग भरें', 'खाता', 'नाश्ता', 'लंच', 'स्नैक', 'डिनर'],
  bn: ['মিশন', 'লেভেল', 'ওয়ার্কআউট', 'সেট', 'বার', 'কোচ', 'জিম', 'লিখে রাখুন', 'রাস্তা', 'রং ভরুন', 'অ্যাকাউন্ট', 'সকালের খাবার', 'দুপুরের খাবার', 'স্ন্যাকস', 'রাতের খাবার'],
  gu: ['મિશન', 'લેવલ', 'વર્કઆઉટ', 'સેટ', 'વાર', 'કોચ', 'જિમ', 'નોંધો', 'શેરી', 'રંગ પૂરો', 'એકાઉન્ટ', 'નાસ્તો', 'લંચ', 'સ્નેક', 'ડિનર'],
  kn: ['ಮಿಷನ್', 'ಲೆವೆಲ್', 'ವರ್ಕೌಟ್', 'ಸೆಟ್', 'ಬಾರಿ', 'ಕೋಚ್', 'ಜಿಮ್', 'ದಾಖಲಿಸಿ', 'ಬೀದಿ', 'ಬಣ್ಣ ತುಂಬಿ', 'ಖಾತೆ', 'ಬೆಳಗಿನ ತಿಂಡಿ', 'ಮಧ್ಯಾಹ್ನದ ಊಟ', 'ಸ್ನ್ಯಾಕ್', 'ರಾತ್ರಿ ಊಟ'],
  ml: ['മിഷൻ', 'ലെവൽ', 'വർക്കൗട്ട്', 'സെറ്റ്', 'തവണ', 'കോച്ച്', 'ജിം', 'രേഖപ്പെടുത്തുക', 'തെരുവ്', 'നിറം നൽകുക', 'അക്കൗണ്ട്', 'പ്രാതൽ', 'ഉച്ചഭക്ഷണം', 'സ്നാക്ക്', 'അത്താഴം'],
  mr: ['मिशन', 'लेव्हल', 'वर्कआउट', 'सेट', 'वेळा', 'कोच', 'जिम', 'नोंदवा', 'गल्ली', 'रंग भरा', 'खाते', 'नाश्ता', 'लंच', 'स्नॅक', 'डिनर'],
  or: ['ମିଶନ', 'ଲେଭେଲ', 'ୱାର୍କଆଉଟ', 'ସେଟ', 'ଥର', 'କୋଚ', 'ଜିମ', 'ଦର୍ଜ କରନ୍ତୁ', 'ଗଳି', 'ରଙ୍ଗ ଭରନ୍ତୁ', 'ଆକାଉଣ୍ଟ', 'ଜଳଖିଆ', 'ମଧ୍ୟାହ୍ନ ଭୋଜନ', 'ସ୍ନାକ୍ସ', 'ରାତ୍ରି ଭୋଜନ'],
  pa: ['ਮਿਸ਼ਨ', 'ਲੈਵਲ', 'ਵਰਕਆਊਟ', 'ਸੈੱਟ', 'ਵਾਰ', 'ਕੋਚ', 'ਜਿਮ', 'ਦਰਜ ਕਰੋ', 'ਗਲੀ', 'ਰੰਗ ਭਰੋ', 'ਖਾਤਾ', 'ਨਾਸ਼ਤਾ', 'ਲੰਚ', 'ਸਨੈਕ', 'ਡਿਨਰ'],
  ta: ['மிஷன்', 'லெவல்', 'ஒர்க்அவுட்', 'செட்', 'முறை', 'கோச்', 'ஜிம்', 'பதிவு செய்யவும்', 'தெரு', 'வண்ணம் தீட்டவும்', 'கணக்கு', 'காலை உணவு', 'மதிய உணவு', 'ஸ்நாக்ஸ்', 'இரவு உணவு'],
  te: ['మిషన్', 'లెవెల్', 'వర్కౌట్', 'సెట్', 'సార్లు', 'కోచ్', 'జిమ్', 'నమోదు చేయండి', 'వీధి', 'రంగులు నింపండి', 'ఖాతా', 'బ్రేక్‌ఫాస్ట్', 'లంచ్', 'స్నాక్', 'డిన్నర్'],
};

/** What a few words do not say by themselves. */
const NOTES = {
  'nav.main': 'Name of the main menu, for screen readers', 'nav.food': 'Tab for food and water', 'nav.progress': 'Tab with charts of how the training goes',
  'do.done': 'Button that ends something, and also what is said of a quest that is finished', 'do.next': 'Button to the next step', 'do.continue': 'Button to go on with a workout that was started', 'do.stop': 'Button',
  'do.removeOne': 'Screen reader name of a button. {name} is a food or a workout', 'and': 'Joins a list: "A, B" and "C"', 'count.of': '3 of 5',
  'time.hours': 'Very short: 5 h', 'time.minutes': 'Very short: 20 min', 'map.you': 'Name of the figure on the map that stands for the person',
  'map.toGo': 'How far they still have to walk', 'today.demo': 'The map shows example streets, not their own', 'today.levelUp': 'Praise', 'today.endsIn': 'The quests of today end in this much time',
  'quest.at': '{place} is a name', 'quest.there': 'Button: they have arrived', 'quest.walk': 'Button, very short: start walking there', 'quest.walkThere': 'Button: start walking to the gym', 'quest.setGym': 'Button: say which gym is theirs',
  'quest.over': '{over} is how many kcal it is over the limit', 'quest.soFar': 'Water they drank today', 'quest.start': 'Button',
  'workout.setsOf': '4 sets of 6–8: {reps} is how often the weight is lifted in each set', 'live.setsOf': '4 sets of 6–8: {reps} is how often the weight is lifted in each set',
  'live.set': 'Noun, a set of an exercise. Heading of a column with set 1, set 2', 'live.reps': 'Noun: how often the weight is lifted. Heading of a column', 'live.repWord': 'Follows a number: 8 reps',
  'live.rest': 'Noun: the break between two sets', 'live.restFor': 'Button: start a break of {time}', 'live.go': 'The break is over: start the next set now. One short, loud word', 'live.skipRest': 'Button',
  'live.liftedSoFar': 'All the kilos they lifted in this workout. {kg} kg has to stay outside <s>', 'live.lifted': 'Heading over the kilos they lifted in all', 'live.time': 'Heading over how long the workout took', 'live.over': '{name} is a workout: Push Day is finished',
  'live.setsOfAll': '18 of 20. {n} has to stay outside <s>', 'live.beats': 'A new record: {lift} and {before} are weights', 'live.saidNow': 'The exercise that comes now',
  'past.setsIn': '{sets} is "12 sets" and {time} is "45 minutes" or "under a minute"', 'past.questSum': '{days} is "5 days"', 'past.withDemo': '{quests} is "3 of 4 quests done"', 'past.demoWalk': 'A practice walk on the example streets',
  'progress.dinner': 'A dinner that stayed within the food plan', 'progress.workouts': 'Under a number', 'progress.fullDays': 'Goes with a number of days: 3 days, with every quest done', 'progress.sum': '{water}, {park} and {dinner} are how many days those were done',
  'progress.floor': 'A floor of a house in a drawing', 'progress.first': 'Today is the name of a page and stays inside <s>. It is called nav.today', 'progress.max': 'The most they could lift once', 'progress.maxInKg': 'The most they could lift once',
  'progress.lifts': 'Exercises with a weight', 'progress.changeLift': 'Button: show another exercise', 'progress.toCome': 'Said of a day that is not here yet', 'progress.before': 'Said of a day before they used the app',
  'food.plate': 'What they ate today, drawn as a plate', 'food.plan': 'Their food plan allows up to this much', 'food.logKcal': 'Button', 'food.also': 'Foods they picked before, in another search', 'food.more': 'Button: show {count} more foods',
  'water.of': 'Water they drank: 1.5 of 2.5 L', 'food.oneMore': 'Screen reader name of a plus button', 'food.oneLess': 'Screen reader name of a minus button',
  'coach.start': 'The coach says this', 'coach.askTrain': 'The person asks the coach this', 'coach.askLift': 'The person asks the coach this: which exercise has to get better', 'coach.askDinner': 'The person asks the coach this', 'coach.askSore': 'The person tells the coach this: it hurts',
  'coach.failed': 'The coach says this', 'coach.untitled': 'Name of a chat without one', 'coach.change': 'Button: the coach wrote down a meal, and something in it is not right', 'coach.stopped': 'They stopped the reply', 'coach.play': 'Read the reply aloud',
  'about.who': 'Heading: who they like to train with', 'about.where': 'Heading: where they like to train', 'about.when': 'Heading: when they like to train', 'about.other': 'In an empty field: another sport', 'about.answered': '3 of 5 questions answered',
  'profile.injuries': 'Injuries, or things the body can not do', 'gym.none': '“Today” is the name of a page', 'gym.place': 'Button: put a pin on the map', 'signIn.pitch': 'The slogan. Their city is a drawing, and it gets its colours from what they do', 'signIn.about': 'Lift means lifting weights',
  'location.isThis': 'The place on the map where they live', 'location.rough': 'The place on the map may be this far from the real one',
};

const SCRIPT = { hi: 'Devanagari', mr: 'Devanagari', bn: 'Bengali', gu: 'Gujarati', kn: 'Kannada', ml: 'Malayalam', or: 'Oriya', pa: 'Gurmukhi', ta: 'Tamil', te: 'Telugu' };
/** Latin letters that stay: units, the app's name, and what is between brackets. */
const LATIN = /\{\w+\}|<\/?s>|\b(kcal|kg|km|ml|g|m|L|XP|Overworld)\b/g;
const RAPE = /रेप|রেপ|રેપ|ਰੇਪ|ରେପ|ரேப்|రేప్|ರೇಪ್|റേപ്പ/;

const slots = (text) => (text.match(/\{\w+\}|<\/?s>/g) ?? []).sort().join(' ');
/** What is wrong with a translation, or null. */
function wrong(english, said, lang) {
  if (typeof english === 'object') return wrong(english.one, said?.one, lang) ?? wrong(english.other, said?.other, lang);
  if (typeof said !== 'string' || !said.trim()) return 'is missing';
  if (slots(english) !== slots(said)) return `has other slots: ${said}`;
  if (RAPE.test(said)) return `has the word for rape: ${said}`;
  const rest = said.replace(LATIN, '');
  if (/[a-z]/i.test(rest)) return `has Latin letters: ${said}`;
  const others = (rest.match(/\p{L}/gu) ?? []).filter((letter) => !new RegExp(`\\p{Script=${SCRIPT[lang]}}`, 'u').test(letter));
  if (others.length) return `has letters of another script (${others.join('')}): ${said}`;
  if (/[\n[\]]/.test(said) || /^\s*\d+\. /.test(said) || /^["“'].*["”']$/.test(said)) return `has more than the words: ${said}`;
  // A short one may end with the dot of an abbreviation, such as "5 h."
  const ends = /[.।]$/.test(said);
  if (/\.$/.test(english) !== ends && !(ends && said.replace(/\{\w+\}/g, '').length < 8)) return `${ends ? 'ends' : 'does not end'} with a full stop: ${said}`;
  if (/[०-९০-৯૦-૯೦-೯൦-൯୦-୯੦-੯௦-௯౦-౯]/.test(said)) return `has other digits: ${said}`;
  return null;
}

const instructions = (l) => `You translate the words of Overworld, a fitness game for people in India, from English into ${l.name}. In the game, people do daily quests on a map of their own streets. What they do colours in the houses in a drawing.

How to write
- The ${l.name} that people speak every day, as in a popular app. Not bookish. Common English words that everybody uses can stay English words, written in ${SCRIPT[l.id]} script.
- Polite and friendly. Speak to the person with the respectful "you".
- Short. Most of these are buttons, headings and labels in small spaces. Do not add words, and do not explain.
- Translate what is meant, not word for word.
- Write everything in ${SCRIPT[l.id]} script. Only these stay in Latin letters: kcal, kg, km, g, m, L, ml, XP, Overworld. Use the digits 0-9.
- Keep every {slot} and every <s> and </s> exactly as they are, and put them where the sentence needs them. The app puts a name or a number in a slot, and that word can not change its ending. So never join an ending to a slot. Build the sentence so that it needs none, or put a word such as a colon in between.
- Where there is "one" and "other", "one" is for the number 1 and "other" for all other numbers. Give both.
- Never write the English word "rep" or "reps" in ${SCRIPT[l.id]} script. It looks like a terrible word.

Always use these words
${TERMS.map((term, i) => `- ${term}: ${GLOSSARY[l.id][i]}`).join('\n')}

You get a numbered list. Some lines have a note in brackets that says what it is: do not translate the note. Answer with only a JSON object that has the numbers as its keys and the ${l.name} as its values, such as {"1": "…", "2": {"one": "…", "other": "…"}}.`;

async function ask(l, about, batch, temperature) {
  const list = batch.map(([key, english], i) => `${i + 1}. ${JSON.stringify(english)}${NOTES[key] ? `   [${NOTES[key]}]` : ''}`).join('\n');
  const response = await fetch('https://api.sarvam.ai/v2/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.SARVAM_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'sarvam-105b', max_tokens: 4096, temperature,
      // With these instructions it thinks until its tokens are used up, and never gets to an answer.
      reasoning_effort: 'none',
      messages: [{ role: 'system', content: instructions(l) }, { role: 'user', content: `${about ? `${about}.\n\n` : ''}${list}` }],
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`Sarvam answered ${response.status}: ${(await response.text()).slice(0, 200)}`);
  const text = (await response.json()).choices[0].message.content ?? '';
  const said = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1).replace(/<\s*\\?\/+\s*s>/g, '</s>'));
  return new Map(batch.map(([key], i) => [key, said[i + 1]]));
}

const load = (id) => {
  const file = new URL(`${id}.json`, FOLDER);
  return { sentences: {}, names: {}, ...(existsSync(file) && JSON.parse(readFileSync(file, 'utf8'))) };
};

const args = process.argv.slice(2);
const only = args.find((a) => a.startsWith('--only='))?.slice(7).split(',');
const again = new Set(args.filter((a) => !a.startsWith('--')));
const languages = LANGUAGES.filter((l) => l.id !== 'en' && (!only || only.includes(l.id)));
const names = [...new Set(Object.values(NAMES).flat())];

/** Everything that is missing or broken in one language. */
const problems = (l, now) => [
  ...Object.entries(en).map(([key, english]) => [key, wrong(english, now.sentences[key], l.id)]),
  ...names.map((name) => [name, wrong(name, now.names[name], l.id)]),
].filter(([, problem]) => problem);

if (!args.includes('--check')) {
  if (!process.env.SARVAM_API_KEY) throw new Error('SARVAM_API_KEY is not set. Add it to .env.local.');
  const shelves = new Map(languages.map((l) => [l, load(l.id)]));
  const write = (l) => {
    const { sentences, names: saved } = shelves.get(l);
    const inOrder = (keys, from) => Object.fromEntries(keys.filter((k) => k in from).map((k) => [k, from[k]]));
    writeFileSync(new URL(`${l.id}.json`, FOLDER), `${JSON.stringify({ sentences: inOrder(Object.keys(en), sentences), names: inOrder(names, saved) }, null, 1)}\n`);
  };
  const groups = [
    ['', Object.entries(en).map(([key, english]) => [key, english, 'sentences'])],
    ...Object.entries(NAMES).map(([about, list]) => [about, [...new Set(list)].map((name) => [name, name, 'names'])]),
  ];
  for (const l of languages) for (const [, list] of groups) for (const [key, , shelf] of list) if (again.has(key)) delete shelves.get(l)[shelf][key];

  // What comes back broken is asked for again, in smaller lists and with more freedom.
  for (const [size, temperature] of [[30, 0.2], [10, 0.3], [2, 0.5], [1, 0.8]]) {
    const jobs = [];
    for (const l of languages) {
      for (const [about, list] of groups) {
        const todo = list.filter(([key, english, shelf]) => wrong(english, shelves.get(l)[shelf][key], l.id));
        for (let i = 0; i < todo.length; i += size) jobs.push({ l, about, batch: todo.slice(i, i + size) });
      }
    }
    if (!jobs.length) break;
    console.log(`Asking ${jobs.length} times, for up to ${size} at once`);
    const work = async () => {
      for (let job = jobs.shift(); job; job = jobs.shift()) {
        const { l, about, batch } = job;
        try {
          const said = await ask(l, about, batch, temperature);
          for (const [key, english, shelf] of batch) if (!wrong(english, said.get(key), l.id)) shelves.get(l)[shelf][key] = said.get(key);
          write(l);
        } catch (error) {
          // Sarvam takes about one question a second. This one goes back on the pile.
          if (/ 429/.test(error.message)) {
            jobs.push(job);
            await new Promise((done) => setTimeout(done, 1500 + Math.random() * 1500));
          }
        }
      }
    };
    await Promise.all(Array.from({ length: AT_ONCE }, work));
  }
}

const bad = languages.flatMap((l) => problems(l, load(l.id)).map(([key, problem]) => `${l.name}: ${key} ${problem}`));
console.log(bad.length ? bad.join('\n') : `All ${languages.length} languages have everything.`);
if (bad.length) process.exitCode = 1;
