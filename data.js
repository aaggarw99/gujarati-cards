/**
 * Initial Gujarati spoken phrase deck & notepad parser.
 * Purely phonetic Gujarati (no Gujarati script).
 */

const INITIAL_CARDS = [
  // Special / Pinned
  {
    id: 'special-1',
    gujarati: 'Oo tane bau pyaar karu chu',
    pronunciation: 'OO TA-neh BAU PYAAR KA-roo chhoo',
    english: 'I love you so much',
    lesson: 'Lesson 6: Building Sentences',
    starred: true
  },

  // LESSON 1: GREETINGS & BASICS
  { id: 'l1-1', gujarati: 'Kem cho?', pronunciation: 'KEM chho?', english: 'How are you?', lesson: 'Lesson 1: Greetings & Basics' },
  { id: 'l1-2', gujarati: 'Majama!', pronunciation: 'ma-JAA-maa', english: "I'm good!", lesson: 'Lesson 1: Greetings & Basics' },
  { id: 'l1-3', gujarati: 'Su karyu?', pronunciation: 'SOO kur-you?', english: "What's up?", lesson: 'Lesson 1: Greetings & Basics' },
  { id: 'l1-4', gujarati: 'Saras', pronunciation: 'SA-ras', english: 'Good', lesson: 'Lesson 1: Greetings & Basics' },
  { id: 'l1-5', gujarati: 'Haa', pronunciation: 'HAA', english: 'Yes.', lesson: 'Lesson 1: Greetings & Basics' },
  { id: 'l1-6', gujarati: 'Na', pronunciation: 'NAA', english: 'No.', lesson: 'Lesson 1: Greetings & Basics' },
  { id: 'l1-7', gujarati: 'Chalo!', pronunciation: 'CHAA-lo', english: "Let's go!", lesson: 'Lesson 1: Greetings & Basics' },
  { id: 'l1-8', gujarati: 'Mane khabar nathi', pronunciation: 'MA-neh KHA-bar NAA-thee', english: "I don't know.", lesson: 'Lesson 1: Greetings & Basics' },

  // LESSON 2: INTRODUCTIONS
  { id: 'l2-1', gujarati: 'Maru naam ___ che', pronunciation: 'MA-roo naam ___ chhe', english: 'My name is ___.', lesson: 'Lesson 2: Introductions' },
  { id: 'l2-2', gujarati: 'Tamaru naam su che?', pronunciation: 'TA-ma-roo naam SOO chhe?', english: "What's your name?", lesson: 'Lesson 2: Introductions' },
  { id: 'l2-3', gujarati: 'Mane Gujarati nathi aavdtu', pronunciation: 'MA-neh gu-ja-RAA-tee NAA-thee AAV-dtoo', english: "I don't know Gujarati.", lesson: 'Lesson 2: Introductions' },
  { id: 'l2-4', gujarati: 'Hu thodu Gujarati bolu chu', pronunciation: 'HOO THO-doo gu-ja-RAA-tee BO-loo chhoo', english: 'I speak a little Gujarati.', lesson: 'Lesson 2: Introductions' },

  // LESSON 3: ASKING QUESTIONS
  { id: 'l3-1', gujarati: 'Shu?', pronunciation: 'SHOO?', english: 'What?', lesson: 'Lesson 3: Asking Questions' },
  { id: 'l3-2', gujarati: 'Kem?', pronunciation: 'KEM?', english: 'Why? / How?', lesson: 'Lesson 3: Asking Questions' },
  { id: 'l3-3', gujarati: 'Kya?', pronunciation: 'KYAA?', english: 'Where?', lesson: 'Lesson 3: Asking Questions' },
  { id: 'l3-4', gujarati: 'Kyare?', pronunciation: 'KYAA-reh?', english: 'When?', lesson: 'Lesson 3: Asking Questions' },
  { id: 'l3-5', gujarati: 'Kon?', pronunciation: 'KON?', english: 'Who?', lesson: 'Lesson 3: Asking Questions' },
  { id: 'l3-6', gujarati: 'Shu karo cho?', pronunciation: 'SHOO KA-ro chho?', english: 'What are you doing?', lesson: 'Lesson 3: Asking Questions' },
  { id: 'l3-7', gujarati: 'Kya jao cho?', pronunciation: 'KYAA jao chho?', english: 'Where are you going?', lesson: 'Lesson 3: Asking Questions' },
  { id: 'l3-8', gujarati: 'Jamya?', pronunciation: 'JAM-yaa?', english: 'Did you eat? (polite/plural)', lesson: 'Lesson 3: Asking Questions' },
  { id: 'l3-9', gujarati: 'Shu thayu?', pronunciation: 'SHOO THA-yoo?', english: 'What happened?', lesson: 'Lesson 3: Asking Questions' },
  { id: 'l3-10', gujarati: 'Ketlu?', pronunciation: 'KET-loo?', english: 'How much?', lesson: 'Lesson 3: Asking Questions' },
  { id: 'l3-11', gujarati: 'Kone?', pronunciation: 'KO-neh?', english: 'To whom?', lesson: 'Lesson 3: Asking Questions' },

  // LESSON 4: EVERYDAY CONVERSATION
  { id: 'l4-1', gujarati: 'Kai nahi', pronunciation: 'KAI na-HEE', english: 'Nothing.', lesson: 'Lesson 4: Everyday Conversation' },
  { id: 'l4-2', gujarati: 'Hu jamu chu', pronunciation: 'HOO JA-moo chhoo', english: "I'm eating.", lesson: 'Lesson 4: Everyday Conversation' },
  { id: 'l4-3', gujarati: 'Hu jau chu', pronunciation: 'HOO JAO chhoo', english: "I'm going.", lesson: 'Lesson 4: Everyday Conversation' },
  { id: 'l4-4', gujarati: 'Mane bhukh lagi che', pronunciation: 'MA-neh BHOOKH LAA-gee chhe', english: "I'm hungry.", lesson: 'Lesson 4: Everyday Conversation' },
  { id: 'l4-5', gujarati: 'Mane taras lagi che', pronunciation: 'MA-neh TA-ras LAA-gee chhe', english: "I'm thirsty.", lesson: 'Lesson 4: Everyday Conversation' },
  { id: 'l4-6', gujarati: 'Mane thak lagyu che', pronunciation: 'MA-neh THAAK LAA-gyoo chhe', english: "I'm tired.", lesson: 'Lesson 4: Everyday Conversation' },
  { id: 'l4-7', gujarati: 'Mane game che', pronunciation: 'MA-neh GAA-meh chhe', english: 'I like it.', lesson: 'Lesson 4: Everyday Conversation' },
  { id: 'l4-8', gujarati: 'Mane nathi gamtu', pronunciation: 'MA-neh NAA-thee GAAM-too', english: "I don't like it.", lesson: 'Lesson 4: Everyday Conversation' },

  // LESSON 5: FOOD & EATING
  { id: 'l5-1', gujarati: 'Jamyu?', pronunciation: 'JAM-yoo?', english: 'Did you eat? (casual)', lesson: 'Lesson 5: Food & Eating' },
  { id: 'l5-2', gujarati: 'Shu khasho?', pronunciation: 'SHOO KHAA-sho?', english: 'What will you eat?', lesson: 'Lesson 5: Food & Eating' },
  { id: 'l5-3', gujarati: 'Bahu tikhu che', pronunciation: 'BA-hoo TEE-khoo chhe', english: "It's too spicy.", lesson: 'Lesson 5: Food & Eating' },
  { id: 'l5-4', gujarati: 'Mane bhave che', pronunciation: 'MA-neh BHAA-veh chhe', english: 'I like it (food).', lesson: 'Lesson 5: Food & Eating' },
  { id: 'l5-5', gujarati: 'Mane nathi bhavtu', pronunciation: 'MA-neh NAA-thee BHAA-vtoo', english: "I don't like it (food).", lesson: 'Lesson 5: Food & Eating' },

  // LESSON 6: BUILDING SENTENCES — Important words
  { id: 'l6-1', gujarati: 'Hu', pronunciation: 'HOO', english: 'I', lesson: 'Lesson 6: Building Sentences' },
  { id: 'l6-2', gujarati: 'Tame', pronunciation: 'TA-meh', english: 'You (polite)', lesson: 'Lesson 6: Building Sentences' },
  { id: 'l6-3', gujarati: 'Tu', pronunciation: 'TOO', english: 'You (informal)', lesson: 'Lesson 6: Building Sentences' },
  { id: 'l6-4', gujarati: 'Mane', pronunciation: 'MA-neh', english: 'To me / I (in certain expressions)', lesson: 'Lesson 6: Building Sentences' },
  { id: 'l6-5', gujarati: 'Maru', pronunciation: 'MA-roo', english: 'My', lesson: 'Lesson 6: Building Sentences' },
  { id: 'l6-6', gujarati: 'Nathi', pronunciation: 'NAA-thee', english: 'Not', lesson: 'Lesson 6: Building Sentences' },
  { id: 'l6-7', gujarati: 'Pan', pronunciation: 'PAAN', english: 'Also / Too', lesson: 'Lesson 6: Building Sentences' },
  { id: 'l6-8', gujarati: 'Ane', pronunciation: 'A-neh', english: 'And', lesson: 'Lesson 6: Building Sentences' },
  { id: 'l6-9', gujarati: 'Aaje', pronunciation: 'AA-jeh', english: 'Today', lesson: 'Lesson 6: Building Sentences' },
  { id: 'l6-10', gujarati: 'Kale', pronunciation: 'KAA-leh', english: 'Tomorrow / Yesterday (depends on context)', lesson: 'Lesson 6: Building Sentences' },

  // LESSON 6: BUILDING SENTENCES — Useful sentences
  { id: 'l6-11', gujarati: 'Mane khabar che', pronunciation: 'MA-neh KHA-bar chhe', english: 'I know.', lesson: 'Lesson 6: Building Sentences' },
  { id: 'l6-12', gujarati: 'Mane joie che', pronunciation: 'MA-neh JO-ee-eh chhe', english: 'I want it.', lesson: 'Lesson 6: Building Sentences' },
  { id: 'l6-13', gujarati: 'Mane nathi joie', pronunciation: 'MA-neh NAA-thee JO-ee', english: "I don't want it.", lesson: 'Lesson 6: Building Sentences' },
  { id: 'l6-14', gujarati: 'Hu busy chu', pronunciation: 'HOO BIZ-ee chhoo', english: "I'm busy.", lesson: 'Lesson 6: Building Sentences' },
  { id: 'l6-15', gujarati: 'Hu free chu', pronunciation: 'HOO FREE chhoo', english: "I'm free.", lesson: 'Lesson 6: Building Sentences' },
  { id: 'l6-16', gujarati: 'Mane tari yaad aave che', pronunciation: 'MA-neh TAA-ree YAAD AA-veh chhe', english: 'I miss you.', lesson: 'Lesson 6: Building Sentences', starred: true },
  { id: 'l6-17', gujarati: 'Hu tane pyaar karu chu', pronunciation: 'HOO TA-neh PYAAR KA-roo chhoo', english: 'I love you.', lesson: 'Lesson 6: Building Sentences', starred: true }
];

/**
 * Word-level glossary for isolating building blocks inside phrases.
 */
const WORD_GLOSSARY = {
  hu: { meaning: 'I', pron: 'HOO' },
  oo: { meaning: 'I (casual)', pron: 'OO' },
  tame: { meaning: 'you (polite)', pron: 'TA-meh' },
  tu: { meaning: 'you (informal)', pron: 'TOO' },
  tane: { meaning: 'to you / you', pron: 'TA-neh' },
  tari: { meaning: 'your', pron: 'TAA-ree' },
  mane: { meaning: 'to me / I', pron: 'MA-neh' },
  maru: { meaning: 'my', pron: 'MA-roo' },
  tamaru: { meaning: 'your (polite)', pron: 'TA-ma-roo' },
  naam: { meaning: 'name', pron: 'naam' },
  che: { meaning: 'is / are', pron: 'chhe' },
  chu: { meaning: 'am', pron: 'chhoo' },
  cho: { meaning: 'are (you)', pron: 'chho' },
  nathi: { meaning: 'not / no', pron: 'NAA-thee' },
  nahi: { meaning: 'not / nothing', pron: 'na-HEE' },
  kai: { meaning: 'anything', pron: 'KAI' },
  pan: { meaning: 'also / too', pron: 'PAAN' },
  ane: { meaning: 'and', pron: 'A-neh' },
  aaje: { meaning: 'today', pron: 'AA-jeh' },
  kale: { meaning: 'tomorrow / yesterday', pron: 'KAA-leh' },
  khabar: { meaning: 'knowledge / know', pron: 'KHA-bar' },
  game: { meaning: 'like (general)', pron: 'GAA-meh' },
  gamtu: { meaning: 'like (with nathi)', pron: 'GAAM-too' },
  bhave: { meaning: 'like (food)', pron: 'BHAA-veh' },
  bhavtu: { meaning: 'like food (with nathi)', pron: 'BHAA-vtoo' },
  joie: { meaning: 'want / need', pron: 'JO-ee-eh' },
  bhukh: { meaning: 'hunger', pron: 'BHOOKH' },
  taras: { meaning: 'thirst', pron: 'TA-ras' },
  thak: { meaning: 'tiredness', pron: 'THAAK' },
  lagi: { meaning: 'felt / hit', pron: 'LAA-gee' },
  lagyu: { meaning: 'felt / hit', pron: 'LAA-gyoo' },
  bahu: { meaning: 'very / too much', pron: 'BA-hoo' },
  bau: { meaning: 'so much / very', pron: 'BAU' },
  tikhu: { meaning: 'spicy', pron: 'TEE-khoo' },
  pyaar: { meaning: 'love', pron: 'PYAAR' },
  karu: { meaning: 'do', pron: 'KA-roo' },
  karo: { meaning: 'doing (you)', pron: 'KA-ro' },
  karyu: { meaning: 'did / up to', pron: 'kur-you' },
  yaad: { meaning: 'memory / miss', pron: 'YAAD' },
  aave: { meaning: 'comes', pron: 'AA-veh' },
  shu: { meaning: 'what', pron: 'SHOO' },
  su: { meaning: 'what', pron: 'SOO' },
  kem: { meaning: 'how / why', pron: 'KEM' },
  kya: { meaning: 'where', pron: 'KYAA' },
  kyare: { meaning: 'when', pron: 'KYAA-reh' },
  kon: { meaning: 'who', pron: 'KON' },
  kone: { meaning: 'to whom', pron: 'KO-neh' },
  ketlu: { meaning: 'how much', pron: 'KET-loo' },
  jamu: { meaning: 'eat / eating', pron: 'JA-moo' },
  jau: { meaning: 'go / going', pron: 'JAO' },
  jao: { meaning: 'going (you)', pron: 'jao' },
  jamya: { meaning: 'ate (polite)', pron: 'JAM-yaa' },
  jamyu: { meaning: 'ate (casual)', pron: 'JAM-yoo' },
  khasho: { meaning: 'will eat', pron: 'KHAA-sho' },
  thayu: { meaning: 'happened', pron: 'THA-yoo' },
  thodu: { meaning: 'a little', pron: 'THO-doo' },
  gujarati: { meaning: 'Gujarati', pron: 'gu-ja-RAA-tee' },
  bolu: { meaning: 'speak', pron: 'BO-loo' },
  aavdtu: { meaning: 'know how to', pron: 'AAV-dtoo' },
  busy: { meaning: 'busy', pron: 'BIZ-ee' },
  free: { meaning: 'free', pron: 'FREE' }
};

function getWordBreakdown(gujaratiPhrase) {
  const words = gujaratiPhrase
    .replace(/[?!.,]/g, '')
    .trim()
    .split(/\s+/)
    .filter((w) => w && w !== '___');
  if (words.length < 2) return [];
  return words.map((w) => {
    const info = WORD_GLOSSARY[w.toLowerCase()];
    return {
      word: w,
      meaning: info ? info.meaning : null,
      pron: info ? info.pron : null
    };
  });
}

function toTitleCase(str) {
  return str
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\bAnd\b/g, '&');
}

function normalizeKey(gujarati) {
  return gujarati
    .toLowerCase()
    .replace(/[?.!,—–-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Parses pasted notepad text into structured cards.
 * Recognizes:
 * - "LESSON 7: FAMILY" headers
 * - "* Gujarati (PRON) — English"
 * - "- Gujarati - English"
 */
function parseNotepadText(rawText) {
  const lines = rawText.split(/\r?\n/);
  let currentLesson = 'Custom Notes';
  const parsed = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Lesson heading
    const lessonMatch = line.match(/^lesson\s+(\d+)\s*[:\-–—]\s*(.+)$/i);
    if (lessonMatch) {
      currentLesson = `Lesson ${lessonMatch[1]}: ${toTitleCase(lessonMatch[2].trim())}`;
      continue;
    }

    // Strip leading bullets (*, -, •, numbers)
    const cleaned = line.replace(/^[\*\-•]+\s*/, '').trim();

    // Split on em-dash, en-dash, or spaced hyphen
    const sepMatch = cleaned.match(/^(.+?)\s+(?:—|–|-)\s+(.+)$/);
    if (!sepMatch) continue;

    let left = sepMatch[1].trim();
    const english = sepMatch[2].trim();
    if (!left || !english) continue;

    let pronunciation = '';
    const pronMatch = left.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
    if (pronMatch) {
      left = pronMatch[1].trim();
      pronunciation = pronMatch[2].trim();
    }

    parsed.push({
      id: 'custom-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
      gujarati: left,
      pronunciation,
      english,
      lesson: currentLesson,
      starred: false
    });
  }

  return parsed;
}
