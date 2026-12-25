import type { StudioQuizSpec } from '../types';

export type IgPostFormat = 'Carousel' | 'Reel' | 'Single Post';

export interface IgSlide {
  headline: string;
  kazakh: string;
  translit: string;
  english: string;
  body: string;
}

export interface DailyInstagramPost {
  id: string;
  day: number;
  title: string;
  format: IgPostFormat;
  pillar: string;
  bestTime: string;
  hook: string;
  slides: IgSlide[];
  caption: string;
  hashtags: string;
  cta: string;
  quizOverride?: StudioQuizSpec;
  storyPollPrompt?: string;
  storyPollOptions?: [string, string];
}

export const UPGRADED_DAYS_04_TO_14: DailyInstagramPost[] = [
  {
    id: 'day-04',
    day: 4,
    title: 'Polite vs. Casual Kazakh — Mastering "Сіз" and "Сен"',
    format: 'Carousel',
    pillar: 'Grammar Essentials',
    bestTime: '18:30 Almaty Time',
    hook: 'One small word shows big respect — and unlocks natural Kazakh.',
    cta: 'Master formal & informal dialogues inside A1 Module 1 at qazaqsha.ai.studio.',
    storyPollPrompt: 'When meeting someone new in Kazakhstan, which "you" do you use?',
    storyPollOptions: ['Сіз (Polite)', 'Сен (Casual)'],
    quizOverride: {
      quizType: 'mcq',
      weeklyDayTag: 'Day 04',
      question: 'How do you respectfully ask an elder or host "What is your name?" in Kazakh?',
      kazakhFocus: 'Сіздің атыңыз кім?',
      options: ['Сіздің атыңыз кім?', 'Сенің атың кім?', 'Оның аты кім?'],
      correctIndex: 0,
      explanation: 'Сіздің ...-ыңыз shows respect for elders, hosts, teachers, and people you have just met.',
      difficulty: 'A1',
      category: 'Politeness & Grammar',
    },
    slides: [
      {
        headline: 'Polite vs. Casual "You"',
        kazakh: 'Сіз · Сен',
        translit: 'seez · sen',
        english: 'Respectful "You" · Friendly "You"',
        body: 'In Kazakh culture, choosing Сіз or Сен sets the warmth and respect of the whole conversation.',
      },
      {
        headline: 'Asking "How Are You?"',
        kazakh: 'Қалыңыз қалай? · Қалың қалай?',
        translit: 'kah-ly-NGYZ kah-LY · kah-LYNG kah-LY',
        english: 'How are you? (Polite vs. Casual)',
        body: 'Use -ыңыз/-іңіз with elders, teachers, and hosts. Use -ың/-ің with close friends and younger peers.',
      },
      {
        headline: 'Asking Someone’s Name',
        kazakh: 'Сіздің атыңыз кім?',
        translit: 'seez-DEENG ah-ty-NGYZ keem',
        english: 'What is your name? (Polite)',
        body: 'Casual version for kids or close peers: "Сенің атың кім?" Reply warmly: "Менің атым — [Name]."',
      },
      {
        headline: 'Making Polite Requests',
        kazakh: 'Айтыңызшы · Көмектесіңізші',
        translit: 'y-ty-NGYZ-shy · kø-mek-teh-see-NGEEZ-shee',
        english: 'Could you please tell me? · Please help me',
        body: 'Adding -шы / -ші after the polite -ыңыз/-іңіз ending softens any request into courteous Kazakh.',
      },
      {
        headline: 'Rule of Thumb in Kazakhstan',
        kazakh: 'Үлкенге құрмет',
        translit: 'uel-ken-GEH koor-MET',
        english: 'Respect for elders — start with Сіз.',
        body: 'When unsure, start with Сіз. People feel respected immediately and will tell you if you can switch to Сен.',
      },
    ],
    caption: `One of the fastest ways to earn warm smiles across Kazakhstan is choosing the right word for "you":

1. Сіз (seez) — Polite "you"
Used for elders, hosts, teachers, taxi drivers, café staff, and new acquaintances.
• Қалыңыз қалай? — How are you? (polite)
• Сіздің атыңыз кім? — What is your name? (polite)
• Көмектесіңізші! — Could you help me, please?

2. Сен (sen) — Casual "you"
Used for close friends, siblings, classmates, and children.
• Қалың қалай? — How are you? (casual)
• Сенің атың кім? — What is your name? (casual)

Notice the clear pattern:
Polite verbs and possessives carry -ыңыз / -іңіз (and soft -шы / -ші for requests).

Quick rule: When in doubt, start with Сіз — it signals genuine respect (құрмет).

Every dialogue inside Qazaqsha clearly tags Polite (Сіз) vs. Casual (Сен) usage with slow audio: qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #KazakhGrammar #LearnKazakh #ҚазақТілі #PoliteKazakh #KazakhCulture #Kazakhstan',
  },
  {
    id: 'day-05',
    day: 5,
    title: 'Numbers 1 to 10 in Kazakh — Pronunciation, Culture & Ordering',
    format: 'Carousel',
    pillar: 'Vocabulary Sprint',
    bestTime: '12:30 Almaty Time',
    hook: 'Master Kazakh numbers 1–10 and use them at cafes today.',
    cta: 'Practice numbers, prices & time with flashcards on qazaqsha.ai.studio.',
    storyPollPrompt: 'Which Kazakh number has the rounded vowel Ө (/ø/)?',
    storyPollOptions: ['Төрт (4)', 'Алты (6)'],
    quizOverride: {
      quizType: 'mcq',
      weeklyDayTag: 'Day 05',
      question: 'How do you say "Seven" (7) in Kazakh?',
      kazakhFocus: '1–10 Сандар',
      options: ['Жеті', 'Алты', 'Сегіз'],
      correctIndex: 0,
      explanation: 'Жеті (zheh-TEE) means 7 — one of the most cherished cultural numbers in Kazakh tradition.',
      difficulty: 'A1',
      category: 'Numbers',
    },
    slides: [
      {
        headline: 'Kazakh Numbers 1 to 10',
        kazakh: 'Бірден онға дейін',
        translit: 'beer-DEN ohn-GAH deh-YEEN',
        english: 'From one to ten in Kazakh.',
        body: 'Learn numbers 1–10 cleanly with real mouth-position tips so you can order food, share phone digits, and shop.',
      },
      {
        headline: 'Numbers 1 to 5',
        kazakh: 'Бір · Екі · Үш · Төрт · Бес',
        translit: 'beer · yeh-KEE · uesh · tørt · bes',
        english: '1 · 2 · 3 · 4 · 5',
        body: 'Watch the crisp Kazakh vowels: Ү (/y/ rounded "u") in Үш, and Ө (/ø/ rounded "o") in Төрт.',
      },
      {
        headline: 'Numbers 6 to 10',
        kazakh: 'Алты · Жеті · Сегіз · Тоғыз · Он',
        translit: 'ahl-TY · zheh-TEE · seh-GEEZ · toh-GYZ · ohn',
        english: '6 · 7 · 8 · 9 · 10',
        body: 'Notice "ғ" in Тоғыз (deep soft throat sound, not hard "g"). Say each number out loud twice.',
      },
      {
        headline: 'Using Numbers in Real Life',
        kazakh: 'Екі шай, үш бауырсақ',
        translit: 'yeh-KEE shy, uesh bah-wyr-SAHK',
        english: 'Two teas, three baursaks.',
        body: 'Great news for beginners: nouns after numbers stay singular in Kazakh! Never say "екі шайлар" — just "екі шай".',
      },
      {
        headline: 'Cultural Note: Sacred Number 7',
        kazakh: 'Жеті ата · Жеті қазына',
        translit: 'zheh-TEE ah-TAH · zheh-TEE kah-zy-NAH',
        english: 'Seven ancestors · Seven treasures.',
        body: 'In Kazakh heritage, Жеті (7) represents wholeness, family memory across seven generations, and generosity.',
      },
    ],
    caption: `Count 1 to 10 in authentic Kazakh — plus one grammar shortcut that surprises every beginner:

1 — Бір (beer)
2 — Екі (yeh-KEE)
3 — Үш (uesh)
4 — Төрт (tørt)
5 — Бес (bes)
6 — Алты (ahl-TY)
7 — Жеті (zheh-TEE)
8 — Сегіз (seh-GEEZ)
9 — Тоғыз (toh-GYZ)
10 — Он (ohn)

Golden Kazakh grammar shortcut:
After any number, the noun ALWAYS stays singular!
• Екі шай (Two teas) — never "шайлар"
• Бес минут (Five minutes)
• Жеті күн (Seven days)

Cultural spotlight:
Жеті (7) holds deep meaning across Kazakhstan — from Жеті ата (knowing seven generations of ancestors) to Жеті шелпек (seven traditional flatbreads shared with neighbors on Fridays).

Drill numbers 1–10 with Slow & Normal audio inside Qazaqsha: qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #KazakhNumbers #LearnKazakh #KazakhVocabulary #ҚазақТілі #KazakhCulture #Almaty',
  },
  {
    id: 'day-06',
    day: 6,
    title: 'Blessings for Travelers & New Beginnings — "Ақ жол!"',
    format: 'Carousel',
    pillar: 'Culture & Heritage',
    bestTime: '20:00 Almaty Time',
    hook: 'Literally "White road" — the heartfelt blessing Kazakhs share before any journey.',
    cta: 'Explore cultural blessings and real idioms in Qazaqsha.',
    storyPollPrompt: 'What does "Ақ" symbolize in the travel blessing "Ақ жол!"?',
    storyPollOptions: ['Purity & Bright Fortune', 'Winter Snow'],
    quizOverride: {
      quizType: 'culture',
      weeklyDayTag: 'Day 06',
      question: 'When do Kazakh speakers say "Ақ жол!"?',
      kazakhFocus: 'Ақ жол!',
      options: [
        'Before a trip or new life chapter (Safe journey!)',
        'When asking for the restaurant bill',
        'When saying good morning to coworkers',
      ],
      correctIndex: 0,
      explanation: 'Ақ жол! wishes someone a smooth, safe, blessed journey — both on the road and in life.',
      difficulty: 'A1',
      category: 'Culture & Heritage',
    },
    slides: [
      {
        headline: 'The Famous Traveler Blessing',
        kazakh: 'Ақ жол!',
        translit: 'ahk ZHOL',
        english: 'Have a bright, safe journey!',
        body: 'Literally "White road." Spoken before flights, steppe road trips, graduations, or new business ventures.',
      },
      {
        headline: 'Why "White" Means Good Fortune',
        kazakh: 'Ақ ниет · Ақ тілек',
        translit: 'ahk nee-YET · ahk tee-LEK',
        english: 'Pure intention · Sincere wish.',
        body: 'In Kazakh symbolism, "ақ" (white) represents clarity, honesty, milk hospitality, and an open road ahead.',
      },
      {
        headline: 'Two More Warm Farewell Wishes',
        kazakh: 'Жолыңыз болсын!',
        translit: 'zhoh-ly-NGYZ bohl-SYN',
        english: 'May your journey go smoothly!',
        body: 'You can also say "Аман-есен барыңыз!" (Arrive safe and well!) when seeing off family or friends.',
      },
      {
        headline: 'Wishing Success Before Exams or Work',
        kazakh: 'Сәттілік тілеймін!',
        translit: 'set-tee-LEEK tee-ley-MEEN',
        english: 'I wish you success!',
        body: 'Reply gratefully with "Рақмет! Көріскенше!" (Thank you! See you soon!) whenever someone blesses your path.',
      },
    ],
    caption: `In Kazakh culture, farewells are never cold or rushed — they carry warmth and blessing (бата / тілек).

When someone boards a train from Almaty, flies abroad, or begins a new chapter in life, Kazakh speakers say:

1. Ақ жол! (ahk ZHOL)
Meaning: "White road" -> Have a bright, safe, fortunate journey!
In steppe tradition, white (ақ) stands for purity, sincerity (ақ ниет), and peace.

2. Жолыңыз болсын! (zhoh-ly-NGYZ bohl-SYN)
Meaning: May your path succeed! (Polite version with -ыңыз)

3. Аман-есен барыңыз! (ah-MAHN yeh-SEN bah-ry-NGYZ)
Meaning: Arrive safe and healthy!

4. Сәттілік тілеймін! (set-tee-LEEK tee-ley-MEEN)
Meaning: I wish you good luck and success!

How to reply:
• Рақмет! Аман болыңыз! — Thank you! Stay well!

Tag someone embarking on a trip or big milestone and wish them Ақ жол!`,
    hashtags:
      '#Qazaqsha #AqZhol #АқЖол #KazakhCulture #SteppeHeritage #LearnKazakh #TravelKazakhstan',
  },
  {
    id: 'day-07',
    day: 7,
    title: 'Ordering Like a Local in Kazakhstan Cafés — Full 5-Step Flow',
    format: 'Carousel',
    pillar: 'Real-Life Dialogues',
    bestTime: '18:00 Almaty Time',
    hook: 'Walk into any café in Almaty or Astana and order seamlessly in Kazakh.',
    cta: 'Role-play full café & restaurant dialogues in Qazaqsha’s Conversation Lab.',
    storyPollPrompt: 'Which polite phrase asks for the menu in Kazakh?',
    storyPollOptions: ['Мәзірді бересіз бе?', 'Есепті әкеліңізші'],
    quizOverride: {
      quizType: 'mcq',
      weeklyDayTag: 'Day 07',
      question: 'How do you politely tell the server "Everything was delicious!"?',
      kazakhFocus: 'Дәмханада',
      options: ['Бәрі өте дәмді болды!', 'Мәзірді бересіз бе?', 'Есеп қанша?'],
      correctIndex: 0,
      explanation: 'Дәмді means delicious, өте means very, and болды means was: "Everything was very delicious!"',
      difficulty: 'A1',
      category: 'Real-Life Dialogues',
    },
    slides: [
      {
        headline: 'Step 1 · Walking In',
        kazakh: 'Екі кісілік үстел бар ма?',
        translit: 'yeh-KEE kee-see-LEEK ues-TEL bahr mah',
        english: 'Do you have a table for two?',
        body: 'Swap "Екі" (two) with "Бір" (one) or "Төрт" (four). Short, clear, and polite everywhere.',
      },
      {
        headline: 'Step 2 · Menu & Recommendations',
        kazakh: 'Мәзірді бересіз бе?',
        translit: 'meh-zeer-DEE beh-reh-SEEZ beh',
        english: 'Could you pass the menu, please?',
        body: 'Want a local favorite? Ask: "Не ұсынасыз?" (neh oo-sy-NAH-syz — What do you recommend?).',
      },
      {
        headline: 'Step 3 · Placing Your Order',
        kazakh: 'Маған бір сүтті шай, өтінемін',
        translit: 'mah-GAHN beer suet-TEE shy, ø-tee-neh-MEEN',
        english: 'One tea with milk for me, please.',
        body: 'Add "Тағы бір бауырсақ" (One portion of baursak as well) or "бір стақан су" (a glass of water).',
      },
      {
        headline: 'Step 4 · Asking for the Bill',
        kazakh: 'Есепті әкеліңізші',
        translit: 'yeh-sep-TEE eh-keh-lee-NGEEZ-shee',
        english: 'Could you bring the bill, please?',
        body: 'Paying by card? Ask: "Картамен төлеуге бола ма?" (Can I pay by card?).',
      },
      {
        headline: 'Step 5 · Compliment & Goodbye',
        kazakh: 'Бәрі өте дәмді болды!',
        translit: 'beh-REE ø-TEH dem-DEE bohl-DY',
        english: 'Everything was delicious!',
        body: 'Finish with a warm smile and "Көп рақмет, сау болыңыз!" — hospitality shines brightest when reciprocated.',
      },
    ],
    caption: `Save this 5-step café script for your next visit to Almaty, Astana, Shymkent, or Turkistan:

Step 1 — Getting a table:
• Сәлеметсіз бе! Екі кісілік үстел бар ма?
(Hello! Do you have a table for two?)

Step 2 — Asking for the menu:
• Мәзірді бересіз бе? — Could you please give the menu?
• Не ұсынасыз? — What do you recommend?

Step 3 — Ordering warmly:
• Маған бір сүтті шай, өтінемін. — One tea with milk for me, please.
• Тағы бір самса бересіз бе? — Could you also add one samsa?

Step 4 — Asking for the bill:
• Есепті әкеліңізші. — Could you please bring the bill?
• Картамен төлеуге бола ма? — May I pay by card?

Step 5 — Thanking the team:
• Бәрі өте дәмді болды! Рақмет! — Everything was delicious! Thank you!

Role-play full café, taxi, and hotel conversations with instant feedback inside Qazaqsha: qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #AlmatyLife #Astana #VisitKazakhstan #LearnKazakh #TravelPhrases #ҚазақТілі',
  },
  {
    id: 'day-08',
    day: 8,
    title: 'Family & Heartfelt Kazakh Words + How to Say "My / Your"',
    format: 'Carousel',
    pillar: 'Vocabulary & Family',
    bestTime: '19:00 Almaty Time',
    hook: '4 heartfelt words — plus the uniquely rich Kazakh family system.',
    cta: 'Practice 500+ words with audio and flashcards at qazaqsha.ai.studio.',
    storyPollPrompt: 'How do you say "My friend" in Kazakh?',
    storyPollOptions: ['Менің досым', 'Менің дос'],
    quizOverride: {
      quizType: 'mcq',
      weeklyDayTag: 'Day 08',
      question: 'In Kazakh, which word politely addresses an older sister (or female elder close in age)?',
      kazakhFocus: 'Отбасы сөздері',
      options: ['Әпке', 'Қарындас', 'Іні'],
      correctIndex: 0,
      explanation: 'Әпке (ehp-KEH) means older sister — and is also used respectfully for women slightly older than you.',
      difficulty: 'A1',
      category: 'Family Vocabulary',
    },
    slides: [
      {
        headline: 'Core Words Full of Warmth',
        kazakh: 'Ана · Әке · Дос · Отан',
        translit: 'ah-NAH · eh-KEH · dos · oh-TAHN',
        english: 'Mother · Father · Friend · Homeland',
        body: 'Four foundational words you hear in Kazakh songs, proverbs, toasts, and daily family chats.',
      },
      {
        headline: 'Older Siblings Show Respect',
        kazakh: 'Аға · Әпке',
        translit: 'ah-GAH · ehp-KEH',
        english: 'Older brother · Older sister.',
        body: 'In Kazakhstan, Аға and Әпке are also warm respectful titles for slightly older acquaintances and strangers.',
      },
      {
        headline: 'Younger Siblings (By Speaker!)',
        kazakh: 'Іні · Қарындас · Сіңлі',
        translit: 'ee-NEE · kah-ryn-DAHS · seeng-LEE',
        english: 'Younger brother · Younger sister.',
        body: 'Fun cultural detail: men say "қарындас" for a younger sister, while women say "сіңлі"!',
      },
      {
        headline: 'Saying "My" in Kazakh',
        kazakh: 'Менің анам · Менің досым',
        translit: 'meh-NEENG ah-NAHM · meh-NEENG doh-SYM',
        english: 'My mother · My friend.',
        body: 'Simply add -м after vowels (ана → анам) or -ым/-ім after consonants (дос → досым).',
      },
      {
        headline: 'A Heartfelt Blessing for Home',
        kazakh: 'Отбасыңыз аман болсын!',
        translit: 'oht-bah-sy-NGYZ ah-MAHN bohl-SYN',
        english: 'May your family always be safe and well!',
        body: 'One of the warmest wishes you can share with friends or hosts anywhere in Kazakhstan.',
      },
    ],
    caption: `Kazakh has one of the richest family vocabularies in the world — because age respect and kinship sit at the heart of Kazakh society.

Core words to learn today:
• Ана (ah-NAH) — Mother
• Әке (eh-KEH) — Father
• Ата (ah-TAH) — Grandfather
• Әже (eh-ZHEH) — Grandmother
• Дос (dos) — Friend
• Отан (oh-TAHN) — Homeland

Sibling words that double as social etiquette:
• Аға — Older brother (also used respectfully for older men)
• Әпке — Older sister (also used respectfully for older women)
• Іні — Younger brother
• Қарындас — Younger sister (when the speaker is male)
• Сіңлі — Younger sister (when the speaker is female)

How to say "My...":
• Менің анам — My mother
• Менің досым — My friend
• Менің отбасым — My family

Explore the full Family & Kinship flashcards with Slow audio at qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #KazakhWords #KazakhFamily #LearnKazakh #ҚазақшаҮйренейік #KazakhCulture',
  },
  {
    id: 'day-09',
    day: 9,
    title: 'Everyday Politeness Toolkit — Thank You, Sorry, Please & "Оқасы жоқ"',
    format: 'Carousel',
    pillar: 'Daily Survival Kazakh',
    bestTime: '17:00 Almaty Time',
    hook: '4 polite expressions you will use 20 times a day in Kazakhstan.',
    cta: 'Hear slow & normal pronunciation for every phrase on qazaqsha.ai.studio.',
    storyPollPrompt: 'How do you reply "You’re welcome / No problem" in Kazakh?',
    storyPollOptions: ['Оқасы жоқ!', 'Кешіріңіз!'],
    quizOverride: {
      quizType: 'mcq',
      weeklyDayTag: 'Day 09',
      question: 'Someone says "Рақмет!" to you. What is the most natural Kazakh reply?',
      kazakhFocus: 'Оқасы жоқ',
      options: ['Оқасы жоқ!', 'Кешіріңіз!', 'Өтінемін!'],
      correctIndex: 0,
      explanation: 'Оқасы жоқ! (oh-kah-SY zhohk) means "You’re welcome / No trouble at all" — never reply with "Өтінемін".',
      difficulty: 'A1',
      category: 'Politeness',
    },
    slides: [
      {
        headline: 'Your Polite Kazakh Foundation',
        kazakh: 'Рақмет · Кешіріңіз · Өтінемін',
        translit: 'rahk-MET · keh-shee-ree-NGEEZ · ø-tee-neh-MEEN',
        english: 'Thank you · Excuse me / Sorry · Please',
        body: 'Three high-frequency words that carry you respectfully through shops, buses, offices, and cafés.',
      },
      {
        headline: 'Saying Thank You With Warmth',
        kazakh: 'Сізге көп рақмет!',
        translit: 'seez-GEH køp rahk-MET',
        english: 'Thank you very much! (To you, politely)',
        body: 'For extra warmth among elders or hosts, you will also hear "Мың алғыс!" (A thousand thanks!).',
      },
      {
        headline: 'How to Say "You’re Welcome"',
        kazakh: 'Оқасы жоқ!',
        translit: 'oh-kah-SY zhohk',
        english: 'You’re welcome / It’s nothing at all.',
        body: 'Important tip: use "Оқасы жоқ" when replying to Рақмет — save "Өтінемін" for "Please (do this)".',
      },
      {
        headline: 'Excuse Me vs. May I Ask?',
        kazakh: 'Кешіріңіз · Рұқсат па?',
        translit: 'keh-shee-ree-NGEEZ · rook-SAHT pah',
        english: 'Excuse me / I’m sorry · May I? / Is it allowed?',
        body: 'Say "Кешіріңіз" to pass through a crowd or apologize; add "Рұқсат па?" when entering a room or office.',
      },
      {
        headline: 'The Soft Politeness Ending: -шы/-ші',
        kazakh: 'Айтып жіберіңізші',
        translit: 'y-typ zhee-beh-ree-NGEEZ-shee',
        english: 'Could you please tell me?',
        body: 'Adding -шы / -ші at the end of a polite verb makes requests sound effortlessly natural and gentle.',
      },
    ],
    caption: `Memorize these polite Kazakh essentials — and watch out for the classic beginner mix-up on "You’re welcome"!

1. Рақмет (rahk-MET) — Thank you
• Extra warm: Сізге көп рақмет! (Thank you very much!)

2. Оқасы жоқ (oh-kah-SY zhohk) — You’re welcome / No problem
• Beginners often mistakenly say "Өтінемін" here! In natural Kazakh, Оқасы жоқ is the true reply to Рақмет.

3. Өтінемін (ø-tee-neh-MEEN) — Please (when requesting)
• Бір шай, өтінемін — One tea, please.

4. Кешіріңіз (keh-shee-ree-NGEEZ) — Excuse me / Sorry (polite)
• Casual with close friends: Кешір (keh-SHEER).

5. Рұқсат па? (rook-SAHT pah) — May I? (entering a room or joining a table)

Practice saying each phrase aloud inside Qazaqsha’s Speaking Lab: qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #KazakhPhrases #LearnKazakh #PoliteKazakh #Kazakhstan #SpeakKazakh #ҚазақТілі',
  },
  {
    id: 'day-10',
    day: 10,
    title: 'Vowel Harmony (Үндестік заңы) — Why Kazakh Endings Are Clean & Musical',
    format: 'Carousel',
    pillar: 'Grammar Made Simple',
    bestTime: '18:30 Almaty Time',
    hook: 'One simple rule replaces hundreds of irregular endings.',
    cta: 'Study interactive grammar harmony tables inside Qazaqsha.',
    storyPollPrompt: 'Which plural ending fits the back-vowel word "Қала" (city)?',
    storyPollOptions: ['Қалалар', 'Қалалер'],
    quizOverride: {
      quizType: 'mcq',
      weeklyDayTag: 'Day 10',
      question: 'According to Vowel Harmony, what is the plural of "Мектеп" (school — front vowels)?',
      kazakhFocus: 'Үндестік заңы',
      options: ['Мектептер', 'Мектептар', 'Мектеплер'],
      correctIndex: 0,
      explanation: 'Мектеп has front vowel е and ends in voiceless п, so it smoothly takes the front voiceless plural -тер.',
      difficulty: 'A2',
      category: 'Grammar Harmony',
    },
    slides: [
      {
        headline: 'The Secret of Kazakh Rhythm',
        kazakh: 'Үндестік заңы',
        translit: 'uen-des-TEEK zah-NGY',
        english: 'The Law of Vowel Harmony.',
        body: 'In Kazakh, words act like magnets: the vowel family of the stem automatically chooses the ending family.',
      },
      {
        headline: 'Family 1 · Back (Hard) Vowels',
        kazakh: 'А · О · Ұ · Ы (Жуан)',
        translit: 'zhoo-AHN dah-wys-ty-LAHR',
        english: 'Deep throat resonance -> Back endings.',
        body: 'Examples: Қала → Қалалар (cities), Дос → Достар (friends), Тау → Таулар (mountains).',
      },
      {
        headline: 'Family 2 · Front (Soft) Vowels',
        kazakh: 'Ә · Ө · Ү · І · Е (Жіңішке)',
        translit: 'zhee-ngeesh-KEH dah-wys-ty-LAHR',
        english: 'Forward palate resonance -> Front endings.',
        body: 'Examples: Күн → Күндер (days), Үй → Үйлер (houses), Мектеп → Мектептер (schools).',
      },
      {
        headline: 'It Works Across Every Ending!',
        kazakh: 'Қалада · Көшеде',
        translit: 'kah-lah-DAH · kø-sheh-DEH',
        english: 'In the city · On the street.',
        body: 'Once you spot hard vs. soft vowels, plurals (-лар/-лер), cases (-да/-де), and verbs all align predictably.',
      },
      {
        headline: 'Quick Learner Check',
        kazakh: 'Кітап → Кітаптар · Ән → Әндер',
        translit: 'kee-tahp-TAHR · ehn-DER',
        english: 'Books · Songs.',
        body: 'Always look at the LAST vowel of the word — even in longer compound or borrowed words, it leads the suffix!',
      },
    ],
    caption: `Ever wondered why Kazakh sounds so fluid and rhythmic? Meet Vowel Harmony (Үндестік заңы) — the single most empowering rule in Kazakh grammar.

Instead of random irregular tables, Kazakh vowels split cleanly into two families:

1. Back (Hard) Vowels — Жуан дауыстылар:
А, О, Ұ, Ы -> choose back suffixes (-лар / -дар / -тар / -да / -ға)
• Қала (city) -> Қалалар (cities) · Қалада (in the city)
• Дос (friend) -> Достар (friends)

2. Front (Soft) Vowels — Жіңішке дауыстылар:
Ә, Ө, Ү, І, Е -> choose front suffixes (-лер / -дер / -тер / -де / -ге)
• Күн (day) -> Күндер (days)
• Мектеп (school) -> Мектептер (schools) · Мектепте (at school)

Pro Tip: If a word mixes vowels, always look at the LAST syllable’s vowel (for example, кі-тап ends in "а" -> кітаптар!).

Practice interactive suffix drills inside Qazaqsha’s Grammar Classroom: qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #KazakhGrammar #VowelHarmony #ҮндестікЗаңы #Linguistics #LearnKazakh #ҚазақТілі',
  },
  {
    id: 'day-11',
    day: 11,
    title: 'At the Green Bazaar — Asking Prices, Tasting & Buying Fresh Food',
    format: 'Carousel',
    pillar: 'Practical Kazakh',
    bestTime: '13:00 Almaty Time',
    hook: 'Shop confidently at Almaty’s Green Bazaar or any neighborhood market.',
    cta: 'Unlock full A1–A2 market dialogues on qazaqsha.ai.studio.',
    storyPollPrompt: 'What do you ask when you want to taste dried fruit at the bazaar?',
    storyPollOptions: ['Дәмін көруге бола ма?', 'Есепті әкеліңізші'],
    quizOverride: {
      quizType: 'mcq',
      weeklyDayTag: 'Day 11',
      question: 'How do you ask "Can I try/taste a little?" at a market stall?',
      kazakhFocus: 'Көк базарда',
      options: [
        'Дәмін көруге бола ма?',
        'Бұл неше сағат?',
        'Ауа райы қандай?',
      ],
      correctIndex: 0,
      explanation: 'Дәмін көру means "to taste / try the flavor", and "...бола ма?" asks politely "May I?".',
      difficulty: 'A1',
      category: 'Shopping & Markets',
    },
    slides: [
      {
        headline: 'The #1 Market Question',
        kazakh: 'Бұл қанша тұрады?',
        translit: 'bool kahn-SHAH too-RAH-dy',
        english: 'How much does this cost?',
        body: 'Point politely to apples, apricots, kurut, or honey at Almaty’s Kök Bazar and ask clearly.',
      },
      {
        headline: 'Asking by Weight (Per Kilo)',
        kazakh: 'Килограмы қанша?',
        translit: 'kee-loh-grah-MY kahn-SHAH',
        english: 'How much is one kilogram?',
        body: 'Need half a kilo? Say "Жарты килограмм беріңізші" (Please give me half a kilogram).',
      },
      {
        headline: 'Tasting & Checking Freshness',
        kazakh: 'Дәмін көруге бола ма?',
        translit: 'deh-MEEN kø-roo-GEH boh-LAH mah',
        english: 'May I taste it?',
        body: 'Sellers love friendly curiosity! Also ask "Бұл жаңа ма?" (Is this fresh?) or "Қайдан әкелінген?" (Where is it from?).',
      },
      {
        headline: 'Polite Friendly Negotiation',
        kazakh: 'Арзанырақ бола ма?',
        translit: 'ahr-zah-ny-RAHK boh-LAH mah',
        english: 'Could you make it a bit cheaper?',
        body: 'Keep a warm smile — bargaining is friendly connection, especially when buying multiple items.',
      },
      {
        headline: '5 Essential Bazaar Foods',
        kazakh: 'Алма · Өрік · Ірімшік · Нан · Бал',
        translit: 'ahl-MAH · ø-REEK · ee-reem-SHEEK · nahn · bahl',
        english: 'Apple · Apricot · Irimshik · Bread · Honey.',
        body: 'Finish your purchase with "Көп рақмет, саудаңыз жүрсін!" (Thank you, wishing your trade success!).',
      },
    ],
    caption: `Visiting Almaty’s Green Bazaar (Көк базар) or shopping at a local market anywhere in Kazakhstan? Keep these 5 phrases ready:

1. Asking the price:
• Бұл қанша тұрады? — How much does this cost?
• Килограмы қанша? — How much per kilo?

2. Asking to try fresh goods:
• Дәмін көруге бола ма? — May I taste it?
• Тәтті ме? — Is it sweet?

3. Ordering exact amounts:
• Жарты килограмм өрік беріңізші. — Half a kilo of apricots, please.
• Бір келі алма, өтінемін. — One kilo of apples, please. ("Келі" is the authentic Kazakh word for kilo!)

4. Friendly discount ask:
• Арзанырақ бола ма? — Could you lower the price a little?

5. Heartfelt seller blessing:
• Саудаңыз жүрсін! — May your trade prosper!

Drill real bazaar numbers, weights, and audio inside Qazaqsha: qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #GreenBazaar #Almaty #ShoppingInKazakhstan #LearnKazakh #TravelTips #КөкБазар',
  },
  {
    id: 'day-12',
    day: 12,
    title: 'Greetings Across the Entire Day — From Sunrise to Good Night',
    format: 'Carousel',
    pillar: 'Daily Expressions',
    bestTime: '18:00 Almaty Time',
    hook: 'Go beyond "Сәлем!" with authentic Kazakh greetings for every hour.',
    cta: 'Practice greetings free in A1 Module 1 on qazaqsha.ai.studio.',
    storyPollPrompt: 'Which greeting fits 8:00 AM?',
    storyPollOptions: ['Қайырлы таң!', 'Қайырлы кеш!'],
    quizOverride: {
      quizType: 'mcq',
      weeklyDayTag: 'Day 12',
      question: 'Which traditional Kazakh greeting literally wishes peace upon someone?',
      kazakhFocus: 'Амандасу',
      options: ['Ассалаумағалейкум! / Сәлеметсіз бе!', 'Қайырлы түн!', 'Ас болсын!'],
      correctIndex: 0,
      explanation: 'Сәлеметсіз бе! is universal polite hello, while Ассалаумағалейкум! (reply: Уағалейкумассалам!) is widely exchanged warmly between men and elders.',
      difficulty: 'A1',
      category: 'Greetings',
    },
    slides: [
      {
        headline: 'The "Қайырлы..." Pattern',
        kazakh: 'Қайырлы таң!',
        translit: 'ky-yr-LY tahng',
        english: 'Good morning!',
        body: 'Қайырлы means "blessed / good." Pair it with таң (morning) to greet classmates, coworkers, or group chats.',
      },
      {
        headline: 'Midday & Afternoon Greeting',
        kazakh: 'Қайырлы күн!',
        translit: 'ky-yr-LY kuen',
        english: 'Good day / Good afternoon!',
        body: 'Natural in shops, offices, Zoom calls, and university classrooms throughout the day.',
      },
      {
        headline: 'Evening & Bedtime Wishes',
        kazakh: 'Қайырлы кеш! · Қайырлы түн!',
        translit: 'ky-yr-LY kesh · ky-yr-LY tuen',
        english: 'Good evening! · Good night!',
        body: 'Use Қайырлы кеш when meeting around dinner, and Қайырлы түн when heading to sleep.',
      },
      {
        headline: 'Formal & Traditional Greetings',
        kazakh: 'Сәлеметсіз бе! · Ассалаумағалейкум!',
        translit: 'seh-leh-met-SEEZ beh',
        english: 'Hello (respectful) · Peace be upon you.',
        body: 'With family or respected elders, you will also hear "Амансыз ба?" (Are you well and healthy?).',
      },
      {
        headline: 'Warm Partings',
        kazakh: 'Сау болыңыз! · Көріскенше!',
        translit: 'sow boh-ly-NGYZ · kø-rees-ken-SHEH',
        english: 'Be well (Goodbye)! · Until we meet again!',
        body: 'Swap Сау болыңыз (polite) for Сау бол (casual) when saying bye to close friends.',
      },
    ],
    caption: `Ready to level up past "Сәлем!"? Master these authentic Kazakh greetings for every hour and social setting:

Morning -> Night with "Қайырлы" (blessed/good):
☀️ Қайырлы таң! (ky-yr-LY tahng) — Good morning!
🌤️ Қайырлы күн! (ky-yr-LY kuen) — Good afternoon / Good day!
🌇 Қайырлы кеш! (ky-yr-LY kesh) — Good evening!
🌙 Қайырлы түн! (ky-yr-LY tuen) — Good night!

Formal & Traditional Greetings:
• Сәлеметсіз бе! — Polite hello (works anywhere, anytime)
• Амансыз ба? — Warm elder greeting ("Are you in good health?")
• Ассалаумағалейкум! -> Уағалейкумассалам! — Traditional greeting full of respect

Warm Goodbyes:
• Сау болыңыз! — Goodbye (polite, literally "Stay healthy!")
• Көріскенше! — See you soon!

Start building a 10-minute morning Kazakh habit at qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #KazakhGreetings #GoodMorningInKazakh #LearnKazakh #Қазақша #Kazakhstan',
  },
  {
    id: 'day-13',
    day: 13,
    title: 'Weekend Quiz & 4 Ways to Praise Someone Naturally in Kazakh',
    format: 'Carousel',
    pillar: 'Community Engagement',
    bestTime: '19:30 Almaty Time',
    hook: 'Comment A, B, or C on Slide 1 — then swipe to master 4 warm compliments!',
    cta: 'Take the free Kazakh Placement Test on qazaqsha.ai.studio.',
    storyPollPrompt: 'Quick check: What does "Керемет!" mean?',
    storyPollOptions: ['Wonderful / Great!', 'Excuse me'],
    quizOverride: {
      quizType: 'mcq',
      weeklyDayTag: 'Saturday',
      question: 'What does "Керемет!" (keh-reh-MET) mean in everyday Kazakh?',
      kazakhFocus: 'Керемет!',
      options: ['Goodbye', 'Wonderful / Great', 'Excuse me'],
      correctIndex: 1,
      explanation: 'Керемет! means Wonderful / Great / Amazing — one of the warmest everyday expressions in Kazakh.',
      difficulty: 'A1',
      category: 'Vocabulary',
    },
    slides: [
      {
        headline: 'Weekend Kazakh Quiz',
        kazakh: 'Керемет!',
        translit: 'keh-reh-MET',
        english: 'A) Goodbye   B) Wonderful / Great   C) Excuse me',
        body: 'Lock in your answer in the comments first — then swipe to reveal the answer and learn 3 bonus compliments!',
      },
      {
        headline: 'Answer Reveal: B) Wonderful!',
        kazakh: 'Керемет! = Wonderful / Amazing',
        translit: 'keh-reh-MET',
        english: 'One of the brightest reactions in Kazakh!',
        body: 'Say "Керемет!" when tasting homemade baursak, seeing Charyn Canyon, or hearing great news from a friend.',
      },
      {
        headline: '3 More High-Energy Compliments',
        kazakh: 'Тамаша! · Ғажап! · Өте жақсы!',
        translit: 'tah-mah-SHAH · gah-ZHAHP · ø-TEH zhahk-SY',
        english: 'Fantastic! · Marvelous! · Very good!',
        body: 'Vary your praise like a fluent speaker: Тамаша fits accomplishments, while Ғажап praises beauty or wonder.',
      },
      {
        headline: 'Encouraging Someone Directly',
        kazakh: 'Жарайсың! · Жарайсыз!',
        translit: 'zhah-ry-SYNG · zhah-ry-SYZ',
        english: 'Well done! / Bravo! (Casual vs. Polite)',
        body: 'Cheer on a classmate with "Жарайсың!" or applaud an elder/colleague with "Жарайсыз!"',
      },
    ],
    caption: `Weekend Kazakh check-in! Before reading below — what does "Керемет!" (keh-reh-MET) mean?
A) Goodbye  |  B) Wonderful / Great  |  C) Excuse me

Swipe through to discover 4 natural ways Kazakhs celebrate good news and effort:

• Керемет! (keh-reh-MET) — Wonderful / Amazing!
• Тамаша! (tah-mah-SHAH) — Fantastic / Splendid!
• Ғажап! (gah-ZHAHP) — Extraordinary / Marvelous!
• Өте жақсы! (ø-TEH zhahk-SY) — Very good!
• Жарайсың! / Жарайсыз! — Well done! / Good job! (casual / polite)

Drop your answer (A, B, or C) and tell us which phrase you’d use first!

Want to find your exact CEFR Kazakh level from A1 to C1? Take our free Placement Test anytime at qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #KazakhQuiz #LearnKazakh #Keremet #Керемет #KazakhVocabulary #StudyKazakh',
  },
  {
    id: 'day-14',
    day: 14,
    title: 'Week 2 Milestone — How Qazaqsha Takes You From A1 to QR-Verified C1',
    format: 'Carousel',
    pillar: 'Platform Spotlight',
    bestTime: '18:00 Almaty Time',
    hook: 'Celebrate two weeks of Kazakh — and see the full roadmap ahead.',
    cta: 'Start A1 Module 1 & the Alphabet Lab free today at qazaqsha.ai.studio.',
    storyPollPrompt: 'Have you tried Qazaqsha’s A1 Module 1 or Alphabet Lab yet?',
    storyPollOptions: ['Yes, practicing!', 'Trying it today!'],
    quizOverride: {
      quizType: 'mcq',
      weeklyDayTag: 'Day 14',
      question: 'What score do you need on a Qazaqsha Level Exam to earn a QR-verified certificate?',
      kazakhFocus: 'Тамаша нәтиже!',
      options: ['Above 70% (71%+)', '100% only', '25%'],
      correctIndex: 0,
      explanation: 'Every level from A1 to C1 concludes with a 20-question exam; scoring above 70% qualifies you for a verifiable certificate.',
      difficulty: 'A1',
      category: 'Platform Milestone',
    },
    slides: [
      {
        headline: 'Two Weeks of Living Kazakh',
        kazakh: 'Тамаша нәтиже!',
        translit: 'tah-mah-SHAH neh-tee-ZHEH',
        english: 'Fantastic result — look what you can say!',
        body: 'In 14 days you explored 4 signature sounds, Сіз vs. Сен, numbers 1–10, cafés, markets, and vowel harmony.',
      },
      {
        headline: 'Structured A1 to C1 Curriculum',
        kazakh: '50 Модуль · A1–C1',
        translit: 'eh-LOO moh-DOOL',
        english: '10 structured modules at every CEFR level.',
        body: 'No random flashcards — grammar, real Kazakhstan dialogues, reading, and listening build logically step by step.',
      },
      {
        headline: 'Hear Every Word Two Ways',
        kazakh: 'Қалыпты · Баяу',
        translit: 'kah-lyp-TY · bah-YOW',
        english: 'Normal speed · Slow learner pace.',
        body: 'Compare crisp pronunciation at both paces inside the 42-Letter Alphabet Lab and every lesson card.',
      },
      {
        headline: 'Speak With Your AI Kazakh Tutor',
        kazakh: 'Сөйлеу тәжірибесі',
        translit: 'søy-LEW teh-zhee-ree-beh-SEE',
        english: 'Practice real conversations with gentle guidance.',
        body: 'Role-play Almaty cafés, introductions, and travel scenarios anytime without fear of mistakes.',
      },
      {
        headline: 'QR-Verified Proficiency Certificate',
        kazakh: 'Сертификат · 71%+',
        translit: 'ser-tee-fee-KAHT',
        english: 'Verifiable credentials for work & study.',
        body: 'Pass the 20-question level exam (>70%) to unlock your Qazaqsha Proficiency Certificate with QR verification.',
      },
    ],
    caption: `Happy 2-Week Milestone! Look at how much authentic Kazakh you have already unlocked in Days 01–14:
• Signature letters (Ә, Қ, Ө, Ң)
• Respectful vs. casual speech (Сіз vs. Сен)
• Numbers 1–10, cafés & Almaty Green Bazaar ordering
• Vowel Harmony (Үндестік заңы) & cultural blessings

Ready for Weeks 3 & 4 (Days 15–30)? Coming up next: city directions, days of the week, Kazakh dastarkhan etiquette, the 7 cases, proverbs, and full conversation scripts!

And remember — inside Qazaqsha (qazaqsha.ai.studio), you can:
1. Explore A1 Module 1 and the 42-Letter Alphabet Lab completely free
2. Study 50 structured modules from A1 to C1
3. Practice speaking & listening at Normal and Slow speed
4. Pass any Level Exam (>70%) for a QR-verified Qazaqsha Certificate.

Say It the Kazakh Way — A Living Language. A Clear Path.`,
    hashtags:
      '#Qazaqsha #KazakhCertificate #LearnKazakh #A1toC1 #Kazakhstan #EdTech #ҚазақТілі',
  },
];
