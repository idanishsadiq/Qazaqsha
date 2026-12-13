import type { GrammarTopic } from '../types';

export const GRAMMAR_TOPICS: GrammarTopic[] = [
  {
    id: 'vowel-harmony',
    level: 'A1',
    title: 'Kazakh Vowel Harmony (Үндестік заңы)',
    summary: 'Suffixes match the front or back vowel quality of the root word.',
    explanation:
      'Kazakh splits vowels into Back (жуан: а, о, ұ, ы) and Front (жіңішке: ә, ө, ү, і, е). Almost every Kazakh suffix comes in back and front pairs. If the last syllable of a word has a back vowel, attach the back suffix. If it has a front vowel, attach the front suffix.',
    pattern: 'Back stem vowel (а, о, ұ, ы) → back suffix (-лар, -да, -ға) | Front stem vowel (ә, ө, ү, і, е) → front suffix (-лер, -де, -ге)',
    examples: [
      { kz: 'қала + лар = қалалар', breakdown: 'қала (city, back "а") + лар (plural)', en: 'cities' },
      { kz: 'үй + лер = үйлер', breakdown: 'үй (house, front "ү") + лер (plural)', en: 'houses' },
      { kz: 'мектеп + те = мектепте', breakdown: 'мектеп (school, front "е") + те (locative)', en: 'at school' },
    ],
    mistake:
      'English speakers often memorize only one suffix form (like "-лар") and attach it to front-vowel words (*үйлар is incorrect; it must be үйлер).',
    quiz: [
      {
        type: 'suffix',
        prompt: 'Choose the correct plural ending for "кітап" (book — last vowel "а" is back):',
        stem: 'кітап',
        options: ['-лар', '-лер', '-тар', '-тер'],
        correct: '-тар',
        explanation: 'Last vowel "а" is back, and final consonant "п" is voiceless, so we use -тар → кітаптар.',
      },
      {
        type: 'suffix',
        prompt: 'Choose the correct plural ending for "көше" (street — last vowel "е" is front):',
        stem: 'көше',
        options: ['-лар', '-лер', '-дар', '-дер'],
        correct: '-лер',
        explanation: 'Көше ends in a front vowel "е", so it takes the front plural suffix -лер → көшелер.',
      },
    ],
  },
  {
    id: 'personal-demonstrative-pronouns',
    level: 'A1',
    title: 'Personal & Demonstrative Pronouns',
    summary: 'Distinguishing informal "сен", polite "сіз", gender-free "ол", and "бұл / мынау / ол".',
    explanation:
      'Kazakh has two singular "you" pronouns: "сен" (informal—friends, children, younger family) and "сіз" (polite/formal—strangers, elders, teachers, colleagues). Plural is "сендер" (informal) or "сіздер" (formal). Kazakh has NO grammatical gender: "ол" means he, she, AND it. Demonstratives are бұл / мынау (this, near) and анау / ол (that, farther).',
    pattern: 'Мен (I) · Сен / Сіз (you) · Ол (he/she/it) · Біз (we) · Сендер / Сіздер (you pl.) · Олар (they)',
    examples: [
      { kz: 'Мен студентпін.', breakdown: 'Мен (I) + студент (student) + пін (1sg ending)', en: 'I am a student.' },
      { kz: 'Сіз мұғалімсіз бе?', breakdown: 'Сіз (you polite) + мұғалім + сіз (2sg polite) + бе (?)', en: 'Are you a teacher?' },
      { kz: 'Бұл — менің досым.', breakdown: 'Бұл (this) + менің (my) + дос-ым (friend-my)', en: 'This is my friend.' },
    ],
    mistake:
      'Using "сен" with older strangers or professors sounds impolite in Kazakhstan. When unsure, always start with "Сіз".',
    quiz: [
      {
        type: 'mcq',
        prompt: 'Which pronoun would you use when politely asking a university professor a question?',
        options: ['Сен', 'Сіз', 'Ол', 'Олар'],
        correct: 'Сіз',
        explanation: 'Сіз is the polite singular "you" used for elders, teachers, and strangers.',
      },
    ],
  },
  {
    id: 'nouns-plurals-suffixes',
    level: 'A1',
    title: 'Nouns, Plurals & Word Formation Suffixes',
    summary: 'Six plural variants (-лар/-лер/-дар/-дер/-тар/-тер) and consonant assimilation.',
    explanation:
      'To make a noun plural, pick the ending based on BOTH vowel harmony (back vs front) and the final sound of the stem: vowels & р, у, й take -лар/-лер; м, н, ң, ж, з, л take -дар/-дер; voiceless consonants (п, ф, к, қ, т, с, ш, щ, х, ц, ч) and б, в, г, д take -тар/-тер. Remember: after numbers (екі, үш, бес), nouns stay singular!',
    pattern: 'дос + тар = достар (friends) · қала + лар = қалалар (cities) · екі дос (two friends — singular!)',
    examples: [
      { kz: 'студент + тер = студенттер', breakdown: 'т (voiceless) + е (front) → -тер', en: 'students' },
      { kz: 'адам + дар = адамдар', breakdown: 'м (sonorant) + а (back) → -дар', en: 'people' },
      { kz: 'бес кітап', breakdown: 'number + singular noun (no -тар!)', en: 'five books' },
    ],
    mistake:
      'Adding a plural ending after a number (*бес кітаптар) is ungrammatical in Kazakh; use бес кітап.',
    quiz: [
      {
        type: 'mcq',
        prompt: 'How do you correctly say "four students"?',
        options: ['төрт студент', 'төрт студенттер', 'төрттер студент', 'студент төрт'],
        correct: 'төрт студент',
        explanation: 'After numbers, Kazakh nouns always remain in the singular.',
      },
    ],
  },
  {
    id: 'possessives-adjectives-adverbs',
    level: 'A2',
    title: 'Possessive Forms, Adjectives & Adverbs',
    summary: 'Expressing "my/your/his" and placing descriptive modifiers before nouns or verbs.',
    explanation:
      'Possessive endings attach directly to the noun: -(ы)м (my), -(ы)ң (your inf.), -(ы)ңыз (your formal), -(с)ы/-(с)і (his/her/its), -(ы)мыз (our). Voiceless final consonants п, қ, к soften to б, ғ, г before vowel suffixes (кітап → кітабым). Adjectives and adverbs never change for gender or plural and precede the word they modify.',
    pattern: 'кітабым (my book) · атыңыз (your polite name) · жақсы кітап (good book) · тез сөйлеу (speak fast)',
    examples: [
      { kz: 'Менің атым — Айдана.', breakdown: 'ат (name) + ым (my)', en: 'My name is Aidana.' },
      { kz: 'Ол қазақша жақсы сөйлейді.', breakdown: 'жақсы (adverb: well) before сөйлейді (speaks)', en: 'He/she speaks Kazakh well.' },
    ],
    mistake:
      'Forgetting consonant voicing: кітап + ым becomes кітабым (not *кітапым), and балық + ым becomes балығым.',
    quiz: [
      {
        type: 'mcq',
        prompt: 'What happens to "кітап" (book) when adding "-ым" (my)?',
        options: ['кітапым', 'кітабым', 'кітаптым', 'кітапім'],
        correct: 'кітабым',
        explanation: 'Final voiceless "п" voices to "б" before a vowel suffix → кітабым.',
      },
    ],
  },
  {
    id: 'word-order-questions-negation',
    level: 'A1',
    title: 'Word Order, Questions & Negation',
    summary: 'Verb-final sentences (SOV), separate question particles, and verb/noun negation.',
    explanation:
      'Kazakh sentences follow Subject–Object–Verb (SOV) order. Yes/No questions place the particle "ма/ме, ба/бе, па/пе" as a SEPARATE word at the end. Verb negation attaches "-ма/-ме, -ба/-бе, -па/-пе" directly after the verb stem. Noun/adjective negation uses "емес" + personal ending.',
    pattern: 'S + O + V · Question: ... + ма/ме/ба/бе/па/пе? · Verb Neg: Stem + ма/ме + tense + person · Noun Neg: Noun + емес + person',
    examples: [
      { kz: 'Мен шай ішемін.', breakdown: 'Мен (I) + шай (tea) + іш-е-мін (drink)', en: 'I drink tea.' },
      { kz: 'Сіз шай ішесіз бе?', breakdown: 'Сіз + шай + ішесіз + бе (question particle)', en: 'Do you drink tea?' },
      { kz: 'Мен кофе ішпеймін.', breakdown: 'іш + пе (neg) + й (pres) + мін (I)', en: 'I do not drink coffee.' },
      { kz: 'Мен дәрігер емеспін.', breakdown: 'дәрігер + емес (not) + пін (I)', en: 'I am not a doctor.' },
    ],
    mistake:
      'Remember to write question particles (ба, бе, ма, ме, па, пе) as a separate word with a space before them, whereas verb negation suffixes attach directly to the verb stem.',
    quiz: [
      {
        type: 'mcq',
        prompt: 'Which Kazakh sentence correctly says "I am not a student"?',
        options: ['Мен студент ма емес.', 'Мен студент емеспін.', 'Мен емес студент.', 'Мен студентпеймін.'],
        correct: 'Мен студент емеспін.',
        explanation: 'Nouns are negated with "емес" carrying the personal ending (-пін for Мен).',
      },
    ],
  },
  {
    id: 'verbs-tenses',
    level: 'A2',
    title: 'Verb Conjugation: Present, Past & Future',
    summary: 'Habitual present/future (-а/-е/-й), progressive (-ып отыр/жүр/тұр), past (-ды/-ді), and intention (-мақшы).',
    explanation:
      'Remove "-у" from the infinitive (бару → бар, оқу → оқы) to find the verb stem. Add -а/-е/-й + personal ending for habitual present or near future (барамын). Use -ып/-іп/-п + auxiliary (отыр/тұр/жүр/жатыр) for actions happening right now (оқып отырмын). Add -ды/-ді/-ты/-ті + personal ending for definite past (бардым).',
    pattern: 'барамын (I go / will go) · оқып отырмын (I am reading now) · бардым (I went) · бармақшымын (I intend to go)',
    examples: [
      { kz: 'Кеше киноға бардым.', breakdown: 'бар (go) + ды (past) + м (I)', en: 'Yesterday I went to the cinema.' },
      { kz: 'Қазір кітап оқып отырмын.', breakdown: 'оқы-п (reading) + отыр-мын (progressive aux)', en: 'I am reading a book right now.' },
    ],
    mistake:
      'Confusing "мен барамын" (general/future: I go / will go) with "мен барып жатырмын" (in progress right now: I am on my way).',
    quiz: [
      {
        type: 'mcq',
        prompt: 'What does "Мен кеше үйге бардым" mean?',
        options: ['I will go home tomorrow', 'I went home yesterday', 'I am at home', 'I am not going home'],
        correct: 'I went home yesterday',
        explanation: 'кеше (yesterday) + бар-ды-м (went, 1sg past).',
      },
    ],
  },
  {
    id: 'seven-cases',
    level: 'B1',
    title: 'The Seven Kazakh Cases (Жеті септік)',
    summary: 'How Kazakh nouns show direction, location, possession, and object roles via suffixes.',
    explanation:
      'Instead of English prepositions ("to", "in", "from", "with"), Kazakh attaches case endings directly to nouns: 1. Nominative (bare stem), 2. Genitive (-ның/-нің, of), 3. Dative (-ға/-ге/-қа/-ке, to/for), 4. Accusative (-ны/-ні/-ды/-ді/-ты/-ті, definite object), 5. Locative (-да/-де/-та/-те, in/at/on), 6. Ablative (-дан/-ден/-тан/-тен, from/than), 7. Instrumental (-мен/-бен/-пен, with/by).',
    pattern: 'Қала (city) → Қаланың → Қалаға → Қаланы → Қалада → Қаладан → Қаламен',
    examples: [
      { kz: 'Мен Алматыда тұрамын.', breakdown: 'Алматы + да (Locative = in Almaty)', en: 'I live in Almaty.' },
      { kz: 'Біз дүкенге барамыз.', breakdown: 'дүкен + ге (Dative = to the shop)', en: 'We are going to the shop.' },
      { kz: 'Астанадан келдім.', breakdown: 'Астана + дан (Ablative = from Astana)', en: 'I came from Astana.' },
      { kz: 'Автобуспен барамын.', breakdown: 'автобус + пен (Instrumental = by bus)', en: 'I am going by bus.' },
    ],
    mistake:
      'Instrumental case (-мен/-бен/-пен) is the one case that NEVER undergoes vowel harmony—it always keeps front "е", even after back-vowel words like "автобуспен" or "пойызбен".',
    quiz: [
      {
        type: 'suffix',
        prompt: 'Say "in the university" (университет + Locative):',
        stem: 'университет',
        options: ['-да', '-де', '-та', '-те'],
        correct: '-те',
        explanation: 'Final vowel "е" is front and final consonant "т" is voiceless → -те (университетте).',
      },
      {
        type: 'suffix',
        prompt: 'Say "to the city" (қала + Dative):',
        stem: 'қала',
        options: ['-ға', '-ге', '-қа', '-ке'],
        correct: '-ға',
        explanation: 'Қала ends in a back vowel "а" → Dative is -ға (қалаға).',
      },
    ],
  },
  {
    id: 'postpositions-complex',
    level: 'B1',
    title: 'Postpositions & Complex Sentences',
    summary: 'Using кейін, бұрын, туралы, үшін and joining clauses with өйткені, бірақ, -ған/-ген.',
    explanation:
      'Kazakh places relational words AFTER nouns (postpositions): сабақтан кейін (after class), таңертеңнен бұрын (before morning), кітап туралы (about the book), сіз үшін (for you). Notice "кейін" and "бұрын" require Ablative (-дан/-тан) on the noun! Complex sentences connect clauses with және (and), бірақ (but), өйткені (because), or pre-nominal participles (-ған/-ген).',
    pattern: 'Noun + Ablative + кейін/бұрын · Clause 1, өйткені Clause 2 · Мен оқыған кітап (the book I read)',
    examples: [
      { kz: 'Сабақтан кейін кездесеміз.', breakdown: 'сабақ + тан (Abl) + кейін (after)', en: 'We will meet after class.' },
      { kz: 'Мен оқыған кітап қызықты.', breakdown: 'оқы + ған (that I read) + кітап', en: 'The book that I read is interesting.' },
    ],
    mistake:
      'English speakers often put "after" before the noun (*кейін сабақ). In Kazakh it always follows the noun with Ablative: сабақтан кейін.',
    quiz: [
      {
        type: 'mcq',
        prompt: 'How do you say "after work" (жұмыс = work)?',
        options: ['кейін жұмыс', 'жұмыстан кейін', 'жұмысқа кейін', 'жұмыста кейін'],
        correct: 'жұмыстан кейін',
        explanation: 'кейін follows the noun and requires Ablative (-тан after voiceless с).',
      },
    ],
  },
  {
    id: 'participles-relative-clauses',
    level: 'B2',
    title: 'Participles & Relative Clauses (-ған/-ген, -атын/-етін)',
    summary: 'Replace "which / that / who" clauses by placing verb participles before nouns.',
    explanation:
      'Kazakh has no "which/who/that" relative pronouns at the start of clauses. Instead, turn the describing verb into a participle and place the whole clause right BEFORE the noun: -ған/-ген/-қан/-кен marks past/completed description, while -атын/-етін/-йтын/-йтін marks habitual or future description.',
    pattern: '[Subject + Object + Verb-ған/атын] + Head Noun · Кеше келген дос (the friend who arrived yesterday)',
    examples: [
      { kz: 'Мен оқыған мақала өте маңызды.', breakdown: 'оқы + ған (that I read) + мақала (article)', en: 'The article that I read is very important.' },
      { kz: 'Ертең келетін қонақтар Алматыдан.', breakdown: 'кел + етін (who will come) + қонақтар', en: 'The guests who are arriving tomorrow are from Almaty.' },
      { kz: 'Қазақша сөйлейтін студенттер көбейді.', breakdown: 'сөйле + йтін (who speak) + студенттер', en: 'Students who speak Kazakh have increased.' },
    ],
    mistake:
      'Never put the describing clause AFTER the noun (*кітап мен оқыған is non-standard in neutral prose); the modifier always precedes the head noun.',
    quiz: [
      {
        type: 'suffix',
        prompt: 'Complete "the city that I saw": мен көр___ қала',
        stem: 'көр',
        options: ['-ген', '-ған', '-етін', '-да'],
        correct: '-ген',
        explanation: 'Көр has front vowel ө and voiced consonant р, so the past participle is -ген (көрген).',
      },
    ],
  },
  {
    id: 'gerunds-converbs',
    level: 'B2',
    title: 'Converbs & Clause Chaining (-ып/-іп/-п, -ғалы/-гелі)',
    summary: 'Chain sequential actions cleanly without repeating tense suffixes on every verb.',
    explanation:
      'Converbs (көсемше) link actions in one smooth sentence. Add -ып/-іп/-п to earlier verbs and put the main tense/person ending ONLY on the final verb! Use -ғалы/-гелі for "since [event]" or "with the purpose of", and -май/-мей for "without doing X".',
    pattern: 'Verb1-ып/іп/п + Verb2-tense-person · Оқып, түсінді (read and understood) · Келе салысымен (as soon as X arrived)',
    examples: [
      { kz: 'Дүкенге барып, жаңа нан сатып алдым.', breakdown: 'бар-ып (going) + сатып ал-ды-м (bought)', en: 'I went to the shop and bought fresh bread.' },
      { kz: 'Астанаға келгелі үш ай болды.', breakdown: 'кел + гелі (since coming)', en: 'It has been three months since I came to Astana.' },
      { kz: 'Асықпай сөйлеңіз.', breakdown: 'асық + пай (without rushing)', en: 'Please speak without rushing.' },
    ],
    mistake:
      'Repeating full past tense endings on every sequential verb sounds choppy; Kazakh naturally stacks -ып/-іп converbs before one final finite verb.',
    quiz: [
      {
        type: 'mcq',
        prompt: 'In "Шай ішіп, сабақ оқыдым", what does "ішіп" convey?',
        options: ['A future wish', 'A completed prior action ("drank tea and then studied")', 'Negation', 'Plurality'],
        correct: 'A completed prior action ("drank tea and then studied")',
        explanation: '-іп links the first action seamlessly to the final main verb оқыдым.',
      },
    ],
  },
  {
    id: 'verb-voices-passive-causative',
    level: 'B2',
    title: 'Verb Voices: Passive & Causative (Етіс түрлері)',
    summary: 'Expressing "was done" (-ыл/-іл/-н) and "made/had someone do" (-дыр/-дір/-т).',
    explanation:
      'Kazakh changes a verb’s voice with compact suffixes directly on the stem: Passive (-ыл/-іл/-л, or -ын/-ін after л) shifts focus to the result (жазылды — was written). Causative (-дыр/-дір/-тыр/-тір or -т after vowels) means causing or helping someone else do the action (түсіндірді — explained / made clear).',
    pattern: 'жазу (write) → жазылды (was written) · білу (know) → білдіру (express/notify) · түсіну → түсіндіру (explain)',
    examples: [
      { kz: 'Келісімшартқа қол қойылды.', breakdown: 'қой (put) + ыл (passive) + ды (past)', en: 'The contract was signed.' },
      { kz: 'Ұйымдастырушылар қонақтарды шақыртты.', breakdown: 'шақыр (invite) + т (causative) + ты (past)', en: 'The organizers had the guests invited.' },
    ],
    mistake:
      'When using passive verbs, the topic being acted upon stays in Nominative, not Accusative (*кітапты жазылды is incorrect; say кітап жазылды).',
    quiz: [
      {
        type: 'mcq',
        prompt: 'What does "Мақала кеше жарияланды" mean?',
        options: ['I wrote the article yesterday', 'The article was published yesterday', 'Publish the article', 'We will publish an article'],
        correct: 'The article was published yesterday',
        explanation: 'жарияла (publish) + н (passive) + ды (past) = was published.',
      },
    ],
  },
  {
    id: 'conditional-mood',
    level: 'B2',
    title: 'Conditional Mood (-са/-се) & Nuanced Requests',
    summary: 'Forming real and hypothetical "if / when" clauses and polite suggestions.',
    explanation:
      'Attach -са/-се + short personal endings (-м, -ң, -ңыз, -қ/-к) to build conditional clauses: "Егер уақытыңыз болса" (If you have time). Pair -са/-се with "екен" or "болар еді" to make polite hypothetical wishes ("It would be great if...").',
    pattern: 'Егер + Stem + са/се + person, Result clause · ...са екен (I wish...) · ...са бола ма? (May I / What if...?)',
    examples: [
      { kz: 'Егер мүмкіндік болса, жобаны талқылайық.', breakdown: 'бол (be) + са (if)', en: 'If there is an opportunity, let’s discuss the project.' },
      { kz: 'Ертең ауа райы ашық болса екен!', breakdown: 'бол-са екен (wish)', en: 'If only the weather would be clear tomorrow!' },
    ],
    mistake:
      'Using full possessive-style endings (-мын) instead of short conditional endings (-м) on -са/-се (*барсамын is wrong; use барсам).',
    quiz: [
      {
        type: 'suffix',
        prompt: 'Form "if we speak": сөйле + ___ + к',
        stem: 'сөйле',
        options: ['-се', '-са', '-де', '-ді'],
        correct: '-се',
        explanation: 'Front-vowel verb stem сөйле takes conditional -се → сөйлесек.',
      },
    ],
  },
  {
    id: 'evidential-reported-speech',
    level: 'C1',
    title: 'Evidentiality (екен) & Reported Speech (деп)',
    summary: 'Conveying newly realized facts, hearsay, and embedded quotes naturally.',
    explanation:
      'Kazakh marks how you know information. "Екен" expresses realization, surprise, or indirect discovery ("turns out / apparently"). For reported speech or thoughts, place the quoted/paraphrased clause BEFORE "деп" + reporting verb (айтты, ойлаймын, хабарлады).',
    pattern: 'Clause + екен (turns out!) · [Quoted/Reported Clause] + деп + айтты/ойлаймын/жазды',
    examples: [
      { kz: 'Бұл мұражай өте көне екен!', breakdown: 'көне (ancient) + екен (evidential discovery)', en: 'It turns out this museum is very ancient!' },
      { kz: 'Профессор зерттеу ертең жарияланады деп айтты.', breakdown: '[clause] + деп (that) + айтты (said)', en: 'The professor said that the study will be published tomorrow.' },
    ],
    mistake:
      'Placing "деп" at the start of the reported thought; in Kazakh, "деп" acts as closing quotation glue right after the thought.',
    quiz: [
      {
        type: 'mcq',
        prompt: 'Which sentence correctly reports: "Arman said that he will arrive at five"?',
        options: [
          'Арман айтты деп сағат бесте келемін.',
          'Арман сағат бесте келемін деп айтты.',
          'Арман екен сағат бесте келеді.',
          'Деп Арман сағат бесте келеді.',
        ],
        correct: 'Арман сағат бесте келемін деп айтты.',
        explanation: 'The reported clause precedes "деп" followed by the main verb айтты.',
      },
    ],
  },
  {
    id: 'formal-academic-style',
    level: 'C1',
    title: 'Formal Discourse & Nominalization (-у/-уы)',
    summary: 'Constructing polished essays, reports, and formal presentations using verbal nouns.',
    explanation:
      'At C1 level, Kazakh academic and business writing turns full actions into noun phrases with -у + possessive (-уы) and connects paragraphs with Дегенмен (nevertheless), Сонымен қатар (furthermore), Сайып келгенде (ultimately), and Осыған байланысты (in connection with this).',
    pattern: 'Verb-у + possessive (оның келуі = his/her arrival) · Дегенмен / Сонымен қатар / Қорытындылай келе',
    examples: [
      { kz: 'Тілді жүйелі меңгеруіңіз кәсіби мүмкіндіктерді кеңейтеді.', breakdown: 'меңгер-у-іңіз (your mastering of)', en: 'Your systematic mastery of the language expands professional opportunities.' },
      { kz: 'Осыған байланысты жаңа бағдарлама әзірленді.', breakdown: 'осыған байланысты (in connection with this) + passive verb', en: 'In connection with this, a new program was developed.' },
    ],
    mistake:
      'Overusing casual spoken fillers in formal essays; replace everyday "сосын" (then) with formal connectors like "сонымен қатар" or "одан әрі".',
    quiz: [
      {
        type: 'mcq',
        prompt: 'Which connector fits best at the end of a formal presentation ("In conclusion...")?',
        options: ['Қорытындылай келе', 'Кешіріңіз', 'Әлдеқашан', 'Ертең'],
        correct: 'Қорытындылай келе',
        explanation: 'Қорытындылай келе means "In conclusion / Summarizing".',
      },
    ],
  },
];
