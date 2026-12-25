/**
 * The food list. The food page and the coach read the copy in Supabase (see loadFoods.ts), which is filled from this file:
 * after a change, run `node supabase/make-seed.mjs` and `npm run db:seed`. They use this file when the database can't be reached.
 *
 * Source: U.S. Department of Agriculture, Agricultural Research Service. FoodData Central. https://fdc.nal.usda.gov
 * Survey (FNDDS) foods, October 2024, and SR Legacy, April 2018.
 * Licence: public domain, published under CC0 1.0. https://fdc.nal.usda.gov/api-guide
 *
 * Every number is for one portion, worked out from the per-100 g values in `USDA` below. `source` says how far to trust it.
 * The names were written by Claude and have not been checked by native speakers.
 */

export type Nutrition = { kcal: number; protein: number; carbs: number; fat: number };

/** The languages with names of their own. English and romanised names are in `also`. */
export type NameLang = 'hi' | 'bn' | 'gu' | 'kn' | 'ml' | 'mr' | 'or' | 'pa' | 'ta' | 'te';

export type Source = {
  /**
   * `usda`: USDA has this food.
   * `similar`: an estimate. USDA has only something close, named in `USDA` and explained in `note`.
   * `recipe`: an estimate. USDA has the ingredients, and the amounts are our guess at a home recipe.
   */
  basis: 'usda' | 'similar' | 'recipe';
  /** Where the size of the portion comes from: a USDA portion, or our guess at a usual Indian one. */
  weight: 'usda' | 'assumed';
  /** Grams of each USDA food in one portion, by its FoodData Central id. */
  grams: Record<number, number>;
  /** Grams of added water in one portion. */
  water?: number;
  note?: string;
};

export type Food = Nutrition & {
  id: string;
  name: string;
  portion: string;
  /** Other names in Latin letters. No name belongs to two foods. */
  also: string[];
  names: Record<NameLang, string[]>;
  source: Source;
};

/** Everyday foods first: this is also the order shown when the search is empty. */
export const FOODS: Food[] = [
  {
    id: 'roti', name: 'Roti', portion: '1 medium (40 g)', kcal: 120, protein: 3, carbs: 18, fat: 4,
    also: ['chapati', 'chapathi', 'chappati', 'chapatti', 'phulka', 'fulka', 'rotli'],
    names: {
      hi: ['रोटी', 'चपाती', 'फुल्का', 'फुलका'], bn: ['রুটি', 'চাপাটি'], gu: ['રોટલી', 'રોટી', 'ફૂલકા'], kn: ['ಚಪಾತಿ', 'ರೊಟ್ಟಿ', 'ಫುಲ್ಕಾ'], ml: ['ചപ്പാത്തി', 'റൊട്ടി'],
      mr: ['पोळी', 'चपाती', 'फुलका'], or: ['ରୁଟି', 'ଚପାତି'], pa: ['ਰੋਟੀ', 'ਫੁਲਕਾ', 'ਚਪਾਤੀ'], ta: ['சப்பாத்தி', 'ரொட்டி', 'புல்கா'], te: ['చపాతీ', 'చపాతి', 'రొట్టె', 'పుల్కా'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2707713: 40 } },
  },
  {
    id: 'rice', name: 'Rice, cooked', portion: '1 bowl (150 g)', kcal: 194, protein: 4, carbs: 42, fat: 0,
    also: ['rice', 'chawal', 'bhaat', 'bhat', 'white rice', 'steamed rice', 'plain rice', 'annam', 'chaawal'],
    names: {
      hi: ['चावल', 'भात'], bn: ['ভাত'], gu: ['ભાત', 'ચોખા'], kn: ['ಅನ್ನ'], ml: ['ചോറ്'],
      mr: ['भात'], or: ['ଭାତ'], pa: ['ਚਾਵਲ', 'ਚੌਲ'], ta: ['சாதம்', 'சோறு'], te: ['అన్నం'],
    },
    source: { basis: 'usda', weight: 'assumed', grams: { 2708408: 150 } },
  },
  {
    id: 'dal-tadka', name: 'Dal tadka', portion: '1 bowl (150 g)', kcal: 218, protein: 13, carbs: 29, fat: 6,
    also: ['dal', 'daal', 'dhal', 'tadka dal', 'dal fry', 'yellow dal', 'daal tadka', 'dal tarka', 'daal fry'],
    names: {
      hi: ['दाल', 'दाल तड़का', 'तड़का दाल', 'दाल फ्राई'], bn: ['ডাল', 'ডাল তড়কা'], gu: ['દાળ', 'દાળ તડકા'], kn: ['ದಾಲ್', 'ದಾಲ್ ತಡ್ಕಾ'], ml: ['ദാൽ', 'പരിപ്പ് കറി', 'പരിപ്പുകറി'],
      mr: ['डाळ', 'वरण', 'दाल तडका'], or: ['ଡାଲି', 'ଡାଲି ତଡକା'], pa: ['ਦਾਲ', 'ਦਾਲ ਤੜਕਾ'], ta: ['தால்', 'பருப்பு'], te: ['పప్పు', 'దాల్'],
    },
    source: { basis: 'usda', weight: 'assumed', grams: { 2707427: 150 } },
  },
  {
    id: 'curd', name: 'Curd', portion: '1 bowl (150 g)', kcal: 92, protein: 5, carbs: 7, fat: 5,
    also: ['dahi', 'yoghurt', 'yogurt', 'plain yogurt', 'thayir', 'perugu'],
    names: {
      hi: ['दही'], bn: ['দই'], gu: ['દહીં'], kn: ['ಮೊಸರು'], ml: ['തൈര്'],
      mr: ['दही'], or: ['ଦହି'], pa: ['ਦਹੀਂ'], ta: ['தயிர்'], te: ['పెరుగు'],
    },
    source: { basis: 'usda', weight: 'assumed', grams: { 171284: 150 } },
  },
  {
    id: 'ghee', name: 'Ghee', portion: '1 tsp (5 g)', kcal: 44, protein: 0, carbs: 0, fat: 5,
    also: ['clarified butter', 'desi ghee', 'tup', 'neyyi'],
    names: {
      hi: ['घी', 'देसी घी'], bn: ['ঘি'], gu: ['ઘી'], kn: ['ತುಪ್ಪ'], ml: ['നെയ്യ്'],
      mr: ['तूप'], or: ['ଘିଅ'], pa: ['ਘਿਓ'], ta: ['நெய்'], te: ['నెయ్యి'],
    },
    source: { basis: 'usda', weight: 'assumed', grams: { 2710168: 5 } },
  },
  {
    id: 'milk', name: 'Milk, whole', portion: '1 glass (244 g)', kcal: 149, protein: 8, carbs: 12, fat: 8,
    also: ['milk', 'doodh', 'full cream milk', 'paal'],
    names: {
      hi: ['दूध'], bn: ['দুধ'], gu: ['દૂધ'], kn: ['ಹಾಲು'], ml: ['പാൽ'],
      mr: ['दूध'], or: ['କ୍ଷୀର', 'ଦୁଧ'], pa: ['ਦੁੱਧ'], ta: ['பால்'], te: ['పాలు'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 171265: 244 } },
  },
  {
    id: 'chai', name: 'Masala chai', portion: '1 cup (150 g)', kcal: 77, protein: 2, carbs: 13, fat: 2,
    also: ['chai', 'tea', 'milk tea', 'cha', 'chaha'],
    names: {
      hi: ['चाय', 'मसाला चाय'], bn: ['চা', 'মসলা চা'], gu: ['ચા', 'મસાલા ચા'], kn: ['ಚಹಾ', 'ಟೀ', 'ಚಾಯ್'], ml: ['ചായ', 'മസാല ചായ'],
      mr: ['चहा', 'मसाला चहा'], or: ['ଚା', 'ଚାହା'], pa: ['ਚਾਹ', 'ਮਸਾਲਾ ਚਾਹ'], ta: ['டீ', 'தேநீர்', 'சாய்'], te: ['టీ', 'చాయ్', 'తేనీరు'],
    },
    source: { basis: 'usda', weight: 'assumed', grams: { 2710506: 150 } },
  },
  {
    id: 'coffee', name: 'Coffee with milk and sugar', portion: '1 cup (150 g)', kcal: 77, protein: 2, carbs: 12, fat: 2,
    also: ['coffee', 'kaapi', 'kapi', 'filter coffee'],
    names: {
      hi: ['कॉफी', 'कॉफ़ी'], bn: ['কফি'], gu: ['કોફી'], kn: ['ಕಾಫಿ'], ml: ['കാപ്പി'],
      mr: ['कॉफी'], or: ['କଫି'], pa: ['ਕੌਫੀ'], ta: ['காபி', 'காப்பி'], te: ['కాఫీ'],
    },
    source: { basis: 'recipe', weight: 'assumed', grams: { 171265: 75, 2710375: 67, 169655: 8 } },
  },
  {
    id: 'egg', name: 'Boiled egg', portion: '1 egg (50 g)', kcal: 78, protein: 6, carbs: 1, fat: 5,
    also: ['egg', 'eggs', 'anda', 'ande', 'hard boiled egg', 'mutta'],
    names: {
      hi: ['अंडा', 'अंडे', 'उबला अंडा', 'उबले अंडे'], bn: ['ডিম', 'সিদ্ধ ডিম', 'ডিম সেদ্ধ'], gu: ['ઈંડું', 'ઈંડા', 'બાફેલું ઈંડું'], kn: ['ಮೊಟ್ಟೆ', 'ಬೇಯಿಸಿದ ಮೊಟ್ಟೆ'], ml: ['മുട്ട', 'പുഴുങ്ങിയ മുട്ട'],
      mr: ['अंडे', 'अंडी', 'उकडलेले अंडे'], or: ['ଅଣ୍ଡା', 'ସିଝା ଅଣ୍ଡା'], pa: ['ਅੰਡਾ', 'ਅੰਡੇ', 'ਉਬਲਿਆ ਅੰਡਾ'], ta: ['முட்டை', 'வேகவைத்த முட்டை'], te: ['గుడ్డు', 'గుడ్లు', 'ఉడికించిన గుడ్డు'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 173424: 50 } },
  },
  {
    id: 'banana', name: 'Banana', portion: '1 medium (118 g)', kcal: 105, protein: 1, carbs: 27, fat: 0,
    also: ['kela', 'bananas', 'vazhapazham', 'arati pandu'],
    names: {
      hi: ['केला', 'केले'], bn: ['কলা'], gu: ['કેળું', 'કેળા', 'કેળાં'], kn: ['ಬಾಳೆಹಣ್ಣು'], ml: ['വാഴപ്പഴം', 'പഴം'],
      mr: ['केळे', 'केळी', 'केळं'], or: ['କଦଳୀ'], pa: ['ਕੇਲਾ', 'ਕੇਲੇ'], ta: ['வாழைப்பழம்'], te: ['అరటిపండు', 'అరటి పండు'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 173944: 118 } },
  },
  {
    id: 'paratha', name: 'Plain paratha', portion: '1 piece (70 g)', kcal: 228, protein: 4, carbs: 32, fat: 9,
    also: ['paratha', 'parantha', 'parotta', 'porotta', 'parathas'],
    names: {
      hi: ['पराठा', 'परांठा', 'पराठे'], bn: ['পরোটা'], gu: ['પરાઠા', 'પરોઠા'], kn: ['ಪರಾಠಾ', 'ಪರೋಟ'], ml: ['പറാത്ത', 'പൊറോട്ട'],
      mr: ['पराठा', 'पराठे'], or: ['ପରଟା', 'ପରଠା'], pa: ['ਪਰੌਂਠਾ', 'ਪਰਾਂਠਾ', 'ਪਰੌਂਠੇ'], ta: ['பராத்தா', 'பரோட்டா'], te: ['పరాఠా', 'పరోటా'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2707715: 70 } },
  },
  {
    id: 'aloo-paratha', name: 'Aloo paratha', portion: '1 piece (100 g)', kcal: 224, protein: 6, carbs: 37, fat: 7,
    also: ['aloo parantha', 'potato paratha', 'alu paratha', 'aloo ka paratha', 'aloo parathas', 'aalu paratha'],
    names: {
      hi: ['आलू पराठा', 'आलू परांठा', 'आलू का पराठा'], bn: ['আলু পরোটা', 'আলুর পরোটা'], gu: ['આલુ પરાઠા', 'બટાકાના પરોઠા'], kn: ['ಆಲೂ ಪರಾಠಾ'], ml: ['ആലു പറാത്ത'],
      mr: ['आलू पराठा', 'बटाट्याचा पराठा'], or: ['ଆଳୁ ପରଟା', 'ଆଳୁ ପରଠା'], pa: ['ਆਲੂ ਪਰੌਂਠਾ', 'ਆਲੂ ਪਰਾਂਠਾ', 'ਆਲੂ ਵਾਲਾ ਪਰੌਂਠਾ'], ta: ['ஆலு பராத்தா', 'உருளைக்கிழங்கு பராத்தா'], te: ['ఆలూ పరాఠా', 'ఆలూ పరోటా'],
    },
    source: { basis: 'recipe', weight: 'assumed', grams: { 168893: 40, 170438: 40, 171411: 6 }, water: 14 },
  },
  {
    id: 'naan', name: 'Naan', portion: '1 piece (90 g)', kcal: 262, protein: 9, carbs: 45, fat: 5,
    also: ['nan', 'butter naan', 'tandoori naan'],
    names: {
      hi: ['नान', 'बटर नान'], bn: ['নান'], gu: ['નાન'], kn: ['ನಾನ್'], ml: ['നാൻ'],
      mr: ['नान', 'बटर नान'], or: ['ନାନ୍'], pa: ['ਨਾਨ'], ta: ['நான் ரொட்டி', 'பட்டர் நான்'], te: ['నాన్', 'బటర్ నాన్'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 171845: 90 } },
  },
  {
    id: 'puri', name: 'Puri', portion: '1 piece (36 g)', kcal: 147, protein: 2, carbs: 14, fat: 9,
    also: ['poori', 'pooris', 'puris', 'luchi'],
    names: {
      hi: ['पूरी', 'पूड़ी', 'पूरियां'], bn: ['পুরি', 'লুচি'], gu: ['પૂરી'], kn: ['ಪೂರಿ'], ml: ['പൂരി'],
      mr: ['पुरी', 'पुऱ्या'], or: ['ପୁରି'], pa: ['ਪੂਰੀ', 'ਪੂੜੀ'], ta: ['பூரி'], te: ['పూరీ', 'పూరి'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2707714: 36 } },
  },
  {
    id: 'bread', name: 'White bread', portion: '1 slice (28 g)', kcal: 75, protein: 3, carbs: 14, fat: 1,
    also: ['bread', 'double roti', 'toast', 'bread slice'],
    names: {
      hi: ['ब्रेड', 'डबल रोटी', 'पाव रोटी'], bn: ['পাউরুটি', 'ব্রেড'], gu: ['બ્રેડ'], kn: ['ಬ್ರೆಡ್'], ml: ['ബ്രെഡ്'],
      mr: ['ब्रेड'], or: ['ପାଉଁରୁଟି', 'ବ୍ରେଡ୍'], pa: ['ਬਰੈੱਡ', 'ਡਬਲ ਰੋਟੀ'], ta: ['பிரெட்'], te: ['బ్రెడ్'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2707598: 28 } },
  },
  {
    id: 'toor-dal', name: 'Toor dal, cooked', portion: '1 bowl (150 g)', kcal: 182, protein: 10, carbs: 35, fat: 1,
    also: ['toor dal', 'tur dal', 'tuvar dal', 'arhar dal', 'arhar', 'pigeon peas', 'toor daal', 'tur daal', 'arhar daal'],
    names: {
      hi: ['अरहर दाल', 'अरहर की दाल', 'तूर दाल', 'तुअर दाल'], bn: ['অড়হর ডাল'], gu: ['તુવેર દાળ', 'તુવેરની દાળ'], kn: ['ತೊಗರಿ ಬೇಳೆ', 'ತೊಗರಿಬೇಳೆ'], ml: ['തുവരപ്പരിപ്പ്', 'തുവര പരിപ്പ്'],
      mr: ['तूर डाळ', 'तुरीची डाळ'], or: ['ହରଡ଼ ଡାଲି'], pa: ['ਅਰਹਰ ਦੀ ਦਾਲ', 'ਤੂਰ ਦਾਲ'], ta: ['துவரம் பருப்பு', 'துவரம்பருப்பு'], te: ['కందిపప్పు', 'కంది పప్పు'],
    },
    source: { basis: 'usda', weight: 'assumed', grams: { 172437: 150 } },
  },
  {
    id: 'moong-dal', name: 'Moong dal, cooked', portion: '1 bowl (150 g)', kcal: 158, protein: 11, carbs: 29, fat: 1,
    also: ['moong dal', 'mung dal', 'moong', 'mung beans', 'green gram', 'moong daal', 'mung daal'],
    names: {
      hi: ['मूंग दाल', 'मूँग दाल', 'मूंग की दाल'], bn: ['মুগ ডাল', 'মুগের ডাল'], gu: ['મગની દાળ', 'મગ દાળ'], kn: ['ಹೆಸರು ಬೇಳೆ', 'ಹೆಸರುಬೇಳೆ'], ml: ['ചെറുപയർ പരിപ്പ്', 'ചെറുപയർ'],
      mr: ['मूग डाळ', 'मुगाची डाळ'], or: ['ମୁଗ ଡାଲି'], pa: ['ਮੂੰਗ ਦਾਲ', 'ਮੂੰਗੀ ਦੀ ਦਾਲ'], ta: ['பாசிப்பருப்பு', 'பாசிப் பருப்பு'], te: ['పెసరపప్పు', 'పెసర పప్పు'],
    },
    source: { basis: 'usda', weight: 'assumed', grams: { 174257: 150 } },
  },
  {
    id: 'masoor-dal', name: 'Masoor dal, cooked', portion: '1 bowl (150 g)', kcal: 174, protein: 14, carbs: 30, fat: 1,
    also: ['masoor dal', 'masur dal', 'red lentils', 'lentils', 'masoor', 'masoor daal'],
    names: {
      hi: ['मसूर दाल', 'मसूर की दाल'], bn: ['মসুর ডাল', 'মুসুর ডাল'], gu: ['મસૂરની દાળ', 'મસૂર દાળ'], kn: ['ಮಸೂರ್ ಬೇಳೆ'], ml: ['മസൂർ പരിപ്പ്'],
      mr: ['मसूर डाळ', 'मसुराची डाळ'], or: ['ମସୁର ଡାଲି'], pa: ['ਮਸਰ ਦੀ ਦਾਲ', 'ਮਸੂਰ ਦਾਲ'], ta: ['மசூர் பருப்பு', 'மைசூர் பருப்பு'], te: ['ఎర్ర కందిపప్పు', 'మసూర్ పప్పు'],
    },
    source: { basis: 'usda', weight: 'assumed', grams: { 172421: 150 } },
  },
  {
    id: 'chana-dal', name: 'Chana dal, cooked', portion: '1 bowl (150 g)', kcal: 246, protein: 13, carbs: 41, fat: 4,
    also: ['chana dal', 'channa dal', 'bengal gram dal', 'split chickpeas', 'chana daal'],
    names: {
      hi: ['चना दाल', 'चने की दाल'], bn: ['ছোলার ডাল'], gu: ['ચણાની દાળ', 'ચણા દાળ'], kn: ['ಕಡಲೆ ಬೇಳೆ', 'ಕಡಲೆಬೇಳೆ'], ml: ['കടലപ്പരിപ്പ്', 'കടല പരിപ്പ്'],
      mr: ['हरभरा डाळ', 'चणा डाळ', 'हरभऱ्याची डाळ'], or: ['ବୁଟ ଡାଲି'], pa: ['ਛੋਲਿਆਂ ਦੀ ਦਾਲ', 'ਚਨਾ ਦਾਲ'], ta: ['கடலைப்பருப்பு', 'கடலைப் பருப்பு'], te: ['శనగపప్పు', 'శనగ పప్పు'],
    },
    source: { basis: 'similar', weight: 'assumed', grams: { 173757: 150 },
      note: 'USDA has whole Bengal gram, not the split and hulled dal.' },
  },
  {
    id: 'urad-dal', name: 'Urad dal, cooked', portion: '1 bowl (150 g)', kcal: 158, protein: 11, carbs: 27, fat: 1,
    also: ['urad dal', 'udad dal', 'black gram', 'maash dal', 'mah di dal', 'urad daal'],
    names: {
      hi: ['उड़द दाल', 'उड़द की दाल'], bn: ['বিউলির ডাল', 'কলাইয়ের ডাল'], gu: ['અડદની દાળ', 'અડદ દાળ'], kn: ['ಉದ್ದಿನ ಬೇಳೆ', 'ಉದ್ದಿನಬೇಳೆ'], ml: ['ഉഴുന്ന് പരിപ്പ്', 'ഉഴുന്നുപരിപ്പ്'],
      mr: ['उडीद डाळ', 'उडदाची डाळ'], or: ['ବିରି ଡାଲି'], pa: ['ਮਾਂਹ ਦੀ ਦਾਲ'], ta: ['உளுத்தம் பருப்பு', 'உளுந்தம் பருப்பு'], te: ['మినపప్పు', 'మినప పప్పు'],
    },
    source: { basis: 'usda', weight: 'assumed', grams: { 172427: 150 } },
  },
  {
    id: 'dal-makhani', name: 'Dal makhani', portion: '1 bowl (150 g)', kcal: 179, protein: 8, carbs: 20, fat: 8,
    also: ['makhani dal', 'black dal', 'kali dal', 'daal makhani', 'dal makhni'],
    names: {
      hi: ['दाल मखनी', 'दाल मक्खनी', 'काली दाल'], bn: ['ডাল মাখানি'], gu: ['દાળ મખની'], kn: ['ದಾಲ್ ಮಖನಿ'], ml: ['ദാൽ മഖനി'],
      mr: ['दाल मखनी'], or: ['ଡାଲି ମଖନି'], pa: ['ਦਾਲ ਮੱਖਣੀ', 'ਕਾਲੀ ਦਾਲ'], ta: ['தால் மக்கானி'], te: ['దాల్ మఖనీ'],
    },
    source: { basis: 'recipe', weight: 'assumed', grams: { 172427: 80, 175194: 15, 170457: 20, 170000: 6, 173410: 6, 170859: 8 }, water: 15 },
  },
  {
    id: 'rajma', name: 'Rajma', portion: '1 bowl (150 g)', kcal: 163, protein: 8, carbs: 22, fat: 5,
    also: ['rajma masala', 'kidney beans', 'red beans curry'],
    names: {
      hi: ['राजमा', 'राजमा मसाला'], bn: ['রাজমা'], gu: ['રાજમા'], kn: ['ರಾಜ್ಮಾ'], ml: ['രാജ്മ'],
      mr: ['राजमा'], or: ['ରାଜମା'], pa: ['ਰਾਜਮਾਂਹ', 'ਰਾਜਮਾ'], ta: ['ராஜ்மா'], te: ['రాజ్మా'],
    },
    source: { basis: 'recipe', weight: 'assumed', grams: { 175194: 85, 170000: 15, 170457: 25, 171411: 5 }, water: 20 },
  },
  {
    id: 'chana-masala', name: 'Chana masala', portion: '1 bowl (150 g)', kcal: 211, protein: 8, carbs: 27, fat: 8,
    also: ['chole', 'chhole', 'choley', 'chickpeas', 'chickpea curry', 'chana', 'channa masala', 'kabuli chana'],
    names: {
      hi: ['छोले', 'चना मसाला', 'छोले मसाला', 'चना', 'चने', 'काबुली चना'], bn: ['ছোলা', 'চানা মসলা', 'ছোলে'], gu: ['છોલે', 'ચણા મસાલા', 'ચણા'], kn: ['ಚನ್ನಾ ಮಸಾಲಾ', 'ಕಡಲೆ ಕರಿ'], ml: ['കടലക്കറി', 'ചന മസാല'],
      mr: ['छोले', 'चणा मसाला', 'चना मसाला'], or: ['ଛୋଲେ', 'ଚଣା ମସଲା'], pa: ['ਛੋਲੇ', 'ਚਨਾ ਮਸਾਲਾ'], ta: ['சன்னா மசாலா', 'கொண்டைக்கடலை'], te: ['శనగల కూర', 'చనా మసాలా'],
    },
    source: { basis: 'recipe', weight: 'assumed', grams: { 173757: 90, 170000: 15, 170457: 25, 171411: 6 }, water: 14 },
  },
  {
    id: 'sambar', name: 'Sambar', portion: '1 bowl (150 g)', kcal: 129, protein: 6, carbs: 18, fat: 4,
    also: ['sambhar', 'sambaar', 'saambaar'],
    names: {
      hi: ['सांभर', 'सांबर'], bn: ['সাম্বার'], gu: ['સાંભાર', 'સંભાર'], kn: ['ಸಾಂಬಾರ್', 'ಸಾಂಬಾರು'], ml: ['സാമ്പാർ'],
      mr: ['सांबार'], or: ['ସମ୍ବର', 'ସାମ୍ବାର'], pa: ['ਸਾਂਬਰ'], ta: ['சாம்பார்'], te: ['సాంబారు', 'సాంబార్'],
    },
    source: { basis: 'usda', weight: 'assumed', grams: { 2707430: 150 } },
  },
  {
    id: 'khichdi', name: 'Khichdi', portion: '1 bowl (200 g)', kcal: 214, protein: 6, carbs: 35, fat: 5,
    also: ['khichri', 'khichadi', 'dal khichdi', 'kichdi', 'khichari'],
    names: {
      hi: ['खिचड़ी'], bn: ['খিচুড়ি'], gu: ['ખીચડી'], kn: ['ಖಿಚಡಿ'], ml: ['കിച്ചടി'],
      mr: ['खिचडी'], or: ['ଖେଚୁଡ଼ି', 'ଖେଚେଡ଼ି'], pa: ['ਖਿਚੜੀ'], ta: ['கிச்சடி'], te: ['కిచిడీ', 'కిచిడి'],
    },
    source: { basis: 'recipe', weight: 'assumed', grams: { 2708408: 80, 174257: 60, 170000: 10, 2710168: 5 }, water: 45 },
  },
  {
    id: 'pulao', name: 'Vegetable pulao', portion: '1 bowl (150 g)', kcal: 164, protein: 3, carbs: 27, fat: 5,
    also: ['pulao', 'pulav', 'pilaf', 'pilau', 'veg pulao', 'veg biryani', 'vegetable biryani'],
    names: {
      hi: ['पुलाव', 'वेज पुलाव', 'वेज बिरयानी'], bn: ['পোলাও', 'সবজি পোলাও'], gu: ['પુલાવ', 'વેજ પુલાવ'], kn: ['ಪುಲಾವ್', 'ಪಲಾವ್'], ml: ['പുലാവ്', 'വെജ് പുലാവ്'],
      mr: ['पुलाव', 'मसाले भात'], or: ['ପୋଲାଓ', 'ପଲାଉ'], pa: ['ਪੁਲਾਅ', 'ਪੁਲਾਵ'], ta: ['புலாவ்', 'வெஜ் பிரியாணி'], te: ['పులావ్', 'వెజ్ బిర్యానీ'],
    },
    source: { basis: 'similar', weight: 'assumed', grams: { 2708985: 150 },
      note: 'USDA record is a vegetable biryani: rice, vegetables, butter and cumin.' },
  },
  {
    id: 'chicken-biryani', name: 'Chicken biryani', portion: '1 plate (245 g)', kcal: 255, protein: 18, carbs: 33, fat: 6,
    also: ['biryani', 'biriyani', 'briyani', 'chicken biriyani', 'murgh biryani'],
    names: {
      hi: ['बिरयानी', 'चिकन बिरयानी'], bn: ['বিরিয়ানি', 'চিকেন বিরিয়ানি'], gu: ['બિરયાની', 'ચિકન બિરયાની'], kn: ['ಬಿರಿಯಾನಿ', 'ಚಿಕನ್ ಬಿರಿಯಾನಿ'], ml: ['ബിരിയാണി', 'ചിക്കൻ ബിരിയാണി'],
      mr: ['बिर्याणी', 'चिकन बिर्याणी'], or: ['ବିରିୟାନି', 'ଚିକେନ୍ ବିରିୟାନି'], pa: ['ਬਿਰਯਾਨੀ', 'ਚਿਕਨ ਬਿਰਯਾਨੀ'], ta: ['பிரியாணி', 'சிக்கன் பிரியாணி'], te: ['బిర్యానీ', 'చికెన్ బిర్యానీ'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2706538: 245 } },
  },
  {
    id: 'poha', name: 'Poha', portion: '1 plate (150 g)', kcal: 260, protein: 5, carbs: 40, fat: 9,
    also: ['pohe', 'flattened rice', 'beaten rice', 'aval upma', 'kanda poha', 'chivda poha', 'avalakki'],
    names: {
      hi: ['पोहा', 'पोहे'], bn: ['চিঁড়ের পোলাও', 'পোহা'], gu: ['પૌંઆ', 'પૌઆ', 'બટાકા પૌંઆ'], kn: ['ಅವಲಕ್ಕಿ', 'ಪೋಹಾ'], ml: ['അവൽ', 'പോഹ'],
      mr: ['पोहे', 'कांदे पोहे', 'कांदा पोहे'], or: ['ଚୁଡ଼ା', 'ପୋହା'], pa: ['ਪੋਹਾ'], ta: ['அவல்', 'அவல் உப்புமா', 'போஹா'], te: ['అటుకులు', 'పోహా', 'అటుకుల ఉప్మా'],
    },
    source: { basis: 'recipe', weight: 'assumed', grams: { 169756: 42, 170000: 20, 170438: 20, 172430: 5, 171411: 6 }, water: 57,
      note: 'USDA has no flattened rice, so dry white rice stands in for it.' },
  },
  {
    id: 'upma', name: 'Upma', portion: '1 bowl (170 g)', kcal: 148, protein: 3, carbs: 23, fat: 4,
    also: ['uppuma', 'rava upma', 'sooji upma', 'uppittu'],
    names: {
      hi: ['उपमा'], bn: ['উপমা'], gu: ['ઉપમા'], kn: ['ಉಪ್ಪಿಟ್ಟು', 'ಉಪ್ಮಾ'], ml: ['ഉപ്പുമാവ്', 'ഉപ്പുമാ'],
      mr: ['उपमा', 'उप्पीट'], or: ['ଉପମା'], pa: ['ਉਪਮਾ'], ta: ['உப்புமா'], te: ['ఉప్మా'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2709128: 170 } },
  },
  {
    id: 'idli', name: 'Idli', portion: '1 piece (38 g)', kcal: 49, protein: 2, carbs: 10, fat: 0,
    also: ['idly', 'idlis', 'iddli'],
    names: {
      hi: ['इडली'], bn: ['ইডলি'], gu: ['ઇડલી', 'ઈડલી'], kn: ['ಇಡ್ಲಿ'], ml: ['ഇഡ്ഡലി', 'ഇഡ്ഡ്ലി'],
      mr: ['इडली'], or: ['ଇଡ୍ଲି', 'ଇଡଲି'], pa: ['ਇਡਲੀ'], ta: ['இட்லி'], te: ['ఇడ్లీ', 'ఇడ్లి'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2708346: 38 } },
  },
  {
    id: 'plain-dosa', name: 'Plain dosa', portion: '1 medium (80 g)', kcal: 168, protein: 5, carbs: 30, fat: 3,
    also: ['dosa', 'dosai', 'sada dosa', 'dose', 'dosas'],
    names: {
      hi: ['डोसा', 'सादा डोसा'], bn: ['দোসা', 'ধোসা'], gu: ['ઢોસા', 'સાદા ઢોસા'], kn: ['ದೋಸೆ', 'ಸಾದಾ ದೋಸೆ'], ml: ['ദോശ'],
      mr: ['डोसा', 'साधा डोसा'], or: ['ଦୋସା'], pa: ['ਡੋਸਾ', 'ਸਾਦਾ ਡੋਸਾ'], ta: ['தோசை'], te: ['దోస', 'దోశ'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2708347: 80 } },
  },
  {
    id: 'masala-dosa', name: 'Masala dosa', portion: '1 piece (130 g)', kcal: 239, protein: 7, carbs: 40, fat: 6,
    also: ['masale dose', 'masala dosai', 'potato dosa'],
    names: {
      hi: ['मसाला डोसा'], bn: ['মসলা দোসা', 'মশলা ধোসা'], gu: ['મસાલા ઢોસા'], kn: ['ಮಸಾಲೆ ದೋಸೆ', 'ಮಸಾಲಾ ದೋಸೆ'], ml: ['മസാല ദോശ', 'മസാലദോശ'],
      mr: ['मसाला डोसा'], or: ['ମସଲା ଦୋସା'], pa: ['ਮਸਾਲਾ ਡੋਸਾ'], ta: ['மசாலா தோசை'], te: ['మసాలా దోస', 'మసాలా దోశ'],
    },
    source: { basis: 'similar', weight: 'assumed', grams: { 2709129: 130 },
      note: 'USDA record is 70% plain dosa and 30% pakora, standing in for the potato filling.' },
  },
  {
    id: 'vada', name: 'Vada', portion: '1 piece (30 g)', kcal: 80, protein: 4, carbs: 10, fat: 3,
    also: ['medu vada', 'vadai', 'wada', 'uddina vade'],
    names: {
      hi: ['वड़ा', 'मेदु वड़ा', 'वडा'], bn: ['বড়া', 'মেদু বড়া'], gu: ['વડા', 'મેંદુ વડા'], kn: ['ವಡೆ', 'ಉದ್ದಿನ ವಡೆ'], ml: ['വട', 'ഉഴുന്നുവട'],
      mr: ['वडा', 'मेदू वडा'], or: ['ବରା'], pa: ['ਵੜਾ'], ta: ['வடை', 'மெது வடை', 'உளுந்து வடை'], te: ['వడ', 'గారె', 'గారెలు'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2709130: 30 } },
  },
  {
    id: 'oats', name: 'Oats with milk', portion: '1 bowl (240 g)', kcal: 278, protein: 13, carbs: 39, fat: 8,
    also: ['oats', 'oatmeal', 'porridge', 'oats porridge'],
    names: {
      hi: ['ओट्स', 'दूध ओट्स'], bn: ['ওটস'], gu: ['ઓટ્સ'], kn: ['ಓಟ್ಸ್'], ml: ['ഓട്സ്'],
      mr: ['ओट्स'], or: ['ଓଟ୍ସ'], pa: ['ਓਟਸ'], ta: ['ஓட்ஸ்'], te: ['ఓట్స్'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2708383: 240 } },
  },
  {
    id: 'aloo-gobi', name: 'Aloo gobi', portion: '1 bowl (150 g)', kcal: 138, protein: 2, carbs: 17, fat: 7,
    also: ['alu gobi', 'gobi aloo', 'potato cauliflower', 'potato and cauliflower', 'aloo gobhi', 'alu gobhi'],
    names: {
      hi: ['आलू गोभी', 'आलू गोबी', 'गोभी आलू'], bn: ['আলু ফুলকপি', 'আলু গোবি'], gu: ['આલુ ગોબી', 'બટાકા ફુલાવર'], kn: ['ಆಲೂ ಗೋಬಿ'], ml: ['ആലു ഗോബി'],
      mr: ['आलू गोबी', 'बटाटा फ्लॉवर'], or: ['ଆଳୁ ଗୋବି', 'ଆଳୁ ଫୁଲକୋବି'], pa: ['ਆਲੂ ਗੋਭੀ'], ta: ['ஆலு கோபி'], te: ['ఆలూ గోబీ'],
    },
    source: { basis: 'recipe', weight: 'assumed', grams: { 170438: 65, 170397: 60, 170000: 10, 170457: 8, 171411: 7 } },
  },
  {
    id: 'aloo-sabzi', name: 'Aloo sabzi', portion: '1 bowl (150 g)', kcal: 169, protein: 2, carbs: 25, fat: 7,
    also: ['aloo', 'potato curry', 'potato', 'aloo ki sabzi', 'batata bhaji', 'alu sabji', 'aloo sabji'],
    names: {
      hi: ['आलू', 'आलू की सब्जी', 'आलू की सब्ज़ी', 'आलू सब्जी'], bn: ['আলু', 'আলুর তরকারি', 'আলুর দম'], gu: ['બટાકા', 'બટાકાનું શાક'], kn: ['ಆಲೂಗಡ್ಡೆ ಪಲ್ಯ', 'ಆಲೂಗಡ್ಡೆ'], ml: ['ഉരുളക്കിഴങ്ങ് കറി', 'ഉരുളക്കിഴങ്ങ്'],
      mr: ['बटाट्याची भाजी', 'बटाटा भाजी', 'बटाटा'], or: ['ଆଳୁ', 'ଆଳୁ ତରକାରୀ'], pa: ['ਆਲੂ', 'ਆਲੂ ਦੀ ਸਬਜ਼ੀ'], ta: ['உருளைக்கிழங்கு கறி', 'உருளைக்கிழங்கு'], te: ['బంగాళాదుంప కూర', 'ఆలూ కూర', 'బంగాళాదుంప'],
    },
    source: { basis: 'recipe', weight: 'assumed', grams: { 170438: 115, 170000: 10, 170457: 18, 171411: 7 } },
  },
  {
    id: 'bhindi', name: 'Bhindi fry', portion: '1 bowl (100 g)', kcal: 85, protein: 2, carbs: 5, fat: 7,
    also: ['bhindi', 'okra', 'ladies finger', 'lady finger', 'bhindi masala', 'bhendi'],
    names: {
      hi: ['भिंडी', 'भिंडी मसाला', 'भिंडी की सब्जी'], bn: ['ঢেঁড়স', 'ভেন্ডি'], gu: ['ભીંડા', 'ભીંડાનું શાક'], kn: ['ಬೆಂಡೆಕಾಯಿ', 'ಬೆಂಡೆಕಾಯಿ ಪಲ್ಯ'], ml: ['വെണ്ടയ്ക്ക', 'വെണ്ടക്ക'],
      mr: ['भेंडी', 'भेंडीची भाजी'], or: ['ଭେଣ୍ଡି'], pa: ['ਭਿੰਡੀ'], ta: ['வெண்டைக்காய்', 'வெண்டைக்காய் பொரியல்'], te: ['బెండకాయ', 'బెండకాయ వేపుడు'],
    },
    source: { basis: 'recipe', weight: 'assumed', grams: { 169261: 75, 170000: 15, 170457: 3, 171411: 7 } },
  },
  {
    id: 'mixed-veg', name: 'Mixed vegetable curry', portion: '1 bowl (150 g)', kcal: 129, protein: 2, carbs: 13, fat: 8,
    also: ['sabzi', 'sabji', 'vegetable curry', 'mixed veg', 'mix veg', 'veg curry', 'bhaji'],
    names: {
      hi: ['सब्जी', 'सब्ज़ी', 'मिक्स वेज', 'मिली जुली सब्जी'], bn: ['সবজি', 'তরকারি', 'সবজির তরকারি'], gu: ['શાક', 'મિક્સ શાક'], kn: ['ತರಕಾರಿ ಪಲ್ಯ', 'ಪಲ್ಯ'], ml: ['പച്ചക്കറി കറി'],
      mr: ['भाजी', 'मिक्स भाजी'], or: ['ତରକାରୀ', 'ପନିପରିବା ତରକାରୀ'], pa: ['ਸਬਜ਼ੀ', 'ਮਿਕਸ ਸਬਜ਼ੀ'], ta: ['காய்கறி குழம்பு', 'காய்கறி கூட்டு'], te: ['కూర', 'కూరగాయల కూర'],
    },
    source: { basis: 'usda', weight: 'assumed', grams: { 2710067: 150 } },
  },
  {
    id: 'paneer', name: 'Paneer', portion: '50 g', kcal: 155, protein: 10, carbs: 1, fat: 12,
    also: ['raw paneer', 'cottage cheese', 'chenna', 'chhena', 'panner', 'panir'],
    names: {
      hi: ['पनीर'], bn: ['পনির'], gu: ['પનીર'], kn: ['ಪನೀರ್'], ml: ['പനീർ'],
      mr: ['पनीर'], or: ['ପନୀର', 'ପନିର'], pa: ['ਪਨੀਰ'], ta: ['பன்னீர்'], te: ['పనీర్'],
    },
    source: { basis: 'similar', weight: 'assumed', grams: { 172224: 50 },
      note: "USDA's paneer record keeps the milk sugar that drains off with the whey (22.5 g carbs), so this uses queso blanco, also a fresh cheese set with acid." },
  },
  {
    id: 'palak-paneer', name: 'Palak paneer', portion: '1 bowl (150 g)', kcal: 152, protein: 8, carbs: 6, fat: 11,
    also: ['saag paneer', 'spinach paneer', 'paneer palak', 'palak panner'],
    names: {
      hi: ['पालक पनीर'], bn: ['পালং পনির', 'পালক পনির'], gu: ['પાલક પનીર'], kn: ['ಪಾಲಕ್ ಪನೀರ್'], ml: ['പാലക് പനീർ'],
      mr: ['पालक पनीर'], or: ['ପାଳଙ୍ଗ ପନୀର', 'ପାଳକ ପନୀର'], pa: ['ਪਾਲਕ ਪਨੀਰ'], ta: ['பாலக் பன்னீர்'], te: ['పాలక్ పనీర్'],
    },
    source: { basis: 'usda', weight: 'assumed', grams: { 2709631: 150 } },
  },
  {
    id: 'paneer-masala', name: 'Paneer butter masala', portion: '1 bowl (150 g)', kcal: 319, protein: 14, carbs: 6, fat: 27,
    also: ['paneer makhani', 'butter paneer', 'shahi paneer', 'paneer masala', 'paneer curry', 'panner butter masala', 'paneer makhni'],
    names: {
      hi: ['पनीर बटर मसाला', 'पनीर मखनी', 'शाही पनीर', 'पनीर मसाला'], bn: ['পনির বাটার মসলা'], gu: ['પનીર બટર મસાલા'], kn: ['ಪನೀರ್ ಬಟರ್ ಮಸಾಲಾ'], ml: ['പനീർ ബട്ടർ മസാല'],
      mr: ['पनीर बटर मसाला', 'शाही पनीर'], or: ['ପନୀର ବଟର ମସଲା'], pa: ['ਪਨੀਰ ਬਟਰ ਮਸਾਲਾ', 'ਸ਼ਾਹੀ ਪਨੀਰ'], ta: ['பன்னீர் பட்டர் மசாலா'], te: ['పనీర్ బటర్ మసాలా'],
    },
    source: { basis: 'recipe', weight: 'assumed', grams: { 172224: 60, 170457: 45, 170000: 15, 173410: 8, 170859: 10, 170162: 5 }, water: 7 },
  },
  {
    id: 'chicken-curry', name: 'Chicken curry', portion: '1 bowl (150 g)', kcal: 216, protein: 18, carbs: 4, fat: 14,
    also: ['chicken', 'murgh', 'murg', 'chicken masala', 'chicken gravy', 'kozhi curry'],
    names: {
      hi: ['चिकन करी', 'चिकन', 'मुर्गा', 'मुर्ग', 'चिकन मसाला'], bn: ['চিকেন কারি', 'মুরগির মাংস', 'মুরগির ঝোল', 'চিকেন'], gu: ['ચિકન કરી', 'ચિકન'], kn: ['ಚಿಕನ್ ಕರಿ', 'ಕೋಳಿ ಸಾರು', 'ಚಿಕನ್'], ml: ['ചിക്കൻ കറി', 'കോഴിക്കറി', 'ചിക്കൻ'],
      mr: ['चिकन करी', 'चिकन', 'चिकन रस्सा'], or: ['ଚିକେନ୍ ତରକାରୀ', 'କୁକୁଡ଼ା ମାଂସ', 'ଚିକେନ୍'], pa: ['ਚਿਕਨ ਕਰੀ', 'ਚਿਕਨ', 'ਮੁਰਗਾ'], ta: ['சிக்கன் கறி', 'கோழிக் குழம்பு', 'கோழி குழம்பு', 'சிக்கன்'], te: ['చికెన్ కర్రీ', 'కోడి కూర', 'చికెన్ కూర', 'చికెన్'],
    },
    source: { basis: 'recipe', weight: 'assumed', grams: { 172389: 70, 170000: 25, 170457: 25, 171284: 5, 171411: 7 }, water: 18,
      note: "USDA's chicken curry is only 20% chicken, too little for a home curry." },
  },
  {
    id: 'butter-chicken', name: 'Butter chicken', portion: '1 bowl (150 g)', kcal: 269, protein: 21, carbs: 4, fat: 19,
    also: ['murgh makhani', 'chicken makhani'],
    names: {
      hi: ['बटर चिकन', 'मुर्ग मखनी'], bn: ['বাটার চিকেন'], gu: ['બટર ચિકન'], kn: ['ಬಟರ್ ಚಿಕನ್'], ml: ['ബട്ടർ ചിക്കൻ'],
      mr: ['बटर चिकन'], or: ['ବଟର ଚିକେନ୍'], pa: ['ਬਟਰ ਚਿਕਨ', 'ਮੱਖਣੀ ਮੁਰਗਾ'], ta: ['பட்டர் சிக்கன்'], te: ['బటర్ చికెన్'],
    },
    source: { basis: 'recipe', weight: 'assumed', grams: { 171069: 70, 170457: 40, 170000: 10, 173410: 8, 170859: 12, 170162: 3 }, water: 7 },
  },
  {
    id: 'chicken-breast', name: 'Grilled chicken breast', portion: '1 breast (120 g)', kcal: 211, protein: 36, carbs: 0, fat: 7,
    also: ['chicken breast', 'boiled chicken', 'roast chicken', 'grilled chicken'],
    names: {
      hi: ['चिकन ब्रेस्ट', 'ग्रिल्ड चिकन'], bn: ['চিকেন ব্রেস্ট', 'গ্রিলড চিকেন'], gu: ['ચિકન બ્રેસ્ટ'], kn: ['ಚಿಕನ್ ಬ್ರೆಸ್ಟ್'], ml: ['ചിക്കൻ ബ്രെസ്റ്റ്'],
      mr: ['चिकन ब्रेस्ट'], or: ['ଚିକେନ୍ ବ୍ରେଷ୍ଟ'], pa: ['ਚਿਕਨ ਬ੍ਰੈਸਟ'], ta: ['சிக்கன் பிரெஸ்ட்'], te: ['చికెన్ బ్రెస్ట్'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2705968: 120 } },
  },
  {
    id: 'egg-curry', name: 'Egg curry', portion: '1 bowl, 2 eggs (200 g)', kcal: 236, protein: 13, carbs: 5, fat: 18,
    also: ['anda curry', 'egg masala', 'anda masala', 'dimer jhol', 'mutta curry'],
    names: {
      hi: ['अंडा करी', 'अंडे की करी', 'अंडा मसाला'], bn: ['ডিমের ঝোল', 'ডিমের কারি', 'ডিম কারি'], gu: ['ઈંડા કરી'], kn: ['ಮೊಟ್ಟೆ ಸಾರು', 'ಮೊಟ್ಟೆ ಕರಿ'], ml: ['മുട്ടക്കറി', 'മുട്ട കറി'],
      mr: ['अंडा करी'], or: ['ଅଣ୍ଡା ତରକାରୀ'], pa: ['ਅੰਡਾ ਕਰੀ'], ta: ['முட்டை குழம்பு', 'முட்டைக் குழம்பு'], te: ['గుడ్డు కూర', 'కోడిగుడ్డు కూర'],
    },
    source: { basis: 'recipe', weight: 'assumed', grams: { 173424: 100, 170000: 30, 170457: 40, 171411: 7 }, water: 23 },
  },
  {
    id: 'omelette', name: 'Omelette', portion: '2 eggs (110 g)', kcal: 211, protein: 13, carbs: 1, fat: 17,
    also: ['omelet', 'omlet', 'omlette', 'anda omelette', 'egg omelette', 'scrambled eggs'],
    names: {
      hi: ['ऑमलेट', 'आमलेट', 'अंडे का ऑमलेट'], bn: ['অমলেট', 'মামলেট', 'ডিম ভাজা'], gu: ['ઓમલેટ', 'આમલેટ'], kn: ['ಆಮ್ಲೆಟ್', 'ಆಮ್ಲೆಟ್ಟು'], ml: ['ഓംലെറ്റ്', 'ഓംലറ്റ്'],
      mr: ['ऑम्लेट', 'आम्लेट'], or: ['ଅମଲେଟ୍'], pa: ['ਆਮਲੇਟ'], ta: ['ஆம்லெட்'], te: ['ఆమ్లెట్', 'ఆమ్లెట్టు'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2707200: 110 } },
  },
  {
    id: 'fish-curry', name: 'Fish curry', portion: '1 bowl (150 g)', kcal: 190, protein: 17, carbs: 3, fat: 12,
    also: ['fish', 'machli', 'machhli', 'macher jhol', 'meen curry', 'meen kuzhambu'],
    names: {
      hi: ['मछली', 'मछली करी', 'फिश करी'], bn: ['মাছ', 'মাছের ঝোল'], gu: ['માછલી', 'ફિશ કરી'], kn: ['ಮೀನು ಸಾರು', 'ಮೀನು'], ml: ['മീൻ കറി', 'മീൻകറി', 'മീൻ'],
      mr: ['मासे', 'फिश करी', 'माशाची आमटी'], or: ['ମାଛ', 'ମାଛ ତରକାରୀ', 'ମାଛ ଝୋଳ'], pa: ['ਮੱਛੀ', 'ਮੱਛੀ ਕਰੀ'], ta: ['மீன் குழம்பு', 'மீன்'], te: ['చేపల పులుసు', 'చేపల కూర', 'చేప'],
    },
    source: { basis: 'recipe', weight: 'assumed', grams: { 174185: 70, 170000: 25, 170457: 25, 171411: 7 }, water: 23,
      note: "Uses carp, the family rohu and katla belong to. USDA's fish curry is part shrimp and only 10% fish." },
  },
  {
    id: 'mutton-curry', name: 'Mutton curry', portion: '1 bowl (150 g)', kcal: 185, protein: 19, carbs: 3, fat: 10,
    also: ['mutton', 'goat curry', 'gosht', 'lamb curry', 'mutton masala', 'rogan josh', 'mutton rassa'],
    names: {
      hi: ['मटन', 'मटन करी', 'गोश्त'], bn: ['মাটন', 'মাংসের ঝোল', 'খাসির মাংস', 'পাঁঠার মাংস'], gu: ['મટન', 'મટન કરી'], kn: ['ಮಟನ್ ಸಾರು', 'ಮಟನ್'], ml: ['മട്ടൻ കറി', 'ആട്ടിറച്ചി', 'മട്ടൻ'],
      mr: ['मटण', 'मटन', 'मटण रस्सा'], or: ['ମଟନ୍', 'ଖାସି ମାଂସ'], pa: ['ਮਟਨ', 'ਮਟਨ ਕਰੀ'], ta: ['மட்டன் குழம்பு', 'ஆட்டுக்கறி', 'மட்டன்'], te: ['మటన్ కూర', 'మటన్', 'మేక మాంసం'],
    },
    source: { basis: 'recipe', weight: 'assumed', grams: { 175304: 70, 170000: 25, 170457: 25, 171411: 8 }, water: 22 },
  },
  {
    id: 'samosa', name: 'Samosa', portion: '1 large (100 g)', kcal: 310, protein: 5, carbs: 33, fat: 18,
    also: ['samosas', 'singara', 'shingara'],
    names: {
      hi: ['समोसा', 'समोसे'], bn: ['সিঙ্গাড়া', 'সমুচা', 'শিঙাড়া'], gu: ['સમોસા'], kn: ['ಸಮೋಸ', 'ಸಮೋಸಾ'], ml: ['സമോസ'],
      mr: ['समोसा', 'समोसे'], or: ['ସିଙ୍ଗଡ଼ା', 'ସମୋସା'], pa: ['ਸਮੋਸਾ', 'ਸਮੋਸੇ'], ta: ['சமோசா'], te: ['సమోసా'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2708730: 100 } },
  },
  {
    id: 'pakora', name: 'Pakora', portion: '4 pieces (60 g)', kcal: 143, protein: 3, carbs: 13, fat: 9,
    also: ['pakoda', 'pakore', 'bhajiya', 'bhajji', 'bhajia', 'fritters', 'pakoras'],
    names: {
      hi: ['पकौड़ा', 'पकौड़े', 'पकोड़ा', 'पकोड़े', 'भजिया'], bn: ['পকোড়া', 'পেঁয়াজি'], gu: ['ભજિયા', 'ભજીયા', 'પકોડા'], kn: ['ಪಕೋಡ', 'ಬಜ್ಜಿ', 'ಪಕೋಡಾ'], ml: ['പക്കോട', 'ബജ്ജി', 'പക്കാവട'],
      mr: ['भजी', 'पकोडा', 'कांदा भजी'], or: ['ପକୋଡ଼ା', 'ପକୁଡ଼ି'], pa: ['ਪਕੌੜੇ', 'ਪਕੌੜਾ'], ta: ['பக்கோடா', 'பஜ்ஜி', 'பகோடா'], te: ['పకోడి', 'పకోడీ', 'బజ్జి'],
    },
    source: { basis: 'recipe', weight: 'assumed', grams: { 173756: 15, 170000: 22, 170438: 8, 171411: 8 }, water: 7,
      note: "USDA's pakora record counts all the batter water as eaten, so it comes out too light." },
  },
  {
    id: 'momos', name: 'Veg momos', portion: '6 pieces (150 g)', kcal: 188, protein: 5, carbs: 31, fat: 5,
    also: ['momo', 'momos', 'dumplings', 'veg momo', 'steamed momos'],
    names: {
      hi: ['मोमो', 'मोमोज', 'मोमोज़'], bn: ['মোমো'], gu: ['મોમોઝ', 'મોમોસ'], kn: ['ಮೊಮೊ', 'ಮೋಮೋಸ್'], ml: ['മോമോ', 'മോമോസ്'],
      mr: ['मोमो', 'मोमोज'], or: ['ମୋମୋ'], pa: ['ਮੋਮੋਜ਼', 'ਮੋਮੋ'], ta: ['மோமோ', 'மோமோஸ்'], te: ['మోమో', 'మోమోస్'],
    },
    source: { basis: 'similar', weight: 'usda', grams: { 2708344: 150 },
      note: 'USDA record is a generic dumpling with no meat.' },
  },
  {
    id: 'biscuits', name: 'Marie biscuits', portion: '3 biscuits (21 g)', kcal: 85, protein: 1, carbs: 15, fat: 2,
    also: ['biscuit', 'marie biscuit', 'marie', 'cookies', 'tea biscuit'],
    names: {
      hi: ['बिस्कुट', 'बिस्किट', 'मैरी बिस्कुट'], bn: ['বিস্কুট'], gu: ['બિસ્કીટ', 'બિસ્કિટ'], kn: ['ಬಿಸ್ಕತ್ತು', 'ಬಿಸ್ಕೆಟ್'], ml: ['ബിസ്കറ്റ്', 'ബിസ്ക്കറ്റ്'],
      mr: ['बिस्किट', 'बिस्कीट'], or: ['ବିସ୍କୁଟ'], pa: ['ਬਿਸਕੁਟ'], ta: ['பிஸ்கட்', 'பிஸ்கெட்'], te: ['బిస్కెట్', 'బిస్కట్'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2707971: 21 } },
  },
  {
    id: 'gulab-jamun', name: 'Gulab jamun', portion: '1 piece (40 g)', kcal: 133, protein: 3, carbs: 18, fat: 6,
    also: ['gulab jaman', 'gulabjamun', 'gulab jamuns', 'gulab jamoon'],
    names: {
      hi: ['गुलाब जामुन'], bn: ['গুলাব জামুন', 'গোলাপ জাম'], gu: ['ગુલાબ જાંબુ'], kn: ['ಗುಲಾಬ್ ಜಾಮೂನ್', 'ಜಾಮೂನ್'], ml: ['ഗുലാബ് ജാമുൻ'],
      mr: ['गुलाबजाम', 'गुलाब जामुन'], or: ['ଗୁଲାବ ଜାମୁନ'], pa: ['ਗੁਲਾਬ ਜਾਮਣ', 'ਗੁਲਾਬ ਜਾਮੁਨ'], ta: ['குலாப் ஜாமூன்'], te: ['గులాబ్ జామున్', 'గులాబ్ జామ్'],
    },
    source: { basis: 'recipe', weight: 'assumed', grams: { 173454: 10, 169761: 3, 2710168: 3, 169655: 12 }, water: 12 },
  },
  {
    id: 'kheer', name: 'Rice kheer', portion: '1 bowl (130 g)', kcal: 187, protein: 5, carbs: 33, fat: 4,
    also: ['kheer', 'payasam', 'rice pudding', 'payesh', 'firni', 'phirni'],
    names: {
      hi: ['खीर', 'चावल की खीर', 'फिरनी'], bn: ['পায়েস', 'পায়েশ', 'ক্ষীর'], gu: ['ખીર', 'દૂધપાક'], kn: ['ಪಾಯಸ', 'ಖೀರು'], ml: ['പായസം', 'പാൽപ്പായസം'],
      mr: ['खीर', 'तांदळाची खीर'], or: ['କ୍ଷୀରି', 'ଖିରି'], pa: ['ਖੀਰ'], ta: ['பாயசம்', 'பால் பாயசம்'], te: ['పాయసం', 'పరమాన్నం'],
    },
    source: { basis: 'similar', weight: 'usda', grams: { 2705686: 130 },
      note: 'USDA record is firni, the ground-rice version with the same milk, rice and sugar.' },
  },
  {
    id: 'ladoo', name: 'Besan ladoo', portion: '1 piece (60 g)', kcal: 247, protein: 4, carbs: 28, fat: 13,
    also: ['ladoo', 'laddu', 'laddoo', 'ladu', 'laddus'],
    names: {
      hi: ['लड्डू', 'बेसन लड्डू', 'बेसन के लड्डू'], bn: ['লাড্ডু'], gu: ['લાડુ', 'લાડવો'], kn: ['ಲಾಡು', 'ಲಡ್ಡು'], ml: ['ലഡു', 'ലഡ്ഡു'],
      mr: ['लाडू', 'बेसन लाडू'], or: ['ଲଡୁ', 'ଲଡ଼ୁ'], pa: ['ਲੱਡੂ'], ta: ['லட்டு', 'லட்டூ'], te: ['లడ్డు', 'లడ్డూ'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2710351: 60 } },
  },
  {
    id: 'lassi', name: 'Sweet lassi', portion: '1 glass (200 g)', kcal: 149, protein: 5, carbs: 24, fat: 4,
    also: ['lassi', 'meethi lassi', 'punjabi lassi'],
    names: {
      hi: ['लस्सी', 'मीठी लस्सी'], bn: ['লস্যি', 'লাচ্ছি'], gu: ['લસ્સી'], kn: ['ಲಸ್ಸಿ'], ml: ['ലസ്സി'],
      mr: ['लस्सी'], or: ['ଲସି', 'ଲସ୍ସି'], pa: ['ਲੱਸੀ', 'ਮਿੱਠੀ ਲੱਸੀ'], ta: ['லஸ்ஸி', 'லஸ்சி'], te: ['లస్సీ', 'లస్సి'],
    },
    source: { basis: 'recipe', weight: 'assumed', grams: { 171284: 130, 169655: 18 }, water: 52 },
  },
  {
    id: 'chaas', name: 'Chaas', portion: '1 glass (200 g)', kcal: 37, protein: 2, carbs: 3, fat: 2,
    also: ['buttermilk', 'chaach', 'chhaas', 'mattha', 'majjiga', 'neer mor', 'moru'],
    names: {
      hi: ['छाछ', 'मट्ठा'], bn: ['ঘোল', 'মাঠা'], gu: ['છાશ'], kn: ['ಮಜ್ಜಿಗೆ'], ml: ['മോര്', 'സംഭാരം'],
      mr: ['ताक'], or: ['ଘୋଳ ଦହି', 'ଛାଛ'], pa: ['ਛਾਛ'], ta: ['மோர்', 'நீர்மோர்'], te: ['మజ్జిగ'],
    },
    source: { basis: 'recipe', weight: 'assumed', grams: { 171284: 60 }, water: 140 },
  },
  {
    id: 'butter', name: 'Butter', portion: '1 small pat (5 g)', kcal: 36, protein: 0, carbs: 0, fat: 4,
    also: ['makhan', 'makkhan', 'amul butter', 'salted butter'],
    names: {
      hi: ['मक्खन', 'बटर'], bn: ['মাখন'], gu: ['માખણ'], kn: ['ಬೆಣ್ಣೆ'], ml: ['വെണ്ണ'],
      mr: ['लोणी', 'बटर'], or: ['ଲହୁଣୀ', 'ବଟର'], pa: ['ਮੱਖਣ'], ta: ['வெண்ணெய்'], te: ['వెన్న'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 173410: 5 } },
  },
  {
    id: 'apple', name: 'Apple', portion: '1 small (165 g)', kcal: 101, protein: 0, carbs: 24, fat: 0,
    also: ['seb', 'apples', 'saeb'],
    names: {
      hi: ['सेब'], bn: ['আপেল'], gu: ['સફરજન'], kn: ['ಸೇಬು'], ml: ['ആപ്പിൾ'],
      mr: ['सफरचंद'], or: ['ସେଓ'], pa: ['ਸੇਬ'], ta: ['ஆப்பிள்'], te: ['ఆపిల్', 'యాపిల్'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2709215: 165 } },
  },
  {
    id: 'mango', name: 'Mango', portion: '1 cup, pieces (165 g)', kcal: 99, protein: 1, carbs: 25, fat: 1,
    also: ['aam', 'mangoes', 'mangos', 'maanga', 'mamidi'],
    names: {
      hi: ['आम'], bn: ['আম'], gu: ['કેરી'], kn: ['ಮಾವಿನ ಹಣ್ಣು', 'ಮಾವಿನಹಣ್ಣು'], ml: ['മാമ്പഴം', 'മാങ്ങ'],
      mr: ['आंबा', 'आंबे'], or: ['ଆମ୍ବ'], pa: ['ਅੰਬ'], ta: ['மாம்பழம்'], te: ['మామిడి పండు', 'మామిడిపండు', 'మామిడి'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2709242: 165 } },
  },
  {
    id: 'peanuts', name: 'Roasted peanuts', portion: '1 handful (28 g)', kcal: 168, protein: 8, carbs: 4, fat: 15,
    also: ['peanut', 'moongphali', 'mungfali', 'groundnut', 'groundnuts', 'singdana', 'shengdana'],
    names: {
      hi: ['मूंगफली', 'मूँगफली'], bn: ['চিনাবাদাম', 'চীনাবাদাম'], gu: ['મગફળી', 'સીંગદાણા', 'શીંગ'], kn: ['ಕಡಲೆಕಾಯಿ', 'ಶೇಂಗಾ'], ml: ['നിലക്കടല', 'കപ്പലണ്ടി'],
      mr: ['शेंगदाणे', 'शेंगदाणा'], or: ['ଚିନାବାଦାମ'], pa: ['ਮੂੰਗਫਲੀ'], ta: ['வேர்க்கடலை', 'நிலக்கடலை'], te: ['వేరుశెనగ', 'పల్లీలు', 'వేరుశనగ'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2707516: 28 } },
  },
  {
    id: 'almonds', name: 'Almonds', portion: '10 almonds (12 g)', kcal: 75, protein: 3, carbs: 2, fat: 6,
    also: ['almond', 'badam', 'badaam'],
    names: {
      hi: ['बादाम'], bn: ['কাঠবাদাম', 'আমন্ড'], gu: ['બદામ'], kn: ['ಬಾದಾಮಿ'], ml: ['ബദാം'],
      mr: ['बदाम'], or: ['ବାଦାମ'], pa: ['ਬਦਾਮ'], ta: ['பாதாம்'], te: ['బాదం'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2707486: 12 } },
  },
  {
    id: 'pizza', name: 'Cheese pizza', portion: '1 slice (86 g)', kcal: 229, protein: 10, carbs: 29, fat: 8,
    also: ['pizza', 'margherita', 'margherita pizza', 'pizza slice'],
    names: {
      hi: ['पिज़्ज़ा', 'पिज्जा', 'पिज़्जा'], bn: ['পিজা', 'পিৎজা'], gu: ['પિઝા', 'પીઝા'], kn: ['ಪಿಜ್ಜಾ'], ml: ['പിസ്സ', 'പിസ'],
      mr: ['पिझ्झा'], or: ['ପିଜା', 'ପିଜ୍ଜା'], pa: ['ਪੀਜ਼ਾ', 'ਪਿੱਜ਼ਾ'], ta: ['பீட்சா', 'பிஸ்ஸா'], te: ['పిజ్జా'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2708616: 86 } },
  },
  {
    id: 'pasta', name: 'Pasta in tomato sauce', portion: '1 plate (250 g)', kcal: 265, protein: 9, carbs: 50, fat: 3,
    also: ['pasta', 'spaghetti', 'macaroni', 'red sauce pasta', 'penne'],
    names: {
      hi: ['पास्ता', 'मैकरोनी'], bn: ['পাস্তা', 'ম্যাকারনি'], gu: ['પાસ્તા'], kn: ['ಪಾಸ್ಟಾ', 'ಪಾಸ್ತಾ'], ml: ['പാസ്ത'],
      mr: ['पास्ता'], or: ['ପାସ୍ତା'], pa: ['ਪਾਸਤਾ'], ta: ['பாஸ்தா'], te: ['పాస్తా'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2708831: 250 } },
  },
  {
    id: 'instant-noodles', name: 'Instant noodles', portion: '1 pack (70 g dry)', kcal: 308, protein: 7, carbs: 42, fat: 12,
    also: ['maggi', 'maggie', 'ramen', '2 minute noodles', 'cup noodles', 'yippee'],
    names: {
      hi: ['मैगी', 'इंस्टेंट नूडल्स'], bn: ['ম্যাগি'], gu: ['મેગી'], kn: ['ಮ್ಯಾಗಿ'], ml: ['മാഗി'],
      mr: ['मॅगी'], or: ['ମ୍ୟାଗି'], pa: ['ਮੈਗੀ'], ta: ['மேகி'], te: ['మ్యాగీ', 'మాగీ'],
    },
    source: { basis: 'similar', weight: 'assumed', grams: { 171177: 70 },
      note: 'USDA record is dry ramen noodles of any flavour, not an Indian brand.' },
  },
  {
    id: 'noodles', name: 'Veg noodles', portion: '1 plate (200 g)', kcal: 242, protein: 10, carbs: 40, fat: 5,
    also: ['noodles', 'chow mein', 'chowmein', 'hakka noodles', 'chowmin', 'lo mein'],
    names: {
      hi: ['नूडल्स', 'चाउमीन', 'चाऊमीन'], bn: ['নুডলস', 'চাউমিন'], gu: ['નૂડલ્સ', 'ચાઉમીન'], kn: ['ನೂಡಲ್ಸ್'], ml: ['നൂഡിൽസ്'],
      mr: ['नूडल्स', 'चाऊमीन'], or: ['ନୁଡୁଲ୍ସ', 'ଚାଉମିନ୍'], pa: ['ਨੂਡਲਜ਼', 'ਚਾਉਮੀਨ'], ta: ['நூடுல்ஸ்'], te: ['నూడుల్స్'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2708799: 200 } },
  },
  {
    id: 'fried-rice', name: 'Veg fried rice', portion: '1 plate (166 g)', kcal: 289, protein: 6, carbs: 54, fat: 5,
    also: ['fried rice', 'chinese fried rice', 'vegetable fried rice'],
    names: {
      hi: ['फ्राइड राइस', 'वेज फ्राइड राइस'], bn: ['ফ্রাইড রাইস'], gu: ['ફ્રાઇડ રાઇસ'], kn: ['ಫ್ರೈಡ್ ರೈಸ್'], ml: ['ഫ്രൈഡ് റൈസ്'],
      mr: ['फ्राईड राईस', 'फ्राइड राइस'], or: ['ଫ୍ରାଏଡ୍ ରାଇସ୍'], pa: ['ਫਰਾਈਡ ਰਾਈਸ'], ta: ['ஃப்ரைடு ரைஸ்', 'பிரைட் ரைஸ்'], te: ['ఫ్రైడ్ రైస్'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2708951: 166 } },
  },
  {
    id: 'veg-burger', name: 'Veg burger', portion: '1 burger (160 g)', kcal: 358, protein: 21, carbs: 49, fat: 8,
    also: ['burger', 'veggie burger', 'aloo tikki burger', 'vegetable burger'],
    names: {
      hi: ['बर्गर', 'वेज बर्गर'], bn: ['বার্গার'], gu: ['બર્ગર'], kn: ['ಬರ್ಗರ್'], ml: ['ബർഗർ'],
      mr: ['बर्गर'], or: ['ବର୍ଗର'], pa: ['ਬਰਗਰ'], ta: ['பர்கர்'], te: ['బర్గర్'],
    },
    source: { basis: 'similar', weight: 'usda', grams: { 2707481: 160 },
      note: 'USDA record has a soya patty. An aloo tikki burger has less protein.' },
  },
  {
    id: 'fries', name: 'French fries', portion: '1 small (70 g)', kcal: 218, protein: 2, carbs: 29, fat: 10,
    also: ['fries', 'french fry', 'finger chips', 'potato fries'],
    names: {
      hi: ['फ्रेंच फ्राइज', 'फ्रेंच फ्राइज़', 'फिंगर चिप्स'], bn: ['ফ্রেঞ্চ ফ্রাই'], gu: ['ફ્રેન્ચ ફ્રાઈસ'], kn: ['ಫ್ರೆಂಚ್ ಫ್ರೈಸ್'], ml: ['ഫ്രഞ്ച് ഫ്രൈസ്'],
      mr: ['फ्रेंच फ्राईज', 'फ्रेंच फ्राइज'], or: ['ଫ୍ରେଞ୍ଚ ଫ୍ରାଏ'], pa: ['ਫਰੈਂਚ ਫਰਾਈਜ਼'], ta: ['பிரெஞ்சு ஃப்ரைஸ்', 'ஃப்ரெஞ்ச் ஃப்ரைஸ்'], te: ['ఫ్రెంచ్ ఫ్రైస్'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2709461: 70 } },
  },
  {
    id: 'ice-cream', name: 'Vanilla ice cream', portion: '1 small cup (75 g)', kcal: 155, protein: 3, carbs: 18, fat: 8,
    also: ['ice cream', 'icecream', 'ice-cream'],
    names: {
      hi: ['आइसक्रीम', 'आइस क्रीम'], bn: ['আইসক্রিম'], gu: ['આઈસ્ક્રીમ'], kn: ['ಐಸ್ ಕ್ರೀಮ್', 'ಐಸ್‌ಕ್ರೀಮ್'], ml: ['ഐസ്ക്രീം', 'ഐസ് ക്രീം'],
      mr: ['आईस्क्रीम', 'आइसक्रीम'], or: ['ଆଇସକ୍ରିମ୍'], pa: ['ਆਈਸਕ੍ਰੀਮ'], ta: ['ஐஸ்கிரீம்', 'ஐஸ் கிரீம்'], te: ['ఐస్ క్రీమ్', 'ఐస్‌క్రీమ్'],
    },
    source: { basis: 'usda', weight: 'usda', grams: { 2705630: 75 } },
  },
];

const allNames = (f: Food) => [f.name, ...f.also, ...Object.values(f.names).flat()];
/** Hyphens count as spaces, and the invisible joiners some keyboards add are dropped: "gulab-jamun" is "gulab jamun". */
const plain = (text: string) => text.normalize('NFC').toLowerCase().replace(/[\u200c\u200d]/g, '').replace(/-/g, ' ');

/** Lookups over a list of foods: the one in this file, or the same list read from the database. */
export function foodList(foods: Food[]) {
  const byId = new Map(foods.map((f) => [f.id, f]));
  const named = foods.map((f) => ({ food: f, names: allNames(f).map(plain) }));

  /* Longest names first, so "masala dosa" is not read as "dosa". Indian scripts add endings to a word, so only its start has to
     match, except for names of up to three characters: Bengali "আম" is a mango, but "আমি" is "I". */
  const patterns = named.flatMap((n) => [...new Set(n.names)].map((name) => ({ food: n.food, name })))
    .sort((a, b) => b.name.length - a.name.length)
    .map(({ food, name }) => {
      const end = /[a-z]/.test(name) ? 's?(?![\\p{L}\\p{M}])' : [...name].length <= 3 ? '(?![\\p{L}\\p{M}])' : '';
      return { food, find: new RegExp(`(?<![\\p{L}\\p{M}])${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}${end}`, 'gu') };
    });

  return {
    foods,

    get: (id: string) => byId.get(id),

    /** Foods with a name, in any language, that has a word starting with the text. Exact names come first, then the food's own name. */
    search(text: string): Food[] {
      const q = plain(text.trim());
      if (!q) return foods;
      const rank = (names: string[]) => (names.includes(q) ? 0 : names[0].startsWith(q) ? 1 : 2);
      return named.filter((n) => n.names.some((name) => ` ${name}`.includes(` ${q}`)))
        .sort((a, b) => rank(a.names) - rank(b.names))
        .map((n) => n.food);
    },

    /** The foods named in a sentence, in the order they are said. It does not read amounts. */
    inSentence(sentence: string): Food[] {
      let rest = plain(sentence);
      const at = new Map<Food, number>();
      for (const { food, find } of patterns) {
        rest = rest.replace(find, (hit, place: number) => {
          at.set(food, Math.min(at.get(food) ?? place, place));
          return ' '.repeat(hit.length);
        });
      }
      return [...at].sort((a, b) => a[1] - b[1]).map(([food]) => food);
    },
  };
}

export type FoodList = ReturnType<typeof foodList>;

/** The list in this file, for when the database can't be reached. */
export const BUNDLED = foodList(FOODS);

export function food(id: string): Food {
  const found = BUNDLED.get(id);
  if (!found) throw new Error(`No food called ${id}`);
  return found;
}

/** The USDA foods the numbers come from, by FoodData Central id: name, then kcal, protein, carbs and fat per 100 g. */
export const USDA: Record<number, [name: string, kcal: number, protein: number, carbs: number, fat: number]> = {
  168893: ["Wheat flour, whole-grain (Includes foods for USDA's Food Distribution Program)", 340, 13.2, 72, 2.5],
  169261: ['Okra, cooked, boiled, drained, without salt', 22, 1.87, 4.51, 0.21],
  169655: ['Sugars, granulated', 387, 0, 100, 0],
  169756: ['Rice, white, long-grain, regular, raw, unenriched', 365, 7.13, 80, 0.66],
  169761: ['Wheat flour, white, all-purpose, unenriched', 364, 10.3, 76.3, 0.98],
  170000: ['Onions, raw', 40, 1.1, 9.34, 0.1],
  170162: ['Nuts, cashew nuts, raw', 553, 18.2, 30.2, 43.8],
  170397: ['Cauliflower, cooked, boiled, drained, without salt', 23, 1.84, 4.11, 0.45],
  170438: ['Potatoes, boiled, cooked in skin, flesh, without salt', 87, 1.87, 20.1, 0.1],
  170457: ['Tomatoes, red, ripe, raw, year round average', 18, 0.88, 3.89, 0.2],
  170859: ['Cream, fluid, heavy whipping', 340, 2.84, 2.84, 36.1],
  171069: ['Chicken, broilers or fryers, dark meat, meat only, cooked, roasted', 205, 27.4, 0, 9.73],
  171177: ['Soup, ramen noodle, any flavor, dry', 440, 10.2, 60.3, 17.6],
  171265: ['Milk, whole, 3.25% milkfat, with added vitamin D', 61, 3.15, 4.8, 3.25],
  171284: ['Yogurt, plain, whole milk', 61, 3.47, 4.66, 3.25],
  171411: ['Oil, soybean, salad or cooking', 884, 0, 0, 100],
  171845: ['Bread, naan, plain, commercially prepared, refrigerated', 291, 9.62, 50.4, 5.65],
  172224: ['Cheese, white, queso blanco', 310, 20.4, 2.53, 24.3],
  172389: ['Chicken, broilers or fryers, thigh, meat only, cooked, stewed', 195, 25, 0, 9.79],
  172421: ['Lentils, mature seeds, cooked, boiled, without salt', 116, 9.02, 20.1, 0.38],
  172427: ['Mungo beans, mature seeds, cooked, boiled, without salt', 105, 7.54, 18.3, 0.55],
  172430: ['Peanuts, all types, raw', 567, 25.8, 16.1, 49.2],
  172437: ['Pigeon peas (red gram), mature seeds, cooked, boiled, without salt', 121, 6.76, 23.2, 0.38],
  173410: ['Butter, salted', 717, 0.85, 0.06, 81.1],
  173424: ['Egg, whole, cooked, hard-boiled', 155, 12.6, 1.12, 10.6],
  173454: ['Milk, dry, whole, without added vitamin D', 496, 26.3, 38.4, 26.7],
  173756: ['Chickpeas (garbanzo beans, bengal gram), mature seeds, raw', 378, 20.5, 63, 6.04],
  173757: ['Chickpeas (garbanzo beans, bengal gram), mature seeds, cooked, boiled, without salt', 164, 8.86, 27.4, 2.59],
  173944: ['Bananas, raw', 89, 1.09, 22.8, 0.33],
  174185: ['Fish, carp, cooked, dry heat', 162, 22.9, 0, 7.17],
  174257: ['Mung beans, mature seeds, cooked, boiled, without salt', 105, 7.02, 19.2, 0.38],
  175194: ['Beans, kidney, red, mature seeds, cooked, boiled, without salt', 127, 8.67, 22.8, 0.5],
  175304: ['Game meat, goat, cooked, roasted', 143, 27.1, 0, 3.03],
  2705630: ['Ice cream, vanilla', 207, 3.5, 23.6, 11],
  2705686: ['Firni, Indian pudding', 144, 3.58, 25.1, 3.11],
  2705968: ['Chicken breast, grilled without sauce, skin not eaten', 176, 29.6, 0, 5.45],
  2706538: ['Biryani with chicken', 104, 7.15, 13.6, 2.38],
  2707200: ['Egg omelet or scrambled egg, made with oil', 192, 11.6, 0.9, 15.8],
  2707427: ['Dal', 145, 8.6, 19.2, 4.31],
  2707430: ['Sambar, vegetable stew', 86, 4.33, 11.8, 2.71],
  2707481: ['Veggie burger, on bun', 224, 13, 30.8, 5.2],
  2707486: ['Almonds, unroasted', 626, 21.4, 20, 51.1],
  2707516: ['Peanuts, roasted, unsalted', 599, 28, 15.3, 52.5],
  2707598: ['Bread, white', 267, 9.43, 49.2, 3.59],
  2707713: ['Bread, chappatti or roti', 299, 7.85, 46.1, 9.2],
  2707714: ['Bread, puri', 409, 6.84, 39.2, 24.9],
  2707715: ['Bread, paratha', 326, 6.36, 45.4, 13.2],
  2707971: ['Marie biscuit', 406, 7.05, 70.5, 10.6],
  2708344: ['Dumpling, no meat', 125, 3.45, 20.5, 3.37],
  2708346: ['Idli', 128, 6.36, 25, 0.35],
  2708347: ['Dosa, plain', 210, 5.7, 37, 4.05],
  2708383: ['Oatmeal, regular or quick, made with milk, no added fat', 116, 5.56, 16.2, 3.25],
  2708408: ['Rice, white, cooked, no added fat', 129, 2.67, 28, 0.28],
  2708616: ['Pizza, cheese, from restaurant or fast food, medium crust', 266, 11.4, 33.3, 9.69],
  2708730: ['Samosa', 310, 5.14, 33.2, 17.5],
  2708799: ['Lo mein, meatless', 121, 4.77, 20.2, 2.35],
  2708831: ['Pasta with tomato-based sauce, home recipe', 106, 3.69, 19.9, 1.2],
  2708951: ['Rice, fried, meatless', 174, 3.84, 32.5, 3.19],
  2708985: ['Biryani with vegetables', 109, 1.93, 17.9, 3.2],
  2709128: ['Upma', 87, 1.98, 13.8, 2.64],
  2709129: ['Dosa, with filling', 184, 5.46, 30.8, 4.27],
  2709130: ['Vada', 266, 12.8, 33.2, 9.73],
  2709215: ['Apple, raw', 61, 0.17, 14.8, 0.15],
  2709242: ['Mango, raw', 60, 0.82, 15, 0.38],
  2709461: ['Potato, french fries, fast food', 312, 3.43, 41.4, 14.7],
  2709631: ['Palak Paneer', 101, 5.42, 4.28, 7.02],
  2710067: ['Vegetable curry', 86, 1.6, 8.81, 5.27],
  2710168: ['Ghee, clarified butter', 876, 0.28, 0, 99.5],
  2710351: ['Ladoo, round ball', 411, 6.92, 46.7, 22.2],
  2710375: ['Coffee, brewed', 1, 0.12, 0, 0.02],
  2710506: ['Tea, hot, with milk', 51, 1.58, 8.95, 1.05],
};
