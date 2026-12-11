/**
 * Trilingual content pools for the case generator.
 *
 * Grammar rule that shapes every template here: suspects are assigned at
 * random, so no sentence may depend on a suspect's grammatical gender. That is
 * why statements are first person ("I was…", "J'étais…", "كنتُ…"), why
 * narration about a suspect uses noun phrases rather than third-person verbs
 * (Arabic verbs and French past participles agree in gender), and why roles —
 * the one place gender is unavoidable — carry explicit masculine/feminine forms.
 */
import type { L, Lang } from "./types";
import { tl } from "./text";

export type Gender = "m" | "f";

export interface Person {
  name: L;
  gender: Gender;
}

const p = (latin: string, ar: string, gender: Gender): Person => ({
  name: { en: latin, fr: latin, ar },
  gender,
});

export const PEOPLE: Person[] = [
  p("Ava Laurent", "آفا لوران", "f"),
  p("Clara Voss", "كلارا فوس", "f"),
  p("Ines Moreau", "إيناس مورو", "f"),
  p("Lena Hartmann", "لينا هارتمان", "f"),
  p("Maya Okafor", "مايا أوكافور", "f"),
  p("Nadia Benali", "نادية بن علي", "f"),
  p("Sofia Marchetti", "صوفيا ماركيتي", "f"),
  p("Yasmine Haddad", "ياسمين حداد", "f"),
  p("Elise Dupont", "إليز دوبون", "f"),
  p("Hana Sato", "هانا ساتو", "f"),
  p("Rosa Delgado", "روزا ديلغادو", "f"),
  p("Amira Khoury", "أميرة خوري", "f"),
  p("Vera Lindqvist", "فيرا ليندكفيست", "f"),
  p("Julia Brandt", "جوليا برانت", "f"),
  p("Leila Mansour", "ليلى منصور", "f"),
  p("Chloe Whitmore", "كلوي ويتمور", "f"),
  p("Victor Ashby", "فيكتور آشبي", "m"),
  p("Hugo Lambert", "هوغو لامبير", "m"),
  p("Omar Farouk", "عمر فاروق", "m"),
  p("Daniel Price", "دانيال برايس", "m"),
  p("Felix Navarro", "فيليكس نافارو", "m"),
  p("Karim Saadi", "كريم سعدي", "m"),
  p("Leo Fontaine", "ليو فونتين", "m"),
  p("Marcus Reed", "ماركوس ريد", "m"),
  p("Samir Aziz", "سمير عزيز", "m"),
  p("Theo Castellane", "تيو كاستيلان", "m"),
  p("Adrian Kowalski", "أدريان كوالسكي", "m"),
  p("Malik Rahmani", "مالك رحماني", "m"),
  p("Julien Roche", "جوليان روش", "m"),
  p("Edmund Gray", "إدموند غراي", "m"),
  p("Rafael Costa", "رافاييل كوستا", "m"),
  p("Yusuf Demir", "يوسف دمير", "m"),
];

/** A label with masculine/feminine forms in every language. */
export type Gendered = Record<Lang, [string, string]>;

export function genderedText(g: Gendered, gender: Gender): L {
  const i = gender === "m" ? 0 : 1;
  return { en: g.en[i], fr: g.fr[i], ar: g.ar[i] };
}

const g = (en: [string, string], fr: [string, string], ar: [string, string]): Gendered => ({
  en,
  fr,
  ar,
});

export const SUSPECT_ROLES: Gendered[] = [
  g(["Private secretary", "Private secretary"], ["Secrétaire particulier", "Secrétaire particulière"], ["السكرتير الخاص", "السكرتيرة الخاصة"]),
  g(["Business partner", "Business partner"], ["Associé", "Associée"], ["الشريك التجاري", "الشريكة التجارية"]),
  g(["Nephew", "Niece"], ["Neveu", "Nièce"], ["ابن الأخ", "ابنة الأخ"]),
  g(["Family doctor", "Family doctor"], ["Médecin de famille", "Médecin de famille"], ["طبيب العائلة", "طبيبة العائلة"]),
  g(["Head chef", "Head chef"], ["Chef cuisinier", "Cheffe cuisinière"], ["رئيس الطهاة", "رئيسة الطهاة"]),
  g(["Chauffeur", "Chauffeur"], ["Chauffeur", "Chauffeuse"], ["السائق", "السائقة"]),
  g(["Old rival", "Old rival"], ["Vieux rival", "Vieille rivale"], ["الغريم القديم", "الغريمة القديمة"]),
  g(["Accountant", "Accountant"], ["Comptable", "Comptable"], ["المحاسب", "المحاسبة"]),
  g(["Journalist", "Journalist"], ["Journaliste", "Journaliste"], ["الصحفي", "الصحفية"]),
  g(["Heir", "Heiress"], ["Héritier", "Héritière"], ["الوريث", "الوريثة"]),
  g(["Bodyguard", "Bodyguard"], ["Garde du corps", "Garde du corps"], ["الحارس الشخصي", "الحارسة الشخصية"]),
  g(["Art dealer", "Art dealer"], ["Marchand d'art", "Marchande d'art"], ["تاجر التحف", "تاجرة التحف"]),
];

export const VICTIM_ROLES: Gendered[] = [
  g(["the host of the evening", "the host of the evening"], ["l'hôte de la soirée", "l'hôtesse de la soirée"], ["مضيف السهرة", "مضيفة السهرة"]),
  g(["a famous collector", "a famous collector"], ["un célèbre collectionneur", "une célèbre collectionneuse"], ["جامع تحف شهير", "جامعة تحف شهيرة"]),
  g(["the family patriarch", "the family matriarch"], ["le patriarche de la famille", "la matriarche de la famille"], ["كبير العائلة", "كبيرة العائلة"]),
  g(["a ruthless businessman", "a ruthless businesswoman"], ["un homme d'affaires impitoyable", "une femme d'affaires impitoyable"], ["رجل أعمال لا يرحم", "سيدة أعمال لا ترحم"]),
  g(["a celebrated director", "a celebrated director"], ["un réalisateur célèbre", "une réalisatrice célèbre"], ["مخرج مشهور", "مخرجة مشهورة"]),
];

/** Motives, as noun phrases (shown after a "Motive" label). */
export const MURDER_MOTIVES: L[] = [
  tl("the whole inheritance", "tout l'héritage", "الميراث كاملًا"),
  tl("a crushing debt owed to the victim", "une dette écrasante envers la victime", "دَين ثقيل للضحية"),
  tl("an imminent dismissal", "un licenciement imminent", "فصل وشيك من العمل"),
  tl("a public humiliation last month", "une humiliation publique le mois dernier", "إهانة علنية الشهر الماضي"),
  tl("a secret the victim threatened to expose", "un secret que la victime menaçait de révéler", "سرّ هدّدت الضحية بكشفه"),
  tl("a ruinous deal with the victim", "une affaire ruineuse avec la victime", "صفقة خاسرة مع الضحية"),
  tl("a bitter family feud", "une amère querelle de famille", "خلاف عائلي مرير"),
  tl("jealousy", "la jalousie", "الغيرة"),
];

export const THEFT_MOTIVES: L[] = [
  tl("a crushing debt", "une dette écrasante", "دَين ثقيل"),
  tl("a buyer waiting abroad", "un acheteur qui attend à l'étranger", "مشترٍ ينتظر في الخارج"),
  tl("an imminent dismissal", "un licenciement imminent", "فصل وشيك من العمل"),
  tl("a grudge against the owner", "une rancune contre le propriétaire", "ضغينة تجاه المالك"),
  tl("heavy gambling losses", "de lourdes pertes au jeu", "خسائر فادحة في القمار"),
  tl("an old family claim on the piece", "une vieille revendication familiale sur l'objet", "مطالبة عائلية قديمة بالقطعة"),
];

export interface Room {
  /** Locative phrase: "in the library". */
  at: L;
  /** Bare noun phrase: "the library". */
  name: L;
  /** "the library door". */
  door: L;
}

export interface Setting {
  name: L;
  /** "at Ravenscroft Manor". */
  at: L;
  /** Where an innocent claims to have spent the evening: "in my room". */
  ownRoom: L;
  rooms: Room[];
}

const room = (
  en: string,
  fr: [string, string, string],
  ar: string,
): Room => ({
  at: { en: `in ${en}`, fr: fr[0], ar: `في ${ar}` },
  name: { en, fr: fr[1], ar },
  door: { en: `the door to ${en}`, fr: fr[2], ar: `باب ${ar}` },
});

export const SETTINGS: Setting[] = [
  {
    name: tl("Ravenscroft Manor", "Manoir Ravenscroft", "قصر رافنسكروفت"),
    at: tl("at Ravenscroft Manor", "au manoir Ravenscroft", "في قصر رافنسكروفت"),
    ownRoom: tl("in my room", "dans ma chambre", "في غرفتي"),
    rooms: [
      room("the library", ["dans la bibliothèque", "la bibliothèque", "la porte de la bibliothèque"], "المكتبة"),
      room("the study", ["dans le bureau", "le bureau", "la porte du bureau"], "غرفة المكتب"),
      room("the conservatory", ["dans la véranda", "la véranda", "la porte de la véranda"], "البيت الزجاجي"),
      room("the wine cellar", ["dans la cave à vin", "la cave à vin", "la porte de la cave à vin"], "قبو النبيذ"),
      room("the billiard room", ["dans la salle de billard", "la salle de billard", "la porte de la salle de billard"], "غرفة البلياردو"),
      room("the kitchen", ["dans la cuisine", "la cuisine", "la porte de la cuisine"], "المطبخ"),
      room("the music room", ["dans le salon de musique", "le salon de musique", "la porte du salon de musique"], "غرفة الموسيقى"),
    ],
  },
  {
    name: tl("Grand Hotel Belvedere", "Grand Hôtel Belvédère", "فندق بلفيدير الكبير"),
    at: tl("at the Grand Hotel Belvedere", "au Grand Hôtel Belvédère", "في فندق بلفيدير الكبير"),
    ownRoom: tl("in my room", "dans ma chambre", "في غرفتي"),
    rooms: [
      room("the lobby bar", ["dans le bar du hall", "le bar du hall", "la porte du bar du hall"], "حانة الردهة"),
      room("the ballroom", ["dans la salle de bal", "la salle de bal", "la porte de la salle de bal"], "قاعة الرقص"),
      room("the rooftop lounge", ["dans le salon du toit", "le salon du toit", "la porte du salon du toit"], "صالة السطح"),
      room("Suite 512", ["dans la suite 512", "la suite 512", "la porte de la suite 512"], "الجناح 512"),
      room("the hotel kitchens", ["dans les cuisines", "les cuisines", "la porte des cuisines"], "مطبخ الفندق"),
      room("the spa", ["dans le spa", "le spa", "la porte du spa"], "المنتجع الصحي"),
      room("the reading lounge", ["dans le salon de lecture", "le salon de lecture", "la porte du salon de lecture"], "صالة القراءة"),
    ],
  },
  {
    name: tl("Royal Lyric Theater", "Théâtre Lyrique Royal", "المسرح الغنائي الملكي"),
    at: tl("at the Royal Lyric Theater", "au Théâtre Lyrique Royal", "في المسرح الغنائي الملكي"),
    ownRoom: tl("in my dressing room", "dans ma loge", "في غرفة ملابسي"),
    rooms: [
      room("the backstage area", ["dans les coulisses", "les coulisses", "la porte des coulisses"], "الكواليس"),
      room("the orchestra pit", ["dans la fosse d'orchestre", "la fosse d'orchestre", "la porte de la fosse d'orchestre"], "حفرة الأوركسترا"),
      room("the royal box", ["dans la loge royale", "la loge royale", "la porte de la loge royale"], "المقصورة الملكية"),
      room("the prop room", ["dans la réserve des accessoires", "la réserve des accessoires", "la porte de la réserve des accessoires"], "مخزن الأكسسوارات"),
      room("the foyer", ["dans le foyer", "le foyer", "la porte du foyer"], "البهو"),
      room("the lighting booth", ["dans la régie lumière", "la régie lumière", "la porte de la régie lumière"], "غرفة الإضاءة"),
      room("the costume workshop", ["dans l'atelier des costumes", "l'atelier des costumes", "la porte de l'atelier des costumes"], "مشغل الأزياء"),
    ],
  },
  {
    name: tl("Hartwell Museum", "Musée Hartwell", "متحف هارتويل"),
    at: tl("at the Hartwell Museum", "au musée Hartwell", "في متحف هارتويل"),
    ownRoom: tl("in my office", "dans mon bureau", "في مكتبي"),
    rooms: [
      room("the Egyptian hall", ["dans la salle égyptienne", "la salle égyptienne", "la porte de la salle égyptienne"], "القاعة المصرية"),
      room("the restoration lab", ["dans l'atelier de restauration", "l'atelier de restauration", "la porte de l'atelier de restauration"], "مختبر الترميم"),
      room("the security room", ["dans le poste de sécurité", "le poste de sécurité", "la porte du poste de sécurité"], "غرفة الأمن"),
      room("the gift shop", ["dans la boutique", "la boutique", "la porte de la boutique"], "متجر الهدايا"),
      room("the curator's office", ["dans le bureau du conservateur", "le bureau du conservateur", "la porte du bureau du conservateur"], "مكتب أمين المتحف"),
      room("the sculpture garden", ["dans le jardin des sculptures", "le jardin des sculptures", "la porte du jardin des sculptures"], "حديقة المنحوتات"),
      room("the archives", ["dans les archives", "les archives", "la porte des archives"], "الأرشيف"),
    ],
  },
  {
    name: tl("The Midnight Comet", "La Comète de minuit", "قطار مذنّب منتصف الليل"),
    at: tl("aboard the Midnight Comet", "à bord de la Comète de minuit", "على متن قطار مذنّب منتصف الليل"),
    ownRoom: tl("in my compartment", "dans mon compartiment", "في مقصورتي"),
    rooms: [
      room("the dining car", ["dans le wagon-restaurant", "le wagon-restaurant", "la porte du wagon-restaurant"], "عربة الطعام"),
      room("the bar car", ["dans le wagon-bar", "le wagon-bar", "la porte du wagon-bar"], "عربة المشروبات"),
      room("the observation car", ["dans le wagon panoramique", "le wagon panoramique", "la porte du wagon panoramique"], "العربة البانورامية"),
      room("the luggage van", ["dans le fourgon à bagages", "le fourgon à bagages", "la porte du fourgon à bagages"], "عربة الأمتعة"),
      room("compartment 7", ["dans le compartiment 7", "le compartiment 7", "la porte du compartiment 7"], "المقصورة 7"),
      room("the conductor's cabin", ["dans la cabine du chef de train", "la cabine du chef de train", "la porte de la cabine du chef de train"], "مقصورة رئيس القطار"),
      room("the lounge car", ["dans le wagon-salon", "le wagon-salon", "la porte du wagon-salon"], "عربة الاستراحة"),
    ],
  },
  {
    name: tl("Valmont Estate", "Domaine de Valmont", "ضيعة فالمون"),
    at: tl("at the Valmont Estate", "au domaine de Valmont", "في ضيعة فالمون"),
    ownRoom: tl("in my room", "dans ma chambre", "في غرفتي"),
    rooms: [
      room("the tasting room", ["dans la salle de dégustation", "la salle de dégustation", "la porte de la salle de dégustation"], "قاعة التذوق"),
      room("the barrel cellar", ["dans le chai", "le chai", "la porte du chai"], "قبو البراميل"),
      room("the greenhouse", ["dans la serre", "la serre", "la porte de la serre"], "الدفيئة"),
      room("the chapel", ["dans la chapelle", "la chapelle", "la porte de la chapelle"], "الكنيسة الصغيرة"),
      room("the stables", ["dans les écuries", "les écuries", "la porte des écuries"], "الإسطبلات"),
      room("the press house", ["dans le pressoir", "le pressoir", "la porte du pressoir"], "المعصرة"),
      room("the old winery office", ["dans l'ancien bureau du domaine", "l'ancien bureau du domaine", "la porte de l'ancien bureau du domaine"], "مكتب الضيعة القديم"),
    ],
  },
];

/** Something a suspect was doing; follows "I was in X" (comma in en/fr). */
export const ACTIVITIES: L[] = [
  tl("reading", "en train de lire", "أقرأ"),
  tl("on the phone", "au téléphone", "أتحدث في الهاتف"),
  tl("having a drink", "en train de boire un verre", "أحتسي مشروبًا"),
  tl("writing letters", "en train d'écrire des lettres", "أكتب رسائل"),
  tl("playing chess", "en train de jouer aux échecs", "ألعب الشطرنج"),
  tl("listening to music", "en train d'écouter de la musique", "أستمع إلى الموسيقى"),
];

/** Embarrassing-but-innocent reason a red herring lied (first person). */
export const SECRETS: L[] = [
  tl("playing cards for money — my debts are enormous", "à jouer aux cartes pour de l'argent — mes dettes sont énormes", "ألعب الورق على المال — فديوني هائلة"),
  tl("meeting someone in secret", "à un rendez-vous secret", "في موعد سرّي"),
  tl("smoking — I swore to my family I'd quit", "en train de fumer — j'avais juré à ma famille d'arrêter", "أدخّن — وقد أقسمتُ لعائلتي أن أقلع عنه"),
  tl("on a call with a rival company about a job", "au téléphone avec une société concurrente pour un emploi", "أتحدث مع شركة منافسة بشأن وظيفة"),
  tl("searching for a letter I wrote and regret", "à chercher une lettre que je regrette d'avoir écrite", "أبحث عن رسالة كتبتُها وندمتُ عليها"),
];

export interface Witness {
  /** "The bartender" — used as a card title. */
  title: L;
  /** "the bartender" — used mid-sentence. */
  ref: L;
}

const w = (en: string, fr: string, ar: string): Witness => ({
  title: { en: en[0].toUpperCase() + en.slice(1), fr: fr[0].toUpperCase() + fr.slice(1), ar },
  ref: { en, fr, ar },
});

export const WITNESSES: Witness[] = [
  w("the bartender", "le barman", "النادل"),
  w("the night porter", "le portier de nuit", "حارس الليل"),
  w("a maid", "une femme de chambre", "عاملة التنظيف"),
  w("a guest", "un invité", "أحد الضيوف"),
  w("the cook", "le cuisinier", "الطاهي"),
  w("the security guard", "l'agent de sécurité", "حارس الأمن"),
];

export interface Belonging {
  en: string;
  fr: string; // with article: "l'écharpe"
  ar: string; // bare noun, used in an idafa: "وشاح ليلى"
}

export const BELONGINGS: Belonging[] = [
  { en: "scarf", fr: "l'écharpe", ar: "وشاح" },
  { en: "silk glove", fr: "le gant de soie", ar: "قفاز" },
  { en: "lighter", fr: "le briquet", ar: "ولاعة" },
  { en: "notebook", fr: "le carnet", ar: "دفتر" },
  { en: "fountain pen", fr: "le stylo-plume", ar: "قلم حبر" },
];

export interface MethodDef {
  id: string;
  label: L;
  /** Sentence in the scene report that identifies this method. */
  signature: L;
  /** The object the culprit handled: "the wine glass". */
  item: L;
  /** Card that evokes this method but is explained away (red herring). */
  decoyTitle: L;
  decoyText: L;
}

export const MURDER_METHODS: MethodDef[] = [
  {
    id: "poison",
    label: tl("Poison", "Poison", "السم"),
    signature: tl(
      "There is no wound. The lips are tinged blue, and a bitter smell clings to the empty wine glass.",
      "Aucune blessure. Les lèvres sont bleuies et une odeur amère s'échappe du verre de vin vide.",
      "لا جرح على الجسد. الشفتان مائلتان إلى الزرقة، ورائحة مُرّة تفوح من كأس النبيذ الفارغة.",
    ),
    item: tl("the wine glass", "le verre de vin", "كأس النبيذ"),
    decoyTitle: tl("Pill bottle", "Flacon de pilules", "علبة الحبوب"),
    decoyText: tl(
      "An open bottle of pills on the nightstand — vitamins, according to the label and the lab.",
      "Un flacon de pilules ouvert sur la table de nuit — des vitamines, selon l'étiquette et le labo.",
      "علبة حبوب مفتوحة على المنضدة — فيتامينات، بحسب الملصق والمختبر.",
    ),
  },
  {
    id: "blunt",
    label: tl("Heavy object", "Objet contondant", "أداة ثقيلة"),
    signature: tl(
      "A heavy blow to the back of the head. The bronze bookend is missing from its shelf.",
      "Un coup violent à l'arrière du crâne. Le serre-livre en bronze a disparu de son étagère.",
      "ضربة قوية على مؤخرة الرأس. المسند البرونزي للكتب مفقود من رفّه.",
    ),
    item: tl("the bronze bookend", "le serre-livre en bronze", "المسند البرونزي"),
    decoyTitle: tl("Dented candlestick", "Chandelier cabossé", "الشمعدان المنبعج"),
    decoyText: tl(
      "A dented candlestick on the floor — knocked over at dinner, as several guests confirm.",
      "Un chandelier cabossé au sol — renversé pendant le dîner, plusieurs invités le confirment.",
      "شمعدان منبعج على الأرض — سقط أثناء العشاء، كما يؤكد عدة ضيوف.",
    ),
  },
  {
    id: "blade",
    label: tl("Blade", "Lame", "أداة حادة"),
    signature: tl(
      "A single narrow wound. The letter opener on the desk has been wiped clean.",
      "Une seule blessure étroite. Le coupe-papier du bureau a été soigneusement essuyé.",
      "جرح ضيق واحد. فتّاحة الرسائل على المكتب مُسحت بعناية.",
    ),
    item: tl("the letter opener", "le coupe-papier", "فتّاحة الرسائل"),
    decoyTitle: tl("Stained knife", "Couteau taché", "السكين الملطخة"),
    decoyText: tl(
      "A red-stained knife in the sink — the lab says it's beet juice from dinner.",
      "Un couteau taché de rouge dans l'évier — du jus de betterave du dîner, selon le labo.",
      "سكين ملطخة بالأحمر في المغسلة — عصير شمندر من العشاء، بحسب المختبر.",
    ),
  },
  {
    id: "cord",
    label: tl("Strangulation", "Strangulation", "الخنق"),
    signature: tl(
      "Thin red marks around the neck. A curtain cord has been cut away.",
      "De fines marques rouges autour du cou. Un cordon de rideau a été coupé.",
      "علامات حمراء رفيعة حول العنق. وحبل ستارة مقطوع.",
    ),
    item: tl("the curtain cord", "le cordon de rideau", "حبل الستارة"),
    decoyTitle: tl("Coil of rope", "Rouleau de corde", "لفّة الحبل"),
    decoyText: tl(
      "A coil of rope in the hall closet — dusty and untouched for months.",
      "Un rouleau de corde dans le placard du hall — poussiéreux, intact depuis des mois.",
      "لفّة حبل في خزانة المدخل — مغبرة ولم تُمس منذ شهور.",
    ),
  },
];

export const THEFT_METHODS: MethodDef[] = [
  {
    id: "key",
    label: tl("Spare key", "Double de clé", "مفتاح احتياطي"),
    signature: tl(
      "The display case was unlocked, not broken — and the spare key is missing from the key box.",
      "La vitrine a été ouverte, pas forcée — et le double de la clé a disparu de la boîte à clés.",
      "فُتحت الواجهة الزجاجية دون كسر — والمفتاح الاحتياطي مفقود من علبة المفاتيح.",
    ),
    item: tl("the spare key", "le double de la clé", "المفتاح الاحتياطي"),
    decoyTitle: tl("Key ring", "Trousseau de clés", "حلقة المفاتيح"),
    decoyText: tl(
      "A key ring on the hall table — but none of its keys fits the lock.",
      "Un trousseau de clés sur la console du hall — mais aucune clé ne correspond à la serrure.",
      "حلقة مفاتيح على طاولة المدخل — لكن لا يناسب أيٌّ منها القفل.",
    ),
  },
  {
    id: "code",
    label: tl("Safe code", "Code du coffre", "رمز الخزنة"),
    signature: tl(
      "The safe was opened on the first try — the keypad shows one clean entry with the right code.",
      "Le coffre a été ouvert du premier coup — le clavier n'affiche qu'une seule saisie, avec le bon code.",
      "فُتحت الخزنة من المحاولة الأولى — لوحة الأرقام تُظهر إدخالًا واحدًا صحيحًا للرمز.",
    ),
    item: tl("the safe keypad", "le clavier du coffre", "لوحة أرقام الخزنة"),
    decoyTitle: tl("Note with numbers", "Papier chiffré", "ورقة الأرقام"),
    decoyText: tl(
      "A note covered in numbers in the wastebasket — just a phone number, already checked.",
      "Un papier couvert de chiffres dans la corbeille — un simple numéro de téléphone, déjà vérifié.",
      "ورقة عليها أرقام في سلة المهملات — مجرد رقم هاتف، تم التحقق منه.",
    ),
  },
  {
    id: "window",
    label: tl("Through the window", "Par la fenêtre", "عبر النافذة"),
    signature: tl(
      "The window latch was forced, and there are fresh scuff marks on the sill.",
      "Le loquet de la fenêtre a été forcé et le rebord porte des éraflures fraîches.",
      "مزلاج النافذة مكسور، وعلى الإفريز خدوش حديثة.",
    ),
    item: tl("the window latch", "le loquet de la fenêtre", "مزلاج النافذة"),
    decoyTitle: tl("Open window", "Fenêtre ouverte", "النافذة المفتوحة"),
    decoyText: tl(
      "An open window in the corridor — opened at noon to air the room; the latch is intact and the sill is dusty.",
      "Une fenêtre ouverte dans le couloir — ouverte à midi pour aérer ; le loquet est intact et le rebord poussiéreux.",
      "نافذة مفتوحة في الممر — فُتحت ظهرًا للتهوية؛ المزلاج سليم والإفريز مغطى بالغبار.",
    ),
  },
  {
    id: "glass",
    label: tl("Glass cutter", "Coupe-verre", "قاطعة زجاج"),
    signature: tl(
      "A perfect circle has been cut out of the display glass.",
      "Un cercle parfait a été découpé dans la vitre de la vitrine.",
      "دائرة متقنة قُطعت من زجاج الواجهة.",
    ),
    item: tl("the glass cutter", "le coupe-verre", "قاطعة الزجاج"),
    decoyTitle: tl("Glass shards", "Éclats de verre", "شظايا الزجاج"),
    decoyText: tl(
      "Glass shards on the floor — a guest dropped a champagne flute at dinner; several people saw it.",
      "Des éclats de verre au sol — un invité a fait tomber une flûte de champagne au dîner, plusieurs personnes l'ont vu.",
      "شظايا زجاج على الأرض — أسقط أحد الضيوف كأس شمبانيا على العشاء، ورأى ذلك كثيرون.",
    ),
  },
];

export interface Valuable {
  name: L; // "the Verdant Emerald"
  title: L; // case title
}

export const VALUABLES: Valuable[] = [
  { name: tl("the Verdant Emerald", "l'émeraude Verdant", "زمرّد فيردانت"), title: tl("The Vanished Emerald", "L'émeraude envolée", "الزمرد المتبخّر") },
  { name: tl("the Duchess's pearl necklace", "le collier de perles de la duchesse", "عقد لؤلؤ الدوقة"), title: tl("Pearls in the Dark", "Perles dans le noir", "لآلئ في الظلام") },
  { name: tl("the gold pocket watch", "la montre à gousset en or", "ساعة الجيب الذهبية"), title: tl("The Stolen Hour", "L'heure volée", "الساعة المسروقة") },
  { name: tl("the original manuscript", "le manuscrit original", "المخطوطة الأصلية"), title: tl("The Lost Manuscript", "Le manuscrit perdu", "المخطوطة الضائعة") },
  { name: tl("the Azure Isle stamp", "le timbre de l'Île d'Azur", "طابع الجزيرة اللازوردية"), title: tl("The Azure Stamp", "Le timbre d'azur", "الطابع اللازوردي") },
  { name: tl("the diamond tiara", "le diadème en diamants", "التاج الماسي"), title: tl("The Tiara Affair", "L'affaire du diadème", "قضية التاج") },
];

/** Murder titles; the setting's "at" phrase is appended. */
export const MURDER_TITLES: L[] = [
  tl("Death", "Mort", "موت"),
  tl("Murder", "Meurtre", "جريمة قتل"),
  tl("A Fatal Night", "Nuit fatale", "ليلة قاتلة"),
  tl("The Last Toast", "Le dernier toast", "النخب الأخير"),
];
