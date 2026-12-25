import type { VocabWord } from '../types';
import { A1_VOCAB_PART_1 } from './a1VocabPart1';
import { A1_VOCAB_PART_2 } from './a1VocabPart2';
import { A2_VOCAB_PART_1 } from './a2VocabPart1';
import { A2_VOCAB_PART_2 } from './a2VocabPart2';
import { B1_VOCAB_PART_1 } from './b1VocabPart1';
import { B1_VOCAB_PART_2 } from './b1VocabPart2';
import { B2_VOCAB_PART_1 } from './b2VocabPart1';
import { B2_VOCAB_PART_2 } from './b2VocabPart2';
import { C1_VOCAB_PART_1 } from './c1VocabPart1';
import { C1_VOCAB_PART_2 } from './c1VocabPart2';
import { THEMATIC_GEOGRAPHY_VOCAB } from './thematicGeography';
import { THEMATIC_CRAFTS_VOCAB } from './thematicCrafts';
import { THEMATIC_FLORA_FAUNA_VOCAB } from './thematicFloraFauna';
import { THEMATIC_PROFESSIONAL_VOCAB } from './thematicProfessional';

export {
  THEMATIC_GEOGRAPHY_VOCAB,
  THEMATIC_CRAFTS_VOCAB,
  THEMATIC_FLORA_FAUNA_VOCAB,
  THEMATIC_PROFESSIONAL_VOCAB,
};

export const THEMATIC_VOCABULARY: VocabWord[] = [
  ...THEMATIC_GEOGRAPHY_VOCAB,
  ...THEMATIC_CRAFTS_VOCAB,
  ...THEMATIC_FLORA_FAUNA_VOCAB,
  ...THEMATIC_PROFESSIONAL_VOCAB,
];

export const A1_EXPANSION_VOCABULARY: VocabWord[] = [
  ...A1_VOCAB_PART_1,
  ...A1_VOCAB_PART_2,
];

export const A2_VOCABULARY: VocabWord[] = [
  ...A2_VOCAB_PART_1,
  ...A2_VOCAB_PART_2,
];

export const B1_VOCABULARY: VocabWord[] = [
  ...B1_VOCAB_PART_1,
  ...B1_VOCAB_PART_2,
];

export const B2_VOCABULARY: VocabWord[] = [
  ...B2_VOCAB_PART_1,
  ...B2_VOCAB_PART_2,
];

export const C1_VOCABULARY: VocabWord[] = [
  ...C1_VOCAB_PART_1,
  ...C1_VOCAB_PART_2,
];

export const VOCAB_CATEGORIES: string[] = [
  'A1 Foundation & Survival',
  'A1 Alphabet Words',
  'A1 Pronouns & Descriptions',
  'A1 Places & City',
  'A2 Daily Routine',
  'A2 Time & Dates',
  'A2 Shopping & Prices',
  'A2 Locations & Directions',
  'A2 Present & Past',
  'A2 Common Verbs',
  'A2 Descriptions',
  'A2 Making Plans',
  'A2 University',
  'A2 Practical Dialogues',
  'B1 Complex Sentences',
  'B1 Kazakh Cases',
  'B1 Verb Aspects',
  'B1 Postpositions',
  'B1 Possessives',
  'B1 Opinions',
  'B1 Storytelling',
  'B1 Listening',
  'B1 Conversations',
  'B1 Reading Texts',
  'B2 Workplace & Idioms',
  'B2 Conditionals',
  'B2 Converbs & Actions',
  'B2 Verb Voices',
  'B2 Geography & Nature',
  'B2 Culture & Traditions',
  'B2 Technology',
  'B2 Proverbs & Wisdom',
  'B2 Current Affairs',
  'B2 Synthesis & Ethics',
  'C1 Rhetoric & Participles',
  'C1 Debate & Connectors',
  'C1 Evidentiality & Nuance',
  'C1 Reported Speech',
  'C1 Abstract Concepts',
  'C1 Literary Kazakh',
  'C1 Executive Business',
  'C1 Academic Research',
  'C1 Register Shifting',
  'C1 Capstone Mastery',
  'Regional Geography of Kazakhstan',
  'Traditional Kazakh Crafts',
  'Steppe Flora & Fauna',
  'Modern Professional Terminology',
  'Greetings and Introductions',
  'Numbers',
  'Days and Months',
  'Family',
  'Food and Drinks',
  'Shopping',
  'Transportation',
  'University and Education',
  'Medical and Hospital Vocabulary',
  'Body Parts',
  'Weather',
  'Colours',
  'Directions',
  'Household Items',
  'Work and Professions',
  'Emotions',
  'Common Verbs',
  'Everyday Expressions',
  'Restaurants and Cafes',
  'Emergency Situations',
  'Nature and Geography',
  'Kazakh Culture and Traditions',
  'Technology and Digital Life',
  'Society and Debate',
  'Proverbs and Idioms',
];

const BASE_VOCABULARY: VocabWord[] = [
  // 1. Greetings and Introductions
  { id: 'gr-1', category: 'Greetings and Introductions', kz: 'Сәлем!', en: 'Hello! (informal)', translit: 'Sälem!', guide: 'sah-LEM (bright "a" as in cat)', syllables: 'Сә-лем', exampleKz: 'Сәлем! Қалың қалай?', exampleEn: 'Hello! How are you?' },
  { id: 'gr-2', category: 'Greetings and Introductions', kz: 'Сәлеметсіз бе!', en: 'Hello! (polite/formal)', translit: 'Sälemetsiz be!', guide: 'sah-le-met-SIZ be', syllables: 'Сә-ле-мет-сіз бе', exampleKz: 'Сәлеметсіз бе, мұғалім!', exampleEn: 'Hello, teacher!' },
  { id: 'gr-3', category: 'Greetings and Introductions', kz: 'Қайырлы таң!', en: 'Good morning!', translit: 'Qayyrly tañ!', guide: 'qah-yyr-LY tahng', syllables: 'Қа-йыр-лы таң', exampleKz: 'Қайырлы таң, достар!', exampleEn: 'Good morning, friends!' },
  { id: 'gr-4', category: 'Greetings and Introductions', kz: 'Қалыңыз қалай?', en: 'How are you? (formal)', translit: 'Qalyñyz qalay?', guide: 'qah-ly-NGYZ qah-LAY', syllables: 'Қа-лы-ңыз қа-лай', exampleKz: 'Сәлеметсіз бе, қалыңыз қалай?', exampleEn: 'Hello, how are you?' },
  { id: 'gr-5', category: 'Greetings and Introductions', kz: 'Менің атым...', en: 'My name is...', translit: 'Meniñ atym...', guide: 'me-NING ah-TYM', syllables: 'Ме-нің а-тым', exampleKz: 'Менің атым — Арман.', exampleEn: 'My name is Arman.' },
  { id: 'gr-6', category: 'Greetings and Introductions', kz: 'Танысқаныма қуаныштымын!', en: 'Nice to meet you!', translit: 'Tanysqanyma quanyshtymyn!', guide: 'tah-nys-qah-ny-MA qoo-ah-nysh-TY-myn', syllables: 'Та-ныс-қа-ны-ма қу-а-ныш-ты-мын', exampleKz: 'Сізбен танысқаныма қуаныштымын!', exampleEn: 'Nice to meet you!' },
  { id: 'gr-7', category: 'Greetings and Introductions', kz: 'Қош келдіңіз!', en: 'Welcome! (formal)', translit: 'Qosh keldiñiz!', guide: 'qosh kel-di-NGIZ', syllables: 'Қош кел-ді-ңіз', exampleKz: 'Қазақстанға қош келдіңіз!', exampleEn: 'Welcome to Kazakhstan!' },
  { id: 'gr-8', category: 'Greetings and Introductions', kz: 'Қайырлы кеш!', en: 'Good evening!', translit: 'Qayyrly kesh!', guide: 'qah-yyr-LY kesh', syllables: 'Қа-йыр-лы кеш', exampleKz: 'Қайырлы кеш, құрметті қонақтар!', exampleEn: 'Good evening, dear guests!' },

  // 2. Numbers
  { id: 'num-1', category: 'Numbers', kz: 'Бір', en: 'One (1)', translit: 'Bir', guide: 'bir (short i)', syllables: 'Бір', exampleKz: 'Бір кесе шай беріңізші.', exampleEn: 'Please give one cup of tea.' },
  { id: 'num-2', category: 'Numbers', kz: 'Екі', en: 'Two (2)', translit: 'Eki', guide: 'ye-KI', syllables: 'Е-кі', exampleKz: 'Менде екі кітап бар.', exampleEn: 'I have two books.' },
  { id: 'num-3', category: 'Numbers', kz: 'Үш', en: 'Three (3)', translit: 'Üsh', guide: 'üsh (front rounded u)', syllables: 'Үш', exampleKz: 'Сағат үште кездесеміз.', exampleEn: 'We will meet at three o’clock.' },
  { id: 'num-4', category: 'Numbers', kz: 'Төрт', en: 'Four (4)', translit: 'Tört', guide: 'tört (front rounded o)', syllables: 'Төрт', exampleKz: 'Отбасымызда төрт адам бар.', exampleEn: 'There are four people in our family.' },
  { id: 'num-5', category: 'Numbers', kz: 'Бес', en: 'Five (5)', translit: 'Bes', guide: 'bes', syllables: 'Бес', exampleKz: 'Бес минут күте тұрыңыз.', exampleEn: 'Please wait five minutes.' },
  { id: 'num-6', category: 'Numbers', kz: 'Он', en: 'Ten (10)', translit: 'On', guide: 'on', syllables: 'Он', exampleKz: 'Аудиторияда он студент бар.', exampleEn: 'There are ten students in the classroom.' },
  { id: 'num-7', category: 'Numbers', kz: 'Жиырма', en: 'Twenty (20)', translit: 'Jiyrma', guide: 'jee-yyr-MA', syllables: 'Жи-ыр-ма', exampleKz: 'Сабақ жиырма минуттан кейін басталады.', exampleEn: 'Class starts in twenty minutes.' },
  { id: 'num-8', category: 'Numbers', kz: 'Елу', en: 'Fifty (50)', translit: 'Elu', guide: 'ye-LÜ', syllables: 'Е-лу', exampleKz: 'Бұл жинақта елу бет бар.', exampleEn: 'This collection has fifty pages.' },
  { id: 'num-9', category: 'Numbers', kz: 'Жүз', en: 'Hundred (100)', translit: 'Jüz', guide: 'jüz', syllables: 'Жүз', exampleKz: 'Бір келісі сегіз жүз теңге.', exampleEn: 'One kilogram is eight hundred tenge.' },
  { id: 'num-10', category: 'Numbers', kz: 'Мың', en: 'Thousand (1,000)', translit: 'Myñ', guide: 'myng', syllables: 'Мың', exampleKz: 'Билет бағасы бес мың теңге.', exampleEn: 'The ticket price is five thousand tenge.' },

  // 3. Days and Months
  { id: 'dm-1', category: 'Days and Months', kz: 'Дүйсенбі', en: 'Monday', translit: 'Düysenbi', guide: 'düy-sen-BI', syllables: 'Дүй-сен-бі', exampleKz: 'Дүйсенбіде сабақ басталады.', exampleEn: 'Classes start on Monday.' },
  { id: 'dm-2', category: 'Days and Months', kz: 'Сейсенбі', en: 'Tuesday', translit: 'Seysenbi', guide: 'sey-sen-BI', syllables: 'Сей-сен-бі', exampleKz: 'Сейсенбі күні боспын.', exampleEn: 'I am free on Tuesday.' },
  { id: 'dm-3', category: 'Days and Months', kz: 'Жұма', en: 'Friday', translit: 'Jūma', guide: 'joo-MA', syllables: 'Жұ-ма', exampleKz: 'Жұма күні кешке кездесейік.', exampleEn: 'Let’s meet on Friday evening.' },
  { id: 'dm-4', category: 'Days and Months', kz: 'Сенбі', en: 'Saturday', translit: 'Senbi', guide: 'sen-BI', syllables: 'Сен-бі', exampleKz: 'Сенбіде тауға барамыз.', exampleEn: 'On Saturday we are going to the mountains.' },
  { id: 'dm-5', category: 'Days and Months', kz: 'Наурыз', en: 'March', translit: 'Nauryz', guide: 'now-RYZ', syllables: 'Нау-рыз', exampleKz: 'Наурызда күн жылынады.', exampleEn: 'In March the weather warms up.' },
  { id: 'dm-6', category: 'Days and Months', kz: 'Сәрсенбі', en: 'Wednesday', translit: 'Särsenbi', guide: 'sär-sen-BI', syllables: 'Сәр-сен-бі', exampleKz: 'Сәрсенбіде кездесу өтеді.', exampleEn: 'The meeting takes place on Wednesday.' },
  { id: 'dm-7', category: 'Days and Months', kz: 'Жексенбі', en: 'Sunday', translit: 'Jeksenbi', guide: 'jek-sen-BI', syllables: 'Жек-сен-бі', exampleKz: 'Жексенбіде отбасымызбен демаламыз.', exampleEn: 'On Sunday we rest with our family.' },
  { id: 'dm-8', category: 'Days and Months', kz: 'Қаңтар', en: 'January', translit: 'Qañtar', guide: 'qahng-TAHR', syllables: 'Қаң-тар', exampleKz: 'Қаңтар — жылдың алғашқы айы.', exampleEn: 'January is the first month of the year.' },

  // 4. Family
  { id: 'fam-1', category: 'Family', kz: 'Ана', en: 'Mother', translit: 'Ana', guide: 'ah-NA', syllables: 'А-на', exampleKz: 'Менің анам — мұғалім.', exampleEn: 'My mother is a teacher.' },
  { id: 'fam-2', category: 'Family', kz: 'Әке', en: 'Father', translit: 'Äke', guide: 'ä-KE', syllables: 'Ә-ке', exampleKz: 'Әкем Алматыда тұрады.', exampleEn: 'My father lives in Almaty.' },
  { id: 'fam-3', category: 'Family', kz: 'Аға', en: 'Older brother', translit: 'Ağa', guide: 'ah-GHA', syllables: 'А-ға', exampleKz: 'Ағам инженер болып жұмыс істейді.', exampleEn: 'My older brother works as an engineer.' },
  { id: 'fam-4', category: 'Family', kz: 'Әпке', en: 'Older sister', translit: 'Äpke', guide: 'äp-KE', syllables: 'Әп-ке', exampleKz: 'Әпкем маған көмектесті.', exampleEn: 'My older sister helped me.' },
  { id: 'fam-5', category: 'Family', kz: 'Отбасы', en: 'Family', translit: 'Otbasy', guide: 'ot-bah-SY', syllables: 'От-ба-сы', exampleKz: 'Біздің отбасымыз үлкен.', exampleEn: 'Our family is big.' },
  { id: 'fam-6', category: 'Family', kz: 'Ата-әже', en: 'Grandparents', translit: 'Ata-äje', guide: 'ah-TA ä-JE', syllables: 'А-та-ә-же', exampleKz: 'Ата-әжем ауылда тұрады.', exampleEn: 'My grandparents live in the village.' },
  { id: 'fam-7', category: 'Family', kz: 'Іні', en: 'Younger brother', translit: 'Ini', guide: 'i-NI', syllables: 'І-ні', exampleKz: 'Інім мектепте оқиды.', exampleEn: 'My younger brother studies at school.' },

  // 5. Food and Drinks
  { id: 'fd-1', category: 'Food and Drinks', kz: 'Су', en: 'Water', translit: 'Su', guide: 'soo', syllables: 'Су', exampleKz: 'Маған су керек.', exampleEn: 'I need water.' },
  { id: 'fd-2', category: 'Food and Drinks', kz: 'Шай', en: 'Tea', translit: 'Shay', guide: 'shy', syllables: 'Шай', exampleKz: 'Қазақстанда сүтті шай көп ішеді.', exampleEn: 'In Kazakhstan people drink a lot of tea with milk.' },
  { id: 'fd-3', category: 'Food and Drinks', kz: 'Нан', en: 'Bread', translit: 'Nan', guide: 'nahn', syllables: 'Нан', exampleKz: 'Жаңа піскен нан өте дәмді.', exampleEn: 'Freshly baked bread is very tasty.' },
  { id: 'fd-4', category: 'Food and Drinks', kz: 'Алма', en: 'Apple', translit: 'Alma', guide: 'ahl-MA', syllables: 'Ал-ма', exampleKz: 'Алматының алмасы танымал.', exampleEn: 'Almaty apples are famous.' },
  { id: 'fd-5', category: 'Food and Drinks', kz: 'Ет', en: 'Meat', translit: 'Et', guide: 'yet', syllables: 'Ет', exampleKz: 'Қонақтарға ет астық.', exampleEn: 'We cooked meat for the guests.' },
  { id: 'fd-6', category: 'Food and Drinks', kz: 'Бауырсақ', en: 'Baursak (fried dough)', translit: 'Bauyrsaq', guide: 'bow-yr-SAHQ', syllables: 'Бау-ыр-сақ', exampleKz: 'Дастарқанда ыстық бауырсақ тұр.', exampleEn: 'Warm baursak is on the table.' },
  { id: 'fd-7', category: 'Food and Drinks', kz: 'Қымыз', en: 'Kumis (fermented mare’s milk)', translit: 'Qymyz', guide: 'qy-MYZ', syllables: 'Қы-мыз', exampleKz: 'Жазда салқын қымыз іштік.', exampleEn: 'In summer we drank cool kumis.' },

  // 6. Shopping
  { id: 'sh-1', category: 'Shopping', kz: 'Дүкен', en: 'Shop / Store', translit: 'Düken', guide: 'dü-KEN', syllables: 'Дү-кен', exampleKz: 'Жақын жерде дүкен бар ма?', exampleEn: 'Is there a shop nearby?' },
  { id: 'sh-2', category: 'Shopping', kz: 'Қанша тұрады?', en: 'How much does it cost?', translit: 'Qansha tūrady?', guide: 'qahn-SHA too-RAH-dy', syllables: 'Қан-ша тұ-ра-ды', exampleKz: 'Мына алма қанша тұрады?', exampleEn: 'How much do these apples cost?' },
  { id: 'sh-3', category: 'Shopping', kz: 'Ақша', en: 'Money', translit: 'Aqsha', guide: 'ahq-SHA', syllables: 'Ақ-ша', exampleKz: 'Картамен төлеуге бола ма?', exampleEn: 'Can I pay by card?' },
  { id: 'sh-4', category: 'Shopping', kz: 'Арзан', en: 'Cheap / Affordable', translit: 'Arzan', guide: 'ahr-ZAHN', syllables: 'Ар-зан', exampleKz: 'Бұл өте арзан екен.', exampleEn: 'This is very affordable.' },
  { id: 'sh-5', category: 'Shopping', kz: 'Қымбат', en: 'Expensive', translit: 'Qymbat', guide: 'qym-BAHT', syllables: 'Қым-бат', exampleKz: 'Бұл сөмке тым қымбат.', exampleEn: 'This bag is too expensive.' },
  { id: 'sh-6', category: 'Shopping', kz: 'Жеңілдік', en: 'Discount', translit: 'Jeñildik', guide: 'je-ngil-DIK', syllables: 'Же-ңіл-дік', exampleKz: 'Бүгін жиырма пайыз жеңілдік бар.', exampleEn: 'Today there is a twenty percent discount.' },

  // 7. Transportation
  { id: 'tr-1', category: 'Transportation', kz: 'Автобус', en: 'Bus', translit: 'Avtobus', guide: 'ahv-to-BOOS', syllables: 'Ав-то-бус', exampleKz: 'Автобус бес минутта келеді.', exampleEn: 'The bus arrives in five minutes.' },
  { id: 'tr-2', category: 'Transportation', kz: 'Аялдама', en: 'Bus stop', translit: 'Ayaldama', guide: 'ah-yahl-dah-MA', syllables: 'А-ял-да-ма', exampleKz: 'Келесі аялдамада түсемін.', exampleEn: 'I am getting off at the next stop.' },
  { id: 'tr-3', category: 'Transportation', kz: 'Такси', en: 'Taxi', translit: 'Taksi', guide: 'tahk-SI', syllables: 'Так-си', exampleKz: 'Әуежайға дейін такси шақырдым.', exampleEn: 'I called a taxi to the airport.' },
  { id: 'tr-4', category: 'Transportation', kz: 'Билет', en: 'Ticket', translit: 'Bilet', guide: 'bi-LET', syllables: 'Би-лет', exampleKz: 'Пойызға билет сатып алдым.', exampleEn: 'I bought a train ticket.' },
  { id: 'tr-5', category: 'Transportation', kz: 'Пойыз', en: 'Train', translit: 'Poyyz', guide: 'po-YYZ', syllables: 'По-йыз', exampleKz: 'Жүрдек пойыз Астанаға таңертең жетеді.', exampleEn: 'The express train arrives in Astana in the morning.' },
  { id: 'tr-6', category: 'Transportation', kz: 'Әуежай', en: 'Airport', translit: 'Äuejay', guide: 'ä-we-JAY', syllables: 'Әу-е-жай', exampleKz: 'Әуежай қаладан жиырма шақырым жерде.', exampleEn: 'The airport is twenty kilometers from the city.' },

  // 8. University and Education
  { id: 'uni-1', category: 'University and Education', kz: 'Университет', en: 'University', translit: 'Universitet', guide: 'oo-ni-ver-si-TET', syllables: 'У-ни-вер-си-тет', exampleKz: 'Мен университетте оқимын.', exampleEn: 'I study at the university.' },
  { id: 'uni-2', category: 'University and Education', kz: 'Сабақ', en: 'Lesson / Class', translit: 'Sabaq', guide: 'sah-BAHQ', syllables: 'Са-бақ', exampleKz: 'Бүгін үш сабағым бар.', exampleEn: 'Today I have three classes.' },
  { id: 'uni-3', category: 'University and Education', kz: 'Кітап', en: 'Book', translit: 'Kitap', guide: 'ki-TAHP', syllables: 'Кі-тап', exampleKz: 'Кітапханадан жаңа кітап алдым.', exampleEn: 'I borrowed a new book from the library.' },
  { id: 'uni-4', category: 'University and Education', kz: 'Мұғалім', en: 'Teacher', translit: 'Mūğalim', guide: 'moo-ghah-LIM', syllables: 'Мұ-ға-лім', exampleKz: 'Мұғалім жаңа тақырыпты түсіндірді.', exampleEn: 'The teacher explained the new topic.' },
  { id: 'uni-5', category: 'University and Education', kz: 'Зерттеу', en: 'Research', translit: 'Zertteu', guide: 'zert-TEW', syllables: 'Зерт-теу', exampleKz: 'Біздің зерттеуіміз сәтті аяқталды.', exampleEn: 'Our research concluded successfully.' },
  { id: 'uni-6', category: 'University and Education', kz: 'Емтихан', en: 'Exam', translit: 'Emtihan', guide: 'yem-ti-KHAHN', syllables: 'Ем-ти-хан', exampleKz: 'Ертең қазақ тілінен емтихан тапсырамыз.', exampleEn: 'Tomorrow we take a Kazakh language exam.' },

  // 9. Medical and Hospital Vocabulary
  { id: 'med-1', category: 'Medical and Hospital Vocabulary', kz: 'Дәрігер', en: 'Doctor', translit: 'Däriger', guide: 'dä-ri-GER', syllables: 'Дә-рі-гер', exampleKz: 'Маған дәрігерге бару керек.', exampleEn: 'I need to see a doctor.' },
  { id: 'med-2', category: 'Medical and Hospital Vocabulary', kz: 'Аурухана', en: 'Hospital', translit: 'Auruhana', guide: 'ow-roo-khah-NA', syllables: 'Ау-ру-ха-на', exampleKz: 'Аурухана орталық көшеде орналасқан.', exampleEn: 'The hospital is located on the central street.' },
  { id: 'med-3', category: 'Medical and Hospital Vocabulary', kz: 'Дәрі', en: 'Medicine', translit: 'Däri', guide: 'dä-RI', syllables: 'Дә-рі', exampleKz: 'Мына дәріні тамақтан кейін ішіңіз.', exampleEn: 'Take this medicine after meals.' },
  { id: 'med-4', category: 'Medical and Hospital Vocabulary', kz: 'Ауырып тұрмын', en: 'I am feeling sick', translit: 'Auyryp tūrmyn', guide: 'ow-y-RYP toor-MYN', syllables: 'Ау-ы-рып тұр-мын', exampleKz: 'Басым ауырып тұр.', exampleEn: 'I have a headache.' },
  { id: 'med-5', category: 'Medical and Hospital Vocabulary', kz: 'Дәріхана', en: 'Pharmacy', translit: 'Därihana', guide: 'dä-ri-khah-NA', syllables: 'Дә-рі-ха-на', exampleKz: 'Көше бұрышында тәулік бойы істейтін дәріхана бар.', exampleEn: 'At the street corner there is a 24-hour pharmacy.' },

  // 10. Body Parts
  { id: 'bd-1', category: 'Body Parts', kz: 'Бас', en: 'Head', translit: 'Bas', guide: 'bahs', syllables: 'Бас', exampleKz: 'Басым ауырып тұр.', exampleEn: 'My head hurts.' },
  { id: 'bd-2', category: 'Body Parts', kz: 'Қол', en: 'Hand / Arm', translit: 'Qol', guide: 'qol', syllables: 'Қол', exampleKz: 'Қолыңды жу.', exampleEn: 'Wash your hands.' },
  { id: 'bd-3', category: 'Body Parts', kz: 'Көз', en: 'Eye', translit: 'Köz', guide: 'köz', syllables: 'Көз', exampleKz: 'Оның көзі қоңыр.', exampleEn: 'His/her eyes are brown.' },
  { id: 'bd-4', category: 'Body Parts', kz: 'Жүрек', en: 'Heart', translit: 'Jürek', guide: 'jü-REK', syllables: 'Жү-рек', exampleKz: 'Таза ауа жүрекке пайдалы.', exampleEn: 'Fresh air is good for the heart.' },
  { id: 'bd-5', category: 'Body Parts', kz: 'Тамақ', en: 'Throat / Food', translit: 'Tamaq', guide: 'tah-MAHQ', syllables: 'Та-мақ', exampleKz: 'Салқын су ішіп, тамағым ауырып қалды.', exampleEn: 'After drinking cold water, my throat started hurting.' },

  // 11. Weather
  { id: 'wt-1', category: 'Weather', kz: 'Ауа райы', en: 'Weather', translit: 'Aua rayy', guide: 'ah-WAH rah-YY', syllables: 'Ау-а ра-йы', exampleKz: 'Бүгін ауа райы тамаша!', exampleEn: 'Today the weather is wonderful!' },
  { id: 'wt-2', category: 'Weather', kz: 'Күн суық', en: 'It is cold', translit: 'Kün suyq', guide: 'kün soo-YQ', syllables: 'Күн су-ық', exampleKz: 'Астанада қыста күн суық болады.', exampleEn: 'In Astana it gets cold in winter.' },
  { id: 'wt-3', category: 'Weather', kz: 'Жаңбыр', en: 'Rain', translit: 'Jañbyr', guide: 'jahng-BYR', syllables: 'Жаң-быр', exampleKz: 'Сыртта жаңбыр жауып тұр.', exampleEn: 'It is raining outside.' },
  { id: 'wt-4', category: 'Weather', kz: 'Қар', en: 'Snow', translit: 'Qar', guide: 'qahr', syllables: 'Қар', exampleKz: 'Кеше көп қар жауды.', exampleEn: 'It snowed a lot yesterday.' },
  { id: 'wt-5', category: 'Weather', kz: 'Жел', en: 'Wind', translit: 'Jel', guide: 'jel', syllables: 'Жел', exampleKz: 'Далада қатты жел соғып тұр.', exampleEn: 'A strong wind is blowing outside.' },

  // 12. Colours
  { id: 'col-1', category: 'Colours', kz: 'Ақ', en: 'White', translit: 'Aq', guide: 'ahq', syllables: 'Ақ', exampleKz: 'Ақ көйлек кидім.', exampleEn: 'I put on a white shirt.' },
  { id: 'col-2', category: 'Colours', kz: 'Қара', en: 'Black', translit: 'Qara', guide: 'qah-RA', syllables: 'Қа-ра', exampleKz: 'Қара кофе ішесіз бе?', exampleEn: 'Do you drink black coffee?' },
  { id: 'col-3', category: 'Colours', kz: 'Көк', en: 'Blue / Sky-blue', translit: 'Kök', guide: 'kök', syllables: 'Көк', exampleKz: 'Туымыздың түсі — көк.', exampleEn: 'The color of our flag is sky-blue.' },
  { id: 'col-4', category: 'Colours', kz: 'Қызыл', en: 'Red', translit: 'Qyzyl', guide: 'qy-ZYL', syllables: 'Қы-зыл', exampleKz: 'Қызыл алма тәтті екен.', exampleEn: 'The red apple is sweet.' },
  { id: 'col-5', category: 'Colours', kz: 'Жасыл', en: 'Green', translit: 'Jasyl', guide: 'jah-SYL', syllables: 'Жа-сыл', exampleKz: 'Көктемде ағаштар жасыл болады.', exampleEn: 'In spring the trees become green.' },
  { id: 'col-6', category: 'Colours', kz: 'Сары', en: 'Yellow', translit: 'Sary', guide: 'sah-RY', syllables: 'Са-ры', exampleKz: 'Күзде жапырақтар сары түске боялады.', exampleEn: 'In autumn the leaves turn yellow.' },

  // 13. Directions
  { id: 'dir-1', category: 'Directions', kz: 'Оңға', en: 'To the right', translit: 'Oñğa', guide: 'ong-GHA', syllables: 'Оң-ға', exampleKz: 'Келесі көшеден оңға бұрылыңыз.', exampleEn: 'Turn right at the next street.' },
  { id: 'dir-2', category: 'Directions', kz: 'Солға', en: 'To the left', translit: 'Solğa', guide: 'sol-GHA', syllables: 'Сол-ға', exampleKz: 'Банк солға қарай орналасқан.', exampleEn: 'The bank is located toward the left.' },
  { id: 'dir-3', category: 'Directions', kz: 'Түзу', en: 'Straight ahead', translit: 'Tüzü', guide: 'tü-ZÜ', syllables: 'Тү-зу', exampleKz: 'Түзу жүре беріңіз.', exampleEn: 'Keep walking straight ahead.' },
  { id: 'dir-4', category: 'Directions', kz: 'Қайда?', en: 'Where?', translit: 'Qayda?', guide: 'qay-DA', syllables: 'Қай-да', exampleKz: 'Метро станциясы қайда?', exampleEn: 'Where is the metro station?' },
  { id: 'dir-5', category: 'Directions', kz: 'Қарама-қарсы', en: 'Opposite / Across from', translit: 'Qarama-qarsy', guide: 'qah-rah-MA qahr-SY', syllables: 'Қа-ра-ма-қар-сы', exampleKz: 'Мұражай саябаққа қарама-қарсы орналасқан.', exampleEn: 'The museum is located opposite the park.' },

  // 14. Household Items
  { id: 'hh-1', category: 'Household Items', kz: 'Үй', en: 'House / Home', translit: 'Üy', guide: 'üy', syllables: 'Үй', exampleKz: 'Мен үйге қайттым.', exampleEn: 'I returned home.' },
  { id: 'hh-2', category: 'Household Items', kz: 'Үстел', en: 'Table', translit: 'Üstel', guide: 'üs-TEL', syllables: 'Үс-тел', exampleKz: 'Кітап үстелдің үстінде жатыр.', exampleEn: 'The book is on the table.' },
  { id: 'hh-3', category: 'Household Items', kz: 'Орындық', en: 'Chair', translit: 'Oryndyq', guide: 'o-ryn-DYQ', syllables: 'О-рын-дық', exampleKz: 'Бос орындыққа отырыңыз.', exampleEn: 'Please sit on the empty chair.' },
  { id: 'hh-4', category: 'Household Items', kz: 'Кілт', en: 'Key', translit: 'Kilt', guide: 'kilt', syllables: 'Кілт', exampleKz: 'Үйдің кілтін таппай жатырмын.', exampleEn: 'I cannot find the house key.' },
  { id: 'hh-5', category: 'Household Items', kz: 'Пәтер', en: 'Apartment', translit: 'Päter', guide: 'pä-TER', syllables: 'Пә-тер', exampleKz: 'Біз екі бөлмелі пәтер жалдадық.', exampleEn: 'We rented a two-room apartment.' },

  // 15. Work and Professions
  { id: 'wk-1', category: 'Work and Professions', kz: 'Жұмыс', en: 'Work / Job', translit: 'Jūmys', guide: 'joo-MYS', syllables: 'Жұ-мыс', exampleKz: 'Жұмысым сағат тоғызда басталады.', exampleEn: 'My work starts at nine o’clock.' },
  { id: 'wk-2', category: 'Work and Professions', kz: 'Бағдарламашы', en: 'Software developer', translit: 'Bağdarlamashy', guide: 'bahgh-dahr-lah-mah-SHY', syllables: 'Бағ-дар-ла-ма-шы', exampleKz: 'Ол IT компанияда бағдарламашы.', exampleEn: 'He/she is a developer at an IT company.' },
  { id: 'wk-3', category: 'Work and Professions', kz: 'Аспаз', en: 'Chef / Cook', translit: 'Aspaz', guide: 'ahs-PAHZ', syllables: 'Ас-паз', exampleKz: 'Бұл мейрамхананың аспазы шебер.', exampleEn: 'The chef of this restaurant is skilled.' },
  { id: 'wk-4', category: 'Work and Professions', kz: 'Келісімшарт', en: 'Contract / Agreement', translit: 'Kelisimshart', guide: 'ke-li-sim-SHAHRT', syllables: 'Ке-лі-сім-шарт', exampleKz: 'Келісімшартқа қол қойылды.', exampleEn: 'The contract was signed.' },
  { id: 'wk-5', category: 'Work and Professions', kz: 'Жиналыс', en: 'Meeting', translit: 'Jinalys', guide: 'jee-nah-LYS', syllables: 'Жи-на-лыс', exampleKz: 'Таңертеңгі жиналыс онда басталады.', exampleEn: 'The morning meeting starts at ten.' },
  { id: 'wk-6', category: 'Work and Professions', kz: 'Жоба', en: 'Project', translit: 'Joba', guide: 'jo-BA', syllables: 'Жо-ба', exampleKz: 'Жаңа жоба сәтті аяқталды.', exampleEn: 'The new project was completed successfully.' },

  // 16. Emotions
  { id: 'em-1', category: 'Emotions', kz: 'Қуанышты', en: 'Happy / Glad', translit: 'Quanyshty', guide: 'qoo-ah-nysh-TY', syllables: 'Қу-а-ныш-ты', exampleKz: 'Сізді көргеніме қуаныштымын!', exampleEn: 'I am happy to see you!' },
  { id: 'em-2', category: 'Emotions', kz: 'Шаршадым', en: 'I am tired', translit: 'Sharshadym', guide: 'shahr-shah-DYM', syllables: 'Шар-ша-дым', exampleKz: 'Бүгін жұмыстан кейін шаршадым.', exampleEn: 'Today I am tired after work.' },
  { id: 'em-3', category: 'Emotions', kz: 'Уайымдамаңыз', en: 'Don’t worry (polite)', translit: 'Uayymdamanyz', guide: 'oo-ah-yym-dah-mah-NGYZ', syllables: 'Уа-йым-да-ма-ңыз', exampleKz: 'Бәрі жақсы болады, уайымдамаңыз.', exampleEn: 'Everything will be fine, don’t worry.' },
  { id: 'em-4', category: 'Emotions', kz: 'Мақтаныш', en: 'Pride', translit: 'Maqtanysh', guide: 'mahq-tah-NYSH', syllables: 'Мақ-та-ныш', exampleKz: 'Бұл жетістік — бәріміз үшін зор мақтаныш.', exampleEn: 'This achievement is a great source of pride for all of us.' },
  { id: 'em-5', category: 'Emotions', kz: 'Шабыт', en: 'Inspiration', translit: 'Shabyt', guide: 'shah-BYT', syllables: 'Ша-быт', exampleKz: 'Таулы табиғат маған ерекше шабыт береді.', exampleEn: 'Mountain nature gives me special inspiration.' },

  // 17. Common Verbs
  { id: 'vb-1', category: 'Common Verbs', kz: 'Бару', en: 'To go', translit: 'Baru', guide: 'bah-ROO', syllables: 'Ба-ру', exampleKz: 'Ертең саябаққа барамыз.', exampleEn: 'Tomorrow we will go to the park.' },
  { id: 'vb-2', category: 'Common Verbs', kz: 'Келу', en: 'To come', translit: 'Kelu', guide: 'ke-LÜ', syllables: 'Ке-лу', exampleKz: 'Қонақтар сағат алтыда келеді.', exampleEn: 'Guests arrive at six o’clock.' },
  { id: 'vb-3', category: 'Common Verbs', kz: 'Оқу', en: 'To read / To study', translit: 'Oqu', guide: 'o-QOO', syllables: 'О-қу', exampleKz: 'Мен күн сайын қазақша оқимын.', exampleEn: 'I study Kazakh every day.' },
  { id: 'vb-4', category: 'Common Verbs', kz: 'Сөйлеу', en: 'To speak', translit: 'Söyleu', guide: 'söy-LEW', syllables: 'Сөй-леу', exampleKz: 'Мен қазақша сөйлеп үйреніп жүрмін.', exampleEn: 'I am learning to speak Kazakh.' },
  { id: 'vb-5', category: 'Common Verbs', kz: 'Жазу', en: 'To write', translit: 'Jazu', guide: 'jah-ZOO', syllables: 'Жа-зу', exampleKz: 'Жаңа сөздерді дәптерге жазыңыз.', exampleEn: 'Write the new words in a notebook.' },
  { id: 'vb-6', category: 'Common Verbs', kz: 'Талқылау', en: 'To discuss', translit: 'Talqylau', guide: 'tahl-qy-LOW', syllables: 'Тал-қы-лау', exampleKz: 'Ертеңгі кездесуде осы мәселені талқылаймыз.', exampleEn: 'We will discuss this issue at tomorrow’s meeting.' },
  { id: 'vb-7', category: 'Common Verbs', kz: 'Қолдау', en: 'To support', translit: 'Qoldau', guide: 'qol-DOW', syllables: 'Қол-дау', exampleKz: 'Әріптестерім менің бастамамды қолдады.', exampleEn: 'My colleagues supported my initiative.' },
  { id: 'vb-8', category: 'Common Verbs', kz: 'Түсіндіру', en: 'To explain', translit: 'Tüsindiru', guide: 'tü-sin-di-RÜ', syllables: 'Тү-сін-ді-ру', exampleKz: 'Осы ережені тағы бір рет түсіндіріңізші.', exampleEn: 'Please explain this rule one more time.' },

  // 18. Everyday Expressions
  { id: 'ex-1', category: 'Everyday Expressions', kz: 'Рақмет!', en: 'Thank you!', translit: 'Raqmet!', guide: 'rahq-MET', syllables: 'Рақ-мет', exampleKz: 'Көмегіңіз үшін көп рақмет!', exampleEn: 'Thank you very much for your help!' },
  { id: 'ex-2', category: 'Everyday Expressions', kz: 'Кешіріңіз', en: 'Excuse me / Sorry (formal)', translit: 'Keshiriñiz', guide: 'ke-shi-ri-NGIZ', syllables: 'Ке-ші-рі-ңіз', exampleKz: 'Кешіріңіз, сағат неше болды?', exampleEn: 'Excuse me, what time is it?' },
  { id: 'ex-3', category: 'Everyday Expressions', kz: 'Иә / Жоқ', en: 'Yes / No', translit: 'Iä / Joq', guide: 'ee-Ä / joq', syllables: 'Иә / Жоқ', exampleKz: 'Иә, мен түсіндім.', exampleEn: 'Yes, I understood.' },
  { id: 'ex-4', category: 'Everyday Expressions', kz: 'Түсінбедім', en: 'I did not understand', translit: 'Tüsinbedim', guide: 'tü-sin-be-DIM', syllables: 'Тү-сін-бе-дім', exampleKz: 'Кешіріңіз, мен түсінбедім. Қайталаңызшы.', exampleEn: 'Sorry, I didn’t understand. Please repeat.' },
  { id: 'ex-5', category: 'Everyday Expressions', kz: 'Сау болыңыз!', en: 'Goodbye! (formal)', translit: 'Sau bolyñyz!', guide: 'sow bo-ly-NGYZ', syllables: 'Сау бо-лы-ңыз', exampleKz: 'Ертеңге дейін сау болыңыз!', exampleEn: 'Goodbye until tomorrow!' },
  { id: 'ex-6', category: 'Everyday Expressions', kz: 'Әрине!', en: 'Of course!', translit: 'Ärine!', guide: 'ä-ri-NE', syllables: 'Ә-ри-не', exampleKz: 'Әрине, көмектесуге дайынмын.', exampleEn: 'Of course, I am ready to help.' },
  { id: 'ex-7', category: 'Everyday Expressions', kz: 'Өкінішке қарай', en: 'Unfortunately', translit: 'Ökinishke qaray', guide: 'ö-ki-nish-KE qah-RAY', syllables: 'Ө-кі-ніш-ке қа-рай', exampleKz: 'Өкінішке қарай, бүгін уақытым жоқ.', exampleEn: 'Unfortunately, I don’t have time today.' },

  // 19. Restaurants and Cafes
  { id: 'res-1', category: 'Restaurants and Cafes', kz: 'Мәзір', en: 'Menu', translit: 'Mäzir', guide: 'mä-ZIR', syllables: 'Мә-зір', exampleKz: 'Мәзірді беріңізші.', exampleEn: 'Please give me the menu.' },
  { id: 'res-2', category: 'Restaurants and Cafes', kz: 'Есеп', en: 'Bill / Check', translit: 'Esep', guide: 'ye-SEP', syllables: 'Е-сеп', exampleKz: 'Есепті әкеліңізші.', exampleEn: 'Please bring the check.' },
  { id: 'res-3', category: 'Restaurants and Cafes', kz: 'Өте дәмді!', en: 'Very delicious!', translit: 'Öte dämdi!', guide: 'ö-TE däm-DI', syllables: 'Ө-те дәм-ді', exampleKz: 'Палау өте дәмді екен!', exampleEn: 'The pilaf is very delicious!' },
  { id: 'res-4', category: 'Restaurants and Cafes', kz: 'Шотты бөлу', en: 'To split the bill', translit: 'Shotty bölu', guide: 'shot-TY bö-LÜ', syllables: 'Шот-ты бө-лу', exampleKz: 'Шотты бөліп төлеуге бола ма?', exampleEn: 'Can we split the bill and pay?' },

  // 20. Emergency Situations
  { id: 'emg-1', category: 'Emergency Situations', kz: 'Көмектесіңізші!', en: 'Please help! (urgent)', translit: 'Kömektesiñizshi!', guide: 'kö-mek-te-si-NGIZ-shi', syllables: 'Кө-мек-те-сі-ңіз-ші', exampleKz: 'Өтінемін, көмектесіңізші!', exampleEn: 'Please, help me!' },
  { id: 'emg-2', category: 'Emergency Situations', kz: 'Жедел жәрдем', en: 'Ambulance', translit: 'Jedel järdem', guide: 'je-DEL jär-DEM', syllables: 'Же-дел жәр-дем', exampleKz: 'Жедел жәрдем шақырыңыз!', exampleEn: 'Call an ambulance! (103 in Kazakhstan)' },
  { id: 'emg-3', category: 'Emergency Situations', kz: 'Полиция', en: 'Police', translit: 'Politsiya', guide: 'po-li-TSI-ya', syllables: 'По-ли-ци-я', exampleKz: 'Қазақстанда полиция нөмірі — 102.', exampleEn: 'In Kazakhstan the police number is 102.' },
  { id: 'emg-4', category: 'Emergency Situations', kz: 'Төтенше жағдай', en: 'Emergency situation', translit: 'Tötenshe jağday', guide: 'tö-ten-SHE jahgh-DAY', syllables: 'Тө-тен-ше жағ-дай', exampleKz: 'Төтенше жағдайда 112 нөміріне қоңырау шалыңыз.', exampleEn: 'In an emergency call 112.' },

  // 21. Nature and Geography
  { id: 'nat-1', category: 'Nature and Geography', kz: 'Дала', en: 'Steppe / Open plain', translit: 'Dala', guide: 'dah-LA', syllables: 'Да-ла', exampleKz: 'Сарыарқаның кең даласы көз тартады.', exampleEn: 'The vast steppe of Saryarka catches the eye.' },
  { id: 'nat-2', category: 'Nature and Geography', kz: 'Тау', en: 'Mountain', translit: 'Tau', guide: 'tow', syllables: 'Тау', exampleKz: 'Алатау баурайында Алматы орналасқан.', exampleEn: 'Almaty lies at the foothills of the Alatau mountains.' },
  { id: 'nat-3', category: 'Nature and Geography', kz: 'Көл', en: 'Lake', translit: 'Köl', guide: 'köl', syllables: 'Көл', exampleKz: 'Бурабай көлінің суы мөлдір.', exampleEn: 'The water of Lake Burabai is crystal clear.' },
  { id: 'nat-4', category: 'Nature and Geography', kz: 'Өзен', en: 'River', translit: 'Özen', guide: 'ö-ZEN', syllables: 'Ө-зен', exampleKz: 'Ертіс — Қазақстандағы ең үлкен өзендердің бірі.', exampleEn: 'The Irtysh is one of the largest rivers in Kazakhstan.' },
  { id: 'nat-5', category: 'Nature and Geography', kz: 'Табиғатты қорғау', en: 'Environmental protection', translit: 'Tabiğatty qorğau', guide: 'tah-bi-ghaht-TY qor-GHOW', syllables: 'Та-би-ғат-ты қор-ғау', exampleKz: 'Табиғатты қорғау — ортақ міндетіміз.', exampleEn: 'Protecting nature is our shared duty.' },
  { id: 'nat-6', category: 'Nature and Geography', kz: 'Қорық', en: 'Nature reserve', translit: 'Qoryq', guide: 'qo-RYQ', syllables: 'Қо-рық', exampleKz: 'Ақсу-Жабағылы қорығы ерекше қорғалады.', exampleEn: 'The Aksu-Zhabagly reserve is specially protected.' },

  // 22. Kazakh Culture and Traditions
  { id: 'cul-1', category: 'Kazakh Culture and Traditions', kz: 'Қонақжайлылық', en: 'Hospitality', translit: 'Qonaqjaylylyq', guide: 'qo-nahq-jay-ly-LYQ', syllables: 'Қо-нақ-жай-лы-лық', exampleKz: 'Қонақжайлылық — қазақ халқының асыл қасиеті.', exampleEn: 'Hospitality is a treasured quality of the Kazakh people.' },
  { id: 'cul-2', category: 'Kazakh Culture and Traditions', kz: 'Дастарқан', en: 'Traditional feast table', translit: 'Dastarqan', guide: 'dahs-tahr-QAHN', syllables: 'Дас-тар-қан', exampleKz: 'Мерекеде кең дастарқан жайылды.', exampleEn: 'A generous table was spread for the holiday.' },
  { id: 'cul-3', category: 'Kazakh Culture and Traditions', kz: 'Домбыра', en: 'Dombra (traditional two-string lute)', translit: 'Dombyra', guide: 'dom-by-RA', syllables: 'Дом-бы-ра', exampleKz: 'Ол домбырада күй орындады.', exampleEn: 'He/she performed a kui melody on the dombra.' },
  { id: 'cul-4', category: 'Kazakh Culture and Traditions', kz: 'Киіз үй', en: 'Yurt (traditional felt dwelling)', translit: 'Kiyiz üy', guide: 'ki-YIZ üy', syllables: 'Ки-із үй', exampleKz: 'Наурыз мерекесінде алаңға киіз үй тігілді.', exampleEn: 'A yurt was set up on the square for the Nauryz holiday.' },
  { id: 'cul-5', category: 'Kazakh Culture and Traditions', kz: 'Айтыс', en: 'Aitys (improvised poetic duel)', translit: 'Aytys', guide: 'ay-TYS', syllables: 'Ай-тыс', exampleKz: 'Айтыс — сөз өнерінің биік үлгісі.', exampleEn: 'Aitys is a high form of oral poetic art.' },
  { id: 'cul-6', category: 'Kazakh Culture and Traditions', kz: 'Бата', en: 'Blessing / Benediction', translit: 'Bata', guide: 'bah-TA', syllables: 'Ба-та', exampleKz: 'Үлкендер жастарға ақ батасын берді.', exampleEn: 'The elders gave their sincere blessing to the youth.' },

  // 23. Technology and Digital Life
  { id: 'tech-1', category: 'Technology and Digital Life', kz: 'Жасанды интеллект', en: 'Artificial intelligence', translit: 'Jasandy intellekt', guide: 'jah-sahn-DY in-tel-LEKT', syllables: 'Жа-сан-ды ин-тел-лект', exampleKz: 'Жасанды интеллект білім беру саласын өзгертіп жатыр.', exampleEn: 'Artificial intelligence is transforming education.' },
  { id: 'tech-2', category: 'Technology and Digital Life', kz: 'Деректер қоры', en: 'Database', translit: 'Derekter qory', guide: 'de-rek-TER qo-RY', syllables: 'Де-рек-тер қо-ры', exampleKz: 'Пайдаланушылар деректер қорында сақталады.', exampleEn: 'Users are stored in the database.' },
  { id: 'tech-3', category: 'Technology and Digital Life', kz: 'Қауіпсіздік', en: 'Security / Safety', translit: 'Qauipsizdik', guide: 'qah-wip-siz-DIK', syllables: 'Қау-іп-сіз-дік', exampleKz: 'Киберқауіпсіздік талаптарын сақтау маңызды.', exampleEn: 'It is important to follow cybersecurity standards.' },
  { id: 'tech-4', category: 'Technology and Digital Life', kz: 'Қосымша', en: 'Mobile / Web application', translit: 'Qosymsha', guide: 'qo-sym-SHA', syllables: 'Қо-сым-ша', exampleKz: 'Бұл қосымша қазақ тілін үйренуді жеңілдетеді.', exampleEn: 'This application makes learning Kazakh easier.' },
  { id: 'tech-5', category: 'Technology and Digital Life', kz: 'Жаңарту', en: 'To update / Upgrade', translit: 'Jañartu', guide: 'jah-ngahr-TOO', syllables: 'Жа-ңар-ту', exampleKz: 'Жүйені жүйелі түрде жаңартып отыру керек.', exampleEn: 'The system needs to be updated regularly.' },
  { id: 'tech-6', category: 'Technology and Digital Life', kz: 'Қолжетімді', en: 'Accessible / Available', translit: 'Qoljetimdi', guide: 'qol-je-tim-DI', syllables: 'Қол-же-тім-ді', exampleKz: 'Онлайн курстар баршаға қолжетімді.', exampleEn: 'Online courses are accessible to everyone.' },

  // 24. Society and Debate
  { id: 'soc-1', category: 'Society and Debate', kz: 'Пікірталас', en: 'Debate / Discussion', translit: 'Pikirtalas', guide: 'pi-kir-tah-LAHS', syllables: 'Пі-кір-та-лас', exampleKz: 'Семинарда қызу пікірталас өтті.', exampleEn: 'A lively debate took place at the seminar.' },
  { id: 'soc-2', category: 'Society and Debate', kz: 'Дәлел', en: 'Evidence / Argument', translit: 'Dälel', guide: 'dä-LEL', syllables: 'Дә-лел', exampleKz: 'Бұл пікірді нақты дәлелдермен негіздеу керек.', exampleEn: 'This view must be supported with concrete evidence.' },
  { id: 'soc-3', category: 'Society and Debate', kz: 'Ынтымақтастық', en: 'Cooperation / Collaboration', translit: 'Yntymaqtastyq', guide: 'yn-ty-mahq-tahs-TYQ', syllables: 'Ын-ты-мақ-тас-тық', exampleKz: 'Халықаралық ынтымақтастық нығайып келеді.', exampleEn: 'International cooperation is growing stronger.' },
  { id: 'soc-4', category: 'Society and Debate', kz: 'Тұрақты даму', en: 'Sustainable development', translit: 'Tūraqty damu', guide: 'too-rahq-TY dah-MOO', syllables: 'Тұ-рақ-ты да-му', exampleKz: 'Тұрақты даму болашақ ұрпақ үшін маңызды.', exampleEn: 'Sustainable development matters for future generations.' },
  { id: 'soc-5', category: 'Society and Debate', kz: 'Дегенмен', en: 'Nevertheless / However', translit: 'Degenmen', guide: 'de-gen-MEN', syllables: 'Де-ген-мен', exampleKz: 'Дегенмен, бұл ұсынысты талқылау қажет.', exampleEn: 'Nevertheless, this proposal needs discussion.' },
  { id: 'soc-6', category: 'Society and Debate', kz: 'Сонымен қатар', en: 'Furthermore / In addition', translit: 'Sonumen qatar', guide: 'so-ny-MEN qah-TAHR', syllables: 'Со-ны-мен қа-тар', exampleKz: 'Сонымен қатар, жаңа зерттеулер жарияланды.', exampleEn: 'Furthermore, new studies were published.' },

  // 25. Proverbs and Idioms
  { id: 'prv-1', category: 'Proverbs and Idioms', kz: 'Еңбек түбі — зейнет', en: 'The fruit of hard work is reward', translit: 'Eñbek tübi — zeynet', guide: 'yeng-BEK tü-BI zey-NET', syllables: 'Ең-бек тү-бі — зей-нет', exampleKz: 'Көп оқысаң, еңбек түбі — зейнет.', exampleEn: 'If you study diligently, hard work brings reward.' },
  { id: 'prv-2', category: 'Proverbs and Idioms', kz: 'Көз қорқақ, қол батыр', en: 'The eye is timid, the hand is brave', translit: 'Köz qorqaq, qol batyr', guide: 'köz qor-QAHQ, qol bah-TYR', syllables: 'Көз қор-қақ, қол ба-тыр', exampleKz: 'Қиын көрінсе де бастап көр: көз қорқақ, қол батыр.', exampleEn: 'Try starting even if it looks hard: the eye fears, the hand succeeds.' },
  { id: 'prv-3', category: 'Proverbs and Idioms', kz: 'Оқу инемен құдық қазғандай', en: 'Learning is like digging a well with a needle', translit: 'Oqu inemen qūdyq qazğanday', guide: 'o-QOO i-ne-MEN qoo-DYQ qahz-ghahn-DAY', syllables: 'О-қу и-не-мен құ-дық қаз-ған-дай', exampleKz: 'Абай айтқандай, оқу инемен құдық қазғандай.', exampleEn: 'As Abai said, learning requires steady patience.' },
  { id: 'prv-4', category: 'Proverbs and Idioms', kz: 'Көңілім толды', en: 'I am pleased / satisfied (idiom)', translit: 'Köñilim toldy', guide: 'kö-ngi-LIM tol-DY', syllables: 'Кө-ңі-лім тол-ды', exampleKz: 'Студенттердің жауабына көңілім толды.', exampleEn: 'I was very pleased with the students’ answers.' },
  { id: 'prv-5', category: 'Proverbs and Idioms', kz: 'Бірлік болмай, тірлік болмас', en: 'Without unity, there is no progress', translit: 'Birlik bolmay, tirlik bolmas', guide: 'bir-LIK bol-MAY, tir-LIK bol-MAHS', syllables: 'Бір-лік бол-май, тір-лік бол-мас', exampleKz: 'Командада бірлік болмай, тірлік болмас.', exampleEn: 'Without unity in a team, nothing thrives.' },

  // 26. Medical & Clinical Exchange Expansion (KazNMU / International Medical Students)
  { id: 'med-6', category: 'Medical and Hospital Vocabulary', kz: 'Науқас', en: 'Patient', translit: 'Nauqas', guide: 'now-QAHS', syllables: 'Нау-қас', exampleKz: 'Науқастың жағдайы қазір тұрақты.', exampleEn: 'The patient’s condition is stable now.' },
  { id: 'med-7', category: 'Medical and Hospital Vocabulary', kz: 'Қан қысымы', en: 'Blood pressure', translit: 'Qan qysymy', guide: 'qahn qy-sy-MY', syllables: 'Қан қы-сы-мы', exampleKz: 'Қан қысымыңызды өлшеп көрейік.', exampleEn: 'Let’s measure your blood pressure.' },
  { id: 'med-8', category: 'Medical and Hospital Vocabulary', kz: 'Тамыр соғысы', en: 'Pulse / Heart rate', translit: 'Tamyr soğısy', guide: 'tah-MYR so-ghy-SY', syllables: 'Та-мыр со-ғы-сы', exampleKz: 'Тамыр соғысы минутына жетпіс екі рет.', exampleEn: 'The pulse rate is seventy-two beats per minute.' },
  { id: 'med-9', category: 'Medical and Hospital Vocabulary', kz: 'Дене қызуы', en: 'Body temperature / Fever', translit: 'Dene qyzuy', guide: 'de-NE qy-zoo-Y', syllables: 'Де-не қы-зу-ы', exampleKz: 'Кештен бері дене қызуыңыз көтерілді ме?', exampleEn: 'Has your temperature risen since last evening?' },
  { id: 'med-10', category: 'Medical and Hospital Vocabulary', kz: 'Дәріге аллергия', en: 'Medication allergy', translit: 'Därige allergiya', guide: 'dä-ri-GE ahl-ler-GI-ya', syllables: 'Дә-рі-ге ал-лер-ги-я', exampleKz: 'Сіздің қандай да бір дәріге аллергияңыз бар ма?', exampleEn: 'Do you have an allergy to any medication?' },
  { id: 'med-11', category: 'Medical and Hospital Vocabulary', kz: 'Қай жеріңіз ауырады?', en: 'Where does it hurt? (polite)', translit: 'Qay jeriñiz auyrady?', guide: 'qay je-ri-NGIZ ow-y-RAH-dy', syllables: 'Қай же-рі-ңіз ау-ы-ра-ды', exampleKz: 'Айтыңызшы, нақты қай жеріңіз ауырады?', exampleEn: 'Please tell me exactly where it hurts.' },
  { id: 'med-12', category: 'Medical and Hospital Vocabulary', kz: 'Кеуде тұсының ауруы', en: 'Chest pain', translit: 'Keude tūsynyñ auruı', guide: 'kew-DE too-sy-NYNG ow-roo-Y', syllables: 'Кеу-де тұ-сы-ның ау-ру-ы', exampleKz: 'Кеуде тұсының ауруы қашан басталды?', exampleEn: 'When did the chest pain begin?' },
  { id: 'med-13', category: 'Medical and Hospital Vocabulary', kz: 'Тыныс алу қиындығы', en: 'Shortness of breath', translit: 'Tynys alu qiyndyğı', guide: 'ty-NYS ah-LOO qi-yn-dy-GHY', syllables: 'Ты-ныс а-лу қи-ын-ды-ғы', exampleKz: 'Баспалдақпен көтерілгенде тыныс алу қиындығы бола ма?', exampleEn: 'Do you feel shortness of breath when climbing stairs?' },
  { id: 'med-14', category: 'Medical and Hospital Vocabulary', kz: 'Бас айналу', en: 'Dizziness', translit: 'Bas aynalu', guide: 'bahs ay-nah-LOO', syllables: 'Бас ай-на-лу', exampleKz: 'Таңертең тұрғанда бас айналу байқалады.', exampleEn: 'Dizziness is noticed when standing up in the morning.' },
  { id: 'med-15', category: 'Medical and Hospital Vocabulary', kz: 'Жүрек айну', en: 'Nausea', translit: 'Jürek aynu', guide: 'jü-REK ay-NOO', syllables: 'Жү-рек ай-ну', exampleKz: 'Тамақтан кейін жүрек айну мазалай ма?', exampleEn: 'Does nausea bother you after meals?' },
  { id: 'med-16', category: 'Medical and Hospital Vocabulary', kz: 'Сырттай қарап тексеру', en: 'Physical examination', translit: 'Syrttay qarap tekseru', guide: 'syrt-TAY qah-RAHP tek-se-RÜ', syllables: 'Сырт-тай қа-рап тек-се-ру', exampleKz: 'Қазір сізді сырттай қарап тексеремін.', exampleEn: 'Now I will perform a physical examination.' },
  { id: 'med-17', category: 'Medical and Hospital Vocabulary', kz: 'Қан талдауы', en: 'Blood test', translit: 'Qan taldauy', guide: 'qahn tahl-dow-Y', syllables: 'Қан тал-дау-ы', exampleKz: 'Ертең таңертең ашқарынға қан талдауын тапсырыңыз.', exampleEn: 'Please give a blood test tomorrow morning on an empty stomach.' },
  { id: 'med-18', category: 'Medical and Hospital Vocabulary', kz: 'Дәрі рецепті', en: 'Prescription', translit: 'Däri retsepti', guide: 'dä-RI re-TSEP-ti', syllables: 'Дә-рі ре-цеп-ті', exampleKz: 'Бұл дәрі дәріханада тек дәрі рецептімен беріледі.', exampleEn: 'This medicine is dispensed at the pharmacy by prescription only.' },
  { id: 'med-19', category: 'Medical and Hospital Vocabulary', kz: 'Палата / Бөлімше', en: 'Hospital ward / Department', translit: 'Palata / Bölimshe', guide: 'pah-LAH-ta / bö-lim-SHE', syllables: 'Па-ла-та / Бө-лім-ше', exampleKz: 'Біз терапия бөлімшесіндегі бесінші палатадамыз.', exampleEn: 'We are in ward five of the internal medicine department.' },
  { id: 'med-20', category: 'Medical and Hospital Vocabulary', kz: 'Ауырсыну деңгейі', en: 'Pain scale / Pain level', translit: 'Auyrsynu deñgeyi', guide: 'ow-yr-sy-NOO deng-ge-YI', syllables: 'Ау-ыр-сы-ну дең-ге-йі', exampleKz: 'Бірден онға дейін ауырсыну деңгейіңіз қанша?', exampleEn: 'From one to ten, what is your pain level?' },
  { id: 'med-21', category: 'Medical and Hospital Vocabulary', kz: 'Терең тыныс алыңыз', en: 'Take a deep breath (polite)', translit: 'Tereñ tynys alyñyz', guide: 'te-RENG ty-NYS ah-ly-NGYZ', syllables: 'Те-рең ты-ныс а-лы-ңыз', exampleKz: 'Өкпеңізді тыңдауым үшін терең тыныс алыңыз.', exampleEn: 'Please take a deep breath so I can listen to your lungs.' },
  { id: 'med-22', category: 'Medical and Hospital Vocabulary', kz: 'Екпе / Вакцинация', en: 'Vaccination', translit: 'Ekpe / Vaktsinatsiya', guide: 'yek-PE / vahk-tsi-NAH-tsi-ya', syllables: 'Ек-пе / Вак-ци-на-ци-я', exampleKz: 'Тұмауға қарсы екпені емханада салдыруға болады.', exampleEn: 'You can get the flu vaccination at the clinic.' },
  { id: 'med-23', category: 'Medical and Hospital Vocabulary', kz: 'Емхана', en: 'Outpatient clinic / Polyclinic', translit: 'Emhana', guide: 'yem-khah-NA', syllables: 'Ем-ха-на', exampleKz: 'Студенттік емхана университеттің жанында.', exampleEn: 'The student clinic is near the university.' },

  // 27. A2–C1 Academic, Professional & Discourse Depth
  { id: 'uni-7', category: 'University and Education', kz: 'Тәжірибе алмасу', en: 'Academic exchange / Practicum', translit: 'Täjiribe almasu', guide: 'tä-ji-ri-BE ahl-mah-SOO', syllables: 'Тә-жі-ри-бе ал-ма-су', exampleKz: 'Тәжірибе алмасу бағдарламасы бізге мол мүмкіндік береді.', exampleEn: 'The exchange program gives us many opportunities.' },
  { id: 'uni-8', category: 'University and Education', kz: 'Клиникалық практика', en: 'Clinical rotation / practice', translit: 'Klinikalyq praktika', guide: 'kli-ni-kah-LYQ prahk-ti-KA', syllables: 'Кли-ни-ка-лық прак-ти-ка', exampleKz: 'Келесі аптада клиникалық практикамыз басталады.', exampleEn: 'Our clinical rotation starts next week.' },
  { id: 'uni-9', category: 'University and Education', kz: 'Дәріс', en: 'Lecture', translit: 'Däris', guide: 'dä-RIS', syllables: 'Дә-ріс', exampleKz: 'Профессордың дәрісі өте мазмұнды өтті.', exampleEn: 'The professor’s lecture was very informative.' },
  { id: 'uni-10', category: 'University and Education', kz: 'Ғылыми жетекші', en: 'Research supervisor / Advisor', translit: 'Ğylymi jetekshi', guide: 'ghy-ly-MI je-tek-SHI', syllables: 'Ғы-лы-ми же-тек-ші', exampleKz: 'Ғылыми жетекшім мақаламды қарап шықты.', exampleEn: 'My research supervisor reviewed my article.' },
  { id: 'wk-7', category: 'Work and Professions', kz: 'Жауапкершілік', en: 'Responsibility / Accountability', translit: 'Jauapkershilik', guide: 'jah-wahp-ker-shi-LIK', syllables: 'Жау-ап-кер-ші-лік', exampleKz: 'Дәрігер мамандығы үлкен жауапкершілікті талап етеді.', exampleEn: 'The medical profession demands great responsibility.' },
  { id: 'wk-8', category: 'Work and Professions', kz: 'Басымдық', en: 'Priority', translit: 'Basymdyq', guide: 'bah-sym-DYQ', syllables: 'Ба-сым-дық', exampleKz: 'Науқастың қауіпсіздігі — біздің басты басымдығымыз.', exampleEn: 'Patient safety is our top priority.' },
  { id: 'wk-9', category: 'Work and Professions', kz: 'Ұсыныс', en: 'Proposal / Recommendation', translit: 'Ūsynys', guide: 'oo-sy-NYS', syllables: 'Ұ-сы-ныс', exampleKz: 'Бұл ұсынысты талқылауға әбден болады.', exampleEn: 'This proposal is definitely worth discussing.' },
  { id: 'wk-10', category: 'Work and Professions', kz: 'Кесте / Мерзім', en: 'Schedule / Deadline', translit: 'Keste / Merzim', guide: 'kes-TE / mer-ZIM', syllables: 'Кес-те / Мер-зім', exampleKz: 'Есепті тапсыру мерзімі жұма күні аяқталады.', exampleEn: 'The deadline for submitting the report ends on Friday.' },
  { id: 'tech-7', category: 'Technology and Digital Life', kz: 'Офлайн режим', en: 'Offline mode', translit: 'Oflayn rejim', guide: 'of-LAYN re-JIM', syllables: 'Оф-лайн ре-жим', exampleKz: 'Интернетсіз офлайн режимде де сөздерді қайталауға болады.', exampleEn: 'You can also review words in offline mode without internet.' },
  { id: 'tech-8', category: 'Technology and Digital Life', kz: 'Ақпараттық жүйе', en: 'Information system', translit: 'Aqparattyq jüye', guide: 'ahq-pah-raht-TYQ jü-YE', syllables: 'Ақ-па-рат-тық жү-йе', exampleKz: 'Ауруханада жаңа ақпараттық жүйе іске қосылды.', exampleEn: 'A new information system was launched at the hospital.' },
  { id: 'tech-9', category: 'Technology and Digital Life', kz: 'Құпиялылық', en: 'Privacy / Confidentiality', translit: 'Qūpiyalylyq', guide: 'qoo-pi-yah-ly-LYQ', syllables: 'Құ-пи-я-лы-лық', exampleKz: 'Науқастардың деректерінің құпиялылығы қатаң сақталады.', exampleEn: 'Confidentiality of patient data is strictly protected.' },
  { id: 'tech-10', category: 'Technology and Digital Life', kz: 'Кері байланыс', en: 'Feedback', translit: 'Keri baylanys', guide: 'ke-RI bay-lah-NYS', syllables: 'Ке-рі бай-ла-ныс', exampleKz: 'Оқытушыдан нақты кері байланыс алдым.', exampleEn: 'I received clear feedback from the instructor.' },
  { id: 'soc-7', category: 'Society and Debate', kz: 'Сайып келгенде', en: 'Ultimately / In the end', translit: 'Sayyp kelgende', guide: 'sah-YYP kel-gen-DE', syllables: 'Са-йып кел-ген-де', exampleKz: 'Сайып келгенде, жүйелі дайындық нәтиже береді.', exampleEn: 'Ultimately, consistent preparation yields results.' },
  { id: 'soc-8', category: 'Society and Debate', kz: 'Осыған байланысты', en: 'In connection with this / Therefore', translit: 'Osyğan baylanysty', guide: 'o-sy-GHAN bay-lah-nys-TY', syllables: 'О-сы-ған бай-ла-ныс-ты', exampleKz: 'Осыған байланысты жаңа оқу құралы әзірленді.', exampleEn: 'In connection with this, a new study guide was developed.' },
  { id: 'soc-9', category: 'Society and Debate', kz: 'Тиімділік', en: 'Effectiveness / Efficiency', translit: 'Tiimdilik', guide: 'ti-yim-di-LIK', syllables: 'Ти-ім-ді-лік', exampleKz: 'Бұл әдістің тиімділігі тәжірибеде дәлелденді.', exampleEn: 'The effectiveness of this method was proven in practice.' },
  { id: 'soc-10', category: 'Society and Debate', kz: 'Айырмашылық', en: 'Difference / Distinction', translit: 'Ayyrmashylyq', guide: 'ah-yyr-mah-shy-LYQ', syllables: 'А-йыр-ма-шы-лық', exampleKz: 'Екі тәсілдің арасында маңызды айырмашылық бар.', exampleEn: 'There is an important difference between the two approaches.' },
  { id: 'ex-8', category: 'Everyday Expressions', kz: 'Қайталап айта аласыз ба?', en: 'Could you repeat that? (polite)', translit: 'Qaytalap ayta alasyz ba?', guide: 'qay-tah-LAHP ay-TA ah-lah-SYZ ba', syllables: 'Қай-та-лап ай-та а-ла-сыз ба', exampleKz: 'Кешіріңіз, сұрағыңызды қайталап айта аласыз ба?', exampleEn: 'Excuse me, could you repeat your question?' },
  { id: 'ex-9', category: 'Everyday Expressions', kz: 'Баяуырақ сөйлеңізші', en: 'Please speak more slowly', translit: 'Bayauyraq söyleñizshi', guide: 'bah-yow-y-RAHQ söy-le-NGIZ-shi', syllables: 'Ба-яу-ы-рақ сөй-ле-ңіз-ші', exampleKz: 'Мен жаңадан үйреніп жүрмін, баяуырақ сөйлеңізші.', exampleEn: 'I am just learning, please speak more slowly.' },
  { id: 'ex-10', category: 'Everyday Expressions', kz: 'Сауығып кетіңіз!', en: 'Get well soon! (polite)', translit: 'Sauyğyp ketiñiz!', guide: 'sow-y-GHYP ke-ti-NGIZ', syllables: 'Сау-ы-ғып ке-ті-ңіз', exampleKz: 'Өзіңізді күтіңіз, тезірек сауығып кетіңіз!', exampleEn: 'Take care of yourself, get well soon!' },
  { id: 'ex-11', category: 'Everyday Expressions', kz: 'Менің ойымша', en: 'In my opinion', translit: 'Meniñ oyymsha', guide: 'me-NING o-yym-SHA', syllables: 'Ме-нің о-йым-ша', exampleKz: 'Менің ойымша, бұл мәселені бірге шешкен дұрыс.', exampleEn: 'In my opinion, it is better to solve this issue together.' },
];

export const VOCABULARY: VocabWord[] = [
  ...BASE_VOCABULARY,
  ...A1_EXPANSION_VOCABULARY,
  ...A2_VOCABULARY,
  ...B1_VOCABULARY,
  ...B2_VOCABULARY,
  ...C1_VOCABULARY,
  ...THEMATIC_VOCABULARY,
];

