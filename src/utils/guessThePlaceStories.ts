import { BUILTIN_BRAND_ASSETS, DEFAULT_ANIMATION_CONFIG, DEFAULT_QC_CHECKLIST } from '../data/socialStudioData';
import { auth } from '../firebase';
import type {
  PlaceVisionScanResult,
  SocialStudioAsset,
  SocialStudioItem,
  StudioStoryFrame,
} from '../types';
import { resolveStudioAssetUrl } from './socialStudioExport';
import { computeAssetFingerprint, savePlaceVisionCache } from './socialStudioSync';

export type GuessPlaceCategory =
  | 'Architecture'
  | 'Geography'
  | 'History'
  | 'Cities'
  | 'Infrastructure'
  | 'Culture'
  | 'Uploaded';

export type GuessDifficulty = 'Easy' | 'Medium' | 'Hard';

export interface GuessPlaceEntry {
  id: string;
  assetId: string;
  assetRef: string;
  title: string;
  kazakh: string;
  translit: string;
  category: GuessPlaceCategory;
  region: string;
  cluePrompt: string;
  revealFact: string;
  distractors: [string, string, string];
  previewUrl: string;
  difficulty: GuessDifficulty;
  vocabHighlight?: string;
  isCustom?: boolean;
  visualSummary?: string;
  confidence?: 'high' | 'medium' | 'low';
}

interface RawPlaceSpec {
  id: string;
  assetId: string;
  title: string;
  kazakh: string;
  translit: string;
  category: Exclude<GuessPlaceCategory, 'Uploaded'>;
  region: string;
  cluePrompt: string;
  revealFact: string;
  distractors: [string, string, string];
}

const CURATED_GUESS_PLACES: RawPlaceSpec[] = [
  // Architecture
  {
    id: 'place-baiterek',
    assetId: 'qazaq-land-01',
    title: 'Baiterek Tower',
    kazakh: 'Бәйтерек',
    translit: 'bay-teh-REK',
    category: 'Architecture',
    region: 'Astana · Left Bank',
    cluePrompt: '97-meter steel poplar cradling a golden sun sphere on a ceremonial boulevard',
    revealFact: 'Inspired by the Kazakh legend of the mythical bird Samruk laying a golden egg in the Tree of Life. "Бәйтерек" means tall poplar.',
    distractors: ['Khan Shatyr · Хан Шатыр', 'Astana Opera · Астана Опера', 'Zenkov Cathedral · Зенков'],
  },
  {
    id: 'place-khan-shatyr',
    assetId: 'qazaq-land-02',
    title: 'Khan Shatyr',
    kazakh: 'Хан Шатыр',
    translit: 'khan shah-TYR',
    category: 'Architecture',
    region: 'Astana · Turan Axis',
    cluePrompt: 'World’s tallest tensile canopy tent shielding an indoor beach & atrium',
    revealFact: 'Designed by Norman Foster in translucent ETFE so it stays sunlit at -30°C. "Хан Шатыр" literally translates as Royal Marquee.',
    distractors: ['Palace of Peace · Бейбітшілік сарайы', 'Baiterek Tower · Бәйтерек', 'Nur-Astana · Нұр-Астана'],
  },
  {
    id: 'place-palace-peace',
    assetId: 'qazaq-arch-01',
    title: 'Palace of Peace & Reconciliation',
    kazakh: 'Бейбітшілік сарайы',
    translit: 'bey-beet-shee-LEEK sah-rah-YY',
    category: 'Architecture',
    region: 'Astana · Presidential Park',
    cluePrompt: '62-meter glass-and-granite pyramid topped by stained-glass doves',
    revealFact: 'In Kazakh, "Бейбітшілік" means peace. The glass apex houses an opera hall and hosts the Congress of Leaders of World Religions.',
    distractors: ['Khan Shatyr · Хан Шатыр', 'National Museum · Ұлттық мұражай', 'Astana Sky Disk · Аспан дискі'],
  },
  {
    id: 'place-zenkov',
    assetId: 'qazaq-land-19',
    title: 'Zenkov Cathedral',
    kazakh: 'Вознесенск соборы',
    translit: 'voz-neh-SENSK so-bo-RY',
    category: 'Architecture',
    region: 'Almaty · Panfilov Park',
    cluePrompt: 'Buttercream wooden Tien Shan spruce cathedral famed for standing through 1911’s quake',
    revealFact: 'Standing 56 meters tall in Panfilov Park, this 1907 timber landmark is one of the tallest wooden churches in the world.',
    distractors: ['Astana Opera · Астана Опера', 'Hotel Kazakhstan · Қазақстан', 'Aisha Bibi · Айша бибі'],
  },
  {
    id: 'place-astana-mosque',
    assetId: 'qazaq-land-18',
    title: 'Astana Grand Mosque',
    kazakh: 'Астана Бас мешіті',
    translit: 'ahs-tah-NAH bahs meh-shee-TEE',
    category: 'Architecture',
    region: 'Astana · Esil Park',
    cluePrompt: 'Turquoise ribbed main dome flanked by four 130-meter minarets',
    revealFact: 'Opened in 2022, its 62-meter turquoise dome and white marble colonnade anchor Central Asia’s largest mosque.',
    distractors: ['Yasawi Mausoleum · Ясауи кесенесі', 'Hazrat Sultan · Әзірет Сұлтан', 'Palace of Peace · Бейбітшілік'],
  },
  {
    id: 'place-hotel-kazakhstan',
    assetId: 'qazaq-land-27',
    title: 'Hotel Kazakhstan',
    kazakh: 'Қазақстан қонақ үйі',
    translit: 'qah-zahq-STAHN qo-nahq ü-YEE',
    category: 'Architecture',
    region: 'Almaty · Dostyk Ave',
    cluePrompt: 'Golden scalloped crown perched atop a 1977 seismic-resistant tower',
    revealFact: 'Built along Dostyk Avenue with a signature gilded crown silhouette — "қонақ үй" literally means guest house / hotel.',
    distractors: ['Palace of Republic · Республика сарайы', 'Kok-Tobe Tower · Көктөбе', 'Republic Square · Республика алаңы'],
  },
  {
    id: 'place-astana-opera',
    assetId: 'qazaq-land-28',
    title: 'Astana Opera',
    kazakh: 'Астана Опера',
    translit: 'ahs-tah-NAH o-peh-RAH',
    category: 'Architecture',
    region: 'Astana · Kunaev St',
    cluePrompt: 'Neoclassical portico crowned with bronze chariot & Saka sculpture',
    revealFact: 'Fusing classical Greco-Roman colonnades with Kazakh brass acoustic ornament, it hosts opera in Kazakh, Italian, and Russian.',
    distractors: ['Palace of Republic · Республика сарайы', 'Khan Shatyr · Хан Шатыр', 'Palace of Peace · Бейбітшілік'],
  },
  {
    id: 'place-sky-disk',
    assetId: 'qazaq-hist-11',
    title: 'Astana Library (Sky Disk)',
    kazakh: 'Тұңғыш Президент кітапханасы',
    translit: 'tung-GYSH kee-tahp-khah-nah-SY',
    category: 'Architecture',
    region: 'Astana · Cultural District',
    cluePrompt: 'Cantilevered spherical "observing eye" roof rising above granite gardens',
    revealFact: 'The sweeping circular vault spans one of Kazakhstan’s modernist cultural landmarks — "кітапхана" is the Kazakh word for library.',
    distractors: ['Astana Opera · Астана Опера', 'Khan Shatyr · Хан Шатыр', 'Baiterek Tower · Бәйтерек'],
  },
  {
    id: 'place-palace-republic',
    assetId: 'qazaq-hist-08',
    title: 'Palace of the Republic',
    kazakh: 'Республика сарайы',
    translit: 'res-poob-lee-KAH sah-rah-YY',
    category: 'Architecture',
    region: 'Almaty · Abay Square',
    cluePrompt: 'Slanted golden canopy concert hall anchored by an iconic granite colonnade',
    revealFact: 'Overlooking Abay Square in Almaty, "Республика сарайы" hosts Kazakhstan’s flagship concerts beneath the Tien Shan skyline.',
    distractors: ['Hotel Kazakhstan · Қазақстан', 'Zenkov Cathedral · Зенков', 'Astana Opera · Астана Опера'],
  },

  // Geography
  {
    id: 'place-charyn',
    assetId: 'qazaq-land-04',
    title: 'Charyn Canyon',
    kazakh: 'Шарын шатқалы',
    translit: 'shah-RYN shat-qah-LY',
    category: 'Geography',
    region: 'Almaty Region · Sharyn River',
    cluePrompt: '12-million-year-old crimson sandstone "Valley of Castles" above an emerald river',
    revealFact: '"Шатқал" means gorge or canyon in Kazakh. Its wind-carved spires preserve rare relict ash forests.',
    distractors: ['Boszhira Cliffs · Бозжыра', 'Altyn-Emel Dunes · Айғайқұм', 'Sairam-Ugam Gorge · Сайрам-Өгем'],
  },
  {
    id: 'place-kaindy',
    assetId: 'qazaq-land-05',
    title: 'Kaindy Sunken Forest',
    kazakh: 'Қайыңды көлі',
    translit: 'qah-yng-DY kø-LEE',
    category: 'Geography',
    region: 'Kungey Alatau · 2,000m',
    cluePrompt: 'Glacial turquoise lake pierced by eerie submerged spruce trunks from 1911',
    revealFact: 'Formed by a 1911 limestone landslide earthquake, icy alpine water preserves underwater Schrenk spruce needles like an underwater forest.',
    distractors: ['Kolsai Lakes · Көлсай көлдері', 'Big Almaty Lake · Үлкен Алматы көлі', 'Lake Burabay · Бурабай көлі'],
  },
  {
    id: 'place-kolsai',
    assetId: 'qazaq-land-12',
    title: 'Kolsai Lakes',
    kazakh: 'Көлсай көлдері',
    translit: 'køl-SAY køl-deh-REE',
    category: 'Geography',
    region: 'Northern Tien Shan',
    cluePrompt: 'Three cascading alpine mirror lakes cradled by dense Tien Shan pine slopes',
    revealFact: 'Known as the "Pearls of the Northern Tien Shan." Remember "көл" (køl) = lake and "көлдер" = lakes!',
    distractors: ['Kaindy Lake · Қайыңды көлі', 'Lake Balkhash · Балқаш көлі', 'Big Almaty Lake · Үлкен Алматы'],
  },
  {
    id: 'place-singing-dunes',
    assetId: 'qazaq-land-06',
    title: 'Altyn-Emel Singing Dunes',
    kazakh: 'Айғайқұм',
    translit: 'ay-ghay-QUM',
    category: 'Geography',
    region: 'Jetisu · Ili Valley',
    cluePrompt: '150-meter golden sand ridge that hums like an organ when dry wind blows',
    revealFact: 'Called "Айғайқұм" (Singing Sand) in Kazakh, friction between dry quartz grains creates a deep resonant hum audible kilometers away.',
    distractors: ['Boszhira Chalk Cliffs · Бозжыра', 'Charyn Canyon · Шарын шатқалы', 'Aktau Striped Hills · Ақтау таулары'],
  },
  {
    id: 'place-burabay',
    assetId: 'qazaq-land-13',
    title: 'Burabay & Okzhetpes',
    kazakh: 'Бурабай · Оқжетпес',
    translit: 'boo-rah-BAY · oq-zhet-PES',
    category: 'Geography',
    region: 'Akmola · Kokshetau',
    cluePrompt: 'Pine-clad granite cliffs towering over a mysterious Sphinx Rock island in a northern bay',
    revealFact: '"Оқжетпес" means "an arrow cannot reach it." Legend says Zhumbaktas Sphinx Rock shifts from a young maiden to an elder by viewing angle.',
    distractors: ['Karkaraly Pines · Қарқаралы', 'Kolsai Lakes · Көлсай', 'Big Almaty Lake · Үлкен Алматы'],
  },
  {
    id: 'place-boszhira',
    assetId: 'qazaq-land-14',
    title: 'Boszhira Chalk Cliffs',
    kazakh: 'Бозжыра',
    translit: 'boz-zhy-RAH',
    category: 'Geography',
    region: 'Mangystau · Ustyurt Plateau',
    cluePrompt: 'Sculpted white chalk fangs rising from an ancient dried prehistoric Tethys ocean floor',
    revealFact: 'Fossilized marine shells still dot the snow-white limestone mesas of Mangystau’s Ustyurt Plateau in western Kazakhstan.',
    distractors: ['Altyn-Emel Aktau · Алтынемел Ақтау', 'Charyn Canyon · Шарын', 'Beket-Ata · Бекет ата'],
  },
  {
    id: 'place-balkhash',
    assetId: 'qazaq-land-16',
    title: 'Lake Balkhash',
    kazakh: 'Балқаш көлі',
    translit: 'bahl-QAHSH kø-LEE',
    category: 'Geography',
    region: 'Central–East Kazakhstan',
    cluePrompt: 'One giant crescent lake divided by a strait: freshwater emerald west, salty turquoise east',
    revealFact: 'Uzynaral Strait keeps the western freshwater Ili inflow distinct from the mineral-rich turquoise eastern half.',
    distractors: ['Kolsai Lakes · Көлсай', 'Caspian Coast · Каспий', 'Korgalzhyn · Қорғалжын'],
  },
  {
    id: 'place-bao',
    assetId: 'qazaq-land-20',
    title: 'Big Almaty Lake (BAO)',
    kazakh: 'Үлкен Алматы көлі',
    translit: 'ül-KEN ahl-mah-TY kø-LEE',
    category: 'Geography',
    region: 'Almaty · 2,511m Altitude',
    cluePrompt: 'High-mountain glacial bowl shifting from icy turquoise to deep sapphire above snowy pines',
    revealFact: 'Sitting 2,511m high in Ile-Alatau National Park — "Үлкен" means big, making it a vital high-altitude phrase to remember.',
    distractors: ['Kaindy Lake · Қайыңды', 'Kolsai Lakes · Көлсай', 'Medeu Valley · Медеу'],
  },
  {
    id: 'place-altai',
    assetId: 'qazaq-land-21',
    title: 'Katon-Karagay & Belukha Peak',
    kazakh: 'Қатонқарағай · Мұзтау',
    translit: 'qah-ton-qah-rah-GAY · muz-TAU',
    category: 'Geography',
    region: 'East Kazakhstan · Altai',
    cluePrompt: 'Twin glacial pyramid massif (4,506m) crowning Kazakhstan’s eastern cedar forests',
    revealFact: 'Known in Kazakh as "Мұзтау" (Ice Mountain), Belukha is the highest summit of Siberia and Kazakhstan’s Altai frontier.',
    distractors: ['Big Almaty Lake · Үлкен Алматы', 'Shymbulak · Шымбұлақ', 'Karkaraly · Қарқаралы'],
  },
  {
    id: 'place-altyn-emel-aktau',
    assetId: 'qazaq-land-22',
    title: 'Aktau Striped Mountains',
    kazakh: 'Алтынемел Ақтау таулары',
    translit: 'ahl-tyn-eh-MEL ahq-TAU',
    category: 'Geography',
    region: 'Jetisu · Altyn-Emel Park',
    cluePrompt: 'Rainbow-banded red ochre & chalk clay hills carved by an ancient seabed',
    revealFact: 'Don’t confuse Altyn-Emel’s "Ақтау" (White Mountains) with the Caspian city of the same name—both mean White Mountain!',
    distractors: ['Boszhira Cliffs · Бозжыра', 'Charyn Canyon · Шарын', 'Sairam-Ugam · Сайрам-Өгем'],
  },
  {
    id: 'place-korgalzhyn',
    assetId: 'qazaq-land-24',
    title: 'Korgalzhyn Wetlands',
    kazakh: 'Қорғалжын қорығы',
    translit: 'qor-ghahl-ZHYN qo-ry-GHY',
    category: 'Geography',
    region: 'Akmola Steppe · UNESCO',
    cluePrompt: 'World’s northernmost nesting sanctuary for pink flamingos amidst steppe reeds',
    revealFact: '"Қорық" means nature reserve. Every spring, greater flamingos fly thousands of kilometers north to nest on the steppe wetlands.',
    distractors: ['Lake Balkhash · Балқаш көлі', 'Burabay · Бурабай', 'Aktau Coast · Ақтау'],
  },
  {
    id: 'place-sairam-ugam',
    assetId: 'qazaq-land-25',
    title: 'Sairam-Ugam Gorge',
    kazakh: 'Сайрам-Өгем шатқалы',
    translit: 'say-RAHM ø-GEM shat-qah-LY',
    category: 'Geography',
    region: 'Turkistan · Western Tien Shan',
    cluePrompt: 'Steep southern limestone canyon & cascading waterfall near wild walnut groves',
    revealFact: 'Tucked in southern Kazakhstan near Shymkent, this Western Tien Shan park preserves ancient wild apple and tulip species.',
    distractors: ['Charyn Canyon · Шарын', 'Tamgaly Gorge · Таңбалы', 'Karkaraly · Қарқаралы'],
  },
  {
    id: 'place-karkaraly',
    assetId: 'qazaq-land-26',
    title: 'Karkaraly & Shaitankol',
    kazakh: 'Қарқаралы · Шайтанкөл',
    translit: 'qahr-qah-rah-LY',
    category: 'Geography',
    region: 'Karaganda · Saryarka',
    cluePrompt: 'Granite boulder basin holding an emerald pine-rimmed lake atop steppe hills',
    revealFact: 'An unexpected forested mountain oasis rising straight out of Central Kazakhstan’s golden Saryarka plain.',
    distractors: ['Burabay · Бурабай', 'Kolsai Lakes · Көлсай', 'Altai · Қазақстан Алтайы'],
  },

  // History
  {
    id: 'place-yasawi',
    assetId: 'qazaq-hist-01',
    title: 'Yasawi Mausoleum',
    kazakh: 'Ясауи кесенесі',
    translit: 'yah-sah-WEE keh-seh-neh-SEE',
    category: 'History',
    region: 'Turkistan · UNESCO 1389 CE',
    cluePrompt: 'Colossal Timurid turquoise dome and ribbed brick pishtaq on the Silk Road',
    revealFact: '"Кесене" means mausoleum. Commissioned by Amir Timur in 1389 for poet-philosopher Khoja Ahmed Yasawi, it became Kazakhstan’s first UNESCO site.',
    distractors: ['Aisha Bibi · Айша бибі', 'Babaji Khatun · Бабаджа хатун', 'Astana Grand Mosque · Астана'],
  },
  {
    id: 'place-aisha-bibi',
    assetId: 'qazaq-hist-03',
    title: 'Aisha Bibi Mausoleum',
    kazakh: 'Айша бибі кесенесі',
    translit: 'ay-SHAH bee-BEE keh-seh-neh-SEE',
    category: 'History',
    region: 'Taraz · 11th Century',
    cluePrompt: 'Square Karakhanid shrine clad in 60 unique carved terracotta geometric tiles',
    revealFact: 'No two floral patterns on its facade repeat. Taraz locals call it an enduring medieval monument to devotion and architectural craft.',
    distractors: ['Yasawi Mausoleum · Ясауи', 'Babaji Khatun · Бабаджа хатун', 'Otyrar Citadel · Отырар'],
  },
  {
    id: 'place-tamgaly',
    assetId: 'qazaq-hist-04',
    title: 'Tamgaly Petroglyphs',
    kazakh: 'Таңбалы тас суреттері',
    translit: 'tahng-bah-LY',
    category: 'History',
    region: 'Jetisu · Bronze Age UNESCO',
    cluePrompt: 'Sun-headed deity & mountain ibexes pecked into dark desert rock 3,000 years ago',
    revealFact: '"Таңба" means sacred mark or emblem. Over 5,000 Bronze-Age and Saka carvings turn this gorge into an open-air gallery.',
    distractors: ['Kultegin Stele · Күлтегін бітіктасы', 'Otyrar Ruins · Отырар', 'Altyn Adam · Алтын адам'],
  },
  {
    id: 'place-beket-ata',
    assetId: 'qazaq-hist-09',
    title: 'Beket-Ata Underground Sanctuary',
    kazakh: 'Бекет ата мешіті',
    translit: 'beh-KET ah-TAH meh-shee-TEE',
    category: 'History',
    region: 'Oglandy · Mangystau Cliffs',
    cluePrompt: '18th-century chalk-cliff chambers hewn deep inside the Ustyurt canyon',
    revealFact: 'Carved into sheer white chalk rock by scholar-Sufi Beket Myrzagululy in the 1700s, pilgrims descend the desert staircase year-round.',
    distractors: ['Boszhira Cliffs · Бозжыра', 'Aisha Bibi · Айша бибі', 'Sauran Walls · Сауран'],
  },
  {
    id: 'place-otyrar',
    assetId: 'qazaq-hist-06',
    title: 'Otyrar Oasis Citadel',
    kazakh: 'Отырар қалашығы',
    translit: 'o-ty-RAHR',
    category: 'History',
    region: 'Turkistan · Silk Road Oasis',
    cluePrompt: 'Sun-baked clay Silk Road fortress gates, birthplace of scholar Al-Farabi',
    revealFact: 'Once one of Central Asia’s wealthiest caravan cities and great libraries, today Otyrar’s mudbrick towers rise over the Syr Darya steppe.',
    distractors: ['Sauran Fortress · Сауран', 'Yasawi Mausoleum · Ясауи', 'Aisha Bibi · Айша бибі'],
  },
  {
    id: 'place-babaji-khatun',
    assetId: 'qazaq-hist-10',
    title: 'Babaji Khatun Mausoleum',
    kazakh: 'Бабаджа хатун кесенесі',
    translit: 'bah-bah-JAH khah-TOON',
    category: 'History',
    region: 'Taraz · 10th–11th Century',
    cluePrompt: 'Unique 16-ribbed conical brick dome standing guard near the ancient Silk Road',
    revealFact: 'Its fluted 16-fold umbrella dome is architecturally one-of-a-kind across medieval Central Asian brick masonry.',
    distractors: ['Aisha Bibi · Айша бибі', 'Yasawi Mausoleum · Ясауи', 'Sauran Towers · Сауран'],
  },
  {
    id: 'place-sauran',
    assetId: 'qazaq-hist-12',
    title: 'Sauran Medieval Wall Towers',
    kazakh: 'Сауран қамалы',
    translit: 'sau-RAHN qah-mah-LY',
    category: 'History',
    region: 'Turkistan Region · 13th–18th C',
    cluePrompt: 'Circular clay bastions fed by ancient underground karez irrigation canals',
    revealFact: '"Қамал" means fortress. Sauran survived arid summers thanks to ingenious 7km subterranean qanat aqueducts.',
    distractors: ['Otyrar Citadel · Отырар', 'Tamgaly Gorge · Таңбалы', 'Beket-Ata · Бекет ата'],
  },
  {
    id: 'place-kazakh-eli',
    assetId: 'qazaq-hist-02',
    title: 'Kazakh Eli Monument',
    kazakh: 'Қазақ елі монументі',
    translit: 'qah-ZAHQ eh-LEE',
    category: 'History',
    region: 'Astana · Independence Square',
    cluePrompt: '91-meter white marble column topped by a golden Samruk bird facing a glass pyramid',
    revealFact: 'Its 91-meter height marks 1991, the year Kazakhstan declared sovereignty — "Қазақ елі" means Land of the Kazakhs.',
    distractors: ['Baiterek Tower · Бәйтерек', 'Almaty Independence Column · Тәуелсіздік', 'Astana Opera · Астана Опера'],
  },

  // Cities & Infrastructure
  {
    id: 'place-ishim',
    assetId: 'qazaq-city-01',
    title: 'Astana Ishim (Esil) Riverfront',
    kazakh: 'Есіл жағалауы',
    translit: 'yeh-SEEL zhah-ghah-lah-WY',
    category: 'Cities',
    region: 'Astana · Atyrau Bridge',
    cluePrompt: 'Organic wave-lattice pedestrian bridge spanning twilight skyscrapers & river quay',
    revealFact: '"Жағалау" means embankment/riverbank. Locals call the river Esil (Есіл), linking the historic Right Bank and modern Left Bank.',
    distractors: ['Almaty Republic Square · Алаң', 'Aktau Seaport · Ақтау порты', 'Nurzhol Boulevard · Нұржол'],
  },
  {
    id: 'place-almaty-square',
    assetId: 'qazaq-city-02',
    title: 'Almaty Republic Square',
    kazakh: 'Республика алаңы',
    translit: 'res-poob-lee-KAH ah-lah-NGY',
    category: 'Cities',
    region: 'Almaty · City Center',
    cluePrompt: '28-meter marble obelisk crowned by the Saka Golden Warrior framed by snowy peaks',
    revealFact: '"Алаң" means city square. Curved bronze bas-relief steles trace Kazakh statehood against the backdrop of Zailiyskiy Alatau.',
    distractors: ['Kazakh Eli Square · Қазақ елі', 'Baiterek Boulevard · Бәйтерек', 'Astana Esil Quay · Есіл'],
  },
  {
    id: 'place-nurzhol',
    assetId: 'qazaq-land-23',
    title: 'Astana Nurzhol Axis',
    kazakh: 'Нұржол бульвары',
    translit: 'noor-ZHOL bool-vah-RY',
    category: 'Cities',
    region: 'Astana · Ceremonial Esplanade',
    cluePrompt: 'Three-kilometer capital axis aligning the blue presidential dome, golden orb, and tent spire',
    revealFact: 'Walking straight down "Нұржол" (Path of Light), Ak Orda, Baiterek Tower, and Khan Shatyr line up along a single geometric sightline.',
    distractors: ['Almaty Republic Square · Алаң', 'Astana Ishim Quay · Есіл', 'Kazakh Eli · Қазақ елі'],
  },
  {
    id: 'place-aktau-lighthouse',
    assetId: 'qazaq-land-17',
    title: 'Aktau Rooftop Lighthouse',
    kazakh: 'Ақтау маягы',
    translit: 'ahq-TAU mah-yah-GY',
    category: 'Cities',
    region: 'Mangystau · Caspian Sea',
    cluePrompt: 'Working maritime beacon bolted directly onto the roof of an apartment block by the sea',
    revealFact: 'Instead of building a separate tower, 1974 engineers perched this red-and-white lighthouse atop Residential Building #43 in District 4!',
    distractors: ['Aktau Seaport · Ақтау порты', 'Lake Balkhash · Балқаш', 'Kok-Tobe Tower · Көктөбе'],
  },
  {
    id: 'place-kok-tobe',
    assetId: 'qazaq-land-15',
    title: 'Kok-Tobe TV Tower',
    kazakh: 'Көктөбе телемұнарасы',
    translit: 'køk-tø-BEH',
    category: 'Infrastructure',
    region: 'Almaty · 1,000m Hilltop',
    cluePrompt: '371.5-meter hill-mounted broadcast spire reached by a panoramic city cableway',
    revealFact: '"Көктөбе" literally means Blue Hill. Standing at 1,000m elevation, its steel base is engineered to sway safely during seismic tremors.',
    distractors: ['Baiterek Tower · Бәйтерек', 'Hotel Kazakhstan · Қазақстан', 'Medeu Valley · Медеу'],
  },
  {
    id: 'place-medeu',
    assetId: 'qazaq-land-03',
    title: 'Medeu & Shymbulak Valley',
    kazakh: 'Медеу · Шымбұлақ',
    translit: 'meh-DEU · shym-boo-LAHQ',
    category: 'Infrastructure',
    region: 'Almaty Mountains · 1,691m',
    cluePrompt: 'World’s highest open-air speed-skating rink below glacial cableway peaks',
    revealFact: 'Over 200 world speed-skating records were set on Medeu’s crisp mountain ice before riding the gondola up to Shymbulak Ski Resort.',
    distractors: ['Big Almaty Lake · Үлкен Алматы', 'Katon-Karagay · Қатонқарағай', 'Kok-Tobe · Көктөбе'],
  },
  {
    id: 'place-almaty-metro',
    assetId: 'qazaq-infra-01',
    title: 'Almaty Metro Station',
    kazakh: 'Алматы метросы',
    translit: 'ahl-mah-TY met-ro-SY',
    category: 'Infrastructure',
    region: 'Almaty · Line 1',
    cluePrompt: 'Vaulted marble underground concourses decorated with stained-glass Kazakh medallions',
    revealFact: 'Opened in 2011, every metro station in Kazakhstan’s southern hub tells a story—from Baikonur space mosaics to Abay’s bronze verses.',
    distractors: ['Astana Opera · Астана Опера', 'Palace of Republic · Сарай', 'Steppe Railway · Темір жол'],
  },
  {
    id: 'place-aktau-port',
    assetId: 'qazaq-infra-03',
    title: 'Aktau Caspian Seaport',
    kazakh: 'Ақтау теңіз порты',
    translit: 'ahq-TAU teh-NEEZ por-TY',
    category: 'Infrastructure',
    region: 'Caspian Coast · Trans-Caspian',
    cluePrompt: 'Deepwater ship-to-shore quay cranes linking the steppe to the Caspian Middle Corridor',
    revealFact: '"Теңіз" means sea! This non-freezing harbor connects Kazakhstan across the Caspian toward Baku and Istanbul.',
    distractors: ['Aktau Lighthouse · Ақтау маягы', 'Lake Balkhash · Балқаш', 'Almaty Metro · Метро'],
  },

  // Architectural Dwellings & Authentic Place Photography
  {
    id: 'place-yurt',
    assetId: 'qazaq-land-07',
    title: 'Traditional Kazakh Kiiz Üi (Yurt)',
    kazakh: 'Киіз үй',
    translit: 'kee-EEZ üy',
    category: 'Culture',
    region: 'Kazakh Steppe Tradition',
    cluePrompt: 'Nomadic felt dome with carved wooden door and a sun-like wooden shanyraq skylight',
    revealFact: 'Literally "felt house." Every bent wooden pole (уық) converges upward into the Шаңырақ—the family hearth crown featured on Kazakhstan’s emblem.',
    distractors: ['Khan Shatyr · Хан Шатыр', 'Altybakan Pavilion · Алтыбақан', 'Ethno Village · Этноауыл'],
  },
  {
    id: 'place-photo-bazaar',
    assetId: 'asset-photo-bazaar',
    title: 'Almaty Green Bazaar',
    kazakh: 'Көк базар',
    translit: 'køk bah-ZAHR',
    category: 'Cities',
    region: 'Almaty · Zhibek Zholy',
    cluePrompt: 'Bustling 1875 market hall stacked with dried apricots, kurt, spices, and Aport apples',
    revealFact: 'Located just steps from Panfilov Park in Almaty, "Көк базар" is the best spot to practice Kazakh numbers and polite bargaining!',
    distractors: ['Astana Esil Quay · Есіл', 'Almaty Metro · Метро', 'Turkistan Oasis · Түркістан'],
  },
  {
    id: 'place-photo-almaty-street',
    assetId: 'asset-photo-almaty',
    title: 'Almaty Leafy Boulevards',
    kazakh: 'Алматы көшелері',
    translit: 'ahl-mah-TY kø-sheh-leh-REE',
    category: 'Cities',
    region: 'Almaty · Panfilov & Zhibek Zholy',
    cluePrompt: 'Fountain-lined pedestrian avenue shaded by oaks beneath snow-dusted Zailiyskiy peaks',
    revealFact: '"Алма" means apple! These mountain foothills are the ancestral genetic home of the domestic apple tree.',
    distractors: ['Astana Nurzhol · Нұржол', 'Shymkent Park · Шымкент', 'Taraz Center · Тараз'],
  },
  {
    id: 'place-photo-steppe',
    assetId: 'asset-photo-steppe',
    title: 'Great Kazakh Steppe (Ұлы дала)',
    kazakh: 'Ұлы дала',
    translit: 'oo-LY dah-LAH',
    category: 'Geography',
    region: 'Saryarka · Eurasia',
    cluePrompt: 'Boundless golden horizon stretching 3,000 kilometers across Central Eurasia',
    revealFact: '"Дала" means both steppe and outdoors! Kazakhstan ranks 9th largest in territory on Earth, united by "Ұлы дала".',
    distractors: ['Altyn-Emel Dunes · Айғайқұм', 'Mangystau · Маңғыстау', 'Kolsai Valley · Көлсай'],
  },
];

export const BUILTIN_PLACE_ID_SET = new Set(CURATED_GUESS_PLACES.map((p) => p.assetId));

const PLACE_DIFFICULTY_MAP: Record<string, GuessDifficulty> = {
  'place-baiterek': 'Easy',
  'place-khan-shatyr': 'Easy',
  'place-charyn': 'Easy',
  'place-kaindy': 'Easy',
  'place-kolsai': 'Easy',
  'place-medeu': 'Easy',
  'place-yurt': 'Easy',
  'place-photo-bazaar': 'Easy',
  'place-photo-steppe': 'Easy',
  'place-yasawi': 'Easy',
  'place-zenkov': 'Medium',
  'place-astana-mosque': 'Medium',
  'place-palace-peace': 'Medium',
  'place-hotel-kazakhstan': 'Medium',
  'place-astana-opera': 'Medium',
  'place-singing-dunes': 'Medium',
  'place-burabay': 'Medium',
  'place-boszhira': 'Medium',
  'place-bao': 'Medium',
  'place-kok-tobe': 'Medium',
  'place-almaty-square': 'Medium',
  'place-kazakh-eli': 'Medium',
  'place-aisha-bibi': 'Medium',
  'place-photo-almaty-street': 'Medium',
  'place-ishim': 'Medium',
  'place-nurzhol': 'Medium',
  'place-palace-republic': 'Hard',
  'place-sky-disk': 'Hard',
  'place-balkhash': 'Hard',
  'place-altai': 'Hard',
  'place-altyn-emel-aktau': 'Hard',
  'place-korgalzhyn': 'Hard',
  'place-sairam-ugam': 'Hard',
  'place-karkaraly': 'Hard',
  'place-tamgaly': 'Hard',
  'place-beket-ata': 'Hard',
  'place-otyrar': 'Hard',
  'place-babaji-khatun': 'Hard',
  'place-sauran': 'Hard',
  'place-aktau-lighthouse': 'Hard',
  'place-almaty-metro': 'Hard',
  'place-aktau-port': 'Hard',
};

const PLACE_VOCAB_MAP: Record<string, string> = {
  'place-baiterek': 'бәйтерек = tall poplar tree · алтын = golden',
  'place-khan-shatyr': 'хан = ruler · шатыр = marquee / tent',
  'place-palace-peace': 'бейбітшілік = peace · сарай = palace',
  'place-zenkov': 'собор = cathedral · ағаш = wood / timber',
  'place-astana-mosque': 'бас = main · мешіт = mosque',
  'place-hotel-kazakhstan': 'қонақ үй = hotel (guest house)',
  'place-astana-opera': 'опера = opera · өнер = art',
  'place-sky-disk': 'кітап = book · кітапхана = library',
  'place-palace-republic': 'сарай = palace · алаң = square',
  'place-charyn': 'шатқал = canyon / gorge · өзен = river',
  'place-kaindy': 'қайың = birch · көл = lake',
  'place-kolsai': 'көл = lake · көлдер = lakes (plural)',
  'place-singing-dunes': 'айғай = shout/song · құм = sand',
  'place-burabay': 'оқжетпес = beyond an arrow’s reach · орман = forest',
  'place-boszhira': 'боз = pale / gray · жар = cliff',
  'place-balkhash': 'көл = lake · тұзды = salty',
  'place-bao': 'үлкен = big · тау = mountain',
  'place-altai': 'мұз = ice · тау = mountain (Belukha)',
  'place-altyn-emel-aktau': 'ақ = white · таулар = mountains',
  'place-korgalzhyn': 'қорық = nature reserve · құс = bird',
  'place-sairam-ugam': 'шатқал = gorge · сарқырама = waterfall',
  'place-karkaraly': 'қарағай = pine tree · тас = stone',
  'place-yasawi': 'кесене = mausoleum · күмбез = dome',
  'place-aisha-bibi': 'кесене = mausoleum · ою = ornament',
  'place-tamgaly': 'таңба = mark / emblem · тас = stone',
  'place-beket-ata': 'ата = ancestor/elder · мешіт = mosque',
  'place-otyrar': 'қала = city · қалашық = ancient town',
  'place-babaji-khatun': 'кесене = mausoleum · кірпіш = brick',
  'place-sauran': 'қамал = fortress · дуал = wall',
  'place-kazakh-eli': 'ел = nation/land · монумент = monument',
  'place-ishim': 'жағалау = riverbank · көпір = bridge',
  'place-almaty-square': 'алаң = city square · тәуелсіздік = independence',
  'place-nurzhol': 'нұр = light · жол = path / road',
  'place-aktau-lighthouse': 'маяк = lighthouse · теңіз = sea',
  'place-kok-tobe': 'көк = blue/green · төбе = hill',
  'place-medeu': 'мұз = ice · тау = mountain',
  'place-almaty-metro': 'бекет = station · жерасты = underground',
  'place-aktau-port': 'теңіз = sea · кеме = ship',
  'place-yurt': 'киіз = felt · үй = home · шаңырақ = sky crown',
  'place-photo-bazaar': 'көк = green · базар = market',
  'place-photo-almaty-street': 'алма = apple · көше = street',
  'place-photo-steppe': 'ұлы = great · дала = steppe / outdoors',
};

const KAZAKH_SPECIAL_LETTERS = ['Ә', 'Ғ', 'Қ', 'Ң', 'Ө', 'Ұ', 'Ү', 'Һ', 'І'];

export function extractKazakhSpecialLetters(text: string): string[] {
  const upper = String(text || '').toUpperCase();
  return KAZAKH_SPECIAL_LETTERS.filter((ch) => upper.includes(ch));
}

export function sanitizeSpoilerClue(
  clue: string,
  placeTitle: string,
  kazakhName: string
): string {
  let clean = String(clue || '').trim();
  if (!clean) {
    return 'Look closely at the architectural silhouette and landscape features.';
  }
  const tokens = [
    placeTitle,
    placeTitle.split('(')[0].trim(),
    kazakhName,
  ].filter((t) => t && t.length >= 4);

  for (const token of tokens) {
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'gi');
    clean = clean.replace(regex, 'this iconic landmark');
  }
  return clean;
}

const FALLBACK_DISTRACTORS_BY_CATEGORY: Record<
  PlaceVisionScanResult['category'],
  [string, string, string]
> = {
  Architecture: [
    'Baiterek Tower · Бәйтерек',
    'Khan Shatyr · Хан Шатыр',
    'Astana Opera · Астана Опера',
  ],
  Cities: [
    'Astana Nurzhol · Нұржол',
    'Almaty Republic Square · Алаң',
    'Green Bazaar · Көк базар',
  ],
  Geography: [
    'Charyn Canyon · Шарын',
    'Kolsai Lakes · Көлсай',
    'Boszhira Cliffs · Бозжыра',
  ],
  History: [
    'Yasawi Mausoleum · Ясауи',
    'Aisha Bibi · Айша бибі',
    'Otyrar Citadel · Отырар',
  ],
  Infrastructure: [
    'Medeu Valley · Медеу',
    'Kok-Tobe Tower · Көктөбе',
    'Almaty Metro · Метро',
  ],
  Culture: [
    'Kiiz Üi Yurt · Киіз үй',
    'Tamgaly Gorge · Таңбалы',
    'Kazakh Eli · Қазақ елі',
  ],
};

export function normalizeCategory(raw: unknown): PlaceVisionScanResult['category'] {
  if (
    raw === 'Architecture' ||
    raw === 'Geography' ||
    raw === 'History' ||
    raw === 'Cities' ||
    raw === 'Infrastructure' ||
    raw === 'Culture'
  ) {
    return raw;
  }
  return 'Geography';
}

function getOptionStem(label: string): { en: string; kz: string } {
  const parts = String(label || '').split('·');
  return {
    en: (parts[0] || '').trim().toLowerCase(),
    kz: (parts[1] || '').trim().toLowerCase(),
  };
}

function isSamePlaceOption(a: string, b: string): boolean {
  const sa = getOptionStem(a);
  const sb = getOptionStem(b);
  if (sa.en && sb.en && (sa.en === sb.en || (sa.en.length >= 6 && sb.en.includes(sa.en)) || (sb.en.length >= 6 && sa.en.includes(sb.en)))) {
    return true;
  }
  if (sa.kz && sb.kz && sa.kz === sb.kz) {
    return true;
  }
  return false;
}

export function normalizeDistractors(
  raw: unknown,
  placeTitle: string,
  category: PlaceVisionScanResult['category']
): [string, string, string] {
  const rawList = Array.isArray(raw) ? raw.map((x) => String(x || '').trim()) : [];
  const pool = [...rawList, ...FALLBACK_DISTRACTORS_BY_CATEGORY[category]];
  const unique: string[] = [];

  for (const candidate of pool) {
    if (candidate.length < 3) continue;
    if (isSamePlaceOption(candidate, placeTitle)) continue;
    if (unique.some((existing) => isSamePlaceOption(existing, candidate))) continue;
    unique.push(candidate);
    if (unique.length === 3) break;
  }

  return [
    unique[0] || 'Baiterek Tower · Бәйтерек',
    unique[1] || 'Charyn Canyon · Шарын',
    unique[2] || 'Yasawi Mausoleum · Ясауи',
  ];
}

export function isScanValidPlace(scan: PlaceVisionScanResult | undefined): boolean {
  if (!scan) return false;
  return (
    Boolean(scan.isGuessablePlace) &&
    scan.confidence !== 'low' &&
    typeof scan.placeTitle === 'string' &&
    scan.placeTitle.trim().length >= 2
  );
}

export async function prepareImageForVisionScan(asset: SocialStudioAsset): Promise<{
  id: string;
  mimeType: 'image/jpeg' | 'image/png';
  base64Data: string;
} | null> {
  if (!asset.dataUrl?.startsWith('data:image') || typeof document === 'undefined') {
    return null;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const naturalW = Math.max(1, img.naturalWidth || asset.width || 768);
        const naturalH = Math.max(1, img.naturalHeight || asset.height || 768);
        const maxSide = 768;
        const scale = Math.min(1, maxSide / Math.max(naturalW, naturalH));
        const targetW = Math.max(64, Math.round(naturalW * scale));
        const targetH = Math.max(64, Math.round(naturalH * scale));

        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        // Sample drawn image luminance first so dark ink marks don't vanish on dark backdrops
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const needsMatte =
          asset.mimeType.includes('svg') || asset.mimeType.includes('png');
        if (needsMatte) {
          let matteColor = '#0E241E';
          try {
            const sample = ctx.getImageData(0, 0, targetW, targetH).data;
            let opaqueLumSum = 0;
            let opaqueCount = 0;
            let transparentCount = 0;
            const stride = Math.max(4, Math.floor(sample.length / 4000) * 4);
            for (let i = 0; i < sample.length; i += stride) {
              const alpha = sample[i + 3];
              if (alpha < 180) {
                transparentCount += 1;
              } else {
                opaqueLumSum += 0.299 * sample[i] + 0.587 * sample[i + 1] + 0.114 * sample[i + 2];
                opaqueCount += 1;
              }
            }
            if (transparentCount > 0 && opaqueCount > 0 && opaqueLumSum / opaqueCount < 115) {
              matteColor = '#ECE8DE';
            }
          } catch {
            // Fall back to forest backdrop
          }
          ctx.globalCompositeOperation = 'destination-over';
          ctx.fillStyle = matteColor;
          ctx.fillRect(0, 0, targetW, targetH);
          ctx.globalCompositeOperation = 'source-over';
        }

        const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
        const base64Data = dataUrl.replace(/^data:image\/jpeg;base64,/i, '');
        resolve({
          id: asset.id,
          mimeType: 'image/jpeg',
          base64Data,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = asset.dataUrl;
  });
}

export async function inspectBrandAssetsForPlaces(
  assets: SocialStudioAsset[],
  existingCache: Record<string, PlaceVisionScanResult> = {},
  options?: {
    forceRescanIds?: string[];
    onProgress?: (done: number, total: number) => void;
  }
): Promise<{
  updatedCache: Record<string, PlaceVisionScanResult>;
  newlyScanned: PlaceVisionScanResult[];
  errors: string[];
}> {
  const forceSet = new Set(options?.forceRescanIds || []);
  const eligible = assets.filter(
    (a) => a.dataUrl.startsWith('data:image') && a.category !== 'logo'
  );

  const toScan = eligible.filter((asset) => {
    if (forceSet.has(asset.id)) return true;
    const fp = computeAssetFingerprint(asset);
    const cached = existingCache[asset.id];
    return !cached || cached.fingerprint !== fp;
  });

  if (toScan.length === 0) {
    return {
      updatedCache: existingCache,
      newlyScanned: [],
      errors: [],
    };
  }

  const idToken = await auth.currentUser?.getIdToken().catch(() => undefined);
  if (!idToken) {
    return {
      updatedCache: existingCache,
      newlyScanned: [],
      errors: ['Please sign in as the Qazaqsha administrator to run AI visual place recognition.'],
    };
  }

  const nextCache: Record<string, PlaceVisionScanResult> = { ...existingCache };
  const newlyScanned: PlaceVisionScanResult[] = [];
  const errors: string[] = [];

  for (let offset = 0; offset < toScan.length; offset += 5) {
    const chunkAssets = toScan.slice(offset, offset + 5);
    const prepared = (
      await Promise.all(chunkAssets.map((a) => prepareImageForVisionScan(a)))
    ).filter((x): x is NonNullable<typeof x> => Boolean(x));

    if (prepared.length === 0) continue;

    try {
      const resp = await fetch('/api/social-studio/inspect-places', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ assets: prepared }),
      });

      const payload = (await resp.json()) as {
        results?: Array<{ assetId: string; analysis: Record<string, unknown> }>;
        message?: string;
      };

      if (!resp.ok || !Array.isArray(payload.results)) {
        errors.push(payload.message || 'Visual place detection request failed.');
        break;
      }

      const now = Date.now();
      for (const item of payload.results) {
        const asset = chunkAssets.find((a) => a.id === item.assetId);
        if (!asset) continue;
        const raw = item.analysis || {};
        const category = normalizeCategory(raw.category);
        const placeTitle = typeof raw.placeTitle === 'string' ? raw.placeTitle.trim() : '';
        const confidence =
          raw.confidence === 'high' || raw.confidence === 'medium' || raw.confidence === 'low'
            ? raw.confidence
            : 'low';
        const validPlace =
          Boolean(raw.isGuessablePlace) && confidence !== 'low' && placeTitle.length >= 2;
        const kazakhName =
          typeof raw.kazakhName === 'string' && raw.kazakhName.trim()
            ? raw.kazakhName.trim()
            : placeTitle;

        const result: PlaceVisionScanResult = {
          assetId: asset.id,
          fingerprint: computeAssetFingerprint(asset),
          isGuessablePlace: validPlace,
          isKazakhstanPlace: Boolean(raw.isKazakhstanPlace),
          confidence,
          rejectionReason: validPlace
            ? ''
            : typeof raw.rejectionReason === 'string' && raw.rejectionReason.trim()
              ? raw.rejectionReason.trim()
              : 'No recognizable landmark, monument, or geographical place was visually detected.',
          visualSummary:
            typeof raw.visualSummary === 'string' ? raw.visualSummary.trim() : '',
          placeTitle: validPlace ? placeTitle : '',
          kazakhName: validPlace ? kazakhName : '',
          translit:
            validPlace && typeof raw.translit === 'string' && raw.translit.trim()
              ? raw.translit.trim()
              : 'Kazakhstan Landmark',
          category,
          region:
            validPlace && typeof raw.region === 'string' && raw.region.trim()
              ? raw.region.trim()
              : Boolean(raw.isKazakhstanPlace)
                ? 'Kazakhstan'
                : 'World Landmark',
          cluePrompt:
            validPlace && typeof raw.cluePrompt === 'string' && raw.cluePrompt.trim()
              ? sanitizeSpoilerClue(raw.cluePrompt, placeTitle, kazakhName)
              : 'Look closely at the architectural silhouette and landscape features.',
          revealFact:
            validPlace && typeof raw.revealFact === 'string' && raw.revealFact.trim()
              ? raw.revealFact.trim()
              : `${placeTitle} — practice describing landmarks in Kazakh: "Бұл өте әдемі жер!"`,
          distractors: normalizeDistractors(raw.distractors, placeTitle, category),
          scannedAtMs: now,
        };

        nextCache[asset.id] = result;
        newlyScanned.push(result);
      }
    } catch (err) {
      errors.push(err instanceof Error ? err.message : 'Network error during AI place scan.');
      break;
    }

    options?.onProgress?.(Math.min(offset + chunkAssets.length, toScan.length), toScan.length);
  }

  // Persist scanned metadata (even partial results) to Firestore cache
  if (newlyScanned.length > 0) {
    try {
      await savePlaceVisionCache(nextCache);
    } catch (err) {
      errors.push(err instanceof Error ? err.message : 'Unable to save visual recognition cache.');
    }
  }

  return {
    updatedCache: nextCache,
    newlyScanned,
    errors,
  };
}

export function partitionCustomAssetsForPlaces(
  customAssets: SocialStudioAsset[] = [],
  visionCache: Record<string, PlaceVisionScanResult> = {}
): {
  verifiedPlaces: Array<{ asset: SocialStudioAsset; scan: PlaceVisionScanResult }>;
  rejectedNonPlaces: Array<{ asset: SocialStudioAsset; scan: PlaceVisionScanResult }>;
  unscannedAssets: SocialStudioAsset[];
} {
  const verifiedPlaces: Array<{ asset: SocialStudioAsset; scan: PlaceVisionScanResult }> = [];
  const rejectedNonPlaces: Array<{ asset: SocialStudioAsset; scan: PlaceVisionScanResult }> = [];
  const unscannedAssets: SocialStudioAsset[] = [];

  for (const asset of customAssets) {
    if (!asset.dataUrl.startsWith('data:image') || asset.category === 'logo') {
      continue;
    }
    const fp = computeAssetFingerprint(asset);
    const scan = visionCache[asset.id];
    if (!scan || scan.fingerprint !== fp) {
      unscannedAssets.push(asset);
    } else if (isScanValidPlace(scan)) {
      verifiedPlaces.push({ asset, scan });
    } else {
      rejectedNonPlaces.push({ asset, scan });
    }
  }

  return {
    verifiedPlaces,
    rejectedNonPlaces,
    unscannedAssets,
  };
}

export function getGuessThePlaceCatalog(
  customAssets: SocialStudioAsset[] = [],
  hiddenBuiltinIds: string[] = [],
  visionCache: Record<string, PlaceVisionScanResult> = {}
): GuessPlaceEntry[] {
  const hiddenSet = new Set(hiddenBuiltinIds);
  const builtinEntries: GuessPlaceEntry[] = CURATED_GUESS_PLACES.filter((spec) => {
    if (hiddenSet.has(spec.assetId)) return false;
    return BUILTIN_BRAND_ASSETS.some((a) => a.id === spec.assetId);
  }).map((spec) => {
    const assetRef = `asset://${spec.assetId}`;
    return {
      ...spec,
      cluePrompt: sanitizeSpoilerClue(spec.cluePrompt, spec.title, spec.kazakh),
      assetRef,
      previewUrl: resolveStudioAssetUrl(assetRef),
      difficulty: PLACE_DIFFICULTY_MAP[spec.id] || 'Medium',
      vocabHighlight: PLACE_VOCAB_MAP[spec.id],
    };
  });

  // Strictly gate custom uploads behind verified AI Vision detection (NEVER infer place names from filenames)
  const { verifiedPlaces } = partitionCustomAssetsForPlaces(
    customAssets.filter((a) => !hiddenSet.has(a.id)),
    visionCache
  );

  const uploadedEntries: GuessPlaceEntry[] = verifiedPlaces.map(({ asset, scan }) => {
    const ref = `asset://${asset.id}`;
    return {
      id: `custom-${asset.id}`,
      assetId: asset.id,
      assetRef: ref,
      title: scan.placeTitle,
      kazakh: scan.kazakhName || scan.placeTitle,
      translit: scan.translit,
      category: 'Uploaded',
      region: scan.region,
      cluePrompt: sanitizeSpoilerClue(scan.cluePrompt, scan.placeTitle, scan.kazakhName || ''),
      revealFact: scan.revealFact,
      distractors: normalizeDistractors(scan.distractors, scan.placeTitle, scan.category),
      previewUrl: asset.dataUrl,
      difficulty: scan.confidence === 'high' ? 'Medium' : 'Hard',
      vocabHighlight: scan.kazakhName ? `${scan.kazakhName} (${scan.translit})` : undefined,
      isCustom: true,
      visualSummary: scan.visualSummary,
      confidence: scan.confidence,
    };
  });

  return [...uploadedEntries, ...builtinEntries];
}

export type ResolvePlaceResult =
  | { status: 'matched'; entry: GuessPlaceEntry }
  | { status: 'not_a_place'; reason: string }
  | { status: 'needs_scan' };

export function resolvePlaceEntryForAsset(
  asset: SocialStudioAsset,
  customAssets: SocialStudioAsset[] = [],
  hiddenBuiltinIds: string[] = [],
  visionCache: Record<string, PlaceVisionScanResult> = {}
): ResolvePlaceResult {
  const catalog = getGuessThePlaceCatalog(customAssets, hiddenBuiltinIds, visionCache);
  const directHit = catalog.find((entry) => entry.assetId === asset.id);
  if (directHit) {
    return { status: 'matched', entry: directHit };
  }

  // Built-in library asset that is not a landmark/place (e.g. logo, ornament, alphabet, phrase, food)
  if (BUILTIN_BRAND_ASSETS.some((b) => b.id === asset.id)) {
    return {
      status: 'not_a_place',
      reason:
        'This built-in asset is a brand emblem, ornament, language card, or hospitality dish rather than a recognizable geographical place.',
    };
  }

  if (!asset.dataUrl.startsWith('data:image') || asset.category === 'logo') {
    return {
      status: 'not_a_place',
      reason: 'Logos and non-image uploads cannot be used in Guess the Place.',
    };
  }

  const fp = computeAssetFingerprint(asset);
  const scan = visionCache[asset.id];
  if (!scan || scan.fingerprint !== fp) {
    return { status: 'needs_scan' };
  }

  return {
    status: 'not_a_place',
    reason:
      scan.rejectionReason ||
      'AI visual inspection detected no recognizable landmark or geographical place in this image.',
  };
}

export function deterministicShuffleOptions(
  correctLabel: string,
  distractors: string[],
  seedStr: string
): { options: string[]; correctIndex: number } {
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  const uniqueDistractors: string[] = [];
  for (const d of distractors) {
    if (!d || isSamePlaceOption(d, correctLabel)) continue;
    if (uniqueDistractors.some((ex) => isSamePlaceOption(ex, d))) continue;
    uniqueDistractors.push(d);
    if (uniqueDistractors.length === 3) break;
  }
  const pool = [...uniqueDistractors];
  const targetPos = seed % (pool.length + 1);
  pool.splice(targetPos, 0, correctLabel);
  return {
    options: pool.slice(0, 4),
    correctIndex: targetPos,
  };
}

export function buildGuessIntroFrame(selectedPlaces: GuessPlaceEntry[]): StudioStoryFrame {
  const first = selectedPlaces[0];
  const count = selectedPlaces.length;
  return {
    id: `gtp_intro_${Date.now()}`,
    title: 'Interactive Trivia · Kazakhstan',
    kazakh: 'Бұл қай жер?',
    translit: 'bool qay zher?',
    english: `Can you guess ${count === 1 ? 'this iconic place' : `all ${count} iconic places`} in Kazakhstan?`,
    body: 'Tap through each round, lock your answer, and learn the authentic Kazakh name & key word on the reveal slide.',
    stickerType: 'poll',
    stickerPrompt: 'Ready to test your Kazakhstan knowledge?',
    stickerOptions: ['Bring it on!', 'Let’s learn!'],
    correctOptionIndex: 0,
    backgroundImageUrl: first?.assetRef || '',
    overlayOpacity: 0.65,
    cardOpacity: 0.94,
    storyLayout: 'standard',
    storyImageFit: 'contain',
    stickerRenderStyle: 'printed',
    vocabHighlight: 'қай (which) · жер (place)',
  };
}

export function buildGuessOutroFrame(selectedPlaces: GuessPlaceEntry[]): StudioStoryFrame {
  const last = selectedPlaces[selectedPlaces.length - 1];
  const count = selectedPlaces.length;
  return {
    id: `gtp_outro_${Date.now()}`,
    title: 'Score & Challenge · Qazaqsha',
    kazakh: 'Жарайсың! Қанша таптың?',
    translit: 'zhah-ray-SYNG! qahn-SHAH tahp-TYNG?',
    english: 'Well done! How many did you guess right?',
    body: `Reply with your score (${count}/${count}?) or send this game to a friend planning a trip to Kazakhstan!`,
    stickerType: 'question',
    stickerPrompt: `How many out of ${count} did you get?`,
    stickerOptions: ['Drop your score below'],
    correctOptionIndex: 0,
    backgroundImageUrl: last?.assetRef || '',
    overlayOpacity: 0.72,
    cardOpacity: 0.95,
    storyLayout: 'standard',
    storyImageFit: 'contain',
    stickerRenderStyle: 'printed',
    vocabHighlight: 'жарайсың = well done! · табу = to find / guess',
  };
}

export function buildGuessThePlaceFrames(
  selectedPlaces: GuessPlaceEntry[],
  options: {
    includeRevealFrames: boolean;
    stickerType: 'quiz' | 'poll';
    storyImageFit?: 'contain' | 'cover';
    stickerRenderStyle?: 'printed' | 'native_slot';
    includeIntroFrame?: boolean;
    includeOutroFrame?: boolean;
  }
): StudioStoryFrame[] {
  const now = Date.now();
  const reserved =
    (options.includeIntroFrame ? 1 : 0) + (options.includeOutroFrame ? 1 : 0);
  const maxAvailable = Math.max(1, 8 - reserved);
  const maxPlaces = options.includeRevealFrames
    ? Math.max(1, Math.floor(maxAvailable / 2))
    : maxAvailable;
  const trimmed = selectedPlaces.slice(0, maxPlaces);
  const frames: StudioStoryFrame[] = [];
  const imageFit = options.storyImageFit || 'contain';
  const stickerStyle = options.stickerRenderStyle || 'printed';

  if (options.includeIntroFrame && trimmed.length > 0) {
    frames.push(buildGuessIntroFrame(trimmed));
  }

  trimmed.forEach((place, idx) => {
    const cleanCorrectOption =
      place.kazakh !== place.title
        ? `${place.title} · ${place.kazakh}`
        : place.title;

    const quizShuffle = deterministicShuffleOptions(
      cleanCorrectOption,
      place.distractors,
      `${place.id}-${idx}-${now % 97}`
    );

    const pollDistractor =
      place.distractors.find((d) => !isSamePlaceOption(d, cleanCorrectOption)) ||
      'Other Kazakhstan Landmark';
    const pollOptions = [cleanCorrectOption, pollDistractor];
    const pollFlip = idx % 2 === 1;
    const finalPollOptions = pollFlip ? [pollOptions[1], pollOptions[0]] : pollOptions;
    const pollCorrectIdx = pollFlip ? 1 : 0;

    frames.push({
      id: `gtp_clue_${now}_${idx + 1}`,
      title: `Round ${idx + 1} of ${trimmed.length}`,
      kazakh: 'Бұл қай жер?',
      translit: 'bool qay zher?',
      english: 'Where in Kazakhstan is this?',
      body: sanitizeSpoilerClue(place.cluePrompt, place.title, place.kazakh),
      stickerType: options.stickerType,
      stickerPrompt:
        trimmed.length > 1
          ? `Round ${idx + 1}: Name this landmark!`
          : 'Can you name this landmark?',
      stickerOptions: options.stickerType === 'quiz' ? quizShuffle.options : finalPollOptions,
      correctOptionIndex:
        options.stickerType === 'quiz' ? quizShuffle.correctIndex : pollCorrectIdx,
      backgroundImageUrl: place.assetRef,
      overlayOpacity: 0.56,
      cardOpacity: 0,
      storyLayout: 'visual_clue',
      storyImageFit: imageFit,
      stickerRenderStyle: stickerStyle,
      clueDifficulty: place.difficulty,
      vocabHighlight: place.vocabHighlight,
    });

    if (options.includeRevealFrames) {
      const specialLetters = extractKazakhSpecialLetters(place.kazakh);
      const fallbackVocab =
        specialLetters.length > 0
          ? `Kazakh letters to notice: ${specialLetters.join(' · ')}`
          : undefined;
      frames.push({
        id: `gtp_reveal_${now}_${idx + 1}`,
        title: `Answer Reveal · ${place.region}`,
        kazakh: place.kazakh,
        translit: place.translit,
        english: place.title,
        body: place.revealFact,
        stickerType: 'poll',
        stickerPrompt: `Have you visited ${place.title}?`,
        stickerOptions: ['Yes, been there!', 'On my bucket list'],
        correctOptionIndex: 0,
        backgroundImageUrl: place.assetRef,
        overlayOpacity: 0.62,
        cardOpacity: 0.96,
        storyLayout: 'reveal_spotlight',
        storyImageFit: imageFit,
        stickerRenderStyle: stickerStyle,
        clueDifficulty: place.difficulty,
        vocabHighlight: place.vocabHighlight || fallbackVocab,
      });
    }
  });

  if (options.includeOutroFrame && trimmed.length > 0 && frames.length < 8) {
    frames.push(buildGuessOutroFrame(trimmed));
  }

  return frames.slice(0, 8);
}

export function buildGuessThePlaceStoryItem(
  selectedPlaces: GuessPlaceEntry[],
  options: {
    includeRevealFrames: boolean;
    stickerType: 'quiz' | 'poll';
    storyImageFit?: 'contain' | 'cover';
    stickerRenderStyle?: 'printed' | 'native_slot';
    includeIntroFrame?: boolean;
    includeOutroFrame?: boolean;
  }
): SocialStudioItem {
  const now = Date.now();
  const id = `studio_guess_place_${now}`;
  const frames = buildGuessThePlaceFrames(selectedPlaces, options);
  const first = selectedPlaces[0];
  const titleNames =
    selectedPlaces.length === 1
      ? first.title
      : `${selectedPlaces.length} Kazakhstan Places`;
  const todayIso = new Date().toISOString().slice(0, 10);
  const firstQuizShuffle = first
    ? deterministicShuffleOptions(first.title, first.distractors, `quiz-${first.id}-${now % 53}`)
    : { options: ['Baiterek', 'Charyn Canyon', 'Khan Shatyr'], correctIndex: 0 };

  return {
    id,
    title: `Guess the Place: ${titleNames}`,
    contentType: 'story',
    format: 'story',
    designTheme: 'heritage_editorial',
    pillar: 'Kazakhstan Places Trivia',
    status: 'draft',
    platform: 'instagram',
    platforms: ['instagram'],
    scheduledDate: todayIso,
    scheduledTime: '19:00',
    bestTime: '19:00 Almaty Time',
    dayNumber: 0,
    hook: 'Бұл қай жер? Can you guess these iconic places across Kazakhstan?',
    caption: [
      `Бұл қай жер? (bool qay zher?) — Can you recognize these iconic places in Kazakhstan?`,
      '',
      ...selectedPlaces.map(
        (p, i) =>
          `${i + 1}. ${p.title} (${p.kazakh}) — ${p.region}${p.vocabHighlight ? ` · ${p.vocabHighlight}` : ''}`
      ),
      '',
      'Learn Kazakh places, geography & everyday expressions free at qazaqsha.ai.studio.',
    ].join('\n'),
    hashtags:
      '#Qazaqsha #Kazakhstan #GuessThePlace #VisitKazakhstan #LearnKazakh #Astana #Almaty',
    cta: 'Practice Kazakh travel vocabulary free at qazaqsha.ai.studio',
    altText: `Interactive Instagram Story trivia featuring ${selectedPlaces.map((p) => p.title).join(', ')}.`,
    bilingualNote: 'Combines Kazakh "Бұл қай жер?" question prompts with Kazakhstan landmark vocabulary.',
    suggestedVisuals: 'Uncropped 9:16 landmark showcase frames paired with interactive Quiz & Reveal stickers.',
    backgroundAssetUrl: first?.assetRef || '',
    captionVariations: [
      `How many of these ${selectedPlaces.length} places in Kazakhstan can you name before swiping to the reveal?`,
      `Бұл қай жер? Tag a friend who knows Kazakhstan well!`,
    ],
    slides: selectedPlaces.slice(0, 5).map((p, i) => ({
      id: `${id}_s${i + 1}`,
      headline: p.region,
      kazakh: p.kazakh,
      translit: p.translit,
      english: p.title,
      body: p.revealFact,
      role: 'Place Highlight',
      ornamentStyle: i % 2 === 0 ? 'diamond' : 'crest',
      backgroundImageUrl: p.assetRef,
      overlayOpacity: 0.45,
      cardOpacity: 0.94,
    })),
    stories: frames,
    reelScenes: [
      {
        id: `${id}_sc1`,
        title: 'Guess the Place Hook',
        durationSec: 4,
        visualCue: `Show ${first?.title || 'landmark'} with Kazakh question overlay`,
        onScreenKazakh: 'Бұл қай жер?',
        translit: 'bool qay zher?',
        subtitleEn: 'Can you guess this place in Kazakhstan?',
        voiceoverText: 'Бұл қай жер? Which landmark in Kazakhstan is this?',
        transition: 'fade',
      },
    ],
    quizData: {
      quizType: 'culture',
      weeklyDayTag: 'Friday',
      question: first ? `Where in Kazakhstan is "${sanitizeSpoilerClue(first.cluePrompt, first.title, first.kazakh)}"?` : 'Which landmark is this?',
      kazakhFocus: 'Бұл қай жер?',
      options: firstQuizShuffle.options,
      correctIndex: firstQuizShuffle.correctIndex,
      explanation: first?.revealFact || 'Practice Kazakh places inside Qazaqsha.',
      difficulty: 'A1',
      category: 'Kazakhstan Places',
    },
    animationConfig: { ...DEFAULT_ANIMATION_CONFIG },
    qcChecklist: { ...DEFAULT_QC_CHECKLIST, adminReviewed: false },
    notes: `Generated from Qazaqsha Brand Assets (${selectedPlaces.length} visually verified places).`,
    isSeededDay: false,
    versionNumber: 1,
    publishedAtMs: 0,
    createdAtMs: now,
    updatedAtMs: now,
  };
}
