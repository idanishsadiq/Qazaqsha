import type { CourseModule, QuizQuestion } from '../types';
import { A1_EXPANSION_VOCABULARY } from './vocabulary';

function idsFor(prefix: string, extra: string[] = []): string[] {
  const list = Array.from({ length: 50 }, (_, i) => `${prefix}-${i + 1}`);
  for (const id of extra) {
    if (!list.includes(id)) list.push(id);
  }
  return list;
}

/**
 * Deterministically builds 14 varied vocabulary, listening, and matching-pair
 * questions from the active module's 50 dedicated A1 words so every module
 * delivers 26+ authentic questions across all formats without repetition.
 */
function buildModuleVocabQuizzes(prefix: string, topicTitle: string): QuizQuestion[] {
  const words = A1_EXPANSION_VOCABULARY.filter((w) => w.id.startsWith(`${prefix}-`));
  if (words.length < 16) return [];

  const questions: QuizQuestion[] = [];
  const pickDistractors = (targetIdx: number, field: 'en' | 'kz'): string[] => {
    const picked: string[] = [];
    const targetVal = words[targetIdx][field];
    let offset = 7;
    while (picked.length < 3 && offset < words.length + 15) {
      const cand = words[(targetIdx + offset) % words.length][field];
      if (cand !== targetVal && !picked.includes(cand)) {
        picked.push(cand);
      }
      offset += 5;
    }
    return [targetVal, ...picked];
  };

  // 4x Kazakh -> English questions
  [1, 9, 18, 29].forEach((idx, n) => {
    const w = words[idx];
    const opts = pickDistractors(idx, 'en');
    const rotated = opts.map((_, i) => opts[(i + n) % opts.length]);
    questions.push({
      type: 'kz2en',
      topic: `${topicTitle} · Vocabulary`,
      prompt: `What does "${w.kz}" mean in English?`,
      options: rotated,
      correct: w.en,
      explanation: `${w.kz} (${w.translit}) means "${w.en}". Example: ${w.exampleKz} (${w.exampleEn})`,
    });
  });

  // 4x English -> Kazakh questions
  [4, 14, 24, 37].forEach((idx, n) => {
    const w = words[idx];
    const opts = pickDistractors(idx, 'kz');
    const rotated = opts.map((_, i) => opts[(i + n + 1) % opts.length]);
    questions.push({
      type: 'en2kz',
      topic: `${topicTitle} · Vocabulary`,
      prompt: `Choose the Kazakh word for "${w.en}":`,
      options: rotated,
      correct: w.kz,
      explanation: `"${w.en}" in Kazakh is ${w.kz} (${w.guide}).`,
    });
  });

  // 3x Audio Listening comprehension questions
  [6, 21, 41].forEach((idx, n) => {
    const w = words[idx];
    const opts = pickDistractors(idx, 'en');
    const rotated = opts.map((_, i) => opts[(i + n + 2) % opts.length]);
    questions.push({
      type: 'listen',
      topic: `${topicTitle} · Listening`,
      prompt: 'Listen to the Kazakh word and pick its English meaning:',
      audioText: w.kz,
      guideFallback: w.guide,
      options: rotated,
      correct: w.en,
      explanation: `You heard "${w.kz}" (${w.translit}), which means "${w.en}".`,
    });
  });

  // 3x Multi-Pair Matching questions (covering 12 more words)
  [
    [2, 11, 20, 32],
    [13, 26, 35, 44],
    [16, 28, 39, 48],
  ].forEach((group, gIdx) => {
    questions.push({
      type: 'match',
      topic: `${topicTitle} · Word Match`,
      prompt: `Match Set ${gIdx + 1}: Connect each Kazakh word with its English meaning:`,
      pairs: group.map((i) => ({ kz: words[i].kz, en: words[i].en })),
      explanation: group.map((i) => `${words[i].kz} = ${words[i].en}`).join(' · '),
    });
  });

  return questions;
}

export const A1_MODULES: CourseModule[] = [
  // =========================================================================
  // MODULE 1: Introduction to Kazakh
  // =========================================================================
  {
    id: 'a1-m1',
    number: 1,
    title: 'Introduction to Kazakh',
    estimatedHours: 'Full-Day Module · 5–6 hrs · 54 words · 26 questions',
    imageKey: 'steppe',
    objectives: [
      'Understand how Kazakh works (Turkic roots, agglutinative suffixes, no grammatical gender)',
      'Master 54 essential survival words and polite everyday expressions',
      'Ask for repetition, slow speech, meanings, and say polite greetings and thanks',
      'Read basic syllable rhythms and speak your first complete Kazakh sentences aloud',
    ],
    explanation:
      'Welcome to Kazakh (Қазақ тілі)! Spoken across Kazakhstan and Turkic Central Asia, Kazakh belongs to the Kipchak branch of the Turkic language family. Three wonderful advantages make Kazakh surprisingly logical for English speakers: (1) there is zero grammatical gender — "ол" means he, she, and it; (2) nouns have no "a/an/the" articles; and (3) words build cleanly like Lego blocks by attaching predictable suffixes onto an unchanging root.',
    culturalNote:
      'Kazakhstan values warm, unhurried hospitality (қонақжайлылық). Even knowing a few sincere Kazakh greetings and "Рақмет!" immediately brings smiles in Astana, Almaty, and every region across the steppe.',
    deepDiveSections: [
      {
        heading: 'How Kazakh Builds Words (Agglutination)',
        body: 'Instead of juggling separate prepositions like "in, to, from, my, with", Kazakh snaps short, clear endings directly onto the end of a noun. Notice how the root "қала" (city) never mutates inside:',
        keyTable: [
          { kz: 'қала', guide: 'qah-LAH', en: 'city (root word)' },
          { kz: 'қала-лар', guide: 'qah-lah-LAHR', en: 'cities (plural -лар)' },
          { kz: 'қала-да', guide: 'qah-lah-DA', en: 'in the city (locative -да)' },
          { kz: 'қала-м', guide: 'qah-LAHM', en: 'my city (possessive -м)' },
          { kz: 'қала-м-да', guide: 'qah-lahm-DA', en: 'in my city (my + in)' },
        ],
      },
      {
        heading: 'Sentence Order & Stress Rhythm',
        body: 'Kazakh follows Subject – Object – Verb (SOV) word order, placing the action verb at the very end. Word stress almost always lands lightly on the FINAL syllable of a word, giving Kazakh a steady, rhythmic cadence.',
        keyTable: [
          { kz: 'Мен шай ішемін.', guide: 'men shy i-she-MIN', en: 'I tea drink (I drink tea).' },
          { kz: 'Сіз ағылшынша сөйлейсіз бе?', guide: 'siz ah-ghyl-shyn-SHA söy-ley-SIZ be', en: 'Do you speak English?' },
          { kz: 'Бұл қазақша қалай?', guide: 'bool qah-zahq-SHA qah-LAY', en: 'How is this in Kazakh?' },
        ],
      },
      {
        heading: 'Classroom & Street Survival Toolkit',
        body: 'As an absolute beginner, your four strongest tools in real conversations are asking people to slow down, repeat, explain meaning, or confirm understanding without switching out of Kazakh:',
        keyTable: [
          { kz: 'Өтінемін, баяу сөйлеңізші.', guide: 'ö-ti-ne-MIN bah-YOW söy-le-ngiz-SHI', en: 'Please speak slowly.' },
          { kz: 'Қайталаңызшы.', guide: 'qay-tah-lah-NGYZ-shy', en: 'Please repeat that.' },
          { kz: 'Мен аз ғана түсінемін.', guide: 'men ahz ghah-NA tü-si-ne-MIN', en: 'I understand a little bit.' },
          { kz: 'Рақмет, бәрі түсінікті!', guide: 'rahq-MET, bä-RI tü-si-nik-TI', en: 'Thanks, everything is clear!' },
        ],
      },
    ],
    videoLesson: {
      title: 'Video Lesson 1: Welcome to Қазақ тілі',
      subtitle: 'Step-by-step audiovisual walkthrough of Kazakh logic, stress, and survival phrases',
      durationLabel: '6 scenes · Interactive audio video',
      scenes: [
        {
          title: 'Scene 1 · Your First Polite Greeting',
          kz: 'Сәлеметсіз бе! Қош келдіңіз!',
          translit: 'Sälemetsiz be! Qosh keldiñiz!',
          en: 'Hello (polite)! Welcome!',
          tip: 'Keep the final syllable slightly lifted: sä-le-met-SIZ be!',
        },
        {
          title: 'Scene 2 · Expressing Warm Thanks',
          kz: 'Көп рақмет! — Оқасы жоқ.',
          translit: 'Köp raqmet! — Oqasy joq.',
          en: 'Thank you very much! — You are welcome.',
          tip: 'Notice "Қ" in рақмет is a deep throat k-sound, not a soft English k.',
        },
        {
          title: 'Scene 3 · Asking for Slow Speech',
          kz: 'Кешіріңіз, өтінемін, баяу сөйлеңізші.',
          translit: 'Keshiriñiz, ötinemin, bayau söyleñizshi.',
          en: 'Excuse me, please speak slowly.',
          tip: 'Adding "-ші/-шы" softens any polite request into gentle courtesy.',
        },
        {
          title: 'Scene 4 · No Gender & No Articles',
          kz: 'Ол студент. Бұл — жаңа кітап.',
          translit: 'Ol student. Būl — jaña kitap.',
          en: 'He or she is a student. This is a new book.',
          tip: '"Ол" works identically for he, she, and it — zero gender memorization!',
        },
        {
          title: 'Scene 5 · Asking What Something Means',
          kz: 'Бұл қазақша қалай аталады?',
          translit: 'Būl qazaqsha qalay atalady?',
          en: 'How is this called in Kazakh?',
          tip: 'Point to any everyday object and use this exact pattern to grow vocabulary fast.',
        },
        {
          title: 'Scene 6 · Encouraging Sign-Off',
          kz: 'Бірге қазақша үйренейік! Сәттілік!',
          translit: 'Birge qazaqsha üyreneik! Sättilik!',
          en: 'Let us learn Kazakh together! Good luck!',
          tip: 'Practice saying every scene aloud once at 0.75x speed, then at 1.0x speed.',
        },
      ],
    },
    vocabIds: idsFor('a1m1', ['gr-1', 'gr-2', 'ex-1', 'ex-3']),
    grammarNote:
      'Kazakh has no grammatical gender and places verbs at the end. Suffixes attach cleanly to roots while matching front/back vowel harmony. Use polite "Сіз" with strangers, elders, and teachers.',
    examples: [
      { kz: 'Сәлеметсіз бе! Менің атым — Алина.', en: 'Hello (polite)! My name is Alina.', guide: 'sä-le-met-SIZ be, me-NING ah-TYM Ah-li-na' },
      { kz: 'Кешіріңіз, қайталаңызшы.', en: 'Excuse me, please repeat.', guide: 'ke-shi-ri-NGIZ, qay-tah-lah-NGYZ-shy' },
      { kz: 'Мен қазақ тілін үйреніп жүрмін.', en: 'I am learning Kazakh.', guide: 'men qah-ZAHQ ti-LIN üy-re-NIP jür-MIN' },
      { kz: 'Өтінемін, баяу айтыңыз.', en: 'Please say it slowly.', guide: 'ö-ti-ne-MIN bah-YOW ay-ty-NGYZ' },
      { kz: 'Рақмет! Бәрі түсінікті.', en: 'Thank you! Everything is clear.', guide: 'rahq-MET, bä-RI tü-si-nik-TI' },
    ],
    dialogue: {
      title: 'First Meeting at a Language Club in Astana',
      setting: 'An English speaker meets a Kazakh tutor for the very first time.',
      lines: [
        { speaker: 'Aigerim', kz: 'Сәлеметсіз бе! Қош келдіңіз!', translit: 'Sälemetsiz be! Qosh keldiñiz!', en: 'Hello! Welcome!', guide: 'sä-le-met-SIZ be! qosh kel-di-NGIZ' },
        { speaker: 'Alex', kz: 'Сәлеметсіз бе! Рақмет! Мен қазақша аз ғана білемін.', translit: 'Sälemetsiz be! Raqmet! Men qazaqsha az ğana bilemin.', en: 'Hello! Thank you! I know only a little Kazakh.', guide: 'men qah-zahq-SHA ahz ghah-NA bi-le-MIN' },
        { speaker: 'Aigerim', kz: 'Керемет! Қалай бастау оңай ма?', translit: 'Keremet! Qalay bastau oñay ma?', en: 'Wonderful! Is starting easy?', guide: 'ke-re-MET! qah-LAY bahs-TOW o-NGAY ma' },
        { speaker: 'Alex', kz: 'Өтінемін, баяу сөйлеңізші. Мен бұл сөзді түсінбедім.', translit: 'Ötinemin, bayau söyleñizshi. Men būl sözdi tüsinbedim.', en: 'Please speak slowly. I did not understand this word.', guide: 'ö-ti-ne-MIN, bah-YOW söy-le-ngiz-SHI' },
        { speaker: 'Aigerim', kz: 'Әрине! «Оңай» ағылшынша «easy» деген мағына береді.', translit: 'Ärine! "Oñay" ağylshynsha "easy" degen mağyna beredi.', en: 'Of course! "Oñay" means "easy" in English.', guide: 'ä-ri-NE! o-NGAY ... mah-ghy-NA be-re-DI' },
        { speaker: 'Alex', kz: 'Аа, енді түсіндім! Көп рақмет!', translit: 'Aa, endi tüsindim! Köp raqmet!', en: 'Ah, now I understood! Thank you very much!', guide: 'yen-DI tü-sin-DIM! köp rahq-MET' },
      ],
    },
    speakingPrompt: 'Сәлеметсіз бе! Мен қазақ тілін үйреніп жүрмін. Өтінемін, баяу сөйлеңізші. Рақмет!',
    speakingDrills: [
      { kz: 'Сәлеметсіз бе! Рақмет!', en: 'Hello (polite)! Thank you!', guide: 'sä-le-met-SIZ be! rahq-MET!' },
      { kz: 'Өтінемін, баяу қайталаңызшы.', en: 'Please repeat slowly.', guide: 'ö-ti-ne-MIN bah-YOW qay-tah-lah-NGYZ-shy' },
      { kz: 'Мен қазақша аз ғана сөйлеймін.', en: 'I speak a little bit of Kazakh.', guide: 'men qah-zahq-SHA ahz ghah-NA söy-ley-MIN' },
      { kz: 'Бәрі түсінікті, көп рақмет!', en: 'Everything is clear, thank you very much!', guide: 'bä-RI tü-si-nik-TI, köp rahq-MET' },
    ],
    listeningTarget: { kz: 'Сәлеметсіз бе! Мен қазақ тілін үйреніп жүрмін.', en: 'Hello! I am learning Kazakh.', guide: 'sä-le-met-SIZ be! men qah-ZAHQ ti-LIN üy-re-NIP jür-MIN' },
    listeningDrills: [
      { prompt: 'Polite response after someone thanks you:', kz: 'Оқасы жоқ!', guide: 'o-qah-SY joq', en: 'You are welcome / No problem!' },
      { prompt: 'Useful phrase when native speech feels too fast:', kz: 'Өтінемін, баяу сөйлеңізші.', guide: 'ö-ti-ne-MIN bah-YOW söy-le-ngiz-SHI', en: 'Please speak slowly.' },
      { prompt: 'Phrase to ask someone to say something again:', kz: 'Қайталаңызшы.', guide: 'qay-tah-lah-NGYZ-shy', en: 'Please repeat.' },
      { prompt: 'Positive confirmation after a clear explanation:', kz: 'Иә, бәрі түсінікті!', guide: 'ee-Ä, bä-RI tü-si-nik-TI', en: 'Yes, everything is clear!' },
    ],
    quiz: [
      {
        type: 'mcq',
        topic: 'Core Courtesy',
        prompt: 'How do you say "Thank you" in Kazakh?',
        options: ['Сәлем', 'Рақмет', 'Кешіріңіз', 'Жоқ'],
        correct: 'Рақмет',
        explanation: 'Рақмет (rahq-MET) is the standard Kazakh word for Thank you.',
      },
      {
        type: 'en2kz',
        topic: 'Greetings',
        prompt: 'Translate into Kazakh: "Hello! (polite)"',
        options: ['Сәлем!', 'Сәлеметсіз бе!', 'Сау бол!', 'Қайырлы түн!'],
        correct: 'Сәлеметсіз бе!',
        explanation: 'Use "Сәлеметсіз бе!" when greeting respectfully.',
      },
      {
        type: 'mcq',
        topic: 'Language Typology',
        prompt: 'Which statement about Kazakh grammar is TRUE?',
        options: [
          'Kazakh has no grammatical gender (he/she/it share "ол")',
          'Every Kazakh noun has masculine or feminine gender',
          'Kazakh requires "the" and "a" before every noun',
          'Verbs must always go at the beginning of a sentence',
        ],
        correct: 'Kazakh has no grammatical gender (he/she/it share "ол")',
        explanation: 'Kazakh has no grammatical gender and places verbs at the end.',
      },
      {
        type: 'fill',
        topic: 'Survival Phrases',
        prompt: 'Complete the polite reply to "Рақмет!": "___ жоқ."',
        options: ['Оқасы', 'Сәлем', 'Қалай', 'Дәптер'],
        correct: 'Оқасы',
        explanation: 'Оқасы жоқ means "You are welcome / No problem."',
      },
      {
        type: 'arrange',
        topic: 'SOV Word Order',
        prompt: 'Arrange into: "I drink tea."',
        tiles: ['ішемін.', 'шай', 'Мен'],
        correct: 'Мен шай ішемін.',
        explanation: 'Subject (Мен) + Object (шай) + Verb (ішемін).',
      },
      {
        type: 'suffix',
        topic: 'Suffix Building',
        stem: 'қала',
        prompt: 'Which suffix turns "қала" (city) into "cities"?',
        options: ['-лар', '-ім', '-да', '-мен'],
        correct: '-лар',
        explanation: 'Back-vowel root "қала" ending in a vowel takes plural suffix -лар → қалалар.',
      },
      {
        type: 'listen',
        topic: 'Survival Audio',
        prompt: 'Listen and choose the English meaning:',
        audioText: 'Қайталаңызшы',
        guideFallback: 'qay-tah-lah-NGYZ-shy',
        options: ['Please repeat', 'Good morning', 'No problem', 'How much is it'],
        correct: 'Please repeat',
        explanation: 'Қайталаңызшы politely asks someone to repeat.',
      },
      {
        type: 'type',
        topic: 'Kazakh Cyrillic Typing',
        prompt: 'Type the Kazakh word for "Yes" in Cyrillic:',
        correct: 'Иә',
        explanation: 'Иә (ee-Ä) means Yes.',
      },
      {
        type: 'type',
        topic: 'Kazakh Cyrillic Typing',
        prompt: 'Type the Kazakh word for "Thank you" in Cyrillic:',
        correct: 'Рақмет',
        explanation: 'Рақмет uses the deep Kazakh Қ (not К).',
      },
      {
        type: 'mcq',
        topic: 'Polite Softener',
        prompt: 'Which ending softens polite requests like "Кешіріңіз" into "Кешіріңізші"?',
        options: ['-ші / -шы', '-лар / -лер', '-да / -де', '-мын / -мін'],
        correct: '-ші / -шы',
        explanation: 'Attaching -шы/-ші after imperative verbs works like saying "please".',
      },
      {
        type: 'arrange',
        topic: 'Classroom Requests',
        prompt: 'Arrange into: "Please speak slowly."',
        tiles: ['баяу', 'сөйлеңізші.', 'Өтінемін,'],
        correct: 'Өтінемін, баяу сөйлеңізші.',
        explanation: 'Өтінемін, баяу сөйлеңізші means "Please speak slowly."',
      },
      {
        type: 'mcq',
        topic: 'Word Stress',
        prompt: 'Where does primary syllable stress normally fall in native Kazakh words?',
        options: [
          'On the final syllable',
          'Always on the first syllable',
          'Always on the middle syllable',
          'Randomly like English',
        ],
        correct: 'On the final syllable',
        explanation: 'Kazakh words normally carry stress on their final syllable.',
      },
      ...buildModuleVocabQuizzes('a1m1', 'Module 1'),
    ],
    summary:
      'You built a full survival foundation in Kazakh: 54 core words, agglutinative suffix logic, SOV word order, polite request softeners, and real Astana conversation skills.',
  },

  // =========================================================================
  // MODULE 2: Kazakh Alphabet
  // =========================================================================
  {
    id: 'a1-m2',
    number: 2,
    title: 'Kazakh Alphabet',
    estimatedHours: 'Full-Day Module · 6 hrs · 53 words · 26 questions',
    imageKey: 'steppe',
    objectives: [
      'Recognize and pronounce all 9 distinctive Kazakh letters: Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І',
      'Distinguish back sounds (Қ, Ғ, Ұ, Ы, А, О) from front sounds (К, Г, Ү, І, Ә, Ө)',
      'Avoid the most common pronunciation traps for English speakers (especially Ң, Қ, Ғ, Ө, Ү)',
      'Read and spell 53 authentic Kazakh words clearly by syllable',
    ],
    explanation:
      'Modern Kazakh uses a 42-letter Cyrillic alphabet: 33 familiar Slavic-script letters plus 9 uniquely Kazakh letters created for authentic Turkic sounds (Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І). Mastering these 9 letters immediately separates true Kazakh pronunciation from guesswork and unlocks vowel harmony.',
    culturalNote:
      'In Kazakh typography and heritage art, sounds reflect nature: wide open steppe vowels (а, о, ұ, ы) are called "жуан дауысты" (thick/back vowels), while bright lighter vowels (ә, ө, ү, і, е) are called "жіңішке дауысты" (slender/front vowels).',
    deepDiveSections: [
      {
        heading: 'The 9 Uniquely Kazakh Letters (Articulation Guide)',
        body: 'Study the mouth shape for each unique Kazakh letter. Listen to real examples in the deck and mirror each sound aloud:',
        keyTable: [
          { kz: 'Ә ә', guide: 'Bright "a" as in "cat" (mouth wide)', en: 'Ән (song), Әлем (world)' },
          { kz: 'Ө ө', guide: 'Say "e" with tightly rounded lips (like German ö)', en: 'Өмір (life), Өзен (river)' },
          { kz: 'Ү ү', guide: 'Say "ee" with rounded lips (like German ü)', en: 'Үй (house), Күн (sun/day)' },
          { kz: 'Ұ ұ', guide: 'Deep, short back "oo" (far back in throat)', en: 'Ұстаз (teacher), Құс (bird)' },
          { kz: 'І і', guide: 'Short relaxed front "i" as in "bit"', en: 'Іс (deed), Тіл (language)' },
          { kz: 'Қ қ', guide: 'Deep uvular "q" from back of throat (not front "k")', en: 'Қала (city), Қазақ (Kazakh)' },
          { kz: 'Ғ ғ', guide: 'Voiced throat fricative (soft French "r" / gargled g)', en: 'Ғарыш (space), Ағаш (tree)' },
          { kz: 'Ң ң', guide: 'Single nasal "ng" as in "sing" (NEVER add hard "g")', en: 'Таң (morning), Аң (animal)' },
          { kz: 'Һ һ', guide: 'Light breathy "h" (rare, gentle glottal puff)', en: 'Жиһаз (furniture), Қаһарман (hero)' },
        ],
      },
      {
        heading: 'Sound Contrast Law: Back Consonants vs Front Consonants',
        body: 'Kazakh consonants pair automatically with vowel harmony! Deep back vowels (а, о, ұ, ы) select Қ and Ғ, whereas slender front vowels (ә, ө, ү, і, е) select К and Г:',
        keyTable: [
          { kz: 'Қала (Back) vs Кесе (Front)', guide: 'qah-LAH vs ke-SE', en: 'Deep uvular Қ vs crisp front К' },
          { kz: 'Ғалым (Back) vs Гүл (Front)', guide: 'ghah-LYM vs gül', en: 'Throat-voiced Ғ vs crisp front Г' },
          { kz: 'Таң (Nasal Ң) vs Нан (Dental Н)', guide: 'tahng vs nahn', en: 'Back nasal ң vs tongue-tip н' },
        ],
      },
      {
        heading: 'How to Read Long Words by Syllable',
        body: 'Kazakh spelling is remarkably phonetic: once you break a word into syllables (буын), every vowel anchors one syllable and sounds smoothly left to right:',
        keyTable: [
          { kz: 'Жа-ңа-лық', guide: 'jah-ngah-LYQ', en: 'News (3 clear syllables)' },
          { kz: 'Қа-һар-ман', guide: 'qah-hahr-MAHN', en: 'Hero (3 syllables, light Һ)' },
          { kz: 'Бір-лік', guide: 'bir-LIK', en: 'Unity (2 front syllables)' },
        ],
      },
    ],
    videoLesson: {
      title: 'Video Lesson 2: Mastering the 9 Kazakh Letters',
      subtitle: 'Visual articulation coaching for Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І and vowel harmony',
      durationLabel: '7 scenes · Interactive audio video',
      scenes: [
        {
          title: 'Scene 1 · Bright Front Vowel Ә',
          kz: 'Әке, ән, әлем — әдемі!',
          translit: 'Äke, än, älem — ädemi!',
          en: 'Father, song, world — beautiful!',
          tip: 'Keep the tip of your tongue forward behind lower teeth for crisp Ә.',
        },
        {
          title: 'Scene 2 · Deep Uvular Қ vs Front К',
          kz: 'Қала мен кітап.',
          translit: 'Qala men kitap.',
          en: 'City and book.',
          tip: 'Қ touches the soft palate/uvula deep back; К touches the hard roof of the mouth.',
        },
        {
          title: 'Scene 3 · Voiced Throat Ғ',
          kz: 'Ғарыш, ғалым, ағаш.',
          translit: 'Ğarysh, ğalym, ağash.',
          en: 'Space, scientist, tree.',
          tip: 'Let air vibrate gently in the throat without blocking airflow completely.',
        },
        {
          title: 'Scene 4 · Nasal Ң (No Extra G!)',
          kz: 'Таң, өлең, жаңалық.',
          translit: 'Tañ, öleñ, jañalyq.',
          en: 'Dawn, poem, news.',
          tip: 'Hold the "ng" sound of "singer" cleanly without releasing a "g".',
        },
        {
          title: 'Scene 5 · Front Rounded Ө & Ү',
          kz: 'Өмір, өнер, үй, күн, гүл.',
          translit: 'Ömir, öner, üy, kün, gül.',
          en: 'Life, art, house, sun, flower.',
          tip: 'Round your lips first, then pronounce "e" (for Ө) or "ee" (for Ү).',
        },
        {
          title: 'Scene 6 · Back Ұ vs Front Ү',
          kz: 'Ұстаз, құс — үміт, үн.',
          translit: 'Ūstaz, qūs — ümit, ün.',
          en: 'Teacher, bird — hope, voice.',
          tip: 'Ұ pulls the tongue back; Ү pushes the tongue forward.',
        },
        {
          title: 'Scene 7 · Breathy Һ & Relaxed Front І',
          kz: 'Жиһаз, қаһарман, тіл, бірлік.',
          translit: 'Jihaz, qaharman, til, birlik.',
          en: 'Furniture, hero, language, unity.',
          tip: 'І is shorter and softer than English "ee"—almost like "i" in "sit".',
        },
      ],
    },
    vocabIds: idsFor('a1m2', ['fd-4', 'hh-1', 'fd-3']),
    grammarNote:
      'Back vowels (а, о, ұ, ы) trigger back consonants (Қ, Ғ) and back suffixes (-да, -лар); front vowels (ә, ө, ү, і, е) trigger front consonants (К, Г) and front suffixes (-де, -лер).',
    examples: [
      { kz: 'Таң атты, күн шықты.', en: 'Dawn broke and the sun rose.', guide: 'tahng aht-TY, kün shyq-TY' },
      { kz: 'Көк аспанда қыран ұшып жүр.', en: 'A golden eagle is flying in the blue sky.', guide: 'kök ahs-pahn-DA qy-RAHN oo-SHYP jür' },
      { kz: 'Ұстаз бізге жаңа өлең оқыды.', en: 'The teacher read us a new poem.', guide: 'oos-TAHZ biz-GE jah-NGA ö-LENG o-qy-DY' },
      { kz: 'Бірлік — ең үлкен күш.', en: 'Unity is the greatest strength.', guide: 'bir-LIK yeng ül-KEN küsh' },
      { kz: 'Бақта қызыл гүлдер өсіп тұр.', en: 'Red flowers are growing in the garden.', guide: 'bahq-TA qy-ZYL gül-DER ö-SIP toor' },
    ],
    dialogue: {
      title: 'Alphabet Coaching Session',
      setting: 'Practicing tricky letter pairs with your tutor.',
      lines: [
        { speaker: 'Tutor', kz: 'Алдымен «қала» және «кітап» сөздерін тыңдаңыз.', translit: 'Aldymen "qala" jäne "kitap" sözderin tyñdañyz.', en: 'First listen to the words "qala" and "kitap".', guide: 'ahl-dy-MEN qah-LAH jä-NE ki-TAHP' },
        { speaker: 'Learner', kz: 'Қала — терең «Қ», кітап — жұмсақ «К», дұрыс па?', translit: 'Qala — tereñ "Q", kitap — jūmsaq "K", dūrys pa?', en: 'Qala has deep Қ, kitap has light К, right?', guide: 'qah-LAH — te-RENG Q, ki-TAHP — joom-SAHQ K' },
        { speaker: 'Tutor', kz: 'Дәл солай! Енді «таң» сөзін айтып көріңіз.', translit: 'Däl solay! Endi "tañ" sözin aytyp köriñiz.', en: 'Exactly right! Now try saying the word "tañ".', guide: 'däl so-LAY! yen-DI tahng sö-ZIN ay-TYP kö-ri-NGIZ' },
        { speaker: 'Learner', kz: 'Таң! Соңында «ң» дыбысы мұрыннан шығады екен.', translit: 'Tañ! Soñynda "ñ" dybysy mūrynnan shyğady eken.', en: 'Tañ! At the end the "ñ" sound comes nasally.', guide: 'tahng! so-ngyn-DA ng dy-by-SY moo-ryn-NAHN' },
        { speaker: 'Tutor', kz: 'Бәрекелді! Өте анық шықты.', translit: 'Bärekeldi! Öte anyq shyqty.', en: 'Well done! It came out very clearly.', guide: 'bä-re-kel-DI! ö-TE ah-NYQ shyq-TY' },
      ],
    },
    speakingPrompt: 'Қала, кітап, ән, ғарыш, таң, өмір, ұстаз, үй, тіл',
    speakingDrills: [
      { kz: 'Ән, әлем, әдемі', en: 'Song, world, beautiful', guide: 'än, ä-LEM, ä-de-MI' },
      { kz: 'Қала, ғалым, ағаш', en: 'City, scientist, tree', guide: 'qah-LAH, ghah-LYM, ah-GHAHSH' },
      { kz: 'Өмір, үміт, күн, гүл', en: 'Life, hope, sun, flower', guide: 'ö-MIR, ü-MIT, kün, gül' },
      { kz: 'Таң, өлең, жаңалық', en: 'Dawn, poem, news', guide: 'tahng, ö-LENG, jah-ngah-LYQ' },
    ],
    listeningTarget: { kz: 'Қала мен кітап', en: 'City and book', guide: 'qah-LAH men ki-TAHP' },
    listeningDrills: [
      { prompt: 'Distinguish deep uvular Қ:', kz: 'Қыран', guide: 'qy-RAHN', en: 'Golden eagle' },
      { prompt: 'Hear front rounded Ө:', kz: 'Өлең', guide: 'ö-LENG', en: 'Poem / Verse' },
      { prompt: 'Notice the nasal ending Ң:', kz: 'Жаңалық', guide: 'jah-ngah-LYQ', en: 'News' },
      { prompt: 'Hear breathy Һ:', kz: 'Қаһарман', guide: 'qah-hahr-MAHN', en: 'Hero' },
    ],
    quiz: [
      {
        type: 'pronunciation',
        topic: 'Uvular vs Velar',
        prompt: 'Which letter makes a deep throat "q" sound paired with back vowels?',
        options: ['К', 'Қ', 'Г', 'Ң'],
        correct: 'Қ',
        explanation: 'Қ is pronounced deep in the throat and pairs with back vowels (а, о, ұ, ы).',
      },
      {
        type: 'pronunciation',
        topic: 'Nasal Consonants',
        prompt: 'Which letter sounds like "ng" in "sing" with NO hard "g" at the end?',
        options: ['Н', 'Ң', 'Ғ', 'Һ'],
        correct: 'Ң',
        explanation: 'Ң (/ŋ/) is a pure nasal consonant, as in таң (dawn).',
      },
      {
        type: 'mcq',
        topic: 'Distinctive Letters',
        prompt: 'How many total letters are in the modern Kazakh Cyrillic alphabet (including the 9 special Kazakh letters)?',
        options: ['26 letters', '33 letters', '42 letters', '48 letters'],
        correct: '42 letters',
        explanation: 'Kazakh Cyrillic has 42 letters: 33 base Cyrillic letters + 9 uniquely Kazakh letters.',
      },
      {
        type: 'mcq',
        topic: 'Vowel Harmony',
        prompt: 'Which group contains ONLY front ("жіңішке") Kazakh vowels?',
        options: [
          'ә, ө, ү, і, е',
          'а, о, ұ, ы',
          'қ, ғ, ң, һ',
          'а, ә, о, ө',
        ],
        correct: 'ә, ө, ү, і, е',
        explanation: 'ә, ө, ү, і, е are front vowels; а, о, ұ, ы are back vowels.',
      },
      {
        type: 'pronunciation',
        topic: 'Front Rounded Vowels',
        prompt: 'To pronounce "Ү" in "үй" (house), what should you do?',
        options: [
          'Say "ee" while rounding your lips forward',
          'Say "oo" deep at the back of your throat',
          'Say a rolled "r"',
          'Keep your lips completely flat',
        ],
        correct: 'Say "ee" while rounding your lips forward',
        explanation: 'Ү is a close front rounded vowel (/y/), like saying "ee" with rounded lips.',
      },
      {
        type: 'mcq',
        topic: 'Minimal Pairs',
        prompt: 'Which consonant pair matches back vs. front vowel harmony like Қ : К?',
        options: ['Ғ : Г', 'П : Т', 'М : Н', 'Ш : Ж'],
        correct: 'Ғ : Г',
        explanation: 'Ғ pairs with back vowels (ғалым) just like Қ; Г pairs with front vowels (гүл) just like К.',
      },
      {
        type: 'fill',
        topic: 'Spelling with Special Letters',
        prompt: 'Fill the missing first letter of the word for "Teacher / Mentor": "___стаз"',
        options: ['Ұ', 'Ү', 'Ө', 'І'],
        correct: 'Ұ',
        explanation: 'Ұстаз starts with back vowel Ұ.',
      },
      {
        type: 'type',
        topic: 'Kazakh Cyrillic Typing',
        prompt: 'Type the Kazakh word for "City" (using special Қ):',
        correct: 'Қала',
        explanation: 'Қала uses Қ because "а" is a back vowel.',
      },
      {
        type: 'type',
        topic: 'Kazakh Cyrillic Typing',
        prompt: 'Type the Kazakh word for "Morning / Dawn" (using nasal ң):',
        correct: 'Таң',
        explanation: 'Таң ends with the nasal ң.',
      },
      {
        type: 'arrange',
        topic: 'Reading Fluency',
        prompt: 'Arrange into: "Dawn broke, the sun rose."',
        tiles: ['күн', 'атты,', 'шықты.', 'Таң'],
        correct: 'Таң атты, күн шықты.',
        explanation: 'Таң атты, күн шықты is a poetic everyday Kazakh phrase for sunrise.',
      },
      {
        type: 'listen',
        topic: 'Alphabet Listening',
        prompt: 'Listen carefully and select the matching Kazakh word:',
        audioText: 'Ғарыш',
        guideFallback: 'ghah-RYSH',
        options: ['Space / Cosmos', 'Forest', 'Bird', 'Song'],
        correct: 'Space / Cosmos',
        explanation: 'Ғарыш (ghah-RYSH) means Space / Cosmos.',
      },
      {
        type: 'mcq',
        topic: 'Syllable Splitting',
        prompt: 'How is "Жаңалық" (news) split cleanly into syllables?',
        options: ['Жа-ңа-лық', 'Жаң-ал-ық', 'Ж-аңа-лық', 'Жаңа-лы-қ'],
        correct: 'Жа-ңа-лық',
        explanation: 'Each vowel anchors one syllable: Жа-ңа-лық.',
      },
      ...buildModuleVocabQuizzes('a1m2', 'Module 2'),
    ],
    summary:
      'You mastered all 9 distinctive Kazakh letters (Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І), front-vs-back consonant pairing, and 53 authentic Kazakh words.',
  },

  // =========================================================================
  // MODULE 3: Greetings & Introductions
  // =========================================================================
  {
    id: 'a1-m3',
    number: 3,
    title: 'Greetings & Introductions',
    estimatedHours: 'Full-Day Module · 5–6 hrs · 54 words · 26 questions',
    imageKey: 'tea',
    objectives: [
      'Greet politely across morning, afternoon, evening, night, and traditional exchanges',
      'Ask someone’s name, origin, and occupation formally (Сіз) and informally (Сен)',
      'Introduce yourself smoothly and welcome guests in Kazakh hospitality style',
      'End conversations gracefully with natural farewells',
    ],
    explanation:
      'Greetings in Kazakhstan carry warmth and respect. Always choose "Сіз" (formal) for strangers, elders, colleagues, and teachers, and "Сен" (informal) for friends and children. You will also learn traditional greetings like "Ассалаумағалейкум!" (answered with "Уағалейкумассалам!") and warm hospitality invitations like "Төрлетіңіз!" (Please come take the honored seat!).',
    culturalNote:
      'In Kazakh homes, guests are seated at the "төр" — the place of honor opposite the entrance. Saying "Төрлетіңіз!" warmly invites visitors inside to share tea.',
    deepDiveSections: [
      {
        heading: 'Time-of-Day & Respect Greetings',
        body: 'Match your greeting to the time of day and level of formality:',
        keyTable: [
          { kz: 'Қайырлы таң!', guide: 'qah-yyr-LY tahng', en: 'Good morning!' },
          { kz: 'Қайырлы күн!', guide: 'qah-yyr-LY kün', en: 'Good afternoon / day!' },
          { kz: 'Қайырлы кеш!', guide: 'qah-yyr-LY kesh', en: 'Good evening!' },
          { kz: 'Қайырлы түн!', guide: 'qah-yyr-LY tün', en: 'Good night!' },
          { kz: 'Сәлеметсіз бе! / Сәлем!', guide: 'sä-le-met-SIZ be / sä-LEM', en: 'Hello (polite) / Hi (casual)' },
        ],
      },
      {
        heading: 'Introducing Yourself & Origin',
        body: 'Attach possessive endings to "ат" (name) and ablative "-дан/-ден/-тан/-тен" ("from") to cities or countries:',
        keyTable: [
          { kz: 'Менің атым — Арман.', guide: 'me-NING ah-TYM Ahr-mahn', en: 'My name is Arman.' },
          { kz: 'Сіздің атыңыз кім?', guide: 'siz-DING ah-ty-NGYZ kim', en: 'What is your name? (formal)' },
          { kz: 'Мен Лондоннанмын.', guide: 'men lon-don-NAHN-myn', en: 'I am from London (-нан + -мын).' },
          { kz: 'Танысқаныма қуаныштымын!', guide: 'tah-nys-qah-ny-MA qoo-ah-nysh-TY-myn', en: 'Nice to meet you!' },
        ],
      },
      {
        heading: 'Natural Replies & Farewells',
        body: 'When asked "Қалыңыз қалай?" (How are you?), Kazakh offers warm, modest everyday replies:',
        keyTable: [
          { kz: 'Шүкір, жақсы!', guide: 'shü-KIR, jahq-SY', en: 'Grateful, doing well!' },
          { kz: 'Бәрі ойдағыдай. Өзіңіз ше?', guide: 'bä-RI oy-dah-ghy-DAY. ö-zi-NGIZ she', en: 'Everything is going well. And yourself?' },
          { kz: 'Көріскенше! / Сау болыңыз!', guide: 'kö-ris-ken-SHE / sow bo-ly-NGYZ', en: 'See you soon! / Goodbye (polite)!' },
        ],
      },
    ],
    videoLesson: {
      title: 'Video Lesson 3: Kazakh Greetings & First Impressions',
      subtitle: 'Formal vs casual greetings, introductions, hospitality, and polite goodbyes',
      durationLabel: '6 scenes · Interactive audio video',
      scenes: [
        {
          title: 'Scene 1 · Morning to Evening Greetings',
          kz: 'Қайырлы таң! Қайырлы күн! Қайырлы кеш!',
          translit: 'Qayyrly tañ! Qayyrly kün! Qayyrly kesh!',
          en: 'Good morning! Good afternoon! Good evening!',
          tip: 'Notice "Қайырлы" (blessed/good) starts with deep Қ and nasal ң in таң.',
        },
        {
          title: 'Scene 2 · Asking Names Politely',
          kz: 'Сіздің атыңыз кім? — Менің атым — Дана.',
          translit: 'Sizdiñ atyñyz kim? — Meniñ atym — Dana.',
          en: 'What is your name? — My name is Dana.',
          tip: 'Drop -ым on "ат" (name) for "my name", and -ыңыз for "your polite name".',
        },
        {
          title: 'Scene 3 · Warm Handshake & Delight',
          kz: 'Сізбен танысқаныма өте қуаныштымын!',
          translit: 'Sizben tanysqanyma öte quanyshtymyn!',
          en: 'I am very glad to meet you!',
          tip: 'You can reply effortlessly with "Мен де қуаныштымын!" (Me too!).',
        },
        {
          title: 'Scene 4 · Asking Where Someone Is From',
          kz: 'Сіз қай елденсіз? — Мен Астанаданмын.',
          translit: 'Siz qay eldensiz? — Men Astanadanmyn.',
          en: 'Which country are you from? — I am from Astana.',
          tip: 'Add -дан/-ден (from) + -мын/-мін (I am) right onto any city name.',
        },
        {
          title: 'Scene 5 · Welcoming Guests Home',
          kz: 'Қош келдіңіз! Төрлетіңіз!',
          translit: 'Qosh keldiñiz! Törletiñiz!',
          en: 'Welcome! Please come in and take the seat of honor!',
          tip: 'Hosts often repeat "Төрлетіңіз!" warmly as you step inside.',
        },
        {
          title: 'Scene 6 · Wishing a Safe Parting',
          kz: 'Ертеңге дейін! Жақсы барыңыз!',
          translit: 'Erteñge deyin! Jaqsy baryñyz!',
          en: 'Until tomorrow! Have a safe trip back!',
          tip: 'Literally wishes the departing guest good health ("Сау болыңыз") and a smooth road.',
        },
      ],
    },
    vocabIds: idsFor('a1m3', ['gr-3', 'gr-4', 'gr-5', 'gr-6']),
    grammarNote:
      'Notice possessive endings on "ат" (name): атым (my name), атың (your informal name), атыңыз (your polite name). Question word "кім?" (who/what name) stays at the end.',
    examples: [
      { kz: 'Сәлеметсіз бе, қалыңыз қалай?', en: 'Hello, how are you? (formal)', guide: 'sä-le-met-SIZ be, qah-ly-NGYZ qah-LAY' },
      { kz: 'Шүкір, жақсы! Өзіңіз ше?', en: 'Doing well! How about you?', guide: 'shü-KIR, jahq-SY! ö-zi-NGIZ she' },
      { kz: 'Сіз қай қаладан келдіңіз?', en: 'Which city did you come from?', guide: 'siz qay qah-lah-DAHN kel-di-NGIZ' },
      { kz: 'Қош келдіңіздер, төрлетіңіздер!', en: 'Welcome (all), please come in!', guide: 'qosh kel-di-ngiz-DER, tör-le-ti-ngiz-DER' },
      { kz: 'Көріскенше, сау болыңыз!', en: 'See you soon, goodbye!', guide: 'kö-ris-ken-SHE, sow bo-ly-NGYZ' },
    ],
    dialogue: {
      title: 'Welcoming an International Exchange Student',
      setting: 'Campus hallway at Satbayev / Nazarbayev University.',
      lines: [
        { speaker: 'Murat', kz: 'Қайырлы таң! Сәлеметсіз бе! Қош келдіңіз!', translit: 'Qayyrly tañ! Sälemetsiz be! Qosh keldiñiz!', en: 'Good morning! Hello! Welcome!', guide: 'qah-yyr-LY tahng! sä-le-met-SIZ be' },
        { speaker: 'Emma', kz: 'Қайырлы таң! Көп рақмет!', translit: 'Qayyrly tañ! Köp raqmet!', en: 'Good morning! Thank you very much!', guide: 'qah-yyr-LY tahng! köp rahq-MET' },
        { speaker: 'Murat', kz: 'Менің атым — Мұрат. Сіздің атыңыз кім?', translit: 'Meniñ atym — Mūrat. Sizdiñ atyñyz kim?', en: 'My name is Murat. What is your name?', guide: 'me-NING ah-TYM Moo-RAHT. siz-DING ah-ty-NGYZ kim' },
        { speaker: 'Emma', kz: 'Менің атым — Эмма. Мен студентпін.', translit: 'Meniñ atym — Emma. Men studentpin.', en: 'My name is Emma. I am a student.', guide: 'me-NING ah-TYM Emma. men stoo-dent-PIN' },
        { speaker: 'Murat', kz: 'Қай елденсіз? Қалыңыз қалай?', translit: 'Qay eldensiz? Qalyñyz qalay?', en: 'Which country are you from? How are you?', guide: 'qay yel-den-SIZ? qah-ly-NGYZ qah-LAY' },
        { speaker: 'Emma', kz: 'Мен Канададанмын. Шүкір, бәрі ойдағыдай! Сізбен танысқаныма қуаныштымын!', translit: 'Men Kanadadanmyn. Shükir, bäri oydağyday! Sizben tanysqanyma quanyshtymyn!', en: 'I am from Canada. Everything is great! Nice to meet you!', guide: 'men kah-nah-dah-DAHN-myn. shü-KIR!' },
        { speaker: 'Murat', kz: 'Мен де өте қуаныштымын! Көріскенше!', translit: 'Men de öte quanyshtymyn! Köriskenshe!', en: 'Very glad to meet you too! See you soon!', guide: 'men de ö-TE qoo-ah-nysh-TY-myn! kö-ris-ken-SHE' },
      ],
    },
    speakingPrompt: 'Қайырлы күн! Менің атым — Арман. Қалыңыз қалай? Танысқаныма қуаныштымын!',
    speakingDrills: [
      { kz: 'Қайырлы таң! Қалыңыз қалай?', en: 'Good morning! How are you?', guide: 'qah-yyr-LY tahng! qah-ly-NGYZ qah-LAY' },
      { kz: 'Сіздің атыңыз кім? Менің атым — Сара.', en: 'What is your name? My name is Sara.', guide: 'siz-DING ah-ty-NGYZ kim' },
      { kz: 'Шүкір, жақсы! Өзіңіз ше?', en: 'Doing well! And yourself?', guide: 'shü-KIR, jahq-SY! ö-zi-NGIZ she' },
      { kz: 'Ертеңге дейін! Сау болыңыз!', en: 'Until tomorrow! Goodbye!', guide: 'yer-teng-GE de-YIN! sow bo-ly-NGYZ' },
    ],
    listeningTarget: { kz: 'Қалыңыз қалай? — Шүкір, жақсы!', en: 'How are you? — Doing well!', guide: 'qah-ly-NGYZ qah-LAY — shü-KIR, jahq-SY' },
    listeningDrills: [
      { prompt: 'Warm invitation when welcoming a guest inside:', kz: 'Төрлетіңіз!', guide: 'tör-le-ti-NGIZ', en: 'Please take the honored seat!' },
      { prompt: 'Ask which city someone came from:', kz: 'Қай қаладансыз?', guide: 'qay qah-lah-dahn-SYZ', en: 'Which city are you from?' },
      { prompt: 'Reply when someone says "Nice to meet you":', kz: 'Мен де қуаныштымын!', guide: 'men de qoo-ah-nysh-TY-myn', en: 'Nice to meet you too!' },
      { prompt: 'Friendly parting until the next day:', kz: 'Ертеңге дейін!', guide: 'yer-teng-GE de-YIN', en: 'Until tomorrow!' },
    ],
    quiz: [
      {
        type: 'fill',
        topic: 'Possessive Name',
        prompt: 'Complete: "Менің ___ — Алия." (My name is Aliya.)',
        options: ['атым', 'үйім', 'досым', 'қалам'],
        correct: 'атым',
        explanation: 'ат (name) + ым (my) = атым.',
      },
      {
        type: 'arrange',
        topic: 'Polite Questions',
        prompt: 'Arrange into: "How are you? (formal)"',
        tiles: ['қалай?', 'Қалыңыз'],
        correct: 'Қалыңыз қалай?',
        explanation: 'Қалыңыз (your state) + қалай? (how?) = How are you?',
      },
      {
        type: 'mcq',
        topic: 'Traditional Greeting',
        prompt: 'What is the traditional reply to "Ассалаумағалейкум!"?',
        options: ['Уағалейкумассалам!', 'Оқасы жоқ!', 'Төрлетіңіз!', 'Ертеңге дейін!'],
        correct: 'Уағалейкумассалам!',
        explanation: '"Ассалаумағалейкум!" is answered with "Уағалейкумассалам!".',
      },
      {
        type: 'en2kz',
        topic: 'Hospitality',
        prompt: 'How do you warmly invite a guest into your home to take the honored seat?',
        options: ['Төрлетіңіз!', 'Кешіріңіз!', 'Сау бол!', 'Мамандық!'],
        correct: 'Төрлетіңіз!',
        explanation: 'Төрлетіңіз! invites a guest to enter and sit in the place of honor (төр).',
      },
      {
        type: 'suffix',
        topic: 'Asking Names',
        stem: 'аты',
        prompt: 'Add the FORMAL "your" ending to ask "Сіздің аты___ кім?":',
        options: ['-ңыз', '-м', '-сы', '-лар'],
        correct: '-ңыз',
        explanation: 'For formal Сіз, add -ңыз → атыңыз.',
      },
      {
        type: 'mcq',
        topic: 'Time Greetings',
        prompt: 'Which greeting is appropriate at 9:00 PM when going to sleep?',
        options: ['Қайырлы түн!', 'Қайырлы таң!', 'Қош келдіңіз!', 'Амансыз ба?'],
        correct: 'Қайырлы түн!',
        explanation: 'Қайырлы түн! means "Good night!".',
      },
      {
        type: 'arrange',
        topic: 'Asking Origin',
        prompt: 'Arrange into: "Which country are you from?"',
        tiles: ['елденсіз?', 'Сіз', 'қай'],
        correct: 'Сіз қай елденсіз?',
        explanation: 'Сіз (you) + қай (which) + елденсіз (from country are you).',
      },
      {
        type: 'listen',
        topic: 'Introductions Audio',
        prompt: 'Listen to the greeting and choose the best meaning:',
        audioText: 'Танысқаныма қуаныштымын',
        guideFallback: 'tah-nys-qah-ny-MA qoo-ah-nysh-TY-myn',
        options: ['Nice to meet you', 'See you tomorrow', 'I am not in a rush', 'What is your job'],
        correct: 'Nice to meet you',
        explanation: 'Танысқаныма қуаныштымын means "Nice to meet you!".',
      },
      {
        type: 'type',
        topic: 'Kazakh Cyrillic Typing',
        prompt: 'Type the informal word for "Hi / Hello!" in Cyrillic:',
        correct: 'Сәлем',
        explanation: 'Сәлем uses front vowel ә.',
      },
      {
        type: 'type',
        topic: 'Kazakh Cyrillic Typing',
        prompt: 'Type "Goodbye" in polite form ("Сау ___!"):',
        correct: 'Сау болыңыз',
        explanation: 'Сау болыңыз wishes good health upon parting.',
      },
      {
        type: 'mcq',
        topic: 'Reciprocal Questions',
        prompt: 'How do you politely ask "And how about yourself?" after answering?',
        options: ['Өзіңіз ше?', 'Бәрі жақсы', 'Төрлетіңіз', 'Келгеніңізге рақмет'],
        correct: 'Өзіңіз ше?',
        explanation: 'Өзіңіз ше? turns the question politely back to the speaker.',
      },
      {
        type: 'fill',
        topic: 'Student Identity',
        prompt: 'Complete: "Мен университет ___." (I am a university student.)',
        options: ['студентімін', 'мекенжай', 'сұхбат', 'қоштасу'],
        correct: 'студентімін',
        explanation: 'студентімін combines студент + і + мін (I am).',
      },
      ...buildModuleVocabQuizzes('a1m3', 'Module 3'),
    ],
    summary:
      'You learned formal, casual, and traditional Kazakh greetings, self-introductions, guest hospitality etiquette, and 54 social vocabulary entries.',
  },

  // =========================================================================
  // MODULE 4: Numbers & Counting
  // =========================================================================
  {
    id: 'a1-m4',
    number: 4,
    title: 'Numbers & Counting',
    estimatedHours: 'Full-Day Module · 5–6 hrs · 56 words · 26 questions',
    imageKey: 'bazaar',
    objectives: [
      'Count fluently from 0 to 1,000,000 and use ordinal numbers (1st, 2nd, 3rd)',
      'Apply the golden singular-noun rule after Kazakh numbers',
      'Tell time, read days/months/seasons, and quote tenge prices at markets',
      'Ask and answer everyday scheduling questions with "қашан?" and "неше?"',
    ],
    explanation:
      'Kazakh numbers combine cleanly like regular building blocks: 10 + 1 = он бір (11), 20 + 5 = жиырма бес (25), 2 × 100 = екі жүз (200). And remember the golden Kazakh rule: after ANY number or quantifier (көп, бірнеше), the noun ALWAYS stays singular — say "екі кітап" (two book), NEVER *екі кітаптар!',
    culturalNote:
      'Kazakhstan’s currency is the tenge (теңге), symbol ₸. At Almaty’s Green Bazaar, prices are often quoted in hundreds or thousands (бес жүз теңге = 500 ₸, екі мың теңге = 2,000 ₸), and weights are measured in kilograms (келі).',
    deepDiveSections: [
      {
        heading: 'Tens, Hundreds & Compound Numbers',
        body: 'Once you know 1–9 and the tens/hundreds, every compound number is simply spoken in order from largest to smallest:',
        keyTable: [
          { kz: '1–5: бір, екі, үш, төрт, бес', guide: 'bir, ye-KI, üsh, tört, bes', en: 'Core 1 to 5' },
          { kz: '6–10: алты, жеті, сегіз, тоғыз, он', guide: 'ahl-TY, je-TI, se-GIZ, to-GHYZ, on', en: 'Core 6 to 10' },
          { kz: '15 / 24 / 75', guide: 'on bes / jee-yyr-MA tört / jet-PIS bes', en: 'Ten+five, twenty+four, seventy+five' },
          { kz: '200 / 500 / 2,000', guide: 'ye-KI jüz / bes jüz / ye-KI myng', en: 'Two hundred, five hundred, two thousand' },
        ],
      },
      {
        heading: 'The Golden Singular-After-Numbers Rule',
        body: 'English adds -s ("five books"); Kazakh does NOT add plural -лар/-лер after numbers. The number already tells you it is plural!',
        keyTable: [
          { kz: 'Бір кесе шай', guide: 'bir ke-SE shy', en: 'One cup of tea' },
          { kz: 'Екі кітап (NOT *кітаптар)', guide: 'ye-KI ki-TAHP', en: 'Two books (noun stays singular)' },
          { kz: 'Бес мың теңге', guide: 'bes myng teng-GE', en: 'Five thousand tenge' },
        ],
      },
      {
        heading: 'Telling Time & Scheduling',
        body: 'Ask the time with "Сағат неше?" (What hour?). To say AT an hour, attach Locative "-да/-де/-та/-те". Use "жарым" for half past:',
        keyTable: [
          { kz: 'Сағат үште', guide: 'sah-GHAHT üsh-TE', en: 'At three o’clock (үш + -те)' },
          { kz: 'Сағат екі жарым', guide: 'sah-GHAHT ye-KI jah-RYM', en: 'Half past two (2:30)' },
          { kz: 'Таңертең / түсте / кешке', guide: 'tahng-yer-TENG / tüs-TE / kesh-KE', en: 'Morning / Noon / Evening' },
        ],
      },
    ],
    videoLesson: {
      title: 'Video Lesson 4: Numbers, Tenge & Time in Kazakhstan',
      subtitle: 'Count 0 to 1,000,000, shop in tenge, and schedule meetings in Kazakh',
      durationLabel: '6 scenes · Interactive audio video',
      scenes: [
        {
          title: 'Scene 1 · Counting 1 to 10 Rhythmically',
          kz: 'Бір, екі, үш, төрт, бес, алты, жеті, сегіз, тоғыз, он!',
          translit: 'Bir, eki, üsh, tört, bes, alty, jeti, segiz, toğyz, on!',
          en: '1, 2, 3, 4, 5, 6, 7, 8, 9, 10!',
          tip: 'Watch vowel contrast: "үш" (front rounded) vs "он" (back rounded).',
        },
        {
          title: 'Scene 2 · Building Big Numbers Fast',
          kz: 'Жиырма бес, отыз алты, екі жүз, бес мың.',
          translit: 'Jiyrma bes, otyz alty, eki jüz, bes myñ.',
          en: '25, 36, 200, 5,000.',
          tip: 'No "and" needed between hundreds, tens, and ones — just place them side by side.',
        },
        {
          title: 'Scene 3 · Never Pluralize After a Number',
          kz: 'Екі кітап, төрт алма, он студент.',
          translit: 'Eki kitap, tört alma, on student.',
          en: 'Two books, four apples, ten students.',
          tip: 'Leaving nouns singular after numbers is a 100% strict rule in Kazakh.',
        },
        {
          title: 'Scene 4 · Prices in Tenge at the Bazaar',
          kz: 'Бір келі алма бес жүз теңге тұрады.',
          translit: 'Bir keli alma bes jüz teñge tūrady.',
          en: 'One kilogram of apples costs five hundred tenge.',
          tip: '"Келі" is the everyday Kazakh word for kilogram.',
        },
        {
          title: 'Scene 5 · Asking & Telling the Clock Time',
          kz: 'Қазір сағат неше? — Екі жарым болды.',
          translit: 'Qazir sağat neshe? — Eki jarym boldy.',
          en: 'What time is it now? — It is half past two.',
          tip: '"Жарым" literally means half (2 + half = 2:30).',
        },
        {
          title: 'Scene 6 · Seasons & Time Expressions',
          kz: 'Бүгін, ертең, кеше — көктем, жаз, күз, қыс.',
          translit: 'Bügin, erteñ, keshe — köktem, jaz, küz, qys.',
          en: 'Today, tomorrow, yesterday — spring, summer, autumn, winter.',
          tip: 'Notice "Бүгін" (today) blends "бұл" (this) + "күн" (day).',
        },
      ],
    },
    vocabIds: idsFor('a1m4', ['num-1', 'num-2', 'num-3', 'num-4', 'num-5', 'num-6']),
    grammarNote:
      'Number + Singular Noun: бес минут (five minutes), үш кітап (three books). Ordinal numbers attach -ыншы/-інші (бірінші = 1st, екінші = 2nd).',
    examples: [
      { kz: 'Бір аптада жеті күн бар.', en: 'There are seven days in a week.', guide: 'bir ahp-tah-DA je-TI kün bar' },
      { kz: 'Бір сағатта алпыс минут бар.', en: 'There are sixty minutes in an hour.', guide: 'bir sah-ghaht-TA ahl-PYS mi-NOOT bar' },
      { kz: 'Біздің кеңсе үшінші қабатта.', en: 'Our office is on the third floor.', guide: 'biz-DING keng-SE ü-shin-SHI qah-baht-TA' },
      { kz: 'Ертең сағат үште кездесеміз.', en: 'Tomorrow we meet at three o’clock.', guide: 'yer-TENG sah-GHAHT üsh-TE kez-de-se-MIZ' },
      { kz: 'Бір келі алма бес жүз теңге.', en: 'One kilogram of apples is 500 tenge.', guide: 'bir ke-LI ahl-MA bes jüz teng-GE' },
    ],
    dialogue: {
      title: 'Buying Fruit & Checking Bus Schedule at the Bazaar',
      setting: 'Almaty Green Bazaar fruit stand.',
      lines: [
        { speaker: 'Seller', kz: 'Сәлеметсіз бе! Не қалайсыз?', translit: 'Sälemetsiz be! Ne qalaysyz?', en: 'Hello! What would you like?', guide: 'sä-le-met-SIZ be! ne qah-LAY-syz' },
        { speaker: 'Customer', kz: 'Маған екі келі қызыл алма беріңізші. Бағасы қанша?', translit: 'Mağan eki keli qyzyl alma beriñizshi. Bağasy qansha?', en: 'Please give me two kilos of red apples. What is the price?', guide: 'mah-GHAHN ye-KI ke-LI qy-ZYL ahl-MA' },
        { speaker: 'Seller', kz: 'Бір келісі бес жүз теңге. Екі келі — мың теңге.', translit: 'Bir kelisi bes jüz teñge. Eki keli — myñ teñge.', en: 'One kilo is 500 tenge. Two kilos is 1,000 tenge.', guide: 'bir ke-li-SI bes jüz teng-GE' },
        { speaker: 'Customer', kz: 'Жақсы! Кешіріңіз, қазір сағат неше болды?', translit: 'Jaqsy! Keshiriñiz, qazir sağat neshe boldy?', en: 'Okay! Excuse me, what time is it now?', guide: 'qah-ZIR sah-GHAHT ne-SHE bol-DY' },
        { speaker: 'Seller', kz: 'Қазір сағат екі жарым. Автобус он бес минуттан кейін келеді.', translit: 'Qazir sağat eki jarym. Avtobus on bes minuttan keyin keledi.', en: 'Right now it is 2:30. The bus arrives in 15 minutes.', guide: 'sah-GHAHT ye-KI jah-RYM' },
        { speaker: 'Customer', kz: 'Көп рақмет! Сау болыңыз!', translit: 'Köp raqmet! Sau bolyñyz!', en: 'Thank you very much! Goodbye!', guide: 'köp rahq-MET! sow bo-ly-NGYZ' },
      ],
    },
    speakingPrompt: 'Бір, екі, үш, төрт, бес, алты, жеті, сегіз, тоғыз, он. Екі мың теңге.',
    speakingDrills: [
      { kz: 'Сағат үште кездесеміз.', en: 'We meet at three o’clock.', guide: 'sah-GHAHT üsh-TE kez-de-se-MIZ' },
      { kz: 'Екі келі алма бес жүз теңге.', en: 'Two kilos of apples, five hundred tenge.', guide: 'ye-KI ke-LI ahl-MA bes jüz teng-GE' },
      { kz: 'Бір аптада жеті күн бар.', en: 'There are seven days in a week.', guide: 'bir ahp-tah-DA je-TI kün bar' },
      { kz: 'Мен бірінші қабатта тұрамын.', en: 'I live on the first floor.', guide: 'men bi-rin-SHI qah-baht-TA too-RAH-myn' },
    ],
    listeningTarget: { kz: 'Сағат екі жарым болды.', en: 'It is half past two.', guide: 'sah-GHAHT ye-KI jah-RYM bol-DY' },
    listeningDrills: [
      { prompt: 'Price in hundreds:', kz: 'Бес жүз теңге', guide: 'bes jüz teng-GE', en: 'Five hundred tenge' },
      { prompt: 'Count of minutes:', kz: 'Алпыс минут', guide: 'ahl-PYS mi-NOOT', en: 'Sixty minutes' },
      { prompt: 'Ordinal floor location:', kz: 'Үшінші қабат', guide: 'ü-shin-SHI qah-BAHT', en: 'Third floor' },
      { prompt: 'Time frequency word:', kz: 'Әрқашан уақытында', guide: 'är-qah-SHAHN wah-qy-tyn-DA', en: 'Always on time' },
    ],
    quiz: [
      {
        type: 'mcq',
        topic: 'Singular After Numbers',
        prompt: 'How do you correctly say "three books" in Kazakh?',
        options: ['үш кітап', 'үш кітаптар', 'үштер кітап', 'кітап үш'],
        correct: 'үш кітап',
        explanation: 'Nouns stay singular after numbers in Kazakh.',
      },
      {
        type: 'en2kz',
        topic: 'Compound Numbers',
        prompt: 'How do you say "twenty-five" (25) in Kazakh?',
        options: ['жиырма бес', 'бес жиырма', 'екі бес', 'отыз бес'],
        correct: 'жиырма бес',
        explanation: 'Жиырма (20) + бес (5) = жиырма бес.',
      },
      {
        type: 'mcq',
        topic: 'Hundreds & Thousands',
        prompt: 'What number is "екі мың бес жүз"?',
        options: ['2,500', '5,200', '250', '20,500'],
        correct: '2,500',
        explanation: 'екі мың (2,000) + бес жүз (500) = 2,500.',
      },
      {
        type: 'suffix',
        topic: 'Ordinal Numbers',
        stem: 'екі',
        prompt: 'Choose the ordinal ending to form "second" (2nd):',
        options: ['-нші', '-лар', '-да', '-мен'],
        correct: '-нші',
        explanation: 'Vowel-ending front number екі takes -нші → екінші (second).',
      },
      {
        type: 'fill',
        topic: 'Telling Time',
        prompt: 'Complete: "Сағат ___ болды." (It is half past two.)',
        options: ['екі жарым', 'екінші', 'елу', 'жетпіс'],
        correct: 'екі жарым',
        explanation: 'екі жарым means two-and-a-half (2:30).',
      },
      {
        type: 'arrange',
        topic: 'Clock Time Sentences',
        prompt: 'Arrange into: "We meet at three o’clock."',
        tiles: ['кездесеміз.', 'үште', 'Сағат'],
        correct: 'Сағат үште кездесеміз.',
        explanation: 'Сағат үште (at 3 o’clock) + кездесеміз (we meet).',
      },
      {
        type: 'mcq',
        topic: 'Time Anchors',
        prompt: 'What does "Бүгін — ертең — кеше" mean in order?',
        options: [
          'Today — Tomorrow — Yesterday',
          'Yesterday — Today — Tomorrow',
          'Morning — Noon — Night',
          'Spring — Summer — Winter',
        ],
        correct: 'Today — Tomorrow — Yesterday',
        explanation: 'Бүгін = Today, Ертең = Tomorrow, Кеше = Yesterday.',
      },
      {
        type: 'type',
        topic: 'Kazakh Cyrillic Typing',
        prompt: 'Type the Kazakh word for "Seven (7)" in Cyrillic:',
        correct: 'Жеті',
        explanation: 'Жеті means seven.',
      },
      {
        type: 'type',
        topic: 'Kazakh Cyrillic Typing',
        prompt: 'Type Kazakhstan’s national currency ("___") in Cyrillic:',
        correct: 'Теңге',
        explanation: 'Теңге uses the nasal consonant ң.',
      },
      {
        type: 'listen',
        topic: 'Numbers Audio',
        prompt: 'Listen to the number and pick the matching value:',
        audioText: 'Тоқсан',
        guideFallback: 'toq-SAHN',
        options: ['Ninety (90)', 'Forty (40)', 'Seventy (70)', 'Zero (0)'],
        correct: 'Ninety (90)',
        explanation: 'Тоқсан (toq-SAHN) means 90.',
      },
      {
        type: 'mcq',
        topic: 'Frequency Adverbs',
        prompt: 'Which word is the exact opposite of "Әрқашан" (always)?',
        options: ['Ешқашан', 'Кейде', 'Қазір', 'Бұрын'],
        correct: 'Ешқашан',
        explanation: 'Әрқашан (always) vs Ешқашан (never).',
      },
      {
        type: 'fill',
        topic: 'Seasons',
        prompt: 'Complete: "Бір жылда төрт мезгіл бар: көктем, жаз, ___ және қыс."',
        options: ['күз', 'апта', 'секунд', 'баға'],
        correct: 'күз',
        explanation: 'көктем (spring), жаз (summer), күз (autumn), қыс (winter).',
      },
      ...buildModuleVocabQuizzes('a1m4', 'Module 4'),
    ],
    summary:
      'You mastered Kazakh numbers 0 to 1,000,000, the singular-after-numbers rule, tenge pricing, telling time, seasons, and 56 essential counting terms.',
  },

  // =========================================================================
  // MODULE 5: Pronouns, People & Descriptions
  // =========================================================================
  {
    id: 'a1-m5',
    number: 5,
    title: 'Pronouns',
    estimatedHours: 'Full-Day Module · 5–6 hrs · 52 words · 26 questions',
    imageKey: 'family',
    objectives: [
      'Master all 8 personal pronouns (Мен, Сен, Сіз, Ол, Біз, Сендер, Сіздер, Олар)',
      'Use possessive pronouns (Менің, Сенің, Сіздің, Оның, Біздің, Олардың) with nouns',
      'Distinguish demonstrative words (Бұл, Мынау, Анау, Сол) and everyday adjectives',
      'Attach personal predicate endings (-мын/-мін, -сыз/-сіз, -мыз/-міз) accurately',
    ],
    explanation:
      'Kazakh pronouns cleanly mirror the sentence predicate ending at the very end! When you say "Мен студент-пін" (I am a student), there is no separate word "am" — instead, the ending "-пін" carries "I am" right onto the noun.',
    culturalNote:
      'Notice the respectful plural "Сіздер" (you all, polite) when speaking to a group of adults, hosts, or colleagues. Even "Мен" + "Олар" never distinguish gender!',
    deepDiveSections: [
      {
        heading: 'The 8 Personal Pronouns & Predicate Endings',
        body: 'Personal endings harmonize with the last vowel and last sound of the noun or adjective:',
        keyTable: [
          { kz: 'Мен студент-пін / дәрігер-мін', guide: 'men stoo-dent-PIN / dä-ri-ger-MIN', en: 'I am a student / doctor' },
          { kz: 'Сен дос-сың / студент-сің', guide: 'sen dos-SYNG / stoo-dent-SING', en: 'You (informal) are a friend / student' },
          { kz: 'Сіз мұғалім-сіз / жақсы-сыз', guide: 'siz moo-ghah-lim-SIZ / jahq-sy-SYZ', en: 'You (polite) are a teacher / good' },
          { kz: 'Ол ақылды (no ending)', guide: 'ol ah-qyl-DY', en: 'He / she / it is smart (3rd person takes zero ending!)' },
          { kz: 'Біз Алматы-да-мыз', guide: 'biz ahl-mah-ty-DAH-myz', en: 'We are in Almaty' },
          { kz: 'Олар дайын (or дайындар)', guide: 'o-LAHR dah-YYN', en: 'They are ready' },
        ],
      },
      {
        heading: 'Possessive Pronouns + Noun Matching',
        body: 'In Kazakh, you express "my/your/our" both with the pronoun AND a matching tail suffix on the noun (and in casual speech people often drop the pronoun because the ending already tells you who owns it!):',
        keyTable: [
          { kz: 'Менің дос-ым (or simply: досым)', guide: 'me-NING do-SYM', en: 'My friend' },
          { kz: 'Сіздің қала-ңыз', guide: 'siz-DING qah-lah-NGYZ', en: 'Your (polite) city' },
          { kz: 'Оның үй-і', guide: 'o-NYNG ü-YI', en: 'His / her house' },
          { kz: 'Біздің отбасы-мыз', guide: 'biz-DING ot-bah-sy-MYZ', en: 'Our family' },
        ],
      },
      {
        heading: 'Pointing Words & Opposite Adjectives',
        body: 'Adjectives ALWAYS go directly BEFORE the noun and never change for plural or gender:',
        keyTable: [
          { kz: 'Бұл / Мынау / Анау', guide: 'bool / my-NOW / ah-NOW', en: 'This / This right here / That over there' },
          { kz: 'Үлкен ↔ Кішкентай', guide: 'ül-KEN vs kish-ken-TAY', en: 'Big ↔ Small' },
          { kz: 'Ашық ↔ Жабық', guide: 'ah-SHYQ vs jah-BYQ', en: 'Open ↔ Closed' },
          { kz: 'Жылдам ↔ Баяу', guide: 'jyl-DAHM vs bah-YOW', en: 'Fast ↔ Slow' },
        ],
      },
    ],
    videoLesson: {
      title: 'Video Lesson 5: Kazakh Pronouns & "To Be" Endings',
      subtitle: 'Master all 8 pronouns, possessive endings, pointing words, and core adjectives',
      durationLabel: '6 scenes · Interactive audio video',
      scenes: [
        {
          title: 'Scene 1 · The 8 Pronouns',
          kz: 'Мен, сен, сіз, ол — біз, сендер, сіздер, олар.',
          translit: 'Men, sen, siz, ol — biz, sender, sizder, olar.',
          en: 'I, you, you(polite), he/she/it — we, you all, you all(polite), they.',
          tip: 'Notice "-дер" turns "сен/сіз" into plural "сендер/сіздер"!',
        },
        {
          title: 'Scene 2 · Building "Am / Is / Are" Without a Verb',
          kz: 'Мен студентпін. Ол — дәрігер. Біз дайынбыз.',
          translit: 'Men studentpin. Ol — däriger. Biz dayynbyz.',
          en: 'I am a student. He/she is a doctor. We are ready.',
          tip: '3rd person (ол/олар) needs no "is/are" suffix at all!',
        },
        {
          title: 'Scene 3 · Possessive Pairs',
          kz: 'Менің атым, сенің досың, сіздің қалаңыз.',
          translit: 'Meniñ atym, seniñ dosyñ, sizdiñ qalañyz.',
          en: 'My name, your friend, your (polite) city.',
          tip: 'Notice harmony: back vowels take -ым/-ыңыз; front vowels take -ім/-іңіз.',
        },
        {
          title: 'Scene 4 · This vs That Over There',
          kz: 'Мынау — менің сөмкем. Анау — кітапхана.',
          translit: 'Mynau — meniñ sömkem. Anau — kitaphana.',
          en: 'This right here is my bag. That over there is the library.',
          tip: 'Use "мынау" when touching or holding something close; "анау" for distant things.',
        },
        {
          title: 'Scene 5 · Indefinite & Negative Pronouns',
          kz: 'Бәрі дайын! Бөлмеде ешкім жоқ.',
          translit: 'Bäri dayyn! Bölmede eshkim joq.',
          en: 'Everyone is ready! Nobody is in the room.',
          tip: 'Negative words like "ешкім" (nobody) always pair with negative "жоқ" or "-ма/-ме".',
        },
        {
          title: 'Scene 6 · Adjective + Noun Order',
          kz: 'Таза ауа, үлкен қала, жайлы пәтер.',
          translit: 'Taza aua, ülken qala, jayly päter.',
          en: 'Clean air, big city, cozy apartment.',
          tip: 'Descriptive words sit cleanly before nouns without changing form.',
        },
      ],
    },
    vocabIds: idsFor('a1m5', ['gr-4', 'uni-1']),
    grammarNote:
      'Personal predicate endings match the subject: Мен ...-мын/-мін/-пын/-пін, Сіз ...-сыз/-сіз, Біз ...-мыз/-міз/-быз/-біз, while Ол takes no ending.',
    examples: [
      { kz: 'Мен студентпін, ал олар мұғалім.', en: 'I am a student, and they are teachers.', guide: 'men stoo-dent-PIN, ahl o-LAHR moo-ghah-LIM' },
      { kz: 'Біздің қаламыз үлкен әрі таза.', en: 'Our city is big and clean.', guide: 'biz-DING qah-lah-MYZ ül-KEN ä-RI tah-ZA' },
      { kz: 'Мына орындық бос па?', en: 'Is this chair free?', guide: 'my-NA o-ryn-DYQ bos pa' },
      { kz: 'Анау ғимарат — менің университетім.', en: 'That building over there is my university.', guide: 'ah-NOW ghee-mah-RAHT me-NING oo-ni-ver-si-te-TIM' },
      { kz: 'Бөлмеде ешкім жоқ, есік жабық.', en: 'Nobody is in the room, the door is closed.', guide: 'böl-me-DE yesh-KIM joq, ye-SIK jah-BYQ' },
    ],
    dialogue: {
      title: 'Meeting Neighbors in an Apartment Building',
      setting: 'Greeting a neighbor in the lobby.',
      lines: [
        { speaker: 'Damir', kz: 'Сәлеметсіз бе! Сіз біздің жаңа көршімізсіз бе?', translit: 'Sälemetsiz be! Siz bizdiñ jaña körshimizsiz be?', en: 'Hello! Are you our new neighbor?', guide: 'siz biz-DING jah-NGA kör-shi-miz-SIZ be' },
        { speaker: 'Sara', kz: 'Иә, сәлеметсіз бе! Менің атым — Сара. Пәтеріміз өте жайлы екен.', translit: 'Iä, sälemetsiz be! Meniñ atym — Sara. Päterimiz öte jayly eken.', en: 'Yes, hello! My name is Sara. Our apartment is very cozy.', guide: 'pä-te-ri-MIZ ö-TE jay-LY ye-KEN' },
        { speaker: 'Damir', kz: 'Тамаша! Анау биік ғимарат — кітапхана, ал мынау — дүкен.', translit: 'Tamasha! Anau biyik ğimarat — kitaphana, al mynau — düken.', en: 'Fantastic! That tall building over there is the library, and this one is the shop.', guide: 'ah-NOW bi-YIK ghee-mah-RAHT — ki-tahp-khah-NA' },
        { speaker: 'Sara', kz: 'Дүкен қазір ашық па?', translit: 'Düken qazir ashyq pa?', en: 'Is the shop open right now?', guide: 'dü-KEN qah-ZIR ah-SHYQ pa' },
        { speaker: 'Damir', kz: 'Иә, ашық! Көмек керек болса, біз екінші қабаттамыз.', translit: 'Iä, ashyq! Kömek kerek bolsa, biz ekinshi qabattamyz.', en: 'Yes, open! If you need help, we are on the second floor.', guide: 'biz ye-kin-SHI qah-baht-TAH-myz' },
      ],
    },
    speakingPrompt: 'Мен студентпін. Бұл — менің досым. Біздің қаламыз үлкен әрі жасыл.',
    speakingDrills: [
      { kz: 'Мен жаңа студентпін.', en: 'I am a new student.', guide: 'men jah-NGA stoo-dent-PIN' },
      { kz: 'Сіз өте мейірімдісіз.', en: 'You (polite) are very kind.', guide: 'siz ö-TE me-yi-rim-di-SIZ' },
      { kz: 'Біздің отбасымыз үлкен.', en: 'Our family is big.', guide: 'biz-DING ot-bah-sy-MYZ ül-KEN' },
      { kz: 'Мына орындық бос па?', en: 'Is this chair available?', guide: 'my-NA o-ryn-DYQ bos pa' },
    ],
    listeningTarget: { kz: 'Біз Алматыдамыз.', en: 'We are in Almaty.', guide: 'biz ahl-mah-ty-DAH-myz' },
    listeningDrills: [
      { prompt: 'Plural polite "you all":', kz: 'Сіздерге сәттілік!', guide: 'siz-der-GE sät-ti-LIK', en: 'Good luck to you all!' },
      { prompt: 'Negative pronoun statement:', kz: 'Бөлмеде ешкім жоқ.', guide: 'böl-me-DE yesh-KIM joq', en: 'Nobody is in the room.' },
      { prompt: 'Pointing far vs near:', kz: 'Анау ғимарат — биік.', guide: 'ah-NOW ghee-mah-RAHT bi-YIK', en: 'That building over there is tall.' },
      { prompt: 'Possessive "their":', kz: 'Олардың үйі жақын.', guide: 'o-lahr-DYNG ü-YI jah-QYN', en: 'Their house is nearby.' },
    ],
    quiz: [
      {
        type: 'mcq',
        topic: 'Personal Pronouns',
        prompt: 'Which pronoun means "We"?',
        options: ['Мен', 'Біз', 'Олар', 'Сіз'],
        correct: 'Біз',
        explanation: 'Біз means "we".',
      },
      {
        type: 'suffix',
        topic: 'Predicate Endings',
        stem: 'студент',
        prompt: 'Add the correct ending for "Мен" (I am a student):',
        options: ['-пін', '-сіз', '-мыз', '-дар'],
        correct: '-пін',
        explanation: 'After voiceless "т" with front vowel "е", Мен takes -пін → студентпін.',
      },
      {
        type: 'mcq',
        topic: 'Gender-Neutral Pronoun',
        prompt: 'How do you translate BOTH "he is a doctor" and "she is a doctor" into Kazakh?',
        options: ['Ол — дәрігер.', 'Он — дәрігер.', 'Ола — дәрігер.', 'Сіз — дәрігер.'],
        correct: 'Ол — дәрігер.',
        explanation: 'Ол means he, she, and it with zero ending required.',
      },
      {
        type: 'fill',
        topic: 'Possessive Pronouns',
        prompt: 'Complete: "___ үйіміз өте жайлы." (Our house is very cozy.)',
        options: ['Біздің', 'Менің', 'Оның', 'Сенің'],
        correct: 'Біздің',
        explanation: 'үйіміз ends in -іміз (our), matching Біздің (our).',
      },
      {
        type: 'mcq',
        topic: 'Demonstratives',
        prompt: 'Which word points to something FAR over there?',
        options: ['Анау', 'Мынау', 'Менің', 'Өзім'],
        correct: 'Анау',
        explanation: 'Анау = that one over there; Мынау = this one right here.',
      },
      {
        type: 'arrange',
        topic: 'Building Descriptions',
        prompt: 'Arrange into: "Our city is big and clean."',
        tiles: ['таза.', 'қаламыз', 'Біздің', 'үлкен', 'әрі'],
        correct: 'Біздің қаламыз үлкен әрі таза.',
        explanation: 'Біздің қаламыз (our city) + үлкен әрі таза (big and clean).',
      },
      {
        type: 'mcq',
        topic: 'Antonyms',
        prompt: 'What is the opposite of "Ашық" (open)?',
        options: ['Жабық', 'Таза', 'Биік', 'Жайлы'],
        correct: 'Жабық',
        explanation: 'Ашық (open) ↔ Жабық (closed).',
      },
      {
        type: 'type',
        topic: 'Kazakh Cyrillic Typing',
        prompt: 'Type the Kazakh pronoun for "They" in Cyrillic:',
        correct: 'Олар',
        explanation: 'Олар means they.',
      },
      {
        type: 'type',
        topic: 'Kazakh Cyrillic Typing',
        prompt: 'Type the Kazakh word for "Friend" in Cyrillic:',
        correct: 'Дос',
        explanation: 'Дос means friend.',
      },
      {
        type: 'listen',
        topic: 'Pronoun Audio',
        prompt: 'Listen carefully and pick the English meaning:',
        audioText: 'Ешкім жоқ',
        guideFallback: 'yesh-KIM joq',
        options: ['Nobody is here / there is no one', 'Everyone is ready', 'This one is yours', 'He is my neighbor'],
        correct: 'Nobody is here / there is no one',
        explanation: 'Ешкім жоқ means "nobody is there".',
      },
      {
        type: 'fill',
        topic: 'Polite Plural',
        prompt: 'When addressing a whole group politely, use:',
        options: ['Сіздер', 'Сендер', 'Олар', 'Біз'],
        correct: 'Сіздер',
        explanation: 'Сіздер is the plural polite "you all".',
      },
      {
        type: 'mcq',
        topic: 'Negative Pairs',
        prompt: 'Which word finishes "Бұны мен ___ жасадым" ("I made this myself")?',
        options: ['өзім', 'ештеңе', 'басқа', 'арасында'],
        correct: 'өзім',
        explanation: 'Өзім means myself.',
      },
      ...buildModuleVocabQuizzes('a1m5', 'Module 5'),
    ],
    summary:
      'You mastered all 8 personal pronouns, possessive and predicate endings, demonstrative words, and 52 core people & description words.',
  },

  // =========================================================================
  // MODULE 6: Basic Sentence Structures
  // =========================================================================
  {
    id: 'a1-m6',
    number: 6,
    title: 'Basic Sentence Structures',
    estimatedHours: 'Full-Day Module · 6 hrs · 53 words · 26 questions',
    imageKey: 'city',
    objectives: [
      'Master Subject–Object–Verb (SOV) sentence building in present, negative, and past tense',
      'Use "бар" (have / there is) and "жоқ" (do not have / there is not) with Locative "-да/-де"',
      'Master the 50 highest-frequency everyday Kazakh verbs',
      'Combine subjects, places, objects, and verbs into natural daily sentences',
    ],
    explanation:
      'Every Kazakh dictionary verb ends in "-у" (бару = to go, ішу = to drink, оқу = to read/study). To use it in the present/habitual tense, drop "-у", add "-а/-е/-й", and attach the personal ending (-мын/-сіз/-міз). To negate ANY verb, simply insert "-ма/-ме/-ба/-бе/-па/-пе" right before the tense ending!',
    culturalNote:
      'Expressing ownership ("I have...") works differently from English: instead of a verb "to have", Kazakh literally says "At me [noun] exists" → "Менде кітап бар" (At me a book exists).',
    deepDiveSections: [
      {
        heading: 'How to Conjugate Any Verb in Present Tense',
        body: 'Drop "-у", choose "-а" (after back consonant), "-е" (after front consonant), or "-й" (after a vowel), then add your personal ending:',
        keyTable: [
          { kz: 'оқ-у → мен оқ-и-мын', guide: 'men o-QI-myn', en: 'I read / study (оқу + й + мын)' },
          { kz: 'бар-у → мен бар-а-мын', guide: 'men bah-RAH-myn', en: 'I go (бару → бар + а + мын)' },
          { kz: 'кел-у → сіз кел-е-сіз', guide: 'siz ke-le-SIZ', en: 'You (polite) come (келу → кел + е + сіз)' },
          { kz: 'іш-у → біз іш-е-міз', guide: 'biz i-she-MIZ', en: 'We drink (ішу → іш + е + міз)' },
        ],
      },
      {
        heading: 'Saying "I Have" vs "I Do Not Have"',
        body: 'Put Locative "-да/-де/-та/-те" on the owner, then add the object + бар (exists) or жоқ (does not exist):',
        keyTable: [
          { kz: 'Мен-де уақыт бар.', guide: 'men-DE wah-QYT bar', en: 'I have time.' },
          { kz: 'Мен-де уақыт жоқ.', guide: 'men-DE wah-QYT joq', en: 'I do not have time.' },
          { kz: 'Сіз-де қалам бар ма?', guide: 'siz-DE qah-LAHM bar ma', en: 'Do you have a pen?' },
        ],
      },
      {
        heading: 'Negative Verbs & Past Tense Snapshot',
        body: 'Negate with -ма/-ме/-ба/-бе/-па/-пе; form simple past with -ды/-ді/-ты/-ті:',
        keyTable: [
          { kz: 'Мен түсін-бе-й-мін.', guide: 'men tü-sin-BEY-min', en: 'I do not understand.' },
          { kz: 'Ол кеше кітап оқы-ды.', guide: 'ol ke-SHE ki-TAHP o-qy-DY', en: 'He/she read a book yesterday.' },
          { kz: 'Біз дүкеннен нан сатып ал-дық.', guide: 'biz dü-ken-NEN nahn sah-TYP ahl-DYQ', en: 'We bought bread from the shop.' },
        ],
      },
    ],
    videoLesson: {
      title: 'Video Lesson 6: Kazakh SOV Sentences & Top Verbs',
      subtitle: 'Build present, negative, existential "бар/жоқ", and simple past sentences',
      durationLabel: '6 scenes · Interactive audio video',
      scenes: [
        {
          title: 'Scene 1 · Verb Goes Last (SOV)',
          kz: 'Мен күнде қазақша кітап оқимын.',
          translit: 'Men künde qazaqsha kitap oqimyn.',
          en: 'I read a Kazakh book every day.',
          tip: 'Subject (Мен) + Time (күнде) + Object (кітап) + Verb (оқимын).',
        },
        {
          title: 'Scene 2 · Expressing "Have" with Бар',
          kz: 'Менде жаңа дәптер бар. Сізде уақыт бар ма?',
          translit: 'Mende jaña däpter bar. Sizde uaqyt bar ma?',
          en: 'I have a new notebook. Do you have time?',
          tip: 'Мен + де = "at me"; бар = "exists". Put "ма" at the end to ask!',
        },
        {
          title: 'Scene 3 · Expressing "Do Not Have" with Жоқ',
          kz: 'Кешіріңіз, менде қалам жоқ.',
          translit: 'Keshiriñiz, mende qalam joq.',
          en: 'Sorry, I do not have a pen.',
          tip: 'Never say *менде емес — always use жоқ to negate бар!',
        },
        {
          title: 'Scene 4 · Everyday Action Pairs',
          kz: 'Таңертең оянамын, шай ішемін, жұмысқа барамын.',
          translit: 'Tañerteñ oyanamyn, shay ishemin, jūmysqa baramyn.',
          en: 'In the morning I wake up, drink tea, and go to work.',
          tip: 'All three verbs carry "-мын/-мін" for "I".',
        },
        {
          title: 'Scene 5 · Simple Negation & Past Tense',
          kz: 'Кеше ұмытпадым — тапсырманы аяқтадым!',
          translit: 'Keshe ūmytpadym — tapsyrmany ayaqtadym!',
          en: 'Yesterday I did not forget — I finished the task!',
          tip: '-па- negates after voiceless т; -дым marks "I did" in the past.',
        },
        {
          title: 'Scene 6 · Polite Requests with Verbs',
          kz: 'Есікті ашыңызшы. Маған көмектесіңізші.',
          translit: 'Esikti ashyñyzshy. Mağan kömektesiñizshi.',
          en: 'Please open the door. Please help me.',
          tip: 'Verb stem + -(ы)ңыз + -шы makes polite requests effortless.',
        },
      ],
    },
    vocabIds: idsFor('a1m6', ['fd-1', 'fd-2', 'vb-3']),
    grammarNote:
      'SOV word order: Subject + (Time/Place) + Object + Verb. Present tense drops "-у" and adds -а/-е/-й + personal ending. Ownership uses Менде ... бар / жоқ.',
    examples: [
      { kz: 'Мен Астанада тұрамын және университетте оқимын.', en: 'I live in Astana and study at university.', guide: 'men ahs-tah-nah-DA too-RAH-myn' },
      { kz: 'Сізде қазақша сөздік бар ма?', en: 'Do you have a Kazakh dictionary?', guide: 'siz-DE qah-zahq-SHA söz-DIK bar ma' },
      { kz: 'Бүгін кешке саябақта жаяу жүреміз.', en: 'This evening we walk on foot in the park.', guide: 'bü-GIN kesh-KE sah-yah-bahq-TA jah-YOW jü-re-MIZ' },
      { kz: 'Мен сізді жақсы естіп тұрмын.', en: 'I hear you clearly.', guide: 'men siz-DI jahq-SY yes-TIP toor-MYN' },
      { kz: 'Маған көмектесе аласыз ба?', en: 'Can you help me?', guide: 'mah-GHAHN kö-mek-te-SE ah-lah-SYZ ba' },
    ],
    dialogue: {
      title: 'Planning a Productive Study Afternoon',
      setting: 'Two friends chatting outside the library.',
      lines: [
        { speaker: 'Dias', kz: 'Сәлем! Қазір қайда бара жатырсың?', translit: 'Sälem! Qazir qayda bara jatyrsyñ?', en: 'Hi! Where are you heading right now?', guide: 'qah-ZIR qay-DA bah-RA jah-tyr-SYNG' },
        { speaker: 'Nurlan', kz: 'Мен кітапханаға барамын. Жаңа сөздерді оқимын және жазамын.', translit: 'Men kitaphanağa baramyn. Jaña sözderdi oqimyn jäne jazamyn.', en: 'I am going to the library. I will read and write new words.', guide: 'men ki-tahp-khah-nah-GHA bah-RAH-myn' },
        { speaker: 'Dias', kz: 'Сенде бос уақыт бар ма? Бірге шай ішейік.', translit: 'Sende bos uaqyt bar ma? Birge shay isheyik.', en: 'Do you have free time? Let us drink tea together.', guide: 'sen-DE bos wah-QYT bar ma' },
        { speaker: 'Nurlan', kz: 'Жарайды! Алдымен тапсырманы аяқтаймын, содан кейін келемін.', translit: 'Jaraydy! Aldymen tapsyrmany ayaqtaymyn, sodan keyin kelemin.', en: 'Alright! First I will finish the assignment, then I will come.', guide: 'tahp-syr-mah-NY ah-yahq-tay-MYN' },
        { speaker: 'Dias', kz: 'Керемет! Бес минуттан кейін дәмханада күтемін.', translit: 'Keremet! Bes minuttan keyin dämhanada kütemin.', en: 'Great! I will wait in the cafe in five minutes.', guide: 'däm-khah-nah-DA kü-te-MIN' },
      ],
    },
    speakingPrompt: 'Мен шай ішемін. Менде кітап бар. Мен қазақша жазамын және оқимын.',
    speakingDrills: [
      { kz: 'Мен Астанада тұрамын.', en: 'I live in Astana.', guide: 'men ahs-tah-nah-DA too-RAH-myn' },
      { kz: 'Менде жаңа кітап бар.', en: 'I have a new book.', guide: 'men-DE jah-NGA ki-TAHP bar' },
      { kz: 'Кешіріңіз, менде уақыт жоқ.', en: 'Sorry, I do not have time.', guide: 'ke-shi-ri-NGIZ, men-DE wah-QYT joq' },
      { kz: 'Маған көмектесе аласыз ба?', en: 'Can you help me?', guide: 'mah-GHAHN kö-mek-te-SE ah-lah-SYZ ba' },
    ],
    listeningTarget: { kz: 'Менде уақыт бар.', en: 'I have time.', guide: 'men-DE wah-QYT bar' },
    listeningDrills: [
      { prompt: 'Action in past tense:', kz: 'Мен тапсырманы аяқтадым.', guide: 'men tahp-syr-mah-NY ah-yahq-tah-DYM', en: 'I finished the assignment.' },
      { prompt: 'Polite doorway request:', kz: 'Терезені ашыңызшы.', guide: 'te-re-ze-NI ah-shy-NGYZ-shy', en: 'Please open the window.' },
      { prompt: 'Communication on the phone:', kz: 'Кешке қоңырау шаламын.', guide: 'kesh-KE qong-y-ROW shah-LAH-myn', en: 'I will call in the evening.' },
      { prompt: 'Listening closely:', kz: 'Мұғалімді мұқият тыңдаңыз.', guide: 'moo-ghah-lim-DI moo-qi-YAHT tyng-dah-NGYZ', en: 'Listen carefully to the teacher.' },
    ],
    quiz: [
      {
        type: 'arrange',
        topic: 'SOV Sentence Structure',
        prompt: 'Arrange into: "I drink tea."',
        tiles: ['ішемін.', 'Мен', 'шай'],
        correct: 'Мен шай ішемін.',
        explanation: 'Kazakh follows Subject (Мен) + Object (шай) + Verb (ішемін).',
      },
      {
        type: 'fill',
        topic: 'Ownership Structure',
        prompt: 'Complete: "Менде кітап ___." (I have a book.)',
        options: ['бар', 'жоқ', 'емін', 'емес'],
        correct: 'бар',
        explanation: 'Менде [noun] бар = I have [noun].',
      },
      {
        type: 'mcq',
        topic: 'Negative Ownership',
        prompt: 'How do you say "I do not have time" in Kazakh?',
        options: ['Менде уақыт жоқ.', 'Менде уақыт емес.', 'Мен уақыт бар.', 'Уақыт мен жоқ.'],
        correct: 'Менде уақыт жоқ.',
        explanation: 'Ownership uses "бар" (have) and "жоқ" (do not have).',
      },
      {
        type: 'suffix',
        topic: 'Present Verb Endings',
        stem: 'бар-а',
        prompt: 'Attach the "I" ending to say "I go" (Мен бара___):',
        options: ['-мын', '-сіз', '-мыз', '-ды'],
        correct: '-мын',
        explanation: 'Back-vowel verb бара + мын → барамын (I go).',
      },
      {
        type: 'mcq',
        topic: 'Verb Infinitive',
        prompt: 'What ending marks the base dictionary (infinitive) form of almost every Kazakh verb?',
        options: ['-у', '-дар', '-да', '-мен'],
        correct: '-у',
        explanation: 'All standard Kazakh infinitives end in -у (бару, келу, жазу, оқу).',
      },
      {
        type: 'arrange',
        topic: 'Multi-Word Sentence',
        prompt: 'Arrange into: "I live in Astana."',
        tiles: ['тұрамын.', 'Мен', 'Астанада'],
        correct: 'Мен Астанада тұрамын.',
        explanation: 'Subject (Мен) + Place (Астанада) + Verb (тұрамын).',
      },
      {
        type: 'fill',
        topic: 'Verb Negation',
        prompt: 'Complete negative present: "Мен түсін___мін." (I do not understand.)',
        options: ['бей', 'да', 'лар', 'сіз'],
        correct: 'бей',
        explanation: 'Front-voiced root түсін takes negation -бе + -й → түсінбеймін.',
      },
      {
        type: 'type',
        topic: 'Kazakh Cyrillic Typing',
        prompt: 'Type the Kazakh verb "To read / To study" in Cyrillic:',
        correct: 'Оқу',
        explanation: 'Оқу means to read or study.',
      },
      {
        type: 'type',
        topic: 'Kazakh Cyrillic Typing',
        prompt: 'Type the Kazakh verb "To go" in Cyrillic:',
        correct: 'Бару',
        explanation: 'Бару means to go.',
      },
      {
        type: 'listen',
        topic: 'Verb Listening',
        prompt: 'Listen carefully and choose the English meaning:',
        audioText: 'Маған көмектесіңізші',
        guideFallback: 'mah-GHAHN kö-mek-te-si-NGIZ-shi',
        options: ['Please help me', 'Please wait five minutes', 'I am waking up early', 'Where are you going'],
        correct: 'Please help me',
        explanation: 'Маған көмектесіңізші politely asks for help.',
      },
      {
        type: 'mcq',
        topic: 'Past Tense Suffix',
        prompt: 'What does "Мен жаздым" mean?',
        options: ['I wrote', 'I will write', 'Do not write', 'We write'],
        correct: 'I wrote',
        explanation: 'жаз (write) + ды (past) + м (I) = I wrote.',
      },
      {
        type: 'fill',
        topic: 'Everyday Verbs',
        prompt: 'Complete: "Дүкеннен жаңа кітап ___." (I bought a new book from the shop.)',
        options: ['сатып алдым', 'ұйықтадым', 'жаптым', 'отырдым'],
        correct: 'сатып алдым',
        explanation: 'сатып алу means "to buy".',
      },
      ...buildModuleVocabQuizzes('a1m6', 'Module 6'),
    ],
    summary:
      'You built complete SOV sentences, mastered "бар / жоқ" ownership, verb negation, simple past, and 53 core Kazakh verbs.',
  },

  // =========================================================================
  // MODULE 7: Family & People
  // =========================================================================
  {
    id: 'a1-m7',
    number: 7,
    title: 'Family & People',
    estimatedHours: 'Full-Day Module · 5–6 hrs · 55 words · 26 questions',
    imageKey: 'family',
    objectives: [
      'Name immediate and extended family members accurately using Kazakh age distinctions',
      'Talk about rooms, furniture, clothing, and everyday items around the house',
      'Attach possessive suffixes (-м/-ым/-ім) to express "my mother, our apartment, his room"',
      'Describe your home, family, and daily belongings comfortably',
    ],
    explanation:
      'In Kazakh family culture, age order matters warmly: there is not just one word for "brother" or "sister". An older brother is "аға" and an older sister is "әпке", while a younger brother is "іні", a male’s younger sister is "қарындас", and a female’s younger sister is "сіңлі". Respectful family words like "аға" and "әпке" are also used politely when addressing strangers!',
    culturalNote:
      'The circular wooden crown at the top of a traditional yurt is called the "шаңырақ" (shanyrak). Today it symbolizes family warmth, lineage, and unity — reflected in the Kazakh blessing "Шаңырағымыз биік болсын!".',
    deepDiveSections: [
      {
        heading: 'Kazakh Sibling & Relative Distinctions',
        body: 'Notice how Kazakh specifies whether a sibling is older or younger than the speaker:',
        keyTable: [
          { kz: 'Аға / Әпке', guide: 'ah-GHA / äp-KE', en: 'Older brother / Older sister' },
          { kz: 'Іні', guide: 'i-NI', en: 'Younger brother' },
          { kz: 'Қарындас / Сіңлі', guide: 'qah-ryn-DAHS / sing-LI', en: 'Younger sister (of male / of female)' },
          { kz: 'Ата / Әже', guide: 'ah-TA / ä-JE', en: 'Grandfather / Grandmother' },
          { kz: 'Ұл / Қыз / Немере', guide: 'ool / qyz / ne-me-RE', en: 'Son / Daughter / Grandchild' },
        ],
      },
      {
        heading: 'Possessive Suffixes at Home',
        body: 'Attach -м (after vowels) or -ым/-ім (after consonants) for "my", and -ы/-і or -сы/-сі for "his/her":',
        keyTable: [
          { kz: 'ана → ана-м', guide: 'ah-NAHM', en: 'my mother (vowel ending + м)' },
          { kz: 'әке → әке-м', guide: 'ä-KEM', en: 'my father (vowel ending + м)' },
          { kz: 'бөлме → бөлме-м', guide: 'böl-MEM', en: 'my room' },
          { kz: 'үй → үй-іміз', guide: 'ü-yi-MIZ', en: 'our home' },
        ],
      },
      {
        heading: 'Rooms, Clothes & Everyday Belongings',
        body: 'Combine room names with "бар" (there is) and location suffixes "-да/-де" (in):',
        keyTable: [
          { kz: 'Ас үйде үстел бар.', guide: 'ahs üy-DE üs-TEL bar', en: 'There is a table in the kitchen.' },
          { kz: 'Телефоным сөмкеде.', guide: 'te-le-fo-NYM söm-ke-DE', en: 'My phone is in the bag.' },
          { kz: 'Күрте мен көзілдірік', guide: 'kür-TE men kö-zil-di-RIK', en: 'Jacket and glasses' },
        ],
      },
    ],
    videoLesson: {
      title: 'Video Lesson 7: Family, Kinship & Life at Home',
      subtitle: 'Introduce your relatives, describe rooms in a Kazakh home, and name daily items',
      durationLabel: '6 scenes · Interactive audio video',
      scenes: [
        {
          title: 'Scene 1 · Parents & Grandparents',
          kz: 'Менің атам, әжем, әкем және анам бар.',
          translit: 'Meniñ atam, äjem, äkem jäne anam bar.',
          en: 'I have a grandfather, grandmother, father, and mother.',
          tip: 'Notice every vowel-ending family noun simply adds "-м" for "my"!',
        },
        {
          title: 'Scene 2 · Older & Younger Siblings',
          kz: 'Ағам инженер, әпкем дәрігер, ал інім оқушы.',
          translit: 'Ağam injener, äpkem däriger, al inim oqushy.',
          en: 'My older brother is an engineer, older sister is a doctor, younger brother is a student.',
          tip: '"Ал" connects contrasting items cleanly like "and / whereas".',
        },
        {
          title: 'Scene 3 · Addressing People Respectfully',
          kz: 'Аға, кешіріңіз! Әпке, рақмет!',
          translit: 'Ağa, keshiriñiz! Äpke, raqmet!',
          en: 'Excuse me, sir (older brother)! Thank you, ma’am (older sister)!',
          tip: 'In Kazakhstan, using аға/әпке politely to elders is warm everyday etiquette.',
        },
        {
          title: 'Scene 4 · Inside the Home',
          kz: 'Біздің пәтерде қонақ бөлме, жатын бөлме және ас үй бар.',
          translit: 'Bizdiñ päterde qonaq bölme, jatyn bölme jäne as üy bar.',
          en: 'In our apartment there is a living room, bedroom, and kitchen.',
          tip: '"Қонақ бөлме" literally means "guest room" — showing Kazakh hospitality!',
        },
        {
          title: 'Scene 5 · Everyday Items & Where They Are',
          kz: 'Кітап сөреде, сөмке орындықта, ал шам үстелде.',
          translit: 'Kitap sörede, sömke oryndyqta, al sham üstelde.',
          en: 'The book is on the shelf, bag on the chair, lamp on the table.',
          tip: 'Locative -да/-де/-та/-те means both "in" and "on".',
        },
        {
          title: 'Scene 6 · Getting Ready to Go Out',
          kz: 'Күрте, аяқ киім, қолшатыр және кілт — бәрі дайын!',
          translit: 'Kürte, ayaq kiim, qolshatyr jäne kilt — bäri dayyn!',
          en: 'Jacket, shoes, umbrella, and key — everything is ready!',
          tip: '"Қолшатыр" literally blends қол (hand) + шатыр (tent/umbrella)!',
        },
      ],
    },
    vocabIds: idsFor('a1m7', ['fam-1', 'fam-2', 'fam-3', 'fam-4', 'fam-5']),
    grammarNote:
      'Add -м (after vowel) or -ым/-ім (after consonant) for "my": анам (my mother), бөлмем (my room), інім (my younger brother), ұлым (my son).',
    examples: [
      { kz: 'Менің отбасымда бес адам бар.', en: 'There are five people in my family.', guide: 'me-NING ot-bah-sym-DA bes ah-DAHM bar' },
      { kz: 'Ата-әжем ауылда жайлы үйде тұрады.', en: 'My grandparents live in a cozy house in the village.', guide: 'ah-TA ä-JEM ow-yl-DA jay-LY üy-DE' },
      { kz: 'Қонақ бөлмеде оюлы кілем мен диван бар.', en: 'In the living room there is a patterned rug and sofa.', guide: 'qo-NAHQ böl-me-DE o-yoo-LY ki-LEM' },
      { kz: 'Сөмкемде телефон, әмиян және кілт бар.', en: 'In my bag there is a phone, wallet, and key.', guide: 'söm-kem-DE te-le-FON, ä-mi-YAHN jä-NE kilt bar' },
      { kz: 'Жаңбыр жауып тұр, қолшатыр алыңыз!', en: 'It is raining, take an umbrella!', guide: 'jahng-BYR jah-WYP toor, qol-shah-TYR ah-ly-NGYZ' },
    ],
    dialogue: {
      title: 'Showing Family Photos Over Tea',
      setting: 'Warm afternoon conversation in a Kazakh living room.',
      lines: [
        { speaker: 'Amina', kz: 'Мына суреттегі — менің отбасым.', translit: 'Myna surettegi — meniñ otbasym.', en: 'In this photo is my family.', guide: 'my-NA soo-ret-te-GI me-NING ot-bah-SYM' },
        { speaker: 'Daniel', kz: 'Тамаша! Мына кісілер — ата-анаңыз ба?', translit: 'Tamasha! Myna kisiler — ata-anañyz ba?', en: 'Wonderful! Are these your parents?', guide: 'my-NA ki-si-LER — ah-TA-ah-nah-NGYZ ba' },
        { speaker: 'Amina', kz: 'Иә, әкем — инженер, анам — мұғалім. Ал мынау — менің інім.', translit: 'Iä, äkem — injener, anam — mūğalim. Al mynau — meniñ inim.', en: 'Yes, my dad is an engineer, my mom is a teacher. And this is my younger brother.', guide: 'ä-KEM — in-je-NER, ah-NAHM — moo-ghah-LIM' },
        { speaker: 'Daniel', kz: 'Сіздің ағаңыз немесе әпкеңіз бар ма?', translit: 'Sizdiñ ağañyz nemese äpkeñiz bar ma?', en: 'Do you have an older brother or older sister?', guide: 'siz-DING ah-ghah-NGYZ ne-me-SE äp-ke-NGIZ bar ma' },
        { speaker: 'Amina', kz: 'Әпкем бар, ол Астанада тұрады. Біздің үйде әрқашан қонақтар көп!', translit: 'Äpkem bar, ol Astanada tūradı. Bizdiñ üyde ärqashan qonaqtar köp!', en: 'I have an older sister, she lives in Astana. In our home there are always many guests!', guide: 'äp-KEM bar, ol ahs-tah-nah-DA too-RAH-dy' },
      ],
    },
    speakingPrompt: 'Менің отбасым үлкен. Әкем, анам, ағам және інім бар. Біздің үйіміз жайлы.',
    speakingDrills: [
      { kz: 'Менің анам — мұғалім, әкем — дәрігер.', en: 'My mother is a teacher, my father is a doctor.', guide: 'me-NING ah-NAHM moo-ghah-LIM' },
      { kz: 'Ас үйде тоңазытқыш пен үстел бар.', en: 'In the kitchen there is a fridge and a table.', guide: 'ahs üy-DE to-ngah-zyt-QYSH pen üs-TEL bar' },
      { kz: 'Ата-әжем ауылда тұрады.', en: 'My grandparents live in the village.', guide: 'ah-TA-ä-JEM ow-yl-DA too-RAH-dy' },
      { kz: 'Суықта жылы күрте киіңіз.', en: 'Wear a warm jacket in the cold.', guide: 'soo-yq-TA jy-LY kür-TE ki-yi-NGIZ' },
    ],
    listeningTarget: { kz: 'Менің отбасым үлкен.', en: 'My family is big.', guide: 'me-NING ot-bah-SYM ül-KEN' },
    listeningDrills: [
      { prompt: 'Grandparents at home:', kz: 'Атам мен әжем келді.', guide: 'ah-TAHM men ä-JEM kel-DI', en: 'My grandfather and grandmother arrived.' },
      { prompt: 'Room in the apartment:', kz: 'Қонақ бөлме жарық.', guide: 'qo-NAHQ böl-ME jah-RYQ', en: 'The living room is bright.' },
      { prompt: 'Item inside a bag:', kz: 'Көзілдірік сөмкеде.', guide: 'kö-zil-di-RIK söm-ke-DE', en: 'The glasses are in the bag.' },
      { prompt: 'Warm Kazakh blessing:', kz: 'Шаңырағымыз биік болсын!', guide: 'shah-ngy-rah-ghy-MYZ bi-YIK bol-SYN', en: 'May our family hearth stand tall!' },
    ],
    quiz: [
      {
        type: 'kz2en',
        topic: 'Family Members',
        prompt: 'What does "Әке" mean?',
        options: ['Mother', 'Father', 'Older brother', 'Grandfather'],
        correct: 'Father',
        explanation: 'Әке means father.',
      },
      {
        type: 'mcq',
        topic: 'Age Distinctions',
        prompt: 'Which Kazakh word means "Younger brother"?',
        options: ['Іні', 'Аға', 'Ұл', 'Ата'],
        correct: 'Іні',
        explanation: 'Аға = older brother; Іні = younger brother.',
      },
      {
        type: 'suffix',
        topic: 'Possessive "My"',
        stem: 'бөлме',
        prompt: 'Choose the ending to turn "бөлме" (room) into "my room":',
        options: ['-м', '-да', '-лер', '-сіз'],
        correct: '-м',
        explanation: 'Vowel-ending noun бөлме adds -м → бөлмем (my room).',
      },
      {
        type: 'mcq',
        topic: 'Rooms in the House',
        prompt: 'What does "Ас үй" literally and naturally mean?',
        options: ['Kitchen', 'Bedroom', 'Bathroom', 'Courtyard'],
        correct: 'Kitchen',
        explanation: 'Ас (food) + үй (house/room) = Kitchen.',
      },
      {
        type: 'fill',
        topic: 'Household Locations',
        prompt: 'Complete: "Сүт ___ тұр." (Milk is in the refrigerator.)',
        options: ['тоңазытқышта', 'диванда', 'қолшатырда', 'кілемде'],
        correct: 'тоңазытқышта',
        explanation: 'тоңазытқыш (refrigerator) + -та (in) = тоңазытқышта.',
      },
      {
        type: 'arrange',
        topic: 'Family Sentence',
        prompt: 'Arrange into: "My grandparents live in the village."',
        tiles: ['тұрады.', 'Ата-әжем', 'ауылда'],
        correct: 'Ата-әжем ауылда тұрады.',
        explanation: 'Ата-әжем (my grandparents) + ауылда (in the village) + тұрады (live).',
      },
      {
        type: 'mcq',
        topic: 'Daily Objects',
        prompt: 'Which object protects you from rain ("қол + шатыр")?',
        options: ['Қолшатыр', 'Көрпе', 'Сүлгі', 'Әмиян'],
        correct: 'Қолшатыр',
        explanation: 'Қолшатыр means umbrella.',
      },
      {
        type: 'type',
        topic: 'Kazakh Cyrillic Typing',
        prompt: 'Type the Kazakh word for "Mother" in Cyrillic:',
        correct: 'Ана',
        explanation: 'Ана means mother.',
      },
      {
        type: 'type',
        topic: 'Kazakh Cyrillic Typing',
        prompt: 'Type the Kazakh word for "Grandmother" in Cyrillic:',
        correct: 'Әже',
        explanation: 'Әже means grandmother.',
      },
      {
        type: 'listen',
        topic: 'Home Audio',
        prompt: 'Listen to the household word and pick its meaning:',
        audioText: 'Терезе',
        guideFallback: 'te-re-ZE',
        options: ['Window', 'Mirror', 'Pillow', 'Door'],
        correct: 'Window',
        explanation: 'Терезе means window.',
      },
      {
        type: 'mcq',
        topic: 'Clothing',
        prompt: 'What should you put on ("кию") when it is cold outside?',
        options: ['Күрте', 'Сабын', 'Қасық', 'Тәрелке'],
        correct: 'Күрте',
        explanation: 'Күрте means jacket or coat.',
      },
      {
        type: 'fill',
        topic: 'Cultural Symbol',
        prompt: 'Complete the traditional hearth blessing: "___ биік болсын!"',
        options: ['Шаңырағымыз', 'Баспалдақ', 'Көзілдірік', 'Шкаф'],
        correct: 'Шаңырағымыз',
        explanation: 'Шаңырақ symbolizes the family hearth and home.',
      },
      ...buildModuleVocabQuizzes('a1m7', 'Module 7'),
    ],
    summary:
      'You mastered Kazakh family kinship terms, possessive endings, household rooms and belongings, and 55 essential family & home words.',
  },

  // =========================================================================
  // MODULE 8: Food & Drinks
  // =========================================================================
  {
    id: 'a1-m8',
    number: 8,
    title: 'Food & Drinks',
    estimatedHours: 'Full-Day Module · 6 hrs · 56 words · 26 questions',
    imageKey: 'tea',
    objectives: [
      'Order tea, coffee, water, traditional Kazakh dishes, fruits, and vegetables',
      'Use polite ordering phrases ("Маған ... беріңізші", "... бола ма?", "Мәзірді әкеліңізші")',
      'Describe flavors, temperatures, and meal preferences (sweet, salty, hot, fresh, with/without)',
      'Compliment your host or restaurant warmly ("Өте дәмді!", "Ас болсын!")',
    ],
    explanation:
      'Food in Kazakhstan revolves around the generous "дастарқан" (feast table). When ordering at a cafe or dining with a Kazakh family, polite requests end with "-іңізші/-ыңызшы" ("беріңізші" = please give, "құйыңызшы" = please pour). Use "-мен/-бен/-пен" for "with" (сүтпен = with milk) and "-сыз/-сіз" for "without" (қантсыз = without sugar)!',
    culturalNote:
      'Kazakh tea ("сүтті шай") is traditionally served hot in a small porcelain bowl ("кесе"), never filled all the way to the brim — a half-filled kesse shows the host is attentive and ready to pour fresh hot tea for you again.',
    deepDiveSections: [
      {
        heading: 'Cafe & Dastarkhan Ordering Toolkit',
        body: 'Master these five polite structures to handle any restaurant, bakery, or tea house in Kazakhstan:',
        keyTable: [
          { kz: 'Мәзірді беріңізші.', guide: 'mä-zir-DI be-ri-NGIZ-shi', en: 'Please give me the menu.' },
          { kz: 'Маған бір кесе шай әкеліңізші.', guide: 'mah-GHAHN bir ke-SE shy ä-ke-li-NGIZ-shi', en: 'Please bring me a cup of tea.' },
          { kz: 'Шайды сүтпен ішемін.', guide: 'shy-DY süt-PEN i-she-MIN', en: 'I drink tea with milk (-пен = with).' },
          { kz: 'Қантсыз кофе бола ма?', guide: 'qahnt-SYZ ko-FE bo-LAH ma', en: 'Can I have coffee without sugar (-сыз = without)?' },
          { kz: 'Есепті әкеліңізші.', guide: 'ye-sep-TI ä-ke-li-NGIZ-shi', en: 'Please bring the check/bill.' },
        ],
      },
      {
        heading: 'Kazakh Traditional Dishes & Drinks',
        body: 'Essential cultural foods you will encounter immediately across Kazakhstan:',
        keyTable: [
          { kz: 'Бауырсақ', guide: 'bow-yr-SAHQ', en: 'Golden pillowy fried dough puffs' },
          { kz: 'Палау / Мәнті', guide: 'pah-LOW / män-TI', en: 'Savory rice pilaf / steamed dumplings' },
          { kz: 'Қымыз / Шұбат / Айран', guide: 'qy-MYZ / shoo-BAHT / ay-RAHN', en: 'Traditional mare’s milk / camel milk / yogurt drink' },
          { kz: 'Құрт / Ірімшік', guide: 'qoort / i-rim-SHIK', en: 'Dried salted curd balls / sweet golden curd' },
        ],
      },
      {
        heading: '"With" (-мен/-бен/-пен) vs "Without" (-сыз/-сіз)',
        body: 'Two magic suffixes that let you customize any drink or meal:',
        keyTable: [
          { kz: 'сүт + пен → сүтпен', guide: 'süt-PEN', en: 'with milk (after voiceless т)' },
          { kz: 'бал + мен → балмен', guide: 'bahl-MEN', en: 'with honey (after resonant л)' },
          { kz: 'қант + сыз → қантсыз', guide: 'qahnt-SYZ', en: 'without sugar (back vowel а)' },
          { kz: 'сүт + сіз → сүтсіз', guide: 'süt-SIZ', en: 'without milk (front vowel ү)' },
        ],
      },
    ],
    videoLesson: {
      title: 'Video Lesson 8: Kazakh Dastarkhan & Cafe Ordering',
      subtitle: 'Order meals politely, customize tea/coffee, name fruits/dishes, and pay the bill',
      durationLabel: '6 scenes · Interactive audio video',
      scenes: [
        {
          title: 'Scene 1 · Greeting & Asking for the Menu',
          kz: 'Кешіріңіз, мәзірді беріңізші!',
          translit: 'Keshiriñiz, mäzirdi beriñizshi!',
          en: 'Excuse me, please give me the menu!',
          tip: '"Мәзір" means menu; -ді marks it as the specific object.',
        },
        {
          title: 'Scene 2 · Ordering Drinks With or Without',
          kz: 'Маған сүтпен, қантсыз ыстық шай әкеліңізші.',
          translit: 'Mağan sütpen, qantsyz ystyq shay äkeliñizshi.',
          en: 'Please bring me hot tea with milk and without sugar.',
          tip: 'Use "-пен" for "with" and "-сыз" for "without"!',
        },
        {
          title: 'Scene 3 · Famous Kazakh Classics',
          kz: 'Ыстық бауырсақ, палау, мәнті және салқын айран.',
          translit: 'Ystyq bauyrsaq, palau, mänti jäne salqyn ayran.',
          en: 'Warm baursak, pilaf, manty dumplings, and cool ayran.',
          tip: '"Бауырсақ" is served on every celebratory Kazakh table.',
        },
        {
          title: 'Scene 4 · Fresh Market Fruits & Vegetables',
          kz: 'Қызыл алма, тәтті қауын, қызанақ пен қияр.',
          translit: 'Qyzyl alma, tätti qauyn, qyzanaq pen qiyar.',
          en: 'Red apple, sweet melon, tomato and cucumber.',
          tip: 'Almaty’s name literally comes from "алма" (apple)!',
        },
        {
          title: 'Scene 5 · Meals of the Day',
          kz: 'Таңғы ас, түскі ас және кешкі ас.',
          translit: 'Tañğy as, tüski as jäne keshki as.',
          en: 'Breakfast, lunch, and dinner.',
          tip: '"Ас" means food/meal — таң (morning), түс (noon), кеш (evening).',
        },
        {
          title: 'Scene 6 · Compliments & Paying the Bill',
          kz: 'Ас болсын! — Өте дәмді! Есепті беріңізші.',
          translit: 'As bolsyn! — Öte dämdi! Esepti beriñizshi.',
          en: 'Enjoy your meal! — Very delicious! Please bring the check.',
          tip: 'Say "Өте дәмді болды!" (It was very delicious!) as you leave.',
        },
      ],
    },
    vocabIds: idsFor('a1m8', ['fd-1', 'fd-2', 'fd-3', 'fd-4', 'fd-5', 'res-3']),
    grammarNote:
      'Use "Маған ... беріңізші" (Please give me...) or "... әкеліңізші" (Please bring...). Add -мен/-бен/-пен for "with" and -сыз/-сіз for "without".',
    examples: [
      { kz: 'Маған бір кесе сүтті шай беріңізші.', en: 'Please give me a cup of tea with milk.', guide: 'mah-GHAHN bir ke-SE süt-TI shy' },
      { kz: 'Таңғы асқа нан, сары май және бал жедім.', en: 'For breakfast I ate bread, butter, and honey.', guide: 'tahng-GHY ahs-QA nahn, sah-RY may jä-NE bahl je-DIM' },
      { kz: 'Бұл сорпа өте ыстық әрі дәмді екен!', en: 'This soup is very hot and delicious!', guide: 'bool sor-PA ö-TE ys-TYQ ä-RI däm-DI' },
      { kz: 'Маған таза қасық пен тәрелке керек.', en: 'I need a clean spoon and plate.', guide: 'mah-GHAHN tah-ZA qah-SYQ pen tä-rel-KE ke-REK' },
      { kz: 'Картамен төлеуге бола ма?', en: 'Can I pay by card?', guide: 'kahr-tah-MEN tö-lew-GE bo-LAH ma' },
    ],
    dialogue: {
      title: 'Ordering Lunch at a Kazakh Cafe',
      setting: 'Sunlit cafe terrace in downtown Almaty.',
      lines: [
        { speaker: 'Waiter', kz: 'Қош келдіңіз! Міне, мәзір. Не тапсырыс бересіз?', translit: 'Qosh keldiñiz! Mine, mäzir. Ne tapsyrys beresiz?', en: 'Welcome! Here is the menu. What would you like to order?', guide: 'mi-NE, mä-ZIR. ne tahp-sy-RYS be-re-SIZ' },
        { speaker: 'Guest', kz: 'Маған бір сорпа, палау және салат әкеліңізші.', translit: 'Mağan bir sorpa, palau jäne salat äkeliñizshi.', en: 'Please bring me a soup, pilaf, and salad.', guide: 'bir sor-PA, pah-LOW jä-NE sah-LAHT ä-ke-li-NGIZ-shi' },
        { speaker: 'Waiter', kz: 'Шай ма, әлде кофе ішесіз бе?', translit: 'Shay ma, älde kofe ishesiz be?', en: 'Will you drink tea or coffee?', guide: 'shy ma, äl-DE ko-FE i-she-SIZ be' },
        { speaker: 'Guest', kz: 'Сүтпен қантсыз ыстық шай беріңізші. Және бауырсақ бар ма?', translit: 'Sütpen qantsyz ystyq shay beriñizshi. Jäne bauyrsaq bar ma?', en: 'Please give hot tea with milk and without sugar. And do you have baursak?', guide: 'süt-PEN qahnt-SYZ ys-TYQ shy' },
        { speaker: 'Waiter', kz: 'Әрине, жаңа піскен бауырсақ бар! Ас болсын!', translit: 'Ärine, jaña pisken bauyrsaq bar! As bolsyn!', en: 'Of course, there is freshly baked baursak! Enjoy your meal!', guide: 'ä-ri-NE! ahs bol-SYN' },
        { speaker: 'Guest', kz: 'Бәрі өте дәмді болды, көп рақмет! Есепті әкеліңізші.', translit: 'Bäri öte dämdi boldy, köp raqmet! Esepti äkeliñizshi.', en: 'Everything was very delicious, thank you! Please bring the check.', guide: 'bä-RI ö-TE däm-DI bol-DY! ye-sep-TI ä-ke-li-NGIZ-shi' },
      ],
    },
    speakingPrompt: 'Маған бір кесе шай мен ыстық бауырсақ беріңізші. Өте дәмді!',
    speakingDrills: [
      { kz: 'Мәзірді беріңізші.', en: 'Please give me the menu.', guide: 'mä-zir-DI be-ri-NGIZ-shi' },
      { kz: 'Шайды сүтпен ішемін.', en: 'I drink tea with milk.', guide: 'shy-DY süt-PEN i-she-MIN' },
      { kz: 'Бұл тағам өте дәмді екен!', en: 'This dish is very delicious!', guide: 'bool tah-GHAHM ö-TE däm-DI ye-KEN' },
      { kz: 'Есепті әкеліңізші, картамен төлеймін.', en: 'Please bring the check, I pay by card.', guide: 'ye-sep-TI ä-ke-li-NGIZ-shi' },
    ],
    listeningTarget: { kz: 'Өте дәмді!', en: 'Very delicious!', guide: 'ö-TE däm-DI' },
    listeningDrills: [
      { prompt: 'Warm meal wish:', kz: 'Ас болсын!', guide: 'ahs bol-SYN', en: 'Enjoy your meal!' },
      { prompt: 'Custom drink preference:', kz: 'Қантсыз кофе', guide: 'qahnt-SYZ ko-FE', en: 'Coffee without sugar' },
      { prompt: 'Classic fried dough:', kz: 'Ыстық бауырсақ', guide: 'ys-TYQ bow-yr-SAHQ', en: 'Hot baursak' },
      { prompt: 'Tableware request:', kz: 'Таза қасық пен кесе', guide: 'tah-ZA qah-SYQ pen ke-SE', en: 'A clean spoon and cup' },
    ],
    quiz: [
      {
        type: 'mcq',
        topic: 'Core Food Words',
        prompt: 'How do you say "Bread" in Kazakh?',
        options: ['Су', 'Нан', 'Ет', 'Шай'],
        correct: 'Нан',
        explanation: 'Нан means bread.',
      },
      {
        type: 'suffix',
        topic: 'Without Suffix',
        stem: 'қант',
        prompt: 'Choose the suffix meaning "without sugar":',
        options: ['-сыз', '-сіз', '-пен', '-лар'],
        correct: '-сыз',
        explanation: 'Back vowel "а" in қант takes -сыз → қантсыз (without sugar).',
      },
      {
        type: 'suffix',
        topic: 'With Suffix',
        stem: 'сүт',
        prompt: 'Choose the suffix meaning "with milk":',
        options: ['-пен', '-мен', '-сыз', '-та'],
        correct: '-пен',
        explanation: 'After voiceless "т" with front vowel ү, use -пен → сүтпен (with milk).',
      },
      {
        type: 'mcq',
        topic: 'Kazakh Cuisine',
        prompt: 'What is "Құрт"?',
        options: [
          'Traditional dried salted milk balls',
          'Green salad with cucumbers',
          'Apple pie',
          'Sparkling mineral water',
        ],
        correct: 'Traditional dried salted milk balls',
        explanation: 'Құрт is a classic protein-rich traditional Kazakh dairy snack.',
      },
      {
        type: 'fill',
        topic: 'Meals of the Day',
        prompt: 'Complete: "Сағат сегізде ___ ішеміз." (At eight o’clock we eat breakfast.)',
        options: ['таңғы ас', 'есеп', 'мәзір', 'тәрелке'],
        correct: 'таңғы ас',
        explanation: 'Таңғы ас means breakfast (morning meal).',
      },
      {
        type: 'arrange',
        topic: 'Cafe Request',
        prompt: 'Arrange into: "Please give me tea."',
        tiles: ['беріңізші.', 'шай', 'Маған'],
        correct: 'Маған шай беріңізші.',
        explanation: 'Маған (to me) + шай (tea) + беріңізші (please give).',
      },
      {
        type: 'mcq',
        topic: 'Table Etiquette',
        prompt: 'What does a host say before you begin eating ("Bon appétit")?',
        options: ['Ас болсын!', 'Сау болыңыз!', 'Шөлдедім!', 'Есепті әкеліңіз!'],
        correct: 'Ас болсын!',
        explanation: 'Ас болсын! means "May it be nourishing / Enjoy your meal!".',
      },
      {
        type: 'type',
        topic: 'Kazakh Cyrillic Typing',
        prompt: 'Type the Kazakh word for "Tea" in Cyrillic:',
        correct: 'Шай',
        explanation: 'Шай means tea.',
      },
      {
        type: 'type',
        topic: 'Kazakh Cyrillic Typing',
        prompt: 'Type the Kazakh word for "Water" in Cyrillic:',
        correct: 'Су',
        explanation: 'Су means water.',
      },
      {
        type: 'listen',
        topic: 'Cafe Audio',
        prompt: 'Listen carefully and choose the matching item:',
        audioText: 'Бауырсақ',
        guideFallback: 'bow-yr-SAHQ',
        options: ['Traditional fried dough', 'Watermelon', 'Spoon', 'Sugar'],
        correct: 'Traditional fried dough',
        explanation: 'Бауырсақ is Kazakh golden fried dough.',
      },
      {
        type: 'mcq',
        topic: 'Produce & Flavor',
        prompt: 'What does "Тәтті қауын" mean?',
        options: ['Sweet melon', 'Hot broth', 'Clean plate', 'Sour cream'],
        correct: 'Sweet melon',
        explanation: 'Тәтті (sweet) + қауын (melon).',
      },
      {
        type: 'fill',
        topic: 'Asking for the Check',
        prompt: 'At the end of a meal, ask the waiter: "___ әкеліңізші!"',
        options: ['Есепті', 'Қасықты', 'Пиязды', 'Балды'],
        correct: 'Есепті',
        explanation: 'Есепті әкеліңізші = Please bring the bill/check.',
      },
      ...buildModuleVocabQuizzes('a1m8', 'Module 8'),
    ],
    summary:
      'You can now order food and drinks politely, customize meals with/without suffixes, recognize classic Kazakh dishes, and use 56 food & dining terms.',
  },

  // =========================================================================
  // MODULE 9: Asking Simple Questions
  // =========================================================================
  {
    id: 'a1-m9',
    number: 9,
    title: 'Asking Simple Questions',
    estimatedHours: 'Full-Day Module · 5–6 hrs · 53 words · 26 questions',
    imageKey: 'bazaar',
    objectives: [
      'Master all 12 essential question words (Кім, Не, Қайда, Қайдан, Қашан, Қалай, Қанша, Неше, Неге, Қандай, Қай, Кімнің)',
      'Choose the exact yes/no question particle (ма/ме, ба/бе, па/пе) automatically',
      'Ask for and follow street directions around city landmarks',
      'Describe exact locations using spatial words (ішінде, жанында, алдында, артында, қарама-қарсы)',
    ],
    explanation:
      'Kazakh has two super-clean ways to ask questions: (1) Information questions put a question word (Кім? Не? Қайда? Қанша?) right where the answer goes or before the verb — NEVER inverting word order like English! (2) Yes/No questions simply attach a separate two-letter particle (ма/ме, ба/бе, па/пе) at the very end.',
    culturalNote:
      'Notice how Kazakh city addresses and directions use major street names (e.g., Абай көшесі = Abai Street) and clear landmarks ("бағдаршам" = traffic light, "көпір" = bridge). Locals appreciate it when you open with "Кешіріңіз, ... қайда?"',
    deepDiveSections: [
      {
        heading: 'The 6-Form Yes/No Particle Law (ма/ме · ба/бе · па/пе)',
        body: 'Always written as a SEPARATE word at the end. Pick the consonant from the last sound of the previous word, and the vowel from front/back harmony:',
        keyTable: [
          { kz: 'Vowel or р/л/й/у → ма / ме', guide: 'bar ma / ke-le-DI me', en: 'Дүкен бар ма? / Келеді ме?' },
          { kz: 'Voiced м/н/ң/з/ж → ба / бе', guide: 'stoo-dent-SIZ be / siz-DING be', en: 'Студентсіз бе? / Ашық емес пе?' },
          { kz: 'Voiceless п/т/қ/к/с/ш → па / пе', guide: 'ki-TAHP pa / ah-SHYQ pa', en: 'Бұл кітап па? / Дүкен ашық па?' },
        ],
      },
      {
        heading: 'Question Words Without Word-Order Inversion',
        body: 'Leave the sentence order normal and drop the question word right into the unknown slot:',
        keyTable: [
          { kz: 'Бұл не? / Ол кім?', guide: 'bool ne / ol kim', en: 'What is this? / Who is that?' },
          { kz: 'Сіз қайда барасыз?', guide: 'siz qay-DA bah-rah-SYZ', en: 'Where are you going?' },
          { kz: 'Пойыз қашан келеді?', guide: 'po-YYZ qah-SHAHN ke-le-DI', en: 'When does the train arrive?' },
          { kz: 'Орталыққа қалай баруға болады?', guide: 'or-tah-lyq-QA qah-LAY', en: 'How can one get to downtown?' },
        ],
      },
      {
        heading: 'City Landmarks & Spatial Prepositions (Postpositions)',
        body: 'In Kazakh, location words go AFTER the noun ("postpositions") with possessive "-і/-ы + -нде":',
        keyTable: [
          { kz: 'дүкеннің жанында', guide: 'dü-ken-NING jah-nyn-DA', en: 'next to the shop' },
          { kz: 'үстелдің үстінде', guide: 'üs-tel-DING üs-tin-DE', en: 'on top of the table' },
          { kz: 'мектептің алдында / артында', guide: 'mek-tep-TING ahl-dyn-DA / ahr-tyn-DA', en: 'in front of / behind the school' },
          { kz: 'оңға / солға / түзу', guide: 'ong-GHA / sol-GHA / tü-ZÜ', en: 'to the right / to the left / straight' },
        ],
      },
    ],
    videoLesson: {
      title: 'Video Lesson 9: Asking Questions & Navigating the City',
      subtitle: 'Master Kazakh question words, the 6 yes/no particles, and city directions',
      durationLabel: '6 scenes · Interactive audio video',
      scenes: [
        {
          title: 'Scene 1 · Core Question Words',
          kz: 'Кім? Не? Қайда? Қашан? Қалай? Қанша? Неге?',
          translit: 'Kim? Ne? Qayda? Qashan? Qalay? Qansha? Nege?',
          en: 'Who? What? Where? When? How? How much? Why?',
          tip: 'Almost every Kazakh WH-question starts with "Қ-" or "К-" or "Н-"!',
        },
        {
          title: 'Scene 2 · Yes/No Particles in Action',
          kz: 'Шай бар ма? Кітап па? Дүкен ашық па? Сіз студентсіз бе?',
          translit: 'Shay bar ma? Kitap pa? Düken ashyq pa? Siz studentsiz be?',
          en: 'Is there tea? Is it a book? Is the shop open? Are you a student?',
          tip: 'Always leave a space before ма/ме/ба/бе/па/пе!',
        },
        {
          title: 'Scene 3 · Asking Where Places Are',
          kz: 'Кешіріңіз, кітапхана мен банк қайда орналасқан?',
          translit: 'Keshiriñiz, kitaphana men bank qayda ornalasqan?',
          en: 'Excuse me, where are the library and bank located?',
          tip: 'Notice "-хана" often marks a building/place: кітапхана (library), дәмхана (cafe), мейрамхана (restaurant).',
        },
        {
          title: 'Scene 4 · Left, Right & Straight Ahead',
          kz: 'Бағдаршамнан кейін оңға бұрылып, түзу жүріңіз.',
          translit: 'Bağdarshamnan keyin oñğa būrylyp, tüzü jüriñiz.',
          en: 'After the traffic light turn right and walk straight ahead.',
          tip: 'Оңға = right, солға = left, түзу = straight ahead.',
        },
        {
          title: 'Scene 5 · Postpositions (Beside, Inside, Opposite)',
          kz: 'Дәмхана саябақтың жанында, мұражайға қарама-қарсы.',
          translit: 'Dämhana sayabaqtyñ janynda, mūrajayğa qarama-qarsy.',
          en: 'The cafe is next to the park, opposite the museum.',
          tip: 'Location words go AFTER the landmark name.',
        },
        {
          title: 'Scene 6 · Getting There on Foot vs Transport',
          kz: 'Бұл жер жақын, бес минут жаяу баруға болады.',
          translit: 'Būl jer jaqyn, bes minut jayau baruğa bolady.',
          en: 'This place is close, you can walk in five minutes.',
          tip: 'Жақын (near) vs алыс (far); жаяу = on foot.',
        },
      ],
    },
    vocabIds: idsFor('a1m9', ['sh-2', 'dir-4', 'ex-2']),
    grammarNote:
      'Yes/No questions place ма/ме (after vowels/р/л/й/у), ба/бе (after м/н/ң/з/ж), or па/пе (after voiceless consonants) as a separate word at the end.',
    examples: [
      { kz: 'Кешіріңіз, жақын жерде дәріхана бар ма?', en: 'Excuse me, is there a pharmacy nearby?', guide: 'ke-shi-ri-NGIZ, jah-QYN jer-DE dä-ri-khah-NA bar ma' },
      { kz: 'Бағдаршамнан солға бұрылыңыз.', en: 'Turn left at the traffic light.', guide: 'bahgh-dahr-shahm-NAHN sol-GHA boo-ry-ly-NGYZ' },
      { kz: 'Вокзалға автобуспен қалай жетуге болады?', en: 'How can I get to the train station by bus?', guide: 'vok-zahl-GHA ahv-to-boos-PEN qah-LAY' },
      { kz: 'Сіздің сөмкеңіз орындықтың жанында.', en: 'Your bag is beside the chair.', guide: 'siz-DING söm-ke-NGIZ o-ryn-dyq-TYNG jah-nyn-DA' },
      { kz: 'Көпірден өткен соң, мұражай көрінеді.', en: 'After crossing the bridge, you will see the museum.', guide: 'kö-pir-DEN öt-KEN song moo-rah-JAY' },
    ],
    dialogue: {
      title: 'Asking Directions to the National Museum',
      setting: 'On a sunny avenue near downtown.',
      lines: [
        { speaker: 'Tourist', kz: 'Кешіріңізші, Ұлттық мұражай қайда орналасқан?', translit: 'Keshiriñizshi, Ūlttyq mūrajay qayda ornalasqan?', en: 'Excuse me, where is the National Museum located?', guide: 'oolt-TYQ moo-rah-JAY qay-DA' },
        { speaker: 'Local', kz: 'Ол орталық алаңның жанында. Алыс емес.', translit: 'Ol ortalyq alañnyñ janynda. Alys emes.', en: 'It is next to the central square. Not far.', guide: 'or-tah-LYQ ah-lahng-NYNG jah-nyn-DA' },
        { speaker: 'Tourist', kz: 'Жаяу баруға болады ма, әлде автобус керек пе?', translit: 'Jayau baruğa bolady ma, älde avtobus kerek pe?', en: 'Can I walk there, or do I need a bus?', guide: 'jah-YOW bah-roo-GHA bo-LAH-dy ma' },
        { speaker: 'Local', kz: 'Жаяу он минут. Түзу жүріп, көпірден кейін оңға бұрылыңыз.', translit: 'Jayau on minut. Tüzü jürip, köpirden keyin oñğa būrylyñyz.', en: 'Ten minutes on foot. Walk straight, and after the bridge turn right.', guide: 'tü-ZÜ jü-RIP, kö-pir-DEN ke-YIN ong-GHA' },
        { speaker: 'Tourist', kz: 'Мұражай саябаққа қарама-қарсы ма?', translit: 'Mūrajay sayabaqqa qarama-qarsy ma?', en: 'Is the museum opposite the park?', guide: 'sah-yah-bahq-QA qah-rah-MA-qahr-SY ma' },
        { speaker: 'Local', kz: 'Дәл солай! Сәттілік, жақсы қыдырыңыз!', translit: 'Däl solay! Sättilik, jaqsy qydyryñyz!', en: 'Exactly! Good luck, have a nice walk!', guide: 'däl so-LAY! sät-ti-LIK' },
      ],
    },
    speakingPrompt: 'Кешіріңіз, бұл не? Саябақ қайда? Оңға ма, әлде солға ма?',
    speakingDrills: [
      { kz: 'Жақын жерде дүкен бар ма?', en: 'Is there a shop nearby?', guide: 'jah-QYN jer-DE dü-KEN bar ma' },
      { kz: 'Түзу жүріп, оңға бұрылыңыз.', en: 'Walk straight and turn right.', guide: 'tü-ZÜ jü-RIP ong-GHA boo-ry-ly-NGYZ' },
      { kz: 'Вокзал қайда орналасқан?', en: 'Where is the train station located?', guide: 'vok-ZAHL qay-DA or-nah-lahs-QAHN' },
      { kz: 'Сіз қайдан келдіңіз?', en: 'Where did you come from?', guide: 'siz qay-DAHN kel-di-NGIZ' },
    ],
    listeningTarget: { kz: 'Қанша тұрады?', en: 'How much does it cost?', guide: 'qahn-SHA too-RAH-dy' },
    listeningDrills: [
      { prompt: 'Yes/no question with front voiceless end:', kz: 'Көмек керек пе?', guide: 'kö-MEK ke-REK pe', en: 'Do you need help?' },
      { prompt: 'Turning instruction:', kz: 'Келесі бұрылыстан солға!', guide: 'ke-le-SI boo-ry-lys-TAHN sol-GHA', en: 'Left at the next turn!' },
      { prompt: 'Spatial relation:', kz: 'Дүкеннің жанында банк бар.', guide: 'dü-ken-NING jah-nyn-DA bahnk bar', en: 'There is a bank beside the shop.' },
      { prompt: 'Asking "from where?":', kz: 'Сіз қайдан келдіңіз?', guide: 'siz qay-DAHN kel-di-NGIZ', en: 'Where did you come from?' },
    ],
    quiz: [
      {
        type: 'mcq',
        topic: 'Question Particles',
        prompt: 'Choose the correct yes/no particle: "Сіз студентсіз ___?"',
        options: ['бе', 'пе', 'ме', 'ма'],
        correct: 'бе',
        explanation: 'Voiced "з" + front vowel "і" takes separate particle "бе".',
      },
      {
        type: 'mcq',
        topic: 'Question Particles',
        prompt: 'Choose the correct yes/no particle: "Мына орындық бос ___?"',
        options: ['па', 'ма', 'бе', 'ме'],
        correct: 'па',
        explanation: 'Voiceless "с" + back vowel "о" takes "па".',
      },
      {
        type: 'en2kz',
        topic: 'Question Words',
        prompt: 'How do you ask "From where?" in Kazakh?',
        options: ['Қайдан?', 'Қайда?', 'Қашан?', 'Қандай?'],
        correct: 'Қайдан?',
        explanation: 'Қайда = Where; Қайдан = From where.',
      },
      {
        type: 'mcq',
        topic: 'Word-Building Suffix -хана',
        prompt: 'In "кітапхана" (library), "дәмхана" (cafe), and "мейрамхана" (restaurant), what does "-хана" indicate?',
        options: ['A place / building / hall', 'A verb in past tense', 'An adjective', 'A person'],
        correct: 'A place / building / hall',
        explanation: '-хана forms place names for buildings and establishments.',
      },
      {
        type: 'fill',
        topic: 'Spatial Relations',
        prompt: 'Complete: "Мысық үстелдің ___ отыр." (The cat is sitting under the table.)',
        options: ['астында', 'арасында', 'қашан', 'жаяу'],
        correct: 'астында',
        explanation: 'астында = under; үстінде = on top of.',
      },
      {
        type: 'arrange',
        topic: 'Asking Directions',
        prompt: 'Arrange into: "Is there a bank nearby?"',
        tiles: ['бар', 'жерде', 'ма?', 'банк', 'Жақын'],
        correct: 'Жақын жерде банк бар ма?',
        explanation: 'Жақын жерде (nearby) + банк (bank) + бар ма? (is there?).',
      },
      {
        type: 'mcq',
        topic: 'Directions',
        prompt: 'What does "Түзу жүріңіз" tell you to do?',
        options: ['Walk straight ahead', 'Turn right', 'Go downstairs', 'Take the bus'],
        correct: 'Walk straight ahead',
        explanation: 'Түзу = straight ahead.',
      },
      {
        type: 'type',
        topic: 'Kazakh Cyrillic Typing',
        prompt: 'Type the Kazakh question word for "Who?" in Cyrillic:',
        correct: 'Кім',
        explanation: 'Кім means Who?.',
      },
      {
        type: 'type',
        topic: 'Kazakh Cyrillic Typing',
        prompt: 'Type the Kazakh question word for "Why?" in Cyrillic:',
        correct: 'Неге',
        explanation: 'Неге means Why?.',
      },
      {
        type: 'listen',
        topic: 'Directions Audio',
        prompt: 'Listen to the city place and choose its English name:',
        audioText: 'Кітапхана',
        guideFallback: 'ki-tahp-khah-NA',
        options: ['Library', 'Airport', 'Hospital', 'Market'],
        correct: 'Library',
        explanation: 'Кітапхана means Library.',
      },
      {
        type: 'mcq',
        topic: 'Transport Mode',
        prompt: 'If a place is close ("жақын"), how can you go ("жаяу")?',
        options: ['On foot / walking', 'By airplane', 'By express train', 'By taxi'],
        correct: 'On foot / walking',
        explanation: 'Жаяу means on foot.',
      },
      {
        type: 'fill',
        topic: 'Question Words',
        prompt: 'Complete: "Бүгін ауа райы ___?" (What is the weather like today?)',
        options: ['қандай', 'кімнің', 'қайдан', 'қашан'],
        correct: 'қандай',
        explanation: 'Қандай? asks "What kind of / What is ... like?".',
      },
      ...buildModuleVocabQuizzes('a1m9', 'Module 9'),
    ],
    summary:
      'You mastered all 12 Kazakh question words, the 6-form yes/no particle system, city landmarks, spatial postpositions, and 53 navigation & question terms.',
  },

  // =========================================================================
  // MODULE 10: Everyday Conversations (Level A1 Capstone)
  // =========================================================================
  {
    id: 'a1-m10',
    number: 10,
    title: 'Everyday Conversations',
    estimatedHours: 'Full-Day Module · 6 hrs · 54 words · 26 questions',
    imageKey: 'city',
    objectives: [
      'Combine greetings, small talk (weather, feelings, colors), requests, and warm farewells',
      'Communicate clearly when lost, hungry, thirsty, busy, or needing digital/travel help',
      'Handle basic urgent & medical emergencies in Kazakhstan (numbers 101, 102, 103, 112)',
      'Complete the Level A1 Capstone and earn your official downloadable Qazaqsha Certificate',
    ],
    explanation:
      'Congratulations on reaching the Level A1 Capstone! In this final A1 module you pull everything together into fluent everyday exchanges: chatting about weather and colors, expressing physical feelings ("Қарным ашты" = I am hungry, "Шөлдедім" = I am thirsty), exchanging phone numbers, asking for Wi-Fi, and knowing critical emergency words if you ever need urgent help in Kazakhstan.',
    culturalNote:
      'In Kazakhstan, emergency service numbers are: 101 (Fire / Өрт), 102 (Police / Полиция), 103 (Ambulance / Жедел жәрдем), and 112 (Universal Emergency). Knowing how to say "Адасып кеттім" (I got lost) or "Дәрігер шақырыңыз!" keeps every traveler safe and confident.',
    deepDiveSections: [
      {
        heading: 'Weather, Colors & Everyday Small Talk',
        body: 'In Kazakhstan’s continental climate, weather is an easy conversation starter! Pair colors and weather words smoothly:',
        keyTable: [
          { kz: 'Бүгін күн шуақты әрі жылы!', guide: 'bü-GIN kün shoo-ahq-TY ä-RI jy-LY', en: 'Today is sunny and warm!' },
          { kz: 'Аспанда ақ бұлттар бар.', guide: 'ahs-pahn-DA ahq boolt-TAHR bar', en: 'There are white clouds in the sky.' },
          { kz: 'Маған көк және жасыл түс ұнайды.', guide: 'mah-GHAHN kök jä-NE jah-SYL tüs oo-NAY-dy', en: 'I like blue and green.' },
        ],
      },
      {
        heading: 'Expressing States & Feelings Naturally',
        body: 'Kazakh often expresses hunger, thirst, and cold as brief 1–2 word phrases:',
        keyTable: [
          { kz: 'Қарным ашты / Шөлдедім.', guide: 'qahr-NYM ahsh-TY / shöl-de-DIM', en: 'I am hungry / I am thirsty.' },
          { kz: 'Шаршадым / Тоңдым.', guide: 'shahr-shah-DYM / tong-DYM', en: 'I am tired / I feel cold.' },
          { kz: 'Маған ұнайды! / Мәселе жоқ.', guide: 'mah-GHAHN oo-NAY-dy / mä-se-LE joq', en: 'I like it! / No problem.' },
        ],
      },
      {
        heading: 'Digital Life, Travel & Urgent Safety Phrases',
        body: 'Practical expressions for cafes, hotels, taxis, and emergencies:',
        keyTable: [
          { kz: 'Wi-Fi құпиясөзін айтыңызшы.', guide: 'qoo-pi-yah-sö-ZIN ay-ty-NGYZ-shy', en: 'Please tell me the Wi-Fi password.' },
          { kz: 'Телефон нөміріңізді бересіз бе?', guide: 'te-le-FON nö-mi-ri-ngiz-DI be-re-SIZ be', en: 'Can you share your phone number?' },
          { kz: 'Кешіріңіз, мен адасып кеттім.', guide: 'ke-shi-ri-NGIZ, men ah-dah-SYP ket-TIM', en: 'Excuse me, I got lost.' },
          { kz: 'Көмектесіңізші! Дәрігер шақырыңыз!', guide: 'kö-mek-te-si-NGIZ-shi! dä-ri-GER shah-qy-ry-NGYZ', en: 'Please help! Call a doctor!' },
        ],
      },
    ],
    videoLesson: {
      title: 'Video Lesson 10: Real-Life Everyday Kazakh Capstone',
      subtitle: 'Weather small talk, feelings, cafe Wi-Fi, celebrations, and travel safety',
      durationLabel: '6 scenes · Interactive audio video',
      scenes: [
        {
          title: 'Scene 1 · Weather & Season Small Talk',
          kz: 'Бүгін ауа райы тамаша! Күн шуақты, жел жоқ.',
          translit: 'Bügin aua rayy tamasha! Kün shuaqty, jel joq.',
          en: 'Today the weather is wonderful! Sunny, no wind.',
          tip: '"Жел жоқ" (there is no wind) is a big compliment in windy Astana!',
        },
        {
          title: 'Scene 2 · Expressing Everyday Needs',
          kz: 'Қарным ашты, түскі ас ішейік! Маған сүтті шай ұнайды.',
          translit: 'Qarnym ashty, tüski as isheyik! Mağan sütti shay ūnaydy.',
          en: 'I am hungry, let us eat lunch! I like tea with milk.',
          tip: 'Use "Маған ... ұнайды" for anything you like!',
        },
        {
          title: 'Scene 3 · Everyday Digital & Travel Details',
          kz: 'Мекенжай, телефон нөмірі, интернет және қуаттағыш.',
          translit: 'Mekenjay, telefon nömiri, internet jäne quattağysh.',
          en: 'Address, phone number, internet, and charger.',
          tip: 'Notice "мекенжай" combines мекен (place) + жай (spot) = address.',
        },
        {
          title: 'Scene 4 · Natural Conversational Glue',
          kz: 'Жарайды! Әлбетте! Мәселе жоқ! Бәрекелді!',
          translit: 'Jaraydy! Älbette! Mäsele joq! Bärekeldi!',
          en: 'Alright! Certainly! No problem! Well done!',
          tip: 'These four positive reactions immediately make your Kazakh sound natural.',
        },
        {
          title: 'Scene 5 · Travel Safety & Urgent Help',
          kz: 'Абай болыңыз! Егер адасып кетсеңіз, көмек сұраңыз.',
          translit: 'Abay bolyñyz! Eger adasyp ketseñiz, kömek sūrañyz.',
          en: 'Be careful! If you get lost, ask for help.',
          tip: 'Remember Kazakhstan’s unified emergency number is 112.',
        },
        {
          title: 'Scene 6 · Level A1 Graduation Toast',
          kz: 'Құттықтаймын! Армандар орындалады — іске сәт!',
          translit: 'Qūttyqtaymyn! Armandar oryndalady — iske sät!',
          en: 'Congratulations! Dreams come true — good luck ahead!',
          tip: 'Finish the Mastery Quiz below to unlock your downloadable A1 Certificate!',
        },
      ],
    },
    vocabIds: idsFor('a1m10', ['ex-1', 'ex-2', 'ex-4', 'ex-5']),
    grammarNote:
      'Combine everything from Level A1: polite greetings + SOV statements + бар/жоқ + questions + polite "-іңізші" requests + natural warm closing.',
    examples: [
      { kz: 'Бүгін күн жылы әрі шуақты екен.', en: 'Today the weather is warm and sunny.', guide: 'bü-GIN kün jy-LY ä-RI shoo-ahq-TY ye-KEN' },
      { kz: 'Қарным ашты, дәмханаға кірейік пе?', en: 'I am hungry, shall we go into the cafe?', guide: 'qahr-NYM ahsh-TY, däm-khah-nah-GHA ki-re-YIK pe' },
      { kz: 'Кешіріңіз, телефон қуаттағышы бар ма?', en: 'Excuse me, is there a phone charger?', guide: 'ke-shi-ri-NGIZ, te-le-FON qoo-waht-tah-ghy-SHY bar ma' },
      { kz: 'Мәселе жоқ, бес минут күте тұрыңыз.', en: 'No problem, please wait five minutes.', guide: 'mä-se-LE joq, bes mi-NOOT kü-TE too-ry-NGYZ' },
      { kz: 'Деңгейді аяқтауыңызбен құттықтаймын!', en: 'Congratulations on completing the level!', guide: 'deng-gey-DI ah-yahq-tow-y-ngyz-BEN qoot-tyq-tay-MYN' },
    ],
    dialogue: {
      title: 'A Full Day Out in Astana — From Morning Coffee to Evening Farewell',
      setting: 'Wrapping up a full conversation with a Kazakh colleague.',
      lines: [
        { speaker: 'Saule', kz: 'Қайырлы күн! Бүгін ауа райы өте жақсы, солай ма?', translit: 'Qayyrly kün! Bügin aua rayy öte jaqsy, solay ma?', en: 'Good afternoon! Today the weather is very nice, isn’t it?', guide: 'bü-GIN ah-WAH rah-YY ö-TE jahq-SY, so-LAY ma' },
        { speaker: 'Sam', kz: 'Иә, күн жылы! Бірақ сәл шөлдедім. Дәмханаға барайық па?', translit: 'Iä, kün jyly! Biraq säl shöldedim. Dämhanağa barayyq pa?', en: 'Yes, warm! Though I got a bit thirsty. Shall we go to a cafe?', guide: 'säl shöl-de-DIM. däm-khah-nah-GHA bah-rah-YYQ pa' },
        { speaker: 'Saule', kz: 'Әлбетте! Маған да көк шай мен бауырсақ ұнайды.', translit: 'Älbette! Mağan da kök shay men bauyrsaq ūnaydy.', en: 'Certainly! I also like green tea and baursak.', guide: 'äl-bet-TE! mah-GHAHN da kök shy men bow-yr-SAHQ' },
        { speaker: 'Sam', kz: 'Кешіріңіз, мұнда интернет бар ма? Құпиясөзі қандай?', translit: 'Keshiriñiz, mūnda internet bar ma? Qūpiyasözi qanday?', en: 'Excuse me, is there internet here? What is the password?', guide: 'moon-DA in-ter-NET bar ma? qoo-pi-yah-sö-ZI qahn-DAY' },
        { speaker: 'Saule', kz: 'Мәселе жоқ, қазір сұраймын! Ертең сапарыңыз сәтті болсын!', translit: 'Mäsele joq, qazir sūraymyn! Erteñ saparyñyz sätti bolsyn!', en: 'No problem, I will ask right now! Have a safe trip tomorrow!', guide: 'mä-se-LE joq! sah-pah-ry-NGYZ sät-TI bol-SYN' },
        { speaker: 'Sam', kz: 'Көп рақмет! Жақын арада хабарласамыз. Сау болыңыз!', translit: 'Köp raqmet! Jaqyn arada habarlasamyz. Sau bolyñyz!', en: 'Thank you very much! We will stay in touch soon. Goodbye!', guide: 'köp rahq-MET! khah-bahr-lah-sah-MYZ! sow bo-ly-NGYZ' },
      ],
    },
    speakingPrompt: 'Бүгін ауа райы тамаша! Маған қазақ тілі ұнайды. Мәселе жоқ — бәрекелді! Сау болыңыз!',
    speakingDrills: [
      { kz: 'Бүгін күн шуақты әрі жылы.', en: 'Today is sunny and warm.', guide: 'bü-GIN kün shoo-ahq-TY ä-RI jy-LY' },
      { kz: 'Қарным ашты, шөлдедім.', en: 'I am hungry, I am thirsty.', guide: 'qahr-NYM ahsh-TY, shöl-de-DIM' },
      { kz: 'Телефон нөміріңізді бересіз бе?', en: 'Can you share your phone number?', guide: 'te-le-FON nö-mi-ri-ngiz-DI be-re-SIZ be' },
      { kz: 'Құттықтаймын! Іске сәт!', en: 'Congratulations! Good luck ahead!', guide: 'qoot-tyq-tay-MYN! is-KE sät' },
    ],
    listeningTarget: { kz: 'Сау болыңыз!', en: 'Goodbye! (formal)', guide: 'sow bo-ly-NGYZ' },
    listeningDrills: [
      { prompt: 'Natural positive response:', kz: 'Әлбетте, мәселе жоқ!', guide: 'äl-bet-TE, mä-se-LE joq', en: 'Certainly, no problem!' },
      { prompt: 'Travel emergency phrase:', kz: 'Кешіріңіз, мен адасып кеттім.', guide: 'ke-shi-ri-NGIZ, men ah-dah-SYP ket-TIM', en: 'Excuse me, I got lost.' },
      { prompt: 'Expressing delight:', kz: 'Бәрекелді! Өте жақсы!', guide: 'bä-re-kel-DI! ö-TE jahq-SY', en: 'Well done! Very good!' },
      { prompt: 'Capstone congratulations:', kz: 'Жетістігіңізбен құттықтаймын!', guide: 'je-tis-ti-gi-ngiz-BEN qoot-tyq-tay-MYN', en: 'Congratulations on your achievement!' },
    ],
    quiz: [
      {
        type: 'mcq',
        topic: 'Communication Recovery',
        prompt: 'How do you politely say "I did not understand"?',
        options: ['Түсінбедім', 'Шаршадым', 'Қуаныштымын', 'Барамын'],
        correct: 'Түсінбедім',
        explanation: 'Түсінбедім means "I did not understand".',
      },
      {
        type: 'en2kz',
        topic: 'Daily States',
        prompt: 'How do you say "I am hungry" in Kazakh?',
        options: ['Қарным ашты', 'Шөлдедім', 'Тоңдым', 'Адасып кеттім'],
        correct: 'Қарным ашты',
        explanation: 'Қарным ашты = I am hungry; Шөлдедім = I am thirsty.',
      },
      {
        type: 'mcq',
        topic: 'Emergency Safety',
        prompt: 'What should you say immediately if you are lost in the city?',
        options: ['Мен адасып кеттім', 'Мен таңғалдым', 'Мәселе жоқ', 'Ас болсын'],
        correct: 'Мен адасып кеттім',
        explanation: 'Адасып кеттім means "I got lost".',
      },
      {
        type: 'mcq',
        topic: 'Colors',
        prompt: 'Which two colors appear on Kazakhstan’s flag (sky-blue and golden yellow)?',
        options: ['Көк және сары', 'Қызыл және қара', 'Сұр және қоңыр', 'Ақ және күлгін'],
        correct: 'Көк және сары',
        explanation: 'Көк = sky-blue; сары = yellow/gold.',
      },
      {
        type: 'fill',
        topic: 'Expressing Likes',
        prompt: 'Complete: "Маған қазақ музыкасы ___." (I like Kazakh music.)',
        options: ['ұнайды', 'боран', 'жоғалттым', 'төлқұжат'],
        correct: 'ұнайды',
        explanation: 'Маған [noun] ұнайды = I like [noun].',
      },
      {
        type: 'arrange',
        topic: 'Everyday Polite Exchange',
        prompt: 'Arrange into: "No problem, wait a moment."',
        tiles: ['күте', 'Мәселе', 'тұрыңыз.', 'жоқ,'],
        correct: 'Мәселе жоқ, күте тұрыңыз.',
        explanation: 'Мәселе жоқ (no problem) + күте тұрыңыз (please wait a moment).',
      },
      {
        type: 'mcq',
        topic: 'Digital Vocabulary',
        prompt: 'What does "Құпиясөз" mean when connecting to cafe Wi-Fi?',
        options: ['Password', 'Phone charger', 'Address', 'Ticket'],
        correct: 'Password',
        explanation: 'Құпия (secret) + сөз (word) = password.',
      },
      {
        type: 'type',
        topic: 'Kazakh Cyrillic Typing',
        prompt: 'Type the Kazakh expression for "Well done! / Bravo!" in Cyrillic:',
        correct: 'Бәрекелді',
        explanation: 'Бәрекелді celebrates a great job or achievement.',
      },
      {
        type: 'type',
        topic: 'Kazakh Cyrillic Typing',
        prompt: 'Type the Kazakh word for "Health" (as in wishes) in Cyrillic:',
        correct: 'Денсаулық',
        explanation: 'Денсаулық means health.',
      },
      {
        type: 'listen',
        topic: 'Everyday Audio',
        prompt: 'Listen to the expression and select its English meaning:',
        audioText: 'Жарайды',
        guideFallback: 'jah-RAY-dy',
        options: ['Alright / Okay', 'Too expensive', 'It is snowing', 'I lost my key'],
        correct: 'Alright / Okay',
        explanation: 'Жарайды means Alright / Okay.',
      },
      {
        type: 'mcq',
        topic: 'Weather',
        prompt: 'Which word describes a winter snowstorm in Kazakhstan?',
        options: ['Боран', 'Шуақты', 'Жылы', 'Қызғылт'],
        correct: 'Боран',
        explanation: 'Боран means snowstorm / blizzard.',
      },
      {
        type: 'fill',
        topic: 'Travel Document',
        prompt: 'Complete: "Әуежайда ___ көрсетіңіз." (Show your passport at the airport.)',
        options: ['төлқұжатты', 'қолшатырды', 'көрпешені', 'құртты'],
        correct: 'төлқұжатты',
        explanation: 'Төлқұжат means passport.',
      },
      ...buildModuleVocabQuizzes('a1m10', 'Module 10'),
    ],
    summary:
      'Level A1 Complete! You now command over 530 Kazakh words, core grammar structures, listening, speaking, and everyday conversations — ready to claim your Qazaqsha Level A1 Certificate!',
  },
];
