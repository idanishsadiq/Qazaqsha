import type { AlphabetLetter, SoundContrast } from '../types';

export const KAZAKH_ALPHABET: AlphabetLetter[] = [
  { upper: 'А', lower: 'а', name: 'А', approx: 'a (as in father)', ipa: '/ɑ/', example: 'Алма', translit: 'Alma', translation: 'Apple', special: false, mouthTip: 'Open mouth wide with the tongue low and back.' },
  { upper: 'Ә', lower: 'ә', name: 'Ә', approx: 'a (front and bright, as in cat)', ipa: '/æ/', example: 'Әке', translit: 'Äke', translation: 'Father', special: true, mouthTip: 'Push the tongue forward and flatten it slightly while keeping the mouth open.' },
  { upper: 'Б', lower: 'б', name: 'Бе', approx: 'b (as in book)', ipa: '/b/', example: 'Бала', translit: 'Bala', translation: 'Child', special: false, mouthTip: 'Close both lips firmly and release with vocal cord vibration.' },
  { upper: 'В', lower: 'в', name: 'Ве', approx: 'v (mainly loanwords)', ipa: '/v/', example: 'Вагон', translit: 'Vagon', translation: 'Train car', special: false, mouthTip: 'Upper teeth lightly touch the lower lip.' },
  { upper: 'Г', lower: 'г', name: 'Ге', approx: 'g (as in go, front words)', ipa: '/ɡ/', example: 'Гүл', translit: 'Gül', translation: 'Flower', special: false, mouthTip: 'Back of tongue contacts the soft palate cleanly; pairs with front vowels.' },
  { upper: 'Ғ', lower: 'ғ', name: 'Ға', approx: 'voiced guttural gh (uvular)', ipa: '/ʁ/', example: 'Ғарыш', translit: 'Ğarysh', translation: 'Space', special: true, mouthTip: 'Raise the very back of the tongue near the uvula and let voiced air vibrate gently (like a soft French r).' },
  { upper: 'Д', lower: 'д', name: 'Де', approx: 'd (as in day)', ipa: '/d/', example: 'Дос', translit: 'Dos', translation: 'Friend', special: false, mouthTip: 'Tongue tip touches just behind the upper front teeth.' },
  { upper: 'Е', lower: 'е', name: 'Е', approx: 'ye / e (light y-glide at word start)', ipa: '/je, e/', example: 'Ел', translit: 'El', translation: 'Country / People', special: false, mouthTip: 'At word start often has a gentle "y" onset; after consonants sounds like "e" in bed.' },
  { upper: 'Ё', lower: 'ё', name: 'Ё', approx: 'yo (loanwords)', ipa: '/jo/', example: 'Щётка', translit: 'Shchyotka', translation: 'Brush', special: false, mouthTip: 'Glide "y" directly into rounded "o".' },
  { upper: 'Ж', lower: 'ж', name: 'Же', approx: 'zh / j (between measure and jam)', ipa: '/ʒ ~ dʒ/', example: 'Жақсы', translit: 'Jaqsy', translation: 'Good', special: false, mouthTip: 'Curl the tongue blade slightly back with steady voicing.' },
  { upper: 'З', lower: 'з', name: 'Зе', approx: 'z (as in zoo)', ipa: '/z/', example: 'Заң', translit: 'Zañ', translation: 'Law', special: false, mouthTip: 'Tongue near upper gum ridge with steady buzzing.' },
  { upper: 'И', lower: 'и', name: 'И', approx: 'ee / iy (as in machine)', ipa: '/əj, ɪj/', example: 'Ит', translit: 'It', translation: 'Dog', special: false, mouthTip: 'Spread lips gently with the tongue high and forward.' },
  { upper: 'Й', lower: 'й', name: 'Қысқа и', approx: 'y (as in boy)', ipa: '/j/', example: 'Ай', translit: 'Ay', translation: 'Moon / Month', special: false, mouthTip: 'Short palatal glide that closes a syllable.' },
  { upper: 'К', lower: 'к', name: 'Ка', approx: 'k (as in key, front words)', ipa: '/k/', example: 'Кітап', translit: 'Kitap', translation: 'Book', special: false, mouthTip: 'Tongue contacts forward palate; pairs strictly with front vowels.' },
  { upper: 'Қ', lower: 'қ', name: 'Қа', approx: 'deep uvular q/k', ipa: '/q/', example: 'Қала', translit: 'Qala', translation: 'City', special: true, mouthTip: 'Release a crisp stop much farther back near the uvula. Pairs with back vowels (а, о, ұ, ы).' },
  { upper: 'Л', lower: 'л', name: 'Эл', approx: 'l (light or dark l)', ipa: '/l/', example: 'Лақ', translit: 'Laq', translation: 'Baby goat', special: false, mouthTip: 'Tongue tip touches the ridge behind the upper teeth.' },
  { upper: 'М', lower: 'м', name: 'Эм', approx: 'm (as in mother)', ipa: '/m/', example: 'Мен', translit: 'Men', translation: 'I / Me', special: false, mouthTip: 'Close lips and let air resonate through the nose.' },
  { upper: 'Н', lower: 'н', name: 'Эн', approx: 'n (as in no)', ipa: '/n/', example: 'Нан', translit: 'Nan', translation: 'Bread', special: false, mouthTip: 'Tongue tip behind upper teeth with nasal airflow.' },
  { upper: 'Ң', lower: 'ң', name: 'Эң', approx: 'ng (as in sing, single sound)', ipa: '/ŋ/', example: 'Таң', translit: 'Tañ', translation: 'Morning / Dawn', special: true, mouthTip: 'Seal the back of the tongue against the soft palate and hum through the nose. Never add a hard "g" at the end.' },
  { upper: 'О', lower: 'о', name: 'О', approx: 'o (as in more)', ipa: '/o ~ wo/', example: 'Отан', translit: 'Otan', translation: 'Homeland', special: false, mouthTip: 'Round lips cleanly; at word start often carries a subtle "w" onset.' },
  { upper: 'Ө', lower: 'ө', name: 'Ө', approx: 'rounded front ö (German ö)', ipa: '/ø ~ wø/', example: 'Өмір', translit: 'Ömir', translation: 'Life', special: true, mouthTip: 'Round lips into a tight circle as if saying "o", while keeping the tongue forward as if saying "e".' },
  { upper: 'П', lower: 'п', name: 'Пе', approx: 'p (as in pen)', ipa: '/p/', example: 'Піл', translit: 'Pil', translation: 'Elephant', special: false, mouthTip: 'Release a crisp puff of air from closed lips.' },
  { upper: 'Р', lower: 'р', name: 'Эр', approx: 'tapped / rolled r', ipa: '/r/', example: 'Рақмет', translit: 'Raqmet', translation: 'Thank you', special: false, mouthTip: 'Tap or lightly roll the tongue tip against the upper gum ridge.' },
  { upper: 'С', lower: 'с', name: 'Эс', approx: 's (as in sun)', ipa: '/s/', example: 'Су', translit: 'Su', translation: 'Water', special: false, mouthTip: 'Voiceless hiss with the tongue near the upper gum ridge.' },
  { upper: 'Т', lower: 'т', name: 'Те', approx: 't (as in top)', ipa: '/t/', example: 'Тау', translit: 'Tau', translation: 'Mountain', special: false, mouthTip: 'Crisp voiceless dental stop behind upper teeth.' },
  { upper: 'У', lower: 'у', name: 'У', approx: 'w / oo (consonant or vowel)', ipa: '/w, ʊw/', example: 'Уақыт', translit: 'Uaqyt', translation: 'Time', special: false, mouthTip: 'Before or between vowels sounds like English "w"; after consonants sounds like "oo".' },
  { upper: 'Ұ', lower: 'ұ', name: 'Ұ', approx: 'short back u (oo in book)', ipa: '/ʊ/', example: 'Ұстаз', translit: 'Ūstaz', translation: 'Teacher', special: true, mouthTip: 'Short, relaxed rounded back vowel—shorter and deeper than У.' },
  { upper: 'Ү', lower: 'ү', name: 'Ү', approx: 'front rounded ü (German ü)', ipa: '/ʏ/', example: 'Үй', translit: 'Üy', translation: 'House / Home', special: true, mouthTip: 'Pucker lips as for "oo" while positioning the tongue forward as for "ee".' },
  { upper: 'Ф', lower: 'ф', name: 'Эф', approx: 'f (loanwords)', ipa: '/f/', example: 'Фильм', translit: 'Film', translation: 'Movie', special: false, mouthTip: 'Upper teeth lightly against lower lip, voiceless.' },
  { upper: 'Х', lower: 'х', name: 'Ха', approx: 'raspy kh (ch in loch)', ipa: '/x/', example: 'Хат', translit: 'Khat', translation: 'Letter (mail)', special: false, mouthTip: 'Strong voiceless friction at the back of the mouth—harsher than Һ.' },
  { upper: 'Һ', lower: 'һ', name: 'Һа', approx: 'soft breathy h (as in hello)', ipa: '/h/', example: 'Жиһаз', translit: 'Jihaz', translation: 'Furniture', special: true, mouthTip: 'Gentle breathy "h" straight from the throat without harsh scraping.' },
  { upper: 'Ц', lower: 'ц', name: 'Це', approx: 'ts (as in cats, loanwords)', ipa: '/ts/', example: 'Цирк', translit: 'Tsirk', translation: 'Circus', special: false, mouthTip: 'Combine quick "t" + "s" in one beat.' },
  { upper: 'Ч', lower: 'ч', name: 'Че', approx: 'ch (as in chair, loanwords)', ipa: '/tʃ/', example: 'Чемодан', translit: 'Chemodan', translation: 'Suitcase', special: false, mouthTip: 'Crisp "ch" release.' },
  { upper: 'Ш', lower: 'ш', name: 'Ша', approx: 'sh (as in shoe)', ipa: '/ʃ/', example: 'Шай', translit: 'Shay', translation: 'Tea', special: false, mouthTip: 'Rounded lips with tongue blade raised for "sh".' },
  { upper: 'Щ', lower: 'щ', name: 'Ща', approx: 'long soft shch (loanwords)', ipa: '/ʃtʃ/', example: 'Щётка', translit: 'Shchyotka', translation: 'Brush', special: false, mouthTip: 'Extended "sh" sound used in loanwords.' },
  { upper: 'Ъ', lower: 'ъ', name: 'Айыру белгісі', approx: 'hard sign (silent separator)', ipa: '—', example: 'Объект', translit: 'Obyekt', translation: 'Object', special: false, mouthTip: 'Silent separator in borrowed words.' },
  { upper: 'Ы', lower: 'ы', name: 'Ы', approx: 'short back unrounded uh/y', ipa: '/ə ~ ɯ/', example: 'Ыдыс', translit: 'Ydys', translation: 'Dish / Container', special: false, mouthTip: 'Keep lips relaxed and unrounded; pull the tongue slightly back for a brief neutral "uh".' },
  { upper: 'І', lower: 'і', name: 'І', approx: 'short light i (i in bit)', ipa: '/ɪ ~ ɘ/', example: 'Іні', translit: 'Ini', translation: 'Younger brother', special: true, mouthTip: 'Very brief, relaxed front vowel—softer and shorter than И.' },
  { upper: 'Ь', lower: 'ь', name: 'Жіңішкелік белгісі', approx: 'soft sign (loanwords)', ipa: '—', example: 'Роль', translit: 'Rol', translation: 'Role', special: false, mouthTip: 'Marks consonant palatalization in loanwords.' },
  { upper: 'Э', lower: 'э', name: 'Э', approx: 'e (as in met, loanwords)', ipa: '/e/', example: 'Экономика', translit: 'Ekonomika', translation: 'Economy', special: false, mouthTip: 'Open "e" without a "y" glide.' },
  { upper: 'Ю', lower: 'ю', name: 'Ю', approx: 'yu (as in you)', ipa: '/jʊ, jʉ/', example: 'Аю', translit: 'Ayu', translation: 'Bear', special: false, mouthTip: 'Glides "y" into "u".' },
  { upper: 'Я', lower: 'я', name: 'Я', approx: 'ya (as in yard)', ipa: '/jɑ, jæ/', example: 'Қоян', translit: 'Qoyan', translation: 'Rabbit', special: false, mouthTip: 'Glides "y" into "a".' },
];

export const SOUND_CONTRASTS: SoundContrast[] = [
  {
    pair: 'Қ қ vs К к',
    title: 'Uvular Q vs Front K',
    explanation:
      'Қ is pronounced deep in the throat near the uvula and pairs with back vowels (а, о, ұ, ы). К is pronounced forward near the palate (like English "key") and pairs with front vowels (ә, ө, ү, і, е).',
    examples: [
      { kz: 'Қала', en: 'City', guide: 'qah-LAH (deep throat q)' },
      { kz: 'Кітап', en: 'Book', guide: 'ki-TAHP (front k)' },
    ],
  },
  {
    pair: 'Ғ ғ vs Г г',
    title: 'Uvular Ğ vs Front G',
    explanation:
      'Ғ is a soft, voiced throat fricative used with back vowels, whereas Г is a crisp front "g" (as in "go") used with front vowels.',
    examples: [
      { kz: 'Аға', en: 'Older brother', guide: 'ah-GHA (soft throat friction)' },
      { kz: 'Гүл', en: 'Flower', guide: 'gül (clean front g)' },
    ],
  },
  {
    pair: 'Ұ ұ vs Ү ү',
    title: 'Back Ū vs Front Ü',
    explanation:
      'Both are short rounded vowels. Ұ keeps the tongue back (like "oo" in "book"). Ү moves the tongue forward while keeping lips rounded (like German "ü").',
    examples: [
      { kz: 'Құс', en: 'Bird', guide: 'qoos (deep back u)' },
      { kz: 'Үй', en: 'House', guide: 'üy (front rounded)' },
    ],
  },
  {
    pair: 'Ы ы vs І і',
    title: 'Back Ы vs Front І',
    explanation:
      'Ы is a relaxed neutral back vowel ("uh/y"). І is a quick, light front vowel ("i" in "bit"). Mixing them changes word meanings and suffix harmony.',
    examples: [
      { kz: 'Қыс', en: 'Winter', guide: 'qys (back vowel)' },
      { kz: 'Тіл', en: 'Language / Tongue', guide: 'til (light front i)' },
    ],
  },
  {
    pair: 'Х х vs Һ һ',
    title: 'Harsh Kh vs Soft H',
    explanation:
      'Х has noticeable friction at the back of the throat (as in Scottish "loch"). Һ is a gentle, breathy "h" (as in "hello") found in words like жиһаз (furniture) or шаһар (city).',
    examples: [
      { kz: 'Хат', en: 'Letter', guide: 'khaht (fricative kh)' },
      { kz: 'Жиһаз', en: 'Furniture', guide: 'ji-HAHZ (soft breathy h)' },
    ],
  },
];
