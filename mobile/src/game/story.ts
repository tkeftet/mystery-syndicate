/**
 * Story arcs: multi-chapter cases with narrative framing. Chapter N unlocks
 * once chapter N-1 is solved AND on a later calendar day than it was solved,
 * so the story is a daily draw. Each chapter case is generated from a fixed
 * seed, so every player gets the same chapters.
 */
import { tl } from "./text";
import type { CrimeType, Difficulty, L } from "./types";

export interface Chapter {
  title: L;
  storyText: L;
  cliffhanger: L;
  crime: CrimeType;
  difficulty: Difficulty;
}

export interface Arc {
  id: string;
  title: L;
  subtitle: L;
  description: L;
  chapters: Chapter[];
}

export const ARCS: Arc[] = [
  {
    id: "arc1",
    title: tl("The Shadow Syndicate", "Le Syndicat de l'ombre", "تنظيم الظل"),
    subtitle: tl("Season 1", "Saison 1", "الموسم الأول"),
    description: tl("A flawless vault heist unravels into a city-wide conspiracy. Six chapters. One mastermind.", "Un casse de coffre parfait dégénère en conspiration à l'échelle de la ville. Six chapitres. Un seul cerveau.", "سرقة خزنة متقنة تتكشف عن مؤامرة تعم المدينة. ستة فصول. عقل مدبر واحد."),
    chapters: [
      {
        crime: "theft",
        difficulty: 1,
        title: tl("The Vanishing Vault", "Le coffre volatilisé", "الخزنة المتلاشية"),
        storyText: tl("The Meridian vault, untouched for forty years, is empty. No alarm, no forced entry — someone inside opened the door.", "Le coffre Meridian, intact depuis quarante ans, est vide. Pas d'alarme, pas d'effraction — quelqu'un de l'intérieur a ouvert la porte.", "خزنة ميريديان التي لم تُمس منذ أربعين عامًا فارغة. لا إنذار ولا اقتحام — أحدهم فتح الباب من الداخل."),
        cliffhanger: tl("An unidentified print on the dial matches no employee on record.", "Une empreinte inconnue sur le cadran ne correspond à aucun employé.", "بصمة مجهولة على قرص الخزنة لا تطابق أي موظف مسجّل."),
      },
      {
        crime: "theft",
        difficulty: 1,
        title: tl("The Reluctant Witness", "Le témoin réticent", "الشاهدة المترددة"),
        storyText: tl("A bank clerk requests protection — she processed a suspicious transfer the same night. Then she recants.", "Une employée de banque demande protection — elle a traité un virement suspect la même nuit. Puis elle se rétracte.", "موظفة مصرف تطلب الحماية — فقد نفّذت تحويلًا مريبًا في الليلة نفسها. ثم تتراجع عن أقوالها."),
        cliffhanger: tl("She got a call from a blocked number minutes before changing her story.", "Elle a reçu un appel d'un numéro masqué quelques minutes avant de changer de version.", "تلقت مكالمة من رقم محجوب قبل دقائق من تغيير روايتها."),
      },
      {
        crime: "theft",
        difficulty: 2,
        title: tl("Eyes in the Dark", "Des yeux dans le noir", "عيون في الظلام"),
        storyText: tl("A backup server holds the real vault footage. The team races to recover it before it's erased.", "Un serveur de sauvegarde contient les vraies images du coffre. L'équipe court pour les récupérer avant leur effacement.", "خادم احتياطي يحتفظ بتسجيلات الخزنة الحقيقية. يسابق الفريق الزمن لاستعادتها قبل محوها."),
        cliffhanger: tl("The file is corrupted at exactly the 2:14 AM mark.", "Le fichier est corrompu exactement à 2 h 14.", "الملف تالف عند لحظة 2:14 فجرًا بالضبط."),
      },
      {
        crime: "theft",
        difficulty: 2,
        title: tl("The Badge and the Bribe", "L'insigne et le pot-de-vin", "الشارة والرشوة"),
        storyText: tl("At every step, the syndicate stayed ahead. There's only one explanation — a cop is feeding them information.", "À chaque étape, le syndicat a gardé une longueur d'avance. Une seule explication : un policier les renseigne.", "في كل خطوة كان التنظيم متقدمًا بخطوة. تفسير واحد فقط — شرطي يسرّب لهم المعلومات."),
        cliffhanger: tl("A second name on the bribe ledger is redacted — someone far above.", "Un second nom du registre des pots-de-vin est caviardé — quelqu'un de bien plus haut placé.", "اسم ثانٍ في دفتر الرشاوى مطموس — شخص أعلى بكثير."),
      },
      {
        crime: "murder",
        difficulty: 3,
        title: tl("The Missing Man", "L'homme disparu", "الرجل المفقود"),
        storyText: tl("The syndicate's accountant wanted a deal. They wanted his silence. They got it.", "Le comptable du syndicat voulait un accord. Eux voulaient son silence. Ils l'ont obtenu.", "محاسب التنظيم أراد صفقة مع العدالة. وهم أرادوا صمته. ونالوه."),
        cliffhanger: tl("His notebook is missing one page — and it names a traitor on the team.", "Il manque une page à son carnet — celle qui nomme un traître dans l'équipe.", "تنقص دفتره صفحة واحدة — وهي التي تكشف خائنًا داخل الفريق."),
      },
      {
        crime: "murder",
        difficulty: 3,
        title: tl("The Mastermind", "Le cerveau", "العقل المدبر"),
        storyText: tl("The blackmail, the bribes, the dead accountant — all of it one mind hiding in plain sight. Tonight it gets a face.", "Le chantage, les pots-de-vin, le comptable mort — tout mène à un seul esprit caché au grand jour. Ce soir, il aura un visage.", "الابتزاز والرشاوى والمحاسب القتيل — كلها من تدبير عقل واحد يختبئ على مرأى من الجميع. الليلة يظهر وجهه."),
        cliffhanger: tl("Case closed — but the last page hints the network reaches one city over…", "Affaire classée — mais la dernière page suggère que le réseau s'étend à la ville voisine…", "أُغلقت القضية — لكن الصفحة الأخيرة تلمّح إلى أن الشبكة تمتد إلى المدينة المجاورة…"),
      },
    ],
  },
  {
    id: "arc2",
    title: tl("The Harbor Conspiracy", "La conspiration du port", "مؤامرة الميناء"),
    subtitle: tl("Season 2", "Saison 2", "الموسم الثاني"),
    description: tl("A drowned dockworker pulls the city's port authority into a web of smuggling, bribes, and betrayal. Six chapters to the tide's turn.", "Un docker noyé entraîne l'autorité portuaire dans une toile de contrebande, de pots-de-vin et de trahisons. Six chapitres avant que la marée tourne.", "عامل ميناء غريق يجرّ سلطة الميناء إلى شبكة من التهريب والرشى والخيانة. ستة فصول حتى ينقلب المدّ."),
    chapters: [
      {
        crime: "murder",
        difficulty: 1,
        title: tl("Body in the Bay", "Un corps dans la baie", "جثة في الخليج"),
        storyText: tl("A night-shift dockhand washes up at Pier 9. Ruled an accident — until the bruises don't match a fall.", "Un docker de nuit est retrouvé échoué au quai 9. Accident, conclut-on — jusqu'à ce que les ecchymoses ne collent pas avec une chute.", "يُعثر على عامل الوردية الليلية جثة عند الرصيف 9. قيل إنه حادث — إلى أن تبيّن أن الكدمات لا تطابق سقوطًا."),
        cliffhanger: tl("His logbook lists a container that officially never arrived.", "Son registre mentionne un conteneur qui, officiellement, n'est jamais arrivé.", "دفتره يذكر حاوية لم تصل رسميًا قط."),
      },
      {
        crime: "theft",
        difficulty: 1,
        title: tl("The Ghost Container", "Le conteneur fantôme", "الحاوية الشبح"),
        storyText: tl("The container that killed a man doesn't exist on paper. The team hunts it through the stacks before it ships out.", "Le conteneur qui a coûté une vie n'existe sur aucun document. L'équipe le traque dans les allées avant qu'il ne reparte.", "الحاوية التي تسببت بمقتل رجل لا وجود لها على الورق. يطاردها الفريق بين الأرصفة قبل شحنها."),
        cliffhanger: tl("Its seal number belongs to a company dissolved a decade ago.", "Son numéro de scellé appartient à une société dissoute il y a dix ans.", "رقم ختمها يعود لشركة حُلّت قبل عقد."),
      },
      {
        crime: "theft",
        difficulty: 2,
        title: tl("The Paper Tide", "La marée de papier", "مدّ الأوراق"),
        storyText: tl("The smuggling runs on forged manifests. One official's signature is on all of them — but they swear they never signed.", "La contrebande repose sur des manifestes falsifiés. La signature d'un même responsable figure partout — mais il jure n'avoir rien signé.", "التهريب يقوم على بيانات شحن مزوّرة. توقيع مسؤول واحد يظهر عليها كلها — لكنه يقسم أنه لم يوقّع."),
        cliffhanger: tl("The signatures are real. The official's stamp was used while they were overseas.", "Les signatures sont authentiques. Le tampon a servi pendant que le responsable était à l'étranger.", "التوقيعات حقيقية. فقد استُخدم الختم بينما كان المسؤول خارج البلاد."),
      },
      {
        crime: "theft",
        difficulty: 2,
        title: tl("The Drowned Evidence", "Les preuves noyées", "الأدلة الغارقة"),
        storyText: tl("The seized manifests are the whole case. Overnight, a sprinkler 'malfunction' soaks the evidence locker.", "Les manifestes saisis sont tout le dossier. Dans la nuit, une « panne » de sprinkler inonde le local des scellés.", "بيانات الشحن المصادرة هي القضية كلها. وفي الليل، «عطل» في مرشات الحريق يغرق خزانة الأدلة."),
        cliffhanger: tl("The sprinkler was triggered manually — by someone with a case-team key.", "Le sprinkler a été déclenché manuellement — par quelqu'un possédant une clé de l'équipe d'enquête.", "المرشّ أُطلق يدويًا — بيد شخص يملك مفتاح فريق التحقيق."),
      },
      {
        crime: "murder",
        difficulty: 3,
        title: tl("The Vanished Informant", "L'informateur volatilisé", "المخبر المختفي"),
        storyText: tl("A dockworker agrees to name the ring's boss. Before dawn, his motel room is empty and his phone is in the harbor.", "Un docker accepte de nommer le chef du réseau. Avant l'aube, sa chambre de motel est vide et son téléphone est dans le port.", "عامل ميناء يوافق على كشف اسم زعيم العصابة. وقبل الفجر، غرفته في النُّزل فارغة وهاتفه في مياه الميناء."),
        cliffhanger: tl("The room key was last used by a badge, not a guest.", "La clé de la chambre a été utilisée en dernier par un badge de service, pas par un client.", "آخر من استخدم مفتاح الغرفة كان يحمل شارة رسمية، لا نزيلًا."),
      },
      {
        crime: "murder",
        difficulty: 3,
        title: tl("The Harbormaster", "Le capitaine du port", "سيد الميناء"),
        storyText: tl("Every forged manifest, every bribe, every body — routed through one office with a view of the whole harbor. Tonight the tide goes out on them.", "Chaque manifeste falsifié, chaque pot-de-vin, chaque mort — tout passe par un seul bureau avec vue sur tout le port. Ce soir, la marée se retire pour son occupant.", "كل بيان مزوّر وكل رشوة وكل جثة — مرّت عبر مكتب واحد يطل على الميناء كله. الليلة ينحسر المد عن صاحبه."),
        cliffhanger: tl("The ring is broken — but a wire transfer flags a sister port up the coast…", "Le réseau est démantelé — mais un virement signale un port jumeau plus haut sur la côte…", "فُككت العصابة — لكن حوالة مالية تشير إلى ميناء شقيق على الساحل…"),
      },
    ],
  },
];
