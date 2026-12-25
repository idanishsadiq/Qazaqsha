import type { DailyInstagramPost } from './socialStudioDays04To14';

export const CURRICULUM_DAYS_15_TO_30: DailyInstagramPost[] = [
  {
    id: 'day-15',
    day: 15,
    title: 'Asking Directions & Navigating Cities in Kazakhstan',
    format: 'Carousel',
    pillar: 'Travel & Navigation',
    bestTime: '18:00 Almaty Time',
    hook: 'Never feel lost in Almaty, Astana, or Shymkent with these 5 direction slides.',
    cta: 'Role-play city & taxi dialogues inside A1 Module 5 at qazaqsha.ai.studio.',
    storyPollPrompt: 'Which Kazakh word means "straight ahead"?',
    storyPollOptions: ['Түзу', 'Солға'],
    quizOverride: {
      quizType: 'mcq',
      weeklyDayTag: 'Day 15',
      question: 'You are in a taxi and want the driver to stop here politely. What do you say?',
      kazakhFocus: 'Бағыт сұрау',
      options: [
        'Осы жерде тоқтатыңызшы',
        'Мәзірді бересіз бе?',
        'Қайырлы түн!',
      ],
      correctIndex: 0,
      explanation: 'Осы жерде means "right here", and тоқтатыңызшы politely means "please stop".',
      difficulty: 'A1',
      category: 'Travel & Navigation',
    },
    slides: [
      {
        headline: 'Asking Where Something Is',
        kazakh: 'Кешіріңіз, ... қайда?',
        translit: 'keh-shee-ree-NGEEZ ... ky-DAH',
        english: 'Excuse me, where is ...?',
        body: 'In Kazakh, "қайда?" always goes at the END: "Аялдама қайда?" (Where is the bus stop?) or "Метро қайда?"',
      },
      {
        headline: 'The 4 Core Direction Words',
        kazakh: 'Оңға · Солға · Түзу · Артқа',
        translit: 'ohn-GAH · sohl-GAH · tue-ZOO · ahrt-KAH',
        english: 'Right · Left · Straight · Back.',
        body: 'Notice the ending -ға/-қа ("toward"): оң (right) → оңға (to the right), сол (left) → солға (to the left).',
      },
      {
        headline: 'Near, Far & Right Here',
        kazakh: 'Жақын · Алыс · Осында',
        translit: 'zhah-KYN · ah-LYS · oh-syn-DAH',
        english: 'Near · Far · Right here.',
        body: 'Ask clearly: "Ол жақын ба?" (Is it close?) or "Жаяу баруға бола ма?" (Can I walk there?).',
      },
      {
        headline: 'Essential City Landmarks',
        kazakh: 'Аялдама · Дүкен · Дәріхана',
        translit: 'ah-yahl-dah-MAH · due-KEN · deh-ree-khah-NAH',
        english: 'Bus stop · Shop · Pharmacy.',
        body: 'Combine any landmark with "қайда?" or "жанында ма?" (Is it nearby?): "Дәріхана қайда?"',
      },
      {
        headline: 'In a Taxi or Ride',
        kazakh: 'Осы жерде тоқтатыңызшы',
        translit: 'oh-SY zher-DEH tohk-tah-ty-NGYZ-shy',
        english: 'Please stop right here.',
        body: 'Direct the driver smoothly with "Оңға бұрылыңыз" (Turn right) and finish with "Көп рақмет!"',
      },
    ],
    caption: `Navigating Almaty, Astana, or Turkistan feels effortless once you know how Kazakh handles locations and directions:

1. Ask politely:
• Кешіріңіз, аялдама қайда? — Excuse me, where is the bus stop?
• Кешіріңіз, дәріхана жақын ба? — Excuse me, is a pharmacy nearby?

2. Follow the 4 core directions:
• Түзу (tue-ZOO) — Straight ahead
• Оңға (ohn-GAH) — To the right
• Солға (sohl-GAH) — To the left
• Артқа (ahrt-KAH) — Backwards

3. Distance & Position:
• Жақын — Near / Close
• Алыс — Far
• Осында — Right here
• Қарсы бетте — Across the street

4. Everyday taxi line:
• Осы жерде тоқтатыңызшы, рақмет! — Please stop right here, thank you!

Notice how Kazakh puts question words like қайда (where) at the end of the clause, right where the verb or answer sits!

Practice interactive travel maps and listening drills inside Qazaqsha: qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #TravelKazakhstan #LearnKazakh #Almaty #Astana #KazakhPhrases #ҚазақТілі',
  },
  {
    id: 'day-16',
    day: 16,
    title: 'Days of the Week & Making Plans Naturally in Kazakh',
    format: 'Carousel',
    pillar: 'Time & Routine',
    bestTime: '18:30 Almaty Time',
    hook: 'Notice the clean "-сенбі" pattern across the Kazakh calendar.',
    cta: 'Drill days, months & telling time in A1 Level on qazaqsha.ai.studio.',
    storyPollPrompt: 'Which day of the week is "Жұма"?',
    storyPollOptions: ['Friday', 'Monday'],
    quizOverride: {
      quizType: 'mcq',
      weeklyDayTag: 'Day 16',
      question: 'How do you say "Tomorrow" in Kazakh?',
      kazakhFocus: 'Апта күндері',
      options: ['Ертең', 'Кеше', 'Бүгін'],
      correctIndex: 0,
      explanation: 'Кеше = Yesterday, Бүгін = Today, Ертең = Tomorrow.',
      difficulty: 'A1',
      category: 'Time & Calendar',
    },
    slides: [
      {
        headline: 'The 7 Days of the Week',
        kazakh: 'Апта күндері',
        translit: 'ahp-TAH kuen-deh-REE',
        english: 'Days of the week in Kazakh.',
        body: 'In Kazakhstan, Monday starts the calendar — and five of the seven days share a memorable "-сенбі" ending!',
      },
      {
        headline: 'Monday to Wednesday',
        kazakh: 'Дүйсенбі · Сейсенбі · Сәрсенбі',
        translit: 'duey-sen-BEE · sey-sen-BEE · sehr-sen-BEE',
        english: 'Monday · Tuesday · Wednesday.',
        body: 'Notice the shared root "сенбі" (borrowed historically via Silk Road Persian calendar traditions).',
      },
      {
        headline: 'Thursday to Sunday',
        kazakh: 'Бейсенбі · Жұма · Сенбі · Жексенбі',
        translit: 'bey-sen-BEE · zhoo-MAH · sen-BEE · zhek-sen-BEE',
        english: 'Thursday · Friday · Saturday · Sunday.',
        body: 'Жұма (Friday) and демалыс күндері (weekend: Сенбі + Жексенбі) are cultural anchor points of the week.',
      },
      {
        headline: 'Yesterday, Today, Tomorrow',
        kazakh: 'Кеше · Бүгін · Ертең',
        translit: 'keh-SHEH · bue-GUEN · yer-TENG',
        english: 'Yesterday · Today · Tomorrow.',
        body: 'Ask "Бүгін қандай күн?" (What day is today?) -> "Бүгін — сәрсенбі!" (Today is Wednesday!).',
      },
      {
        headline: 'Making Real Plans',
        kazakh: 'Жұма күні кездесейік!',
        translit: 'zhoo-MAH kue-NEE kez-deh-seh-YEEK',
        english: 'Let’s meet on Friday!',
        body: 'Add "күні" after any weekday to say "on [day]": Дүйсенбі күні (on Monday), Сенбі күні (on Saturday).',
      },
    ],
    caption: `Want an easy memory trick for the 7 Kazakh days of the week? Look at the recurring "-сенбі" rhythm:

• Дүйсенбі (duey-sen-BEE) — Monday
• Сейсенбі (sey-sen-BEE) — Tuesday
• Сәрсенбі (sehr-sen-BEE) — Wednesday
• Бейсенбі (bey-sen-BEE) — Thursday
• Жұма (zhoo-MAH) — Friday
• Сенбі (sen-BEE) — Saturday
• Жексенбі (zhek-sen-BEE) — Sunday

How to say "on [day]":
Just add күні (literally "day of"):
• Сенбі күні демаламын — I rest on Saturday.
• Жұма күні шай ішейік! — Let’s have tea on Friday!

And 3 essential time anchors:
• Кеше (keh-SHEH) — Yesterday
• Бүгін (bue-GUEN) — Today
• Ертең (yer-TENG) — Tomorrow

Practice daily routines and calendar quizzes inside Qazaqsha: qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #DaysInKazakh #LearnKazakh #KazakhVocabulary #ҚазақТілі #Kazakhstan',
  },
  {
    id: 'day-17',
    day: 17,
    title: 'At the Kazakh Dastarkhan — Iconic Dishes & Dining Etiquette',
    format: 'Carousel',
    pillar: 'Culture & Food',
    bestTime: '17:30 Almaty Time',
    hook: 'Speak the language of Kazakhstan’s table with grace and warmth.',
    cta: 'Explore Kazakh culinary culture & audio phrases on qazaqsha.ai.studio.',
    storyPollPrompt: 'What traditional Kazakh dish is served in honor of guests?',
    storyPollOptions: ['Ет (Бесбармақ)', 'Сүтті шай'],
    quizOverride: {
      quizType: 'culture',
      weeklyDayTag: 'Day 17',
      question: 'What does the heartfelt Kazakh praise "Қолыңыз дерт көрмесін!" literally wish the cook?',
      kazakhFocus: 'Дастарқан',
      options: [
        'May your hands never know pain / fatigue!',
        'Please bring one more fork!',
        'Where is the market?',
      ],
      correctIndex: 0,
      explanation: 'Saying "Қолыңыз дерт көрмесін!" honors the care and effort poured into preparing the meal.',
      difficulty: 'A2',
      category: 'Hospitality & Food',
    },
    slides: [
      {
        headline: 'The Heart of Kazakh Hospitality',
        kazakh: 'Дастарқан басында',
        translit: 'dahs-tahr-KAHN bah-syn-DAH',
        english: 'Around the welcoming table.',
        body: 'In Kazakh tradition, a guest is cherished ("Қонақ — Құдайдың елшісі"), and the low or grand table (дастарқан) unites everyone.',
      },
      {
        headline: 'National Dishes You Must Know',
        kazakh: 'Ет · Бауырсақ · Қазы',
        translit: 'yet · bah-wyr-SAHK · kah-ZY',
        english: 'Meat dish (Besbarmak) · Fried dough · Traditional delicacy.',
        body: 'Fun nuance: families across Kazakhstan traditionally call the signature boiled meat & noodle dish simply "Ет" or "Ас"!',
      },
      {
        headline: 'Traditional Steppe Beverages',
        kazakh: 'Қымыз · Шұбат · Сүтті шай',
        translit: 'ky-MYZ · shoo-BAHT · suet-TEE shy',
        english: 'Fermented mare’s milk · Camel’s milk · Milk tea.',
        body: 'Warm black tea with milk (сүтті шай) opens and closes nearly every gathering — poured generously into a piala.',
      },
      {
        headline: 'The Finest Compliment to Any Host',
        kazakh: 'Қолыңыз дерт көрмесін!',
        translit: 'koh-ly-NGYZ dert kør-meh-SEEN',
        english: 'Thank you — may your hands never feel weariness!',
        body: 'Say this after a homemade dinner and watch your Kazakh host beam with genuine appreciation.',
      },
      {
        headline: 'Grateful Post-Meal Blessing',
        kazakh: 'Дастарқаныңыз берекелі болсын!',
        translit: 'dahs-tahr-kah-ny-NGYZ beh-reh-keh-LEE bohl-SYN',
        english: 'May your table always be abundant and blessed!',
        body: 'Followed naturally by "Ас қайырлы болсын!" as guests finish dining together.',
      },
    ],
    caption: `Sitting at a Kazakh table (дастарқан) is one of the richest cultural experiences in Central Asia — and knowing a few authentic expressions deepens every moment:

Essential Kazakh Foods & Drinks:
• Ет (Бесбармақ) — Tender boiled meat over hand-rolled pasta squares with rich broth (сорпа)
• Бауырсақ — Golden puffed fried bread served warm at every celebration
• Қазы — Traditional seasoned horsemeat delicacy
• Қымыз — Refreshing fermented mare’s milk
• Шұбат — Creamy fermented camel’s milk
• Құрт & Ірімшік — Savory dried curd snacks and caramelized cottage cheese

Phrases that truly touch a host’s heart:
1. Ас болсын! — Enjoy your meal!
2. Бәрі өте дәмді! — Everything is delicious!
3. Қолыңыз дерт көрмесін! — May your hands never know fatigue! (Highest praise for the cook)
4. Дастарқаныңыз берекелі болсын! — May your table always overflow with blessing!

Save this before visiting Kazakhstan and practice every phrase aloud inside Qazaqsha: qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #KazakhCuisine #Dastarkhan #KazakhHospitality #LearnKazakh #ҚазақТағамдары #Kazakhstan',
  },
  {
    id: 'day-18',
    day: 18,
    title: 'Kazakh Cases Made Intuitive — 4 Everyday Endings Replacing Prepositions',
    format: 'Carousel',
    pillar: 'Grammar Made Simple',
    bestTime: '19:00 Almaty Time',
    hook: 'Why Kazakh doesn’t need words like "in", "to", "from", or "of" before nouns.',
    cta: 'Study all 7 Kazakh cases with color-coded tables on qazaqsha.ai.studio.',
    storyPollPrompt: 'Which ending means "IN Almaty"?',
    storyPollOptions: ['Алматыда', 'Алматыға'],
    quizOverride: {
      quizType: 'mcq',
      weeklyDayTag: 'Day 18',
      question: 'How do you say "I am going TO Astana" using the Dative case?',
      kazakhFocus: 'Астанаға / Астанада',
      options: ['Мен Астанаға барамын', 'Мен Астанада барамын', 'Мен Астанадан барамын'],
      correctIndex: 0,
      explanation: '-ға / -ге means "to / toward", -да / -де means "in / at", and -дан / -ден means "from".',
      difficulty: 'A2',
      category: 'Grammar Cases',
    },
    slides: [
      {
        headline: 'No Prepositions — Clean Suffixes!',
        kazakh: 'Жалғаулар · Септіктер',
        translit: 'zhahl-gow-LAHR · sep-teek-TER',
        english: 'Case endings do the work of "in / to / from".',
        body: 'Instead of "in Almaty" or "to Astana", Kazakh attaches a crisp 2-letter suffix cleanly to the noun.',
      },
      {
        headline: '1. Locative (-да/-де/-та/-те) = In / At',
        kazakh: 'Алматыда · Үйде · Жұмыста',
        translit: 'ahl-mah-ty-DAH · uey-DEH · zhoo-mys-TAH',
        english: 'In Almaty · At home · At work.',
        body: 'Answers "Қайда?" (Where is it?). Voiceless endings (т, п, с, к, ш) take -та/-те; others take -да/-де.',
      },
      {
        headline: '2. Dative (-ға/-ге/-қа/-ке) = To / Toward',
        kazakh: 'Астанаға · Дүкенге · Мектепке',
        translit: 'ahs-tah-nah-GAH · due-ken-GEH · mek-tep-KEH',
        english: 'To Astana · To the shop · To school.',
        body: 'Answers "Қайда барасыз?" (Where are you going?). Follow Vowel Harmony: back -> -ға/-қа, front -> -ге/-ке.',
      },
      {
        headline: '3. Ablative (-дан/-ден/-тан/-тен) = From',
        kazakh: 'Қазақстаннан · Үйден',
        translit: 'kah-zahk-stahn-NAHN · uey-DEN',
        english: 'From Kazakhstan · From home.',
        body: 'Say "Мен Лондоннан келдім" (I came from London) or "Ол Астанадан" (She/He is from Astana).',
      },
      {
        headline: '4. Genitive (-ның/-нің) = Of / Belonging',
        kazakh: 'Қазақстанның туы',
        translit: 'kah-zahk-stahn-NYNG too-WY',
        english: 'The flag of Kazakhstan.',
        body: 'Pairs naturally with possessives: "Менің досымның үйі" (My friend’s house). Clean logic from end to end!',
      },
    ],
    caption: `Many learners hear "Kazakh has 7 cases" and brace for trouble — yet Kazakh cases are among the most logical in the world! Why? They simply replace English prepositions with clean suffixes:

1. In / At / On -> -да / -де / -та / -те (Жатыс септік)
• Алматыда — in Almaty
• Үйде — at home
• Жұмыста — at work

2. To / Toward -> -ға / -ге / -қа / -ке (Барыс септік)
• Астанаға — to Astana
• Дүкенге — to the store
• Медеуге — to Medeu

3. From -> -дан / -ден / -тан / -тен / -нан / -нен (Шығыс септік)
• Қазақстаннан — from Kazakhstan
• Үйден — from home

4. Of / 's -> -ның / -нің / -дың / -дің / -тың / -тің (Ілік септік)
• Қазақстанның табиғаты — Nature of Kazakhstan

Notice how every single form obeys Vowel Harmony (Day 10)!
Practice interactive case-building games inside A2 Grammar Classroom: qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #KazakhGrammar #KazakhCases #LearnKazakh #ҚазақТілі #LanguageMechanics #StudyKazakh',
  },
  {
    id: 'day-19',
    day: 19,
    title: 'How to Say "I Need", "I Like" & "I Want" in Authentic Kazakh',
    format: 'Carousel',
    pillar: 'Sentence Building',
    bestTime: '18:00 Almaty Time',
    hook: 'Express preferences and personal goals smoothly — no Russian habits needed.',
    cta: 'Build custom sentences with AI feedback in Qazaqsha’s Conversation Lab.',
    storyPollPrompt: 'Which structure means "I like Kazakh"?',
    storyPollOptions: ['Маған қазақ тілі ұнайды', 'Мен қазақ тілі керек'],
    quizOverride: {
      quizType: 'mcq',
      weeklyDayTag: 'Day 19',
      question: 'How do you naturally say "I want to drink tea" in Kazakh?',
      kazakhFocus: 'Керек · Ұнайды · Қалаймын',
      options: [
        'Мен шай ішкім келеді',
        'Мен шай ішу ұнайды',
        'Маған шай атыңыз',
      ],
      correctIndex: 0,
      explanation: 'Verb stem + -ғым/-гім/-қым/-кім + келеді literally means "my desire to [verb] comes" -> "I want to..."!',
      difficulty: 'A2',
      category: 'Sentence Building',
    },
    slides: [
      {
        headline: 'Saying "I Need..." With Маған',
        kazakh: 'Маған көмек керек',
        translit: 'mah-GAHN kø-MEK keh-REK',
        english: 'I need help. (Literally: To me help is needed)',
        body: 'Formula: Маған (to me) + Noun + керек. Example: "Маған бір стақан су керек" (I need a glass of water).',
      },
      {
        headline: 'Saying "I Like..." With Ұнайды',
        kazakh: 'Маған қазақ тілі ұнайды',
        translit: 'mah-GAHN kah-ZAHK tee-LEE oo-NY-dy',
        english: 'I like the Kazakh language.',
        body: 'Formula: Маған + [thing] + ұнайды (singular or plural!). For "Do you like it?": "Сізге ұнай ма?"',
      },
      {
        headline: 'Saying "I Want to [Do]..."',
        kazakh: 'Мен шай ішкім келеді',
        translit: 'men shy eesh-KEEM keh-leh-DEE',
        english: 'I want to drink tea.',
        body: 'Formula: Verb root + -ғым/-гім/-қым/-кім + келеді! "Мен барғым келеді" (I want to go).',
      },
      {
        headline: 'Expressing Deep Wishes',
        kazakh: 'Қазақша сөйлегім келеді!',
        translit: 'kah-zahk-SHAH søy-leh-GEEM keh-leh-DEE',
        english: 'I want to speak Kazakh!',
        body: 'Or use Қалаймын: "Мен тыныштық қалаймын" (I desire peace). Practice saying your goal out loud today!',
      },
    ],
    caption: `Three everyday patterns unlock 80% of personal expression in Kazakh — and notice how natural "Маған" (to me) feels once you learn it:

1. "I need..." -> Маған [X] керек
• Маған су керек — I need water
• Маған уақыт керек — I need time
• Маған жаңа сөздік керек — I need a new dictionary

2. "I like..." -> Маған [X] ұнайды
• Маған Алматы ұнайды — I like Almaty
• Маған бауырсақ өте ұнайды — I really like baursak
• Сізге бұл ән ұнай ма? — Do you like this song?

3. "I want to [verb]..." -> [Verb]-ғым/-гім/-қым/-кім келеді
• Мен қазақша сөйлегім келеді — I want to speak Kazakh
• Мен Түркістанға барғым келеді — I want to visit Turkistan
• Мен шай ішкім келеді — I want to drink tea

Negative forms? Just swap керек -> керек емес, ұнайды -> ұнамайды, келеді -> келмейді!

Build and record your own personal sentences inside Qazaqsha: qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #LearnKazakh #KazakhSentences #KazakhGrammar #SpeakKazakh #Қазақша',
  },
  {
    id: 'day-20',
    day: 20,
    title: 'Weather, Four Seasons & Steppe Nature Vocabulary in Kazakh',
    format: 'Carousel',
    pillar: 'Nature & Small Talk',
    bestTime: '17:30 Almaty Time',
    hook: 'Talk naturally about crisp mountain mornings, steppe winds, and golden autumns.',
    cta: 'Explore Seasons & Nature lessons in A1 Level at qazaqsha.ai.studio.',
    storyPollPrompt: 'Which season brings the Nauryz holiday in Kazakhstan?',
    storyPollOptions: ['Көктем (Spring)', 'Күз (Autumn)'],
    quizOverride: {
      quizType: 'mcq',
      weeklyDayTag: 'Day 20',
      question: 'What does "Бүгін күн жылы" mean in everyday conversation?',
      kazakhFocus: 'Ауа райы',
      options: ['Today the weather is warm', 'Today it is snowing heavily', 'Today is Monday'],
      correctIndex: 0,
      explanation: 'Бүгін = today, күн = day/sun/weather, жылы = warm.',
      difficulty: 'A1',
      category: 'Weather & Nature',
    },
    slides: [
      {
        headline: 'Asking About the Weather',
        kazakh: 'Бүгін ауа райы қандай?',
        translit: 'bue-GUEN ah-WAH ry-Y kahn-DY',
        english: 'How is the weather today?',
        body: 'Great icebreaker anywhere in Kazakhstan — where sunny summers and snowy winters showcase dramatic contrasts.',
      },
      {
        headline: 'The Four Seasons of Kazakhstan',
        kazakh: 'Көктем · Жаз · Күз · Қыс',
        translit: 'køk-TEM · zhahz · kuez · kys',
        english: 'Spring · Summer · Autumn · Winter.',
        body: 'Add -да/-де for "in": Көктемде (in spring), Жазда (in summer), Күзде (in autumn), Қыста (in winter).',
      },
      {
        headline: 'Sunny, Warm & Bright Days',
        kazakh: 'Күн ашық · Жылы · Ыстық',
        translit: 'kuen ah-SHYK · zhy-LY · ys-TYK',
        english: 'Sunny/clear · Warm · Hot.',
        body: 'Say "Бүгін күн ашық әрі жылы!" (Today is bright and warm!) when walking by Almaty’s parks.',
      },
      {
        headline: 'Rain, Snow & Steppe Wind',
        kazakh: 'Жаңбыр · Қар · Жел',
        translit: 'zhahng-BYR · kahr · zhel',
        english: 'Rain · Snow · Wind.',
        body: 'In Kazakh, precipitation "falls/stands": "Қар жауып тұр" (It is snowing), "Жаңбыр жауып тұр" (It is raining).',
      },
      {
        headline: 'Spring Renewal & Nauryz',
        kazakh: 'Көктем келді · Наурыз!',
        translit: 'køk-TEM kel-DEE · now-RYZ',
        english: 'Spring has arrived — Nauryz!',
        body: 'Көктем comes from "көк" (green/sky blue) — celebrating fresh steppe grass and the New Year equinox.',
      },
    ],
    caption: `From snow-capped Tian Shan peaks near Almaty to bright steppe breezes in Astana, weather makes wonderful daily conversation in Kazakh:

Asking & Describing Weather (Ауа райы):
• Бүгін ауа райы қандай? — How is the weather today?
• Бүгін күн ашық — Today is clear/sunny
• Өте жылы — Very warm
• Бүгін салқын / суық — Today is cool / cold
• Қар жауып тұр — It is snowing
• Жаңбыр жауып тұр — It is raining
• Қатты жел соғып тұр — A strong wind is blowing

The 4 Seasons (Жыл мезгілдері):
🌸 Көктем (Spring) -> Көктемде (in spring)
☀️ Жаз (Summer) -> Жазда (in summer)
🍂 Күз (Autumn) -> Күзде (in autumn)
❄️ Қыс (Winter) -> Қыста (in winter)

Hear nature and weather vocabulary clearly at Slow & Normal speeds on qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #KazakhWeather #LearnKazakh #KazakhstanNature #SeasonsInKazakh #ҚазақТілі',
  },
  {
    id: 'day-21',
    day: 21,
    title: '3 Power Verbs in Present & Past Tense (Бару · Келу · Істеу)',
    format: 'Carousel',
    pillar: 'Verb Mastery',
    bestTime: '18:30 Almaty Time',
    hook: 'Talk about what you do every day AND what happened yesterday with one clean formula.',
    cta: 'Practice verb conjugations interactively inside Qazaqsha’s Grammar Classroom.',
    storyPollPrompt: 'Which suffix turns a Kazakh verb into simple Past Tense?',
    storyPollOptions: ['-ды / -ді / -ты / -ті', '-лар / -лер'],
    quizOverride: {
      quizType: 'mcq',
      weeklyDayTag: 'Day 21',
      question: 'How do you say "I went to Almaty yesterday" in Kazakh?',
      kazakhFocus: 'Өткен шақ',
      options: [
        'Кеше мен Алматыға бардым',
        'Кеше мен Алматыға барамын',
        'Кеше мен Алматыда келемін',
      ],
      correctIndex: 0,
      explanation: 'Бар (go) + -ды (past tense) + -м (I) = бардым ("I went").',
      difficulty: 'A2',
      category: 'Verbs & Tenses',
    },
    slides: [
      {
        headline: 'Unlock Action in Today & Yesterday',
        kazakh: 'Бару · Келу · Істеу',
        translit: 'bah-ROO · keh-LOO · ees-TEW',
        english: 'To go · To come · To do / work.',
        body: 'Drop the dictionary ending "-у" to reveal the clean root: бар- (go), кел- (come), істе- (do).',
      },
      {
        headline: 'Verb 1 · Бару (To Go)',
        kazakh: 'Барамын · Бардым',
        translit: 'bah-RAH-myn · bahr-DYM',
        english: 'I go / I am going · I went.',
        body: 'Examples: "Мен жұмысқа барамын" (I go to work). "Кеше дүкенге бардым" (Yesterday I went to the shop).',
      },
      {
        headline: 'Verb 2 · Келу (To Come)',
        kazakh: 'Келемін · Келдім',
        translit: 'keh-LEH-meen · kel-DEEM',
        english: 'I come / will come · I came.',
        body: 'Ask politely: "Ертең келесіз бе?" (Are you coming tomorrow?). Answer: "Иә, сағат бесте келемін!"',
      },
      {
        headline: 'Verb 3 · Істеу (To Do / Make)',
        kazakh: 'Не істеп жатырсыз?',
        translit: 'neh ees-TEP zhah-tyr-SYZ',
        english: 'What are you doing right now?',
        body: 'Answer: "Мен қазақша үйреніп жатырмын!" (I am learning Kazakh right now!) or "Жұмыс істедім" (I worked).',
      },
      {
        headline: 'Your 5-Second Past Tense Formula',
        kazakh: 'Түбір + ды/ді/ты/ті + м',
        translit: 'Root + Past Marker + Person',
        english: 'Consistent across almost every verb in Kazakh!',
        body: 'Оқу → Оқыдым (I read). Көру → Көрдім (I saw). Жазу → Жаздым (I wrote). Zero irregular surprises!',
      },
    ],
    caption: `Week 3 Complete! Let’s lock in three powerhouse Kazakh verbs across Present/Future and Past Tense — notice how clean the math is:

Step 1: Drop the "-у" from the infinitive to find the stem:
• Бару (to go) -> бар-
• Келу (to come) -> кел-
• Істеу (to do) -> істе-

Step 2: Present / General Future (-а/-е/-й + мын/мін):
• Мен барамын — I go / I will go
• Мен келемін — I come / I will come
• Мен істеймін — I do / I work

Step 3: Simple Past (-ды/-ді/-ты/-ті + м):
• Мен бардым — I went
• Мен келдім — I came
• Мен істедім — I did / worked
• Сіз бардыңыз ба? — Did you go? (polite)

Bonus "Right Now" continuous phrase you will hear daily:
• Не істеп жатырсыз? — What are you doing?
• Мен Qazaqsha-мен қазақша үйреніп жатырмын! — I am learning Kazakh with Qazaqsha!

Drill tenses with interactive verb cards inside A2 Module 2: qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #KazakhVerbs #LearnKazakh #KazakhGrammar #PastTenseKazakh #ҚазақТілі',
  },
  {
    id: 'day-22',
    day: 22,
    title: 'Numbers 10 to 1,000,000 & Confident Tenge Shopping',
    format: 'Carousel',
    pillar: 'Practical Kazakh',
    bestTime: '13:00 Almaty Time',
    hook: 'Read prices in Kazakh tenge (₸) effortlessly without switching to English.',
    cta: 'Master large numbers, dates & prices in A2 Level at qazaqsha.ai.studio.',
    storyPollPrompt: 'Which Kazakh number means "One thousand" (1,000)?',
    storyPollOptions: ['Мың', 'Жүз'],
    quizOverride: {
      quizType: 'mcq',
      weeklyDayTag: 'Day 22',
      question: 'How do you read the price "2,500 теңге" aloud in Kazakh?',
      kazakhFocus: 'Сандар мен теңге',
      options: [
        'Екі мың бес жүз теңге',
        'Жиырма бес мың теңге',
        'Екі жүз елу теңге',
      ],
      correctIndex: 0,
      explanation: 'Екі мың (2,000) + бес жүз (500) + теңге (tenge) — simple left-to-right building blocks!',
      difficulty: 'A2',
      category: 'Numbers & Money',
    },
    slides: [
      {
        headline: 'Go From 10 to Any Price Tag',
        kazakh: 'Он · Жүз · Мың · Миллион',
        translit: 'ohn · zhuez · myng · mee-lee-OHN',
        english: '10 · 100 · 1,000 · 1,000,000.',
        body: 'Once you know 1–9 plus tens, Жүз (100) and Мың (1,000) combine straight left to right — no tricky exceptions.',
      },
      {
        headline: 'The Tens: 20 to 90',
        kazakh: 'Жиырма · Отыз · Қырық · Елу',
        translit: 'zhy-yr-MAH · oh-TYZ · ky-RYK · yeh-LOO',
        english: '20 · 30 · 40 · 50.',
        body: '60–90 stay familiar too: Алпыс (60), Жетпіс (70), Сексен (80), Тоқсан (90) — notice 6, 7, 8, 9 inside!',
      },
      {
        headline: 'Hundreds & Thousands Pattern',
        kazakh: 'Бес жүз · Екі мың',
        translit: 'bes zhuez · yeh-KEE myng',
        english: '500 · 2,000.',
        body: 'Never add a plural "-дар" to жүз or мың! Just place 1–9 directly in front: Үш жүз (300), Он мың (10,000).',
      },
      {
        headline: 'Combining Complex Numbers',
        kazakh: 'Екі мың жиырма алты',
        translit: 'yeh-KEE myng zhy-yr-MAH ahl-TY',
        english: '2,026 (Two thousand twenty-six).',
        body: 'No "and" is required between thousands, hundreds, and tens — just speak each block cleanly in sequence.',
      },
      {
        headline: 'Real Cashier Dialogue in Tenge',
        kazakh: 'Екі мың бес жүз теңге · Түбіртек',
        translit: 'yeh-KEE myng bes zhuez teng-GEH',
        english: '2,500 tenge · Receipt.',
        body: 'Handy question at checkout: "Түбіртек бересіз бе?" (Could you give the receipt?) or "Қолма-қол төлеймін" (I’ll pay in cash).',
      },
    ],
    caption: `Ready to read prices in Kazakhstan tenge (₸), years, and street numbers naturally? Save this complete Kazakh number builder:

Tens (20–90):
20 — Жиырма (zhy-yr-MAH)
30 — Отыз (oh-TYZ)
40 — Қырық (ky-RYK)
50 — Елу (yeh-LOO)
60 — Алпыс (ahl-PYS)
70 — Жетпіс (zhet-PEES)
80 — Сексен (sek-SEN)
90 — Тоқсан (tohk-SAHN)

Big Anchors:
100 — Жүз (zhuez)
1,000 — Мың (myng)
1,000,000 — Миллион

Real Examples:
• 1,500 ₸ = Бір мың бес жүз теңге (or Жарты жарым? Just "Мың бес жүз теңге"!)
• 4,800 ₸ = Төрт мың сегіз жүз теңге
• 2026 = Екі мың жиырма алты (жыл)

Checkout phrases:
• Түбіртек бересіз бе? — Could you give me the receipt?
• Қолма-қол / Картамен төлеймін — Paying by cash / by card.

Practice listening to real price callouts in Qazaqsha’s Listening Center: qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #KazakhNumbers #Tenge #Kazakhstan #LearnKazakh #ShoppingInKazakhstan #ҚазақТілі',
  },
  {
    id: 'day-23',
    day: 23,
    title: 'Possessive Endings Made Easy — "My, Your, Our, Their"',
    format: 'Carousel',
    pillar: 'Grammar Essentials',
    bestTime: '18:00 Almaty Time',
    hook: 'How one tiny ending turns "home" into "my home" or "our homeland".',
    cta: 'Master possessive tables with instant audio examples at qazaqsha.ai.studio.',
    storyPollPrompt: 'Which ending says "YOUR (polite)" in Kazakh?',
    storyPollOptions: ['-ыңыз / -іңіз', '-ым / -ім'],
    quizOverride: {
      quizType: 'mcq',
      weeklyDayTag: 'Day 23',
      question: 'Which phrase correctly means "Our homeland" in Kazakh?',
      kazakhFocus: 'Тәуелдік жалғауы',
      options: ['Біздің Отанымыз', 'Менің Отаны', 'Сіздің Отаным'],
      correctIndex: 0,
      explanation: 'Біздің (our) pairs with -ымыз / -іміз on the noun -> Отан + ымыз = Отанымыз!',
      difficulty: 'A2',
      category: 'Possessive Grammar',
    },
    slides: [
      {
        headline: 'Ownership Lives at the End',
        kazakh: 'Тәуелдік жалғауы',
        translit: 'teh-wel-DEEK zhahl-gow-Y',
        english: 'Kazakh possessive suffixes.',
        body: 'In Kazakh, you attach ownership directly to the noun — and the ending changes cleanly by Vowel Harmony.',
      },
      {
        headline: '1st Person: "My ..."',
        kazakh: 'Менің қалам · Менің үйім',
        translit: 'meh-NEENG kah-LAHM · meh-NEENG uey-EEM',
        english: 'My city · My home.',
        body: 'After vowels add -м (ата → атам). After consonants add -ым/-ім (үй → үйім, дос → досым).',
      },
      {
        headline: '2nd Person: Casual vs. Polite "Your"',
        kazakh: 'Сенің атың · Сіздің атыңыз',
        translit: 'seh-NEENG ah-TYNG · seez-DEENG ah-ty-NGYZ',
        english: 'Your name (Casual) · Your name (Polite).',
        body: 'Watch that hallmark polite marker "-ңыз/-ңіз" appear again — the exact same respect signal from Day 04!',
      },
      {
        headline: '3rd Person: "His / Her / Its"',
        kazakh: 'Оның досы · Оның анасы',
        translit: 'oh-NYNG doh-SY · oh-NYNG ah-nah-SY',
        english: 'His/Her friend · His/Her mother.',
        body: 'Gender-neutral! Kazakh never divides "his" vs. "her": "Оның" means both. Add -ы/-і (consonant) or -сы/-сі (vowel).',
      },
      {
        headline: '"Our..." + Everyday Example',
        kazakh: 'Біздің Отанымыз · Мұғалім',
        translit: 'beez-DEENG oh-tah-ny-MYZ',
        english: 'Our homeland · "Менің анам — мұғалім."',
        body: 'Bonus fact: Once the suffix is attached, you can even drop Менің — just saying "Атым Арман" sounds completely native!',
      },
    ],
    caption: `Possessives (Тәуелдік жалғауы) are everywhere in Kazakh — from "Менің атым" (My name) to "Қазақстанның туы" (Kazakhstan’s flag).

Master the complete map in 60 seconds:

• Менің ...-м / -ым / -ім -> My
  Менің атым — My name | Менің үйім — My home

• Сенің ...-ң / -ың / -ің -> Your (casual)
  Сенің досың — Your friend

• Сіздің ...-ңыз / -ңіз / -ыңыз / -іңіз -> Your (polite)
  Сіздің қалаңыз — Your city | Сіздің сөмкеңіз — Your bag

• Оның ...-ы / -і / -сы / -сі -> His / Her / Its (100% gender-neutral!)
  Оның кітабы — His/Her book | Оның анасы — His/Her mother
  (Note consonant softening: к → г, п → б, қ → ғ! Кітап + ы -> Кітабы!)

• Біздің ...-ымыз / -іміз / -мыз / -міз -> Our
  Біздің тіліміз — Our language

Practice interactive possessive drills inside A2 Module 1 on qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #KazakhGrammar #LearnKazakh #Possessives #ҚазақТілі #KazakhLanguage #EdTech',
  },
  {
    id: 'day-24',
    day: 24,
    title: 'The 7 Essential Kazakh Question Words & Yes/No Particles',
    format: 'Carousel',
    pillar: 'Conversation Toolkit',
    bestTime: '18:30 Almaty Time',
    hook: 'Ask any real question — plus the easy Yes/No suffix trick.',
    cta: 'Ask & answer questions live with our AI Tutor at qazaqsha.ai.studio.',
    storyPollPrompt: 'Which question particle asks "Is this tea?" (Шай ___?)',
    storyPollOptions: ['Шай ма?', 'Шай па?'],
    quizOverride: {
      quizType: 'mcq',
      weeklyDayTag: 'Day 24',
      question: 'Which Kazakh word asks "Why?"',
      kazakhFocus: 'Сұрау сөздер',
      options: ['Неге?', 'Қашан?', 'Кім?'],
      correctIndex: 0,
      explanation: 'Неге? = Why?, Қашан? = When?, Кім? = Who?.',
      difficulty: 'A1',
      category: 'Questions',
    },
    slides: [
      {
        headline: 'Your 7 Conversation Openers',
        kazakh: 'Кім? · Не? · Қайда? · Қашан?',
        translit: 'keem · neh · ky-DAH · kah-SHAHN',
        english: 'Who? · What? · Where? · When?',
        body: 'In Kazakh, you do NOT shuffle word order to ask a question — simply put the question word where the answer belongs!',
      },
      {
        headline: 'Who & What in Action',
        kazakh: 'Бұл кім? · Бұл не?',
        translit: 'bool keem · bool neh',
        english: 'Who is this? · What is this?',
        body: 'Point to any new object and ask "Бұл не?" — locals love teaching words when you ask curiously in Kazakh.',
      },
      {
        headline: 'Where & When',
        kazakh: 'Қайда? · Қашан кездесеміз?',
        translit: 'ky-DAH · kah-SHAHN kez-deh-seh-MEEZ',
        english: 'Where? · When are we meeting?',
        body: 'Want to ask "From where?": "Қайдан келдіңіз?" (Where did you come from?). Notice -дан ("from") inside Қайдан!',
      },
      {
        headline: 'Why, How & How Much/Many',
        kazakh: 'Неге? · Қалай? · Қанша?',
        translit: 'neh-GEH · kah-LY · kahn-SHAH',
        english: 'Why? · How? · How much / How many?',
        body: 'Everyday hits: "Неге?" (Why?), "Бұл қалай айтылады?" (How is this said?), "Сағат қанша болды?" (What time is it?).',
      },
      {
        headline: 'Yes/No Questions: Ма / Ме / Ба / Бе / Па / Пе',
        kazakh: 'Дәмді ме? · Жақсы ма?',
        translit: 'dem-DEE meh · zhahk-SY mah',
        english: 'Is it delicious? · Is it good?',
        body: 'Never rely only on rising voice — attach -ма/-ме (vowels), -ба/-бе (voiced/з/ж), or -па/-пе (voiceless) at the end!',
      },
    ],
    caption: `Ask anything in Kazakh using these 7 question words — and enjoy one huge perk: Kazakh word order barely changes for questions!

The Big 7 Question Words (Сұрау есімдіктері):
1. Кім? (keem) — Who? -> Ол кім?
2. Не? (neh) — What? -> Бұл не?
3. Қайда? (ky-DAH) — Where? -> Метро қайда?
4. Қашан? (kah-SHAHN) — When? -> Сабақ қашан басталады?
5. Неге? (neh-GEH) — Why? -> Неге кешіктіңіз?
6. Қалай? (kah-LY) — How? -> Қалыңыз қалай?
7. Қанша? / Неше? (kahn-SHAH / neh-SHEH) — How much? / How many?

How to ask ANY Yes/No question:
Add the detached question particle after the last word:
• After vowels & л/р/й/у/м/н/ң -> ма / ме ("Бұл алма ма?" — Is this an apple?)
• After з/ж -> ба / бе ("Қазақша жаз ба?" — Is it summer?)
• After voiceless (к, қ, п, т, с, ш, ф, х) -> па / пе ("Жұмыс көп пе?" — Is there lots of work?)

Drill real conversations and instant AI corrections inside Qazaqsha: qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #KazakhQuestions #LearnKazakh #KazakhGrammar #SpeakKazakh #ҚазақТілі',
  },
  {
    id: 'day-25',
    day: 25,
    title: '4 Timeless Kazakh Proverbs (Мақал-мәтелдер) & Their Deep Meanings',
    format: 'Carousel',
    pillar: 'Culture & Wisdom',
    bestTime: '20:00 Almaty Time',
    hook: 'Steppe philosophy distilled into four poetic Kazakh lines.',
    cta: 'Read full proverbs & cultural stories in B1 Level at qazaqsha.ai.studio.',
    storyPollPrompt: 'What does "Сабыр түбі — сары алтын" praise?',
    storyPollOptions: ['Patience', 'Speed'],
    quizOverride: {
      quizType: 'culture',
      weeklyDayTag: 'Day 25',
      question: 'Complete the famous Kazakh proverb: "Тіл — халықтың ___" (Language is the ___ of the people).',
      kazakhFocus: 'Мақал-мәтелдер',
      options: ['жаны (soul)', 'қысы (winter)', 'базары (market)'],
      correctIndex: 0,
      explanation: '"Тіл — халықтың жаны" ("Language is the soul of the nation") expresses why preserving Kazakh words matters so deeply.',
      difficulty: 'A2',
      category: 'Kazakh Wisdom',
    },
    slides: [
      {
        headline: 'Kazakh Proverbs: Мақал-мәтелдер',
        kazakh: 'Халық даналығы',
        translit: 'khah-LYK dah-nah-ly-GY',
        english: 'Wisdom of the people.',
        body: 'In Kazakh oral tradition, a well-chosen proverb (мақал) carries more weight than a ten-minute lecture.',
      },
      {
        headline: 'Proverb 1 · On Language & Identity',
        kazakh: 'Тіл — халықтың жаны',
        translit: 'teel — khah-lyk-TYNG zhah-NY',
        english: 'Language is the soul of the people.',
        body: 'To learn Kazakh is to step directly into Kazakhstan’s history, humor, poetry, and inner worldview.',
      },
      {
        headline: 'Proverb 2 · On Friendship & Community',
        kazakh: 'Досы көпті жау алмайды',
        translit: 'doh-SY køp-TEE zhow ahl-MY-dy',
        english: 'No foe can defeat one rich in friends.',
        body: 'Full couplet: "Ақылы көпті дау алмайды" — Wisdom settles conflict, and true friendship strengthens community.',
      },
      {
        headline: 'Proverb 3 · On Knowledge & Learning',
        kazakh: 'Оқу — білім бұлағы',
        translit: 'oh-KOO — bee-LEEM boo-lah-GY',
        english: 'Study is the spring of knowledge.',
        body: 'Continues: "Білім — өмір шырағы" (Knowledge is the guiding lamp of life). Quoted in schools across Kazakhstan.',
      },
      {
        headline: 'Proverb 4 · On Patience & Character',
        kazakh: 'Сабыр түбі — сары алтын',
        translit: 'sah-BYR tue-BEE — sah-RY ahl-TYN',
        english: 'At the root of patience lies pure gold.',
        body: 'Remind yourself of this when mastering Kazakh pronunciation or cases — steady daily steps shine brightest!',
      },
    ],
    caption: `Kazakh proverbs (мақал-мәтелдер) weave rhythm, alliteration, and centuries of steppe wisdom into unforgettable lines. Save these 4 classics:

1. Тіл — халықтың жаны.
"Language is the soul of the people."
Why we built Qazaqsha — honoring authentic Kazakh expression.

2. Досы көпті жау алмайды, ақылы көпті дау алмайды.
"No enemy overcomes one with many friends; no dispute defeats one with deep wisdom."

3. Оқу — білім бұлағы, білім — өмір шырағы.
"Learning is the wellspring of knowledge; knowledge is the lantern of life."

4. Сабыр түбі — сары алтын.
"At the depth of patience lies yellow gold."
The finest encouragement for every language learner taking 10 calm minutes a day!

Which of these four proverbs resonates most with your week? Tell us 1, 2, 3, or 4 below!

Explore B1–C1 proverbs, literature, and Abai’s heritage inside Qazaqsha: qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #KazakhProverbs #KazakhWisdom #МақалМәтелдер #LearnKazakh #KazakhCulture',
  },
  {
    id: 'day-26',
    day: 26,
    title: '5 Common Beginner Mistakes in Kazakh — And How Natives Really Say It',
    format: 'Carousel',
    pillar: 'Pronunciation & Accuracy',
    bestTime: '18:00 Almaty Time',
    hook: 'Fix these 5 small habits today and sound twice as natural in Kazakh.',
    cta: 'Check your pronunciation & grammar instantly in Qazaqsha’s Labs.',
    storyPollPrompt: 'Where does the main verb almost ALWAYS sit in a standard Kazakh sentence?',
    storyPollOptions: ['At the very END', 'Right after "I"'],
    quizOverride: {
      quizType: 'mcq',
      weeklyDayTag: 'Day 26',
      question: 'Which sentence uses natural Kazakh SOV (Subject–Object–Verb) word order?',
      kazakhFocus: 'Жиі кететін қателер',
      options: ['Мен қазақша кітап оқимын', 'Мен оқимын кітап қазақша', 'Оқимын мен кітап'],
      correctIndex: 0,
      explanation: 'Standard Kazakh follows Subject (Мен) + Object (қазақша кітап) + Verb (оқимын) at the end!',
      difficulty: 'A2',
      category: 'Accuracy & Fluency',
    },
    slides: [
      {
        headline: 'Level Up Your Kazakh Overnight',
        kazakh: 'Жиі кететін қателер',
        translit: 'zhee-YEE keh-teh-TEEN kah-teh-LER',
        english: '5 subtle beginner habits — and natural fixes.',
        body: 'Avoiding English word-for-word translation immediately makes your Kazakh warm, idiomatic, and clear.',
      },
      {
        headline: 'Mistake 1 · Mixing "Қ" and "К"',
        kazakh: 'Қала (City) vs. Келді (Came)',
        translit: 'kah-LAH (/q/) vs. kel-DEE (/k/)',
        english: 'Deep throat Қ vs. crisp front К.',
        body: 'Pronouncing Қ too softly makes words blur. Slide the back of your tongue gently toward the uvula for Қ.',
      },
      {
        headline: 'Mistake 2 · Translating "I Am Good" Literally',
        kazakh: 'Жақсымын! / Аман-есенмін!',
        translit: 'zhahk-SY-myn / ah-MAHN yeh-sen-MEEN',
        english: 'Attach "-мын/-мін" — never skip personal endings!',
        body: 'Say "Жақсымын, рақмет!" (or "Бәрі жақсы!"). Saying bare "Мен жақсы" sounds incomplete to native ears.',
      },
      {
        headline: 'Mistake 3 · Putting the Verb Too Early',
        kazakh: 'Мен кітап оқимын (S-O-V)',
        translit: 'men kee-TAHP oh-KY-myn',
        english: 'Subject · Object · Verb AT THE END.',
        body: 'Instead of "Мен оқимын кітап" (English order), save the verb for last: "Мен қызықты кітап оқимын."',
      },
      {
        headline: 'Mistake 4 & 5 · Missing "-ма?" & Mixing Сіз/Сен',
        kazakh: 'Сізге ұнай ма? · Біркелкі Сіз',
        translit: 'seez-GEH oo-NY mah',
        english: 'Keep question particles & consistent respect.',
        body: 'Always include "-ма/-ме" in Yes/No questions, and don’t switch from Сіз to Сен mid-sentence with an elder!',
      },
    ],
    caption: `Want your Kazakh to jump from "textbook beginner" to genuinely natural? Watch out for these 5 common habits:

1. Mixing Қ (/q/) and К (/k/)
• Қала (kah-LAH) uses deep uvular Қ; Күз (kuez) uses crisp front К.

2. Dropping personal endings ("Мен жақсы")
• Natural Kazakh attaches -мын/-мін: "Жақсымын, рақмет!" or simply "Бәрі жақсы!"

3. Using English SVO word order
• English: I read a book.
• Kazakh (SOV): Мен кітап оқимын ("I — book — read"). Keep the verb anchored at the end!

4. Asking Yes/No questions without -ма/-ме/-ба/-бе/-па/-пе
• Always tag the particle: "Түсіндіңіз бе?" (Did you understand?), "Дәмді ме?" (Is it tasty?)

5. Mixing Сіз and Сен in the same chat
• If you open with "Сәлеметсіз бе?", stay respectfully with "-ңыз/-ңіз" throughout!

Practice spotting and fixing mistakes interactively inside Qazaqsha’s AI Tutor & Grammar Labs: qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #KazakhTips #LearnKazakh #SpeakKazakh #KazakhGrammar #ҚазақТілі #LanguageMistakes',
  },
  {
    id: 'day-27',
    day: 27,
    title: 'Connect Sentences Like a Native — Және, Бірақ, Өйткені, Сондықтан',
    format: 'Carousel',
    pillar: 'Sentence Fluency',
    bestTime: '18:30 Almaty Time',
    hook: 'Turn short choppy phrases into smooth A2–B1 storytelling.',
    cta: 'Read full connected paragraphs in A2 & B1 Modules on qazaqsha.ai.studio.',
    storyPollPrompt: 'Which connector means "because" in Kazakh?',
    storyPollOptions: ['Өйткені', 'Бірақ'],
    quizOverride: {
      quizType: 'mcq',
      weeklyDayTag: 'Day 27',
      question: 'Choose the right connector: "Ауа райы салқын, ___ күн ашық" (The weather is cool, BUT sunny).',
      kazakhFocus: 'Байланыстырушы сөздер',
      options: ['бірақ', 'өйткені', 'сондықтан'],
      correctIndex: 0,
      explanation: 'Бірақ (bee-RAHK) = But / However. Өйткені = Because. Сондықтан = Therefore.',
      difficulty: 'A2',
      category: 'Sentence Connectors',
    },
    slides: [
      {
        headline: 'Bridge Into Smooth Storytelling',
        kazakh: 'Және · Бірақ · Өйткені',
        translit: 'zheh-NEH · bee-RAHK · øyt-keh-NEE',
        english: 'And · But · Because.',
        body: 'Master four linking words today and immediately speak in full, thoughtful two-clause sentences.',
      },
      {
        headline: '1. "And" / "Also" — Және · Сондай-ақ',
        kazakh: 'Мен шай және бауырсақ жақсы көремін',
        translit: 'men shy zheh-NEH bah-wyr-SAHK zhahk-SY kø-reh-MEEN',
        english: 'I love tea and baursak.',
        body: 'Use "және" between nouns or actions, and "сондай-ақ" (also / moreover) when adding a second complete thought.',
      },
      {
        headline: '2. "But / However" — Бірақ',
        kazakh: 'Қиын, бірақ өте қызықты!',
        translit: 'ky-YN, bee-RAHK ø-TEH ky-zyk-TY',
        english: 'It’s challenging, but very interesting!',
        body: 'Useful daily phrase: "Кешіріңіз, бірақ мен түсінбедім" (Excuse me, but I didn’t understand).',
      },
      {
        headline: '3. "Because" vs. "Therefore"',
        kazakh: 'Өйткені · Сондықтан',
        translit: 'øyt-keh-NEE · sohn-dyk-TAHN',
        english: 'Because (reason) · Therefore (result).',
        body: 'Notice the pair: "Мен күн сайын оқимын, өйткені маған қазақ тілі ұнайды" — reason follows өйткені!',
      },
      {
        headline: 'Put All Four Together in One Paragraph!',
        kazakh: 'Мен қазақша үйренемін, өйткені...',
        translit: 'Full A2 Fluency Bridge',
        english: 'I study Kazakh because I love the culture — it’s new, but I practice daily, so I’m improving!',
        body: '"Мен қазақша үйренемін, өйткені мәдениеті ұнайды. Сөздер жаңа, бірақ күн сайын оқимын, сондықтан сөйлей бастадым!"',
      },
    ],
    caption: `Ready to move beyond isolated vocabulary into real flowing Kazakh? These four connectors instantly elevate your speaking from A1 to A2–B1:

1. Және (zheh-NEH) — And / Сондай-ақ — Also
• Мен Алматыны және Астананы жақсы көремін. (I love Almaty and Astana.)

2. Бірақ (bee-RAHK) — But / However
• Мен жаңа үйреніп жүрмін, бірақ түсінемін! (I am still learning, but I understand!)

3. Өйткені (øyt-keh-NEE) — Because (explains the reason)
• Мен шай ішемін, өйткені күн салқын. (I’m drinking tea because it’s chilly.)

4. Сондықтан (sohn-dyk-TAHN) — Therefore / So (gives the outcome)
• Бүгін демалыс, сондықтан тауға барамыз! (Today is a day off, so we’re going to the mountains!)

Mini challenge: Write ONE sentence in the comments using "бірақ" or "өйткені" in Kazakh!

Explore full reading passages & grammar drills inside Qazaqsha: qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #KazakhFluency #LearnKazakh #KazakhGrammar #A2Kazakh #ҚазақТілі #Storytelling',
  },
  {
    id: 'day-28',
    day: 28,
    title: 'Symbols of Kazakh Heritage — Dombra, Shanyrak, Yurt & Oyu-Örnek',
    format: 'Carousel',
    pillar: 'Culture & Heritage',
    bestTime: '19:00 Almaty Time',
    hook: 'Discover the cultural soul behind four treasured Kazakh words.',
    cta: 'Explore Kazakh Heritage & Cultural Lessons inside Qazaqsha.',
    storyPollPrompt: 'What is the wooden crown at the top of a Kazakh yurt called?',
    storyPollOptions: ['Шаңырақ', 'Домбыра'],
    quizOverride: {
      quizType: 'culture',
      weeklyDayTag: 'Day 28',
      question: 'Which traditional Kazakh instrument has two strings and performs solo compositions called "күй"?',
      kazakhFocus: 'Ұлттық мұра',
      options: ['Домбыра', 'Қобыз', 'Сыбызғы'],
      correctIndex: 0,
      explanation: 'Домбыра (dombra) is Kazakhstan’s iconic two-stringed lute; solo instrumental pieces are called күй (kui).',
      difficulty: 'A1',
      category: 'Cultural Heritage',
    },
    slides: [
      {
        headline: 'Living Symbols of the Steppe',
        kazakh: 'Ұлттық мұра',
        translit: 'oolt-TYK moo-RAH',
        english: 'National cultural heritage.',
        body: 'Language preserves what a nation treasures most. Learn the authentic Kazakh words behind four timeless icons.',
      },
      {
        headline: 'The Two-Stringed Voice: Домбыра',
        kazakh: 'Нағыз қазақ — домбыра!',
        translit: 'nah-GYZ kah-ZAHK — dohm-by-RAH',
        english: 'Dombra & Kui (instrumental steppe storytelling).',
        body: 'The dombra tells centuries of nomadic emotion without a single lyric — celebrated annually on National Dombra Day.',
      },
      {
        headline: 'The Sacred Crown: Киіз үй · Шаңырақ',
        kazakh: 'Шаңырағың биік болсын!',
        translit: 'shah-ngy-rah-GYNG bee-YEEK bohl-SYN',
        english: 'Yurt · Shanyrak ("May your home’s hearth rise high!").',
        body: 'Шаңырақ is the bent birch crown atop a yurt — letting in sunlight and symbolizing family continuity across generations.',
      },
      {
        headline: 'Visual Language: Ою-өрнек',
        kazakh: 'Ою-өрнек · Қошқар мүйіз',
        translit: 'oh-YOO ør-NEK',
        english: 'Traditional Kazakh ornamental art.',
        body: 'Every swirling motif on carpets (сырмақ) and robes tells a wish for harmony, abundance, and protection.',
      },
    ],
    caption: `Every Kazakh cultural icon carries centuries of poetry in its very name:

1. Домбыра (dohm-by-RAH) & Күй (kuey)
Kazakhstan’s beloved two-stringed lute. Famous saying by poet Qadyr Myrza Ali: "Нағыз қазақ — қазақ емес, нағыз қазақ — домбыра!" ("The true soul of a Kazakh is expressed through the dombra.")

2. Киіз үй (kee-EEZ uey) & Шаңырақ (shah-ngy-RAHK)
Literally "felt house" (yurt) crowned by the Шаңырақ — the circular wooden skylight uniting family, heaven, and hearth. Traditional wedding & housewarming blessing: "Шаңырағың биік болсын!" (May your family home stand tall!).

3. Ою-өрнек (oh-YOO ør-NEK)
Intricate geometric & horn patterns like Қошқар мүйіз (ram’s horn motif) woven into textiles, jewelry, and even Qazaqsha’s own editorial borders!

Dive deeper into Kazakh heritage, music, and cultural readings inside Qazaqsha: qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #Dombra #Shanyrak #KazakhHeritage #OyuOrnek #LearnKazakh #KazakhstanCulture',
  },
  {
    id: 'day-29',
    day: 29,
    title: 'Real-World 3-Minute Kazakh Dialogue Script — First Meeting & Tea',
    format: 'Carousel',
    pillar: 'Real-Life Dialogues',
    bestTime: '18:00 Almaty Time',
    hook: 'Read and act out a full 8-line natural Kazakh conversation from start to goodbye.',
    cta: 'Practice this role-play live with voice audio inside Qazaqsha’s Conversation Lab.',
    storyPollPrompt: 'How do you say "Nice to meet you!" in Kazakh?',
    storyPollOptions: ['Танысқаныма қуаныштымын!', 'Қайырлы түн!'],
    quizOverride: {
      quizType: 'mcq',
      weeklyDayTag: 'Day 29',
      question: 'Translate the warm conversation line: "Мен қазақша жаңа үйреніп жүрмін."',
      kazakhFocus: 'Нағыз диалог',
      options: [
        'I have just started learning Kazakh',
        'I am going to the market tomorrow',
        'Could you bring the menu?',
      ],
      correctIndex: 0,
      explanation: 'Жаңа = newly/just, үйреніп жүрмін = am in the process of learning!',
      difficulty: 'A2',
      category: 'Real-Life Dialogues',
    },
    slides: [
      {
        headline: 'Full Real-Life Dialogue Practice',
        kazakh: 'Танысу диалогі',
        translit: 'tah-ny-SOO dee-ah-loh-GEE',
        english: 'Act out both roles aloud twice!',
        body: 'Combine greetings, politeness (Сіз), origin (-дан/-нан), tea hospitality, and study goals in one smooth scene.',
      },
      {
        headline: 'Lines 1–2 · Warm Greeting & Names',
        kazakh: 'Сәлеметсіз бе! Менің атым — Алия.',
        translit: 'seh-leh-met-SEEZ beh! meh-NEENG ah-TYM — ah-lee-YAH',
        english: 'A: Hello! My name is Aliya. B: Nice to meet you!',
        body: 'Reply politely: "Сәлеметсіз бе! Менің атым — Дэниел. Танысқаныма өте қуаныштымын!"',
      },
      {
        headline: 'Lines 3–4 · Where Are You From?',
        kazakh: 'Қай жақтан келдіңіз?',
        translit: 'ky zhahk-TAHN kel-dee-NGEEZ',
        english: 'A: Where are you from? B: I came from Toronto.',
        body: 'Reply: "Мен Торонтодан келдім. Маған Алматы өте ұнайды!" (I came from Toronto. I really love Almaty!).',
      },
      {
        headline: 'Lines 5–6 · Talking About Kazakh & Tea',
        kazakh: 'Қазақша жақсы сөйлейсіз екен!',
        translit: 'kah-zahk-SHAH zhahk-SY søy-ley-SEEZ eh-KEN',
        english: 'A: You speak Kazakh well! B: Thank you, I’m still learning.',
        body: 'Reply modestly: "Рақмет! Мен Qazaqsha арқылы күн сайын үйреніп жүрмін. Сүтті шай ішесіз бе?"',
      },
      {
        headline: 'Lines 7–8 · Grateful Farewell',
        kazakh: 'Әрине, рақмет! Көріскенше!',
        translit: 'eh-ree-NEH, rahk-MET! kø-rees-ken-SHEH',
        english: 'A: Of course, thank you! B: See you soon — safe travels!',
        body: 'Close cleanly with "Сау болыңыз! Ақ жол!" — and notice how effortlessly everything from Weeks 1–4 fits together!',
      },
    ],
    caption: `Save this complete 8-line Kazakh dialogue script and practice reading BOTH roles out loud (A & B):

👩🏻‍🏫 A (Aliya): Сәлеметсіз бе! Менің атым — Алия. Сіздің атыңыз кім?
(Hello! My name is Aliya. What is your name?)

🧑🏽‍💻 B (Daniel): Сәлеметсіз бе! Менің атым — Дэниел. Танысқаныма өте қуаныштымын!
(Hello! My name is Daniel. Very nice to meet you!)

👩🏻‍🏫 A: Қай жақтан келдіңіз?
(Where are you from?)

🧑🏽‍💻 B: Мен Торонтодан келдім. Маған Алматы өте ұнайды, өйткені таулары әдемі әрі адамдары қонақжай!
(I came from Toronto. I really like Almaty because its mountains are beautiful and its people are hospitable!)

👩🏻‍🏫 A: Ой, қазақша жақсы сөйлейсіз екен!
(Oh, you speak Kazakh well!)

🧑🏽‍💻 B: Көп рақмет! Мен Qazaqsha арқылы жаңа үйреніп жүрмін. Сүтті шай ішесіз бе?
(Thank you! I am just learning through Qazaqsha. Would you like tea with milk?)

👩🏻‍🏫 A: Иә, қуана-қуана! Рақмет!
(Yes, gladly! Thank you!)

🧑🏽‍💻 B: Сау болыңыз, көріскенше!
(Goodbye, see you soon!)

Practice speaking dialogues like this with real-time AI feedback at qazaqsha.ai.studio.`,
    hashtags:
      '#Qazaqsha #KazakhDialogue #SpeakKazakh #LearnKazakh #Almaty #ҚазақТілі #ConversationPractice',
  },
  {
    id: 'day-30',
    day: 30,
    title: '30-Day Kazakh Milestone — Final Check Quiz & Your Path to C1 Fluency',
    format: 'Carousel',
    pillar: 'Milestone & Roadmap',
    bestTime: '18:00 Almaty Time',
    hook: 'Test yourself on 3 quick questions from Days 01–30 and map your next step!',
    cta: 'Take the free Kazakh Placement Test & unlock A1–C1 at qazaqsha.ai.studio.',
    storyPollPrompt: '30 Days Complete! How do you feel about your Kazakh journey?',
    storyPollOptions: ['Ready for A2–B1!', 'Reviewing & loving it!'],
    quizOverride: {
      quizType: 'mcq',
      weeklyDayTag: 'Day 30 Finale',
      question: 'Final 30-Day Challenge: Which sentence correctly says "I am going home from work"?',
      kazakhFocus: '30 күн · Нәтиже',
      options: [
        'Мен жұмыстан үйге барамын',
        'Мен жұмысқа үйде барамын',
        'Мен жұмыста үйден барамын',
      ],
      correctIndex: 0,
      explanation: 'жұмыс + -тан (from work) -> үй + -ге (to home) -> барамын (I am going)! Vowel Harmony + Cases mastered!',
      difficulty: 'A2',
      category: '30-Day Review',
    },
    slides: [
      {
        headline: '30 Days of Living Kazakh!',
        kazakh: 'Құттықтаймыз! 30 күн!',
        translit: 'koot-tyk-TY-myz! oh-TYZ kuen',
        english: 'Congratulations — 30 days complete!',
        body: 'Look how far you’ve traveled: 42-letter sounds, Сіз/Сен, numbers to millions, cases, verbs, proverbs, and full dialogues!',
      },
      {
        headline: 'Your 30-Day Quick Self-Check',
        kazakh: 'Өзіңді тексер!',
        translit: 'ø-zeeng-DEE tek-SER',
        english: '1. Plural of Қала?  2. Reply to Рақмет?  3. "From Almaty"?',
        body: 'Pause for 10 seconds and speak all three answers aloud before swiping to the reveal card!',
      },
      {
        headline: 'Check Your Answers!',
        kazakh: 'Қалалар · Оқасы жоқ · Алматыдан',
        translit: 'kah-lah-LAHR · oh-kah-SY zhohk · ahl-mah-ty-DAHN',
        english: 'Cities · You’re welcome · From Almaty.',
        body: 'Scored 3/3? Жарайсыз! Missed one? Every review rep locks Vowel Harmony and cases deeper into long-term memory.',
      },
      {
        headline: 'The 10-Minute Daily Fluency Formula',
        kazakh: 'Күн сайын 10 минут',
        translit: 'kuen sy-YN ohn mee-NOOT',
        english: 'Listen · Repeat · Flashcards · Dialogue.',
        body: 'Pair Qazaqsha’s Spaced Repetition deck with Slow/Normal native audio and short daily AI Tutor chats.',
      },
      {
        headline: 'Continue From A1 to Certified C1',
        kazakh: 'Say It the Kazakh Way.',
        translit: 'qazaqsha.ai.studio',
        english: 'A Living Language. A Clear Path.',
        body: 'Take the free Placement Test, finish A1–C1 modules, and earn your QR-verified Qazaqsha Certificate. Сәттілік!',
      },
    ],
    caption: `30 days ago, we began with one warm word: Сәлем!
Look at everything you now understand inside the Kazakh language:

✓ Signature sounds (Ә, Ғ, Қ, Ң, Ө, Ұ, Ү, Һ, І)
✓ Respectful vs. casual speech (Сіз vs. Сен)
✓ Vowel Harmony (Үндестік заңы) & 4 essential cases (-да, -ға, -дан, -ның)
✓ Real-life dialogues for cafés, Green Bazaar, taxis & directions
✓ Core verbs across Present & Past (-ды/-ді/-ты/-ті)
✓ Proverb wisdom, hospitality etiquette & a full 8-turn introduction

Quick 3-Question Review (comment your score out of 3!):
1. What is the plural of Қала (city)?
2. How do you warmly reply to "Рақмет!"?
3. How do you say "from Almaty"?

(Answers are on Slide 3!)

Your journey doesn’t stop at Day 30 — continue free inside Qazaqsha:
• Take the CEFR Placement Test
• Study 50 complete A1–C1 modules with Slow & Normal audio
• Unlock Spaced Repetition flashcards & AI Kazakh Tutor practice
• Earn QR-verified proficiency certificates at qazaqsha.ai.studio.

Сау болыңыз, сәттілік! — Say It the Kazakh Way.`,
    hashtags:
      '#Qazaqsha #30DaysOfKazakh #LearnKazakh #KazakhLanguage #A1toC1 #ҚазақТілі #Kazakhstan',
  },
];
