/**
 * Case generator — builds a complete, logically consistent "catch the lie"
 * case from a seed string. Same seed ⇒ same case, on every device.
 *
 * Cast (n = difficulty + 2 suspects):
 *  • the CULPRIT lies about where they were; the lie is exposed in two steps
 *    (alibi broken → revised story → fingerprints break the revised story).
 *  • one or two RED HERRINGS also lie about their evening — but only to hide an
 *    embarrassing secret. Catching their lie produces a confirmed alibi (and,
 *    on medium/hard, the testimony that leads to the culprit).
 *  • the OTHERS tell the truth; some carry corroborating or misleading-but-
 *    harmless evidence (a belonging left at the scene hours earlier).
 *
 * Timeline (T = time of the crime):
 *  every alibi covers T-30 → T+30. Herrings were really in a secret room from
 *  T-20, travelling there around T-25 — which is when they (and an innocent
 *  witness) can see things in the corridor. The culprit was at the scene door
 *  around T-25 / T-5. Every timing below is chosen so no innocent statement
 *  contradicts any evidence: the only valid catches are the listed ones.
 */
import { createRng } from "./rng";
import { clock, tl } from "./text";
import type {
  CaseFile,
  CaseKind,
  Contradiction,
  CrimeType,
  Difficulty,
  Evidence,
  L,
  Statement,
  Suspect,
} from "./types";
import {
  ACTIVITIES,
  BELONGINGS,
  genderedText,
  MURDER_METHODS,
  MURDER_MOTIVES,
  MURDER_TITLES,
  PEOPLE,
  SECRETS,
  SETTINGS,
  SUSPECT_ROLES,
  THEFT_METHODS,
  THEFT_MOTIVES,
  VALUABLES,
  VICTIM_ROLES,
  WITNESSES,
  type Room,
} from "./pools";

export interface GenerateOptions {
  id: string;
  seed: string;
  kind: CaseKind;
  difficulty: Difficulty;
  crime?: CrimeType;
  settingIndex?: number;
  title?: L;
  storyText?: L;
  cliffhanger?: L;
}

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

export function generateCase(o: GenerateOptions): CaseFile {
  const rng = createRng(o.seed);
  const crime: CrimeType = o.crime ?? (rng.next() < 0.6 ? "murder" : "theft");
  const setting =
    o.settingIndex != null ? SETTINGS[o.settingIndex % SETTINGS.length] : rng.pick(SETTINGS);
  const rooms = rng.shuffle(setting.rooms);
  const herringCount = o.difficulty === 3 ? 2 : 1;
  const n = o.difficulty + 2;

  // ── Cast ────────────────────────────────────────────────────────────────
  const people = rng.sample(PEOPLE, n + 1);
  const victimPerson = people[n];
  const roles = rng.sample(SUSPECT_ROLES, n);
  const motives = rng.sample(crime === "murder" ? MURDER_MOTIVES : THEFT_MOTIVES, n);
  const suspects: Suspect[] = people.slice(0, n).map((person, i) => ({
    id: `s${i + 1}`,
    name: person.name,
    role: genderedText(roles[i], person.gender),
    motive: motives[i],
    gender: person.gender,
  }));
  const order = rng.shuffle(suspects.map((_, i) => i));
  const C = suspects[order[0]];
  const H = order.slice(1, 1 + herringCount).map((i) => suspects[i]);
  const O = order.slice(1 + herringCount).map((i) => suspects[i]);

  const victim = victimPerson.name;
  const victimRole = genderedText(rng.pick(VICTIM_ROLES), victimPerson.gender);
  const valuable = rng.pick(VALUABLES);

  // ── Time & place ────────────────────────────────────────────────────────
  const T = 20 * 60 + rng.int(0, 35) * 5; // 20:00 – 22:55
  const a = clock(T - 30);
  const b = clock(T + 30);
  const scene = rooms[0];
  const cClaim = rooms[1];
  // On hard, both herrings were secretly in the SAME room (so one can place
  // the other there without contradicting their own confirmed alibi).
  const secretRoom = rooms[2];
  const oPlace = O.map((_, i) => rooms[3 + i]);

  const methods = crime === "murder" ? MURDER_METHODS : THEFT_METHODS;
  const method = rng.pick(methods);
  const decoy = rng.pick(methods.filter((m) => m !== method));
  const witnesses = rng.shuffle(WITNESSES);
  let wi = 0;
  const nextWitness = () => witnesses[wi++ % witnesses.length];
  const activities = rng.shuffle(ACTIVITIES);
  const secrets = rng.sample(SECRETS, herringCount);

  const statements: Statement[] = [];
  const evidence: Evidence[] = [];
  const contradictions: Contradiction[] = [];

  // ── Statement templates ─────────────────────────────────────────────────
  const alibi = (r: Room, act: L): L =>
    tl(
      `From ${a} to ${b} I was ${r.at.en}, ${act.en}.`,
      `De ${a} à ${b}, j'étais ${r.at.fr}, ${act.fr}.`,
      `من الساعة ${a} حتى ${b} كنتُ ${r.at.ar} ${act.ar}.`,
    );
  const denial = (r: Room): L =>
    tl(
      `I never set foot ${r.at.en} tonight.`,
      `Je n'ai pas mis les pieds ${r.at.fr} ce soir.`,
      `لم أدخل ${r.name.ar} الليلة.`,
    );
  const voices = (): L =>
    tl(
      `I heard raised voices ${scene.at.en} at about ${clock(T - 15)}.`,
      `J'ai entendu des éclats de voix ${scene.at.fr} vers ${clock(T - 15)}.`,
      `سمعتُ أصواتًا مرتفعة ${scene.at.ar} نحو الساعة ${clock(T - 15)}.`,
    );
  const mood = (): L =>
    tl(
      `${victim.en} was in a foul mood at dinner and picked a fight with everyone.`,
      `${victim.fr} était d'une humeur massacrante au dîner et cherchait querelle à tout le monde.`,
      `كان مزاج ${victim.ar} سيئًا على العشاء، ولم يسلم أحد من الجدال.`,
    );
  const barelyKnew = (): L =>
    tl(
      `I barely knew ${victim.en}. We only met this week.`,
      `Je connaissais à peine ${victim.fr}. Nous nous sommes rencontrés cette semaine.`,
      `بالكاد أعرف ${victim.ar}، فقد التقينا هذا الأسبوع فقط.`,
    );
  const pointer = (h: Suspect): L =>
    tl(
      `Around ${clock(T - 25)} I saw ${h.name.en} hurrying down the corridor, looking nervous.`,
      `Vers ${clock(T - 25)}, j'ai vu ${h.name.fr} traverser le couloir en vitesse, l'air nerveux.`,
      `نحو الساعة ${clock(T - 25)} رأيتُ ${h.name.ar} في الممر على عجل وبتوتر واضح.`,
    );
  const ownRoom = setting.ownRoom;
  const herringAlibi = (act: L): L =>
    tl(
      `I was ${ownRoom.en} all evening, ${act.en}. I turned the lights out early.`,
      `J'étais ${ownRoom.fr} toute la soirée, ${act.fr}. J'ai éteint la lumière tôt.`,
      `كنتُ ${ownRoom.ar} طوال المساء ${act.ar}، وأطفأتُ النور باكرًا.`,
    );
  const herringRevised = (secret: L): L =>
    tl(
      `All right — I wasn't ${ownRoom.en}. I was ${secretRoom.at.en}, ${secret.en}. Embarrassing, but not a crime.`,
      `D'accord — je n'étais pas ${ownRoom.fr}. J'étais ${secretRoom.at.fr}, ${secret.fr}. C'est gênant, mais ce n'est pas un crime.`,
      `حسنًا — لم أكن ${ownRoom.ar}. كنتُ ${secretRoom.at.ar} ${secret.ar}. أمر محرج، لكنه ليس جريمة.`,
    );

  const accountTitle = (s: Suspect): L =>
    tl(`${s.name.en}'s account`, `Le récit de ${s.name.fr}`, `رواية ${s.name.ar}`);
  const witnessTitle = (wt: (typeof WITNESSES)[number]): L =>
    tl(`Witness — ${wt.title.en}`, `Témoin — ${wt.title.fr}`, `شاهد — ${wt.title.ar}`);

  // ── Scene report ────────────────────────────────────────────────────────
  evidence.push({
    id: "ev_scene",
    visual: "report",
    kind: "report",
    title:
      crime === "murder"
        ? tl("Crime scene report", "Rapport de scène de crime", "تقرير مسرح الجريمة")
        : tl("Theft report", "Rapport sur le vol", "تقرير السرقة"),
    text:
      crime === "murder"
        ? tl(
            `The body was found ${scene.at.en} at ${clock(T + 35)}. ${method.signature.en} Estimated time of death: around ${clock(T)}.`,
            `Le corps a été découvert ${scene.at.fr} à ${clock(T + 35)}. ${method.signature.fr} Heure estimée du décès : vers ${clock(T)}.`,
            `عُثر على الجثة ${scene.at.ar} الساعة ${clock(T + 35)}. ${method.signature.ar} الوقت التقديري للوفاة: نحو الساعة ${clock(T)}.`,
          )
        : tl(
            `The theft was discovered ${scene.at.en} at ${clock(T + 35)}. ${method.signature.en} The guard's rounds place it at around ${clock(T)}.`,
            `Le vol a été découvert ${scene.at.fr} à ${clock(T + 35)}. ${method.signature.fr} D'après les rondes du gardien, il a eu lieu vers ${clock(T)}.`,
            `اكتُشفت السرقة ${scene.at.ar} الساعة ${clock(T + 35)}. ${method.signature.ar} وبحسب جولات الحارس، وقعت نحو الساعة ${clock(T)}.`,
          ),
  });

  const startEvidence: Evidence[] = [];

  // ── Culprit ─────────────────────────────────────────────────────────────
  statements.push({ id: `st_${C.id}_alibi`, suspectId: C.id, text: alibi(cClaim, activities[0]) });
  statements.push({ id: `st_${C.id}_denial`, suspectId: C.id, text: denial(scene) });

  // ── Red herrings ────────────────────────────────────────────────────────
  const herringWitness = H.map(() => nextWitness());
  H.forEach((h, i) => {
    const xId = `x_h${i + 1}`;
    statements.push({ id: `st_${h.id}_alibi`, suspectId: h.id, text: herringAlibi(activities[1 + i]) });
    statements.push({
      id: `st_${h.id}_second`,
      suspectId: h.id,
      text: rng.pick([voices, mood, barelyKnew])(),
    });
    statements.push({
      id: `st_${h.id}_rev`,
      suspectId: h.id,
      text: herringRevised(secrets[i]),
      unlockedBy: xId,
    });
    const wt = herringWitness[i];
    evidence.push({
      id: `ev_${h.id}_confirm`,
    visual: "witness",
      kind: "testimony",
      title: witnessTitle(wt),
      unlockedBy: xId,
      text: tl(
        `“${h.name.en} was ${secretRoom.at.en} the whole time from ${clock(T - 20)} to ${b}. I can vouch for that.”`,
        `« ${h.name.fr} était ${secretRoom.at.fr} sans interruption de ${clock(T - 20)} à ${b}. Je peux en témoigner. »`,
        `«أؤكد وجود ${h.name.ar} ${secretRoom.at.ar} دون انقطاع من الساعة ${clock(T - 20)} حتى ${b}.»`,
      ),
    });
  });

  // Proof of herring #1's lie — always available from the start.
  const h1 = H[0];
  const proofTime = clock(T - 10);
  const h1Proof: Evidence =
    rng.next() < 0.5
      ? {
          id: `ev_${h1.id}_proof`,
          kind: "digital",
          visual: "photo",
          title: tl("Posted photo", "Photo publiée", "صورة منشورة"),
          text: tl(
            `A photo of ${h1.name.en} ${secretRoom.at.en}, posted online at ${proofTime}.`,
            `Une photo de ${h1.name.fr} ${secretRoom.at.fr}, publiée en ligne à ${proofTime}.`,
            `صورة تُظهر ${h1.name.ar} ${secretRoom.at.ar}، نُشرت على الإنترنت الساعة ${proofTime}.`,
          ),
        }
      : {
          id: `ev_${h1.id}_proof`,
          kind: "digital",
          visual: "phone",
          title: tl("Phone log", "Relevé téléphonique", "سجل الهاتف"),
          text: tl(
            `${h1.name.en}'s phone connected to the Wi-Fi ${secretRoom.at.en} at ${proofTime}.`,
            `Le téléphone de ${h1.name.fr} s'est connecté au Wi-Fi ${secretRoom.at.fr} à ${proofTime}.`,
            `اتصل هاتف ${h1.name.ar} بشبكة الواي فاي ${secretRoom.at.ar} الساعة ${proofTime}.`,
          ),
        };
  startEvidence.push(h1Proof);
  const herringReveal = (h: Suspect): L =>
    tl(
      `A lie! The alibi doesn't hold. Pressed, ${h.name.en} tells a different story.`,
      `Un mensonge ! L'alibi ne tient pas. Sous la pression, ${h.name.fr} change de version.`,
      `كذبة! الحجة لا تصمد. وتحت الضغط، تتغيّر رواية ${h.name.ar}.`,
    );
  contradictions.push({
    id: "x_h1",
    suspectId: h1.id,
    statementIds: [`st_${h1.id}_alibi`],
    evidenceIds: [h1Proof.id],
    reveal: herringReveal(h1),
  });

  // Hard: herring #1, now talking, places herring #2 in the same secret room.
  if (H[1]) {
    const h2 = H[1];
    const h2Proof: Evidence = {
      id: `ev_${h2.id}_proof`,
    visual: "note",
      kind: "testimony",
      title: accountTitle(h1),
      unlockedBy: "x_h1",
      text: tl(
        `“${h2.name.en} was there too, ${secretRoom.at.en}, from about ${clock(T - 20)}.”`,
        `« ${h2.name.fr} était là aussi, ${secretRoom.at.fr}, à partir de ${clock(T - 20)} environ. »`,
        `«وجود ${h2.name.ar} ${secretRoom.at.ar} أيضًا مؤكد، منذ الساعة ${clock(T - 20)} تقريبًا.»`,
      ),
    };
    evidence.push(h2Proof);
    contradictions.push({
      id: "x_h2",
      suspectId: h2.id,
      statementIds: [`st_${h2.id}_alibi`],
      evidenceIds: [h2Proof.id],
      reveal: herringReveal(h2),
    });
  }

  // ── What breaks the culprit's alibi ─────────────────────────────────────
  let proofSentence: L;
  let againstC: Evidence;
  if (o.difficulty === 1) {
    const t = clock(T - 5);
    againstC = {
      id: "ev_doorlog",
    visual: "lock",
      kind: "digital",
      title: tl("Electronic lock log", "Journal de la serrure électronique", "سجل القفل الإلكتروني"),
      text: tl(
        `${cap(scene.door.en)} was opened at ${t} with ${C.name.en}'s key card.`,
        `${cap(scene.door.fr)} a été ouverte à ${t} avec le badge de ${C.name.fr}.`,
        `فُتح ${scene.door.ar} الساعة ${t} ببطاقة ${C.name.ar}.`,
      ),
    };
    startEvidence.push(againstC);
    proofSentence = tl(
      `${scene.door.en} was opened with ${C.name.en}'s key card at ${t}`,
      `${scene.door.fr} a été ouverte avec le badge de ${C.name.fr} à ${t}`,
      `فُتح ${scene.door.ar} ببطاقة ${C.name.ar} الساعة ${t}`,
    );
  } else {
    // The last herring saw the culprit on the way to the secret room.
    const seer = H[H.length - 1];
    const t = clock(T - 25);
    againstC = {
      id: "ev_sighting",
    visual: "note",
      kind: "testimony",
      title: accountTitle(seer),
      unlockedBy: `x_h${H.length}`,
      text: tl(
        `“On my way, around ${t}, I saw ${C.name.en} at ${scene.door.en}.”`,
        `« En chemin, vers ${t}, j'ai vu ${C.name.fr} devant ${scene.door.fr}. »`,
        `«في طريقي، نحو الساعة ${t}، رأيتُ ${C.name.ar} عند ${scene.door.ar}.»`,
      ),
    };
    evidence.push(againstC);
    proofSentence = tl(
      `${seer.name.en} saw ${C.name.en} at ${scene.door.en} around ${t}`,
      `${seer.name.fr} a vu ${C.name.fr} devant ${scene.door.fr} vers ${t}`,
      `شهادة ${seer.name.ar} تضع ${C.name.ar} عند ${scene.door.ar} نحو الساعة ${t}`,
    );
  }
  contradictions.push({
    id: "x_c1",
    suspectId: C.id,
    statementIds: [`st_${C.id}_alibi`, `st_${C.id}_denial`],
    evidenceIds: [againstC.id],
    reveal: tl(
      `Lie exposed! ${C.name.en} was at the scene right when it happened. Pressed, ${C.name.en} changes the story.`,
      `Mensonge démasqué ! ${C.name.fr} se trouvait sur les lieux au moment des faits. Sous la pression, ${C.name.fr} change de version.`,
      `انكشفت الكذبة! وجود ${C.name.ar} في مسرح الجريمة وقت وقوعها بات مؤكدًا. وتحت الضغط، تتغيّر رواية ${C.name.ar}.`,
    ),
  });

  // Culprit's revised story + the fingerprints that break it.
  statements.push({
    id: `st_${C.id}_rev`,
    suspectId: C.id,
    unlockedBy: "x_c1",
    text:
      crime === "murder"
        ? tl(
            `Fine — I was ${scene.at.en}, but only to talk. Nothing had happened when I left. I never touched ${method.item.en}.`,
            `Bon — oui, j'étais ${scene.at.fr}, mais seulement pour parler. Il ne s'était rien passé à mon départ. Je n'ai jamais touché ${method.item.fr}.`,
            `حسنًا — كنتُ ${scene.at.ar}، لكن للحديث فقط. ولم يكن قد حدث شيء حين غادرت. لم ألمس ${method.item.ar} قط.`,
          )
        : tl(
            `Fine — I was ${scene.at.en}, but ${valuable.name.en} was already gone. I never touched ${method.item.en}.`,
            `Bon — oui, j'étais ${scene.at.fr}, mais ${valuable.name.fr} n'était déjà plus là. Je n'ai jamais touché ${method.item.fr}.`,
            `حسنًا — كنتُ ${scene.at.ar}، لكنني لم أجد ${valuable.name.ar} هناك أصلًا. لم ألمس ${method.item.ar} قط.`,
          ),
  });
  evidence.push({
    id: "ev_lab",
    visual: "lab",
    kind: "report",
    unlockedBy: "x_c1",
    title: tl("Fingerprint analysis", "Analyse des empreintes", "تحليل البصمات"),
    text: tl(
      `The fingerprints on ${method.item.en} match ${C.name.en}.`,
      `Les empreintes relevées sur ${method.item.fr} correspondent à celles de ${C.name.fr}.`,
      `البصمات على ${method.item.ar} تطابق بصمات ${C.name.ar}.`,
    ),
  });
  contradictions.push({
    id: "x_c2",
    suspectId: C.id,
    statementIds: [`st_${C.id}_rev`],
    evidenceIds: ["ev_lab"],
    reveal: tl(
      `The story collapses: ${C.name.en}'s fingerprints are on ${method.item.en}.`,
      `Le récit s'effondre : les empreintes de ${C.name.fr} sont sur ${method.item.fr}.`,
      `انهارت الرواية: بصمات ${C.name.ar} على ${method.item.ar}.`,
    ),
  });

  // ── Truthful suspects ───────────────────────────────────────────────────
  const trapOwner = o.difficulty >= 2 ? O[O.length - 1] : undefined;
  O.forEach((s, i) => {
    statements.push({
      id: `st_${s.id}_alibi`,
      suspectId: s.id,
      text: alibi(oPlace[i], activities[1 + herringCount + i]),
    });
    let second: L;
    if (i === 0) second = pointer(h1);
    else {
      const options = [voices, mood, barelyKnew];
      // A truthful denial would read as a contradiction next to their own
      // belonging found at the scene, so the trap owner never gets one.
      if (s !== trapOwner) options.push(() => denial(scene));
      second = rng.pick(options)();
    }
    statements.push({ id: `st_${s.id}_second`, suspectId: s.id, text: second });
  });

  // Corroboration for the first truthful suspect (and the second on easy).
  O.slice(0, o.difficulty === 1 ? O.length : 1).forEach((s) => {
    const wt = nextWitness();
    const place = oPlace[O.indexOf(s)];
    startEvidence.push({
      id: `ev_${s.id}_corrob`,
    visual: "witness",
      kind: "testimony",
      title: witnessTitle(wt),
      text: tl(
        `“${s.name.en} was ${place.at.en} with me from ${a} to ${b}.”`,
        `« ${s.name.fr} était ${place.at.fr} avec moi de ${a} à ${b}. »`,
        `«أؤكد وجود ${s.name.ar} معي ${place.at.ar} من الساعة ${a} حتى ${b}.»`,
      ),
    });
  });

  // Medium/hard: a belonging at the scene that looks bad but isn't, and a
  // decoy suggesting the wrong method.
  if (trapOwner) {
    const bl = rng.pick(BELONGINGS);
    const wt = nextWitness();
    const since = clock(15 * 60 + rng.int(0, 11) * 10);
    startEvidence.push({
      id: "ev_trap",
    visual: "object",
      kind: "physical",
      title: tl(
        `${trapOwner.name.en}'s ${bl.en}`,
        `${cap(bl.fr)} de ${trapOwner.name.fr}`,
        `${bl.ar} ${trapOwner.name.ar}`,
      ),
      text: tl(
        `${trapOwner.name.en}'s ${bl.en} was found ${scene.at.en}. But according to ${wt.ref.en}, it had been lying there since ${since}.`,
        `On a retrouvé ${bl.fr} de ${trapOwner.name.fr} ${scene.at.fr}. Mais selon ${wt.ref.fr}, l'objet y traînait depuis ${since}.`,
        `عُثر على ${bl.ar} ${trapOwner.name.ar} ${scene.at.ar}. لكن بحسب ${wt.ref.ar}، كان الغرض هناك منذ الساعة ${since}.`,
      ),
    });
    startEvidence.push({ id: "ev_decoy", kind: "physical", visual: "object", title: decoy.decoyTitle, text: decoy.decoyText });
  }

  // Scene report first, then the rest of the starting evidence shuffled; the
  // unlockable cards follow in the order they were defined.
  const unlockable = evidence.filter((e) => e.unlockedBy);
  const finalEvidence = [evidence[0], ...rng.shuffle(startEvidence), ...unlockable];

  // Statements grouped by suspect, in suspect order.
  const finalStatements = suspects.flatMap((s) => statements.filter((st) => st.suspectId === s.id));

  // ── Briefing, title, explanation ────────────────────────────────────────
  const motiveLine = tl(
    "Everyone had a motive. Someone is lying — catch the lie, and the truth follows.",
    "Chacun avait un mobile. Quelqu'un ment — trouvez le mensonge, la vérité suivra.",
    "لكل واحد دافع. أحدهم يكذب — اكشف الكذبة، وستتبعها الحقيقة.",
  );
  const briefing: L =
    crime === "murder"
      ? tl(
          `${victim.en}, ${victimRole.en}, was found dead ${scene.at.en} ${setting.at.en}. ${motiveLine.en}`,
          `On a retrouvé le corps de ${victim.fr}, ${victimRole.fr}, ${scene.at.fr}, ${setting.at.fr}. ${motiveLine.fr}`,
          `عُثر على جثة ${victim.ar}، ${victimRole.ar}، ${scene.at.ar} ${setting.at.ar}. ${motiveLine.ar}`,
        )
      : tl(
          `${cap(valuable.name.en)}, the pride of ${victim.en}, ${victimRole.en}, has vanished ${scene.at.en} ${setting.at.en}. ${motiveLine.en}`,
          `${cap(valuable.name.fr)}, fierté de ${victim.fr}, ${victimRole.fr}, a disparu ${scene.at.fr}, ${setting.at.fr}. ${motiveLine.fr}`,
          `حدثت سرقة ${valuable.name.ar}، مفخرة ${victim.ar}، ${victimRole.ar}، ${scene.at.ar} ${setting.at.ar}. ${motiveLine.ar}`,
        );

  const titlePrefix = rng.pick(MURDER_TITLES);
  const title: L =
    o.title ??
    (crime === "murder"
      ? tl(`${titlePrefix.en} ${setting.at.en}`, `${titlePrefix.fr} ${setting.at.fr}`, `${titlePrefix.ar} ${setting.at.ar}`)
      : valuable.title);

  const herringLines = H.map((h, i) => {
    const wt = herringWitness[i];
    return tl(
      ` ${h.name.en} lied too, but only to hide a secret; ${wt.ref.en} confirmed where ${h.name.en} really was.`,
      ` ${h.name.fr} a menti aussi, mais seulement pour cacher un secret ; ${wt.ref.fr} a confirmé où se trouvait vraiment ${h.name.fr}.`,
      ` كذبة ${h.name.ar} لم تكن إلا لإخفاء سرّ، وقد أكّد ${wt.ref.ar} المكان الحقيقي.`,
    );
  });
  const explanation = tl(
    `Culprit: ${C.name.en}. The alibi — ${cClaim.at.en} from ${a} to ${b} — was a lie: ${proofSentence.en}. ${C.name.en}'s fingerprints on ${method.item.en} close the case.${herringLines.map((x) => x.en).join("")} Method: ${method.label.en}.`,
    `Coupable : ${C.name.fr}. L'alibi — ${cClaim.at.fr} de ${a} à ${b} — était un mensonge : ${proofSentence.fr}. Les empreintes de ${C.name.fr} sur ${method.item.fr} bouclent l'affaire.${herringLines.map((x) => x.fr).join("")} Méthode : ${method.label.fr}.`,
    `الجاني: ${C.name.ar}. حجة الوجود ${cClaim.at.ar} من الساعة ${a} حتى ${b} كانت كذبة: ${proofSentence.ar}. وبصمات ${C.name.ar} على ${method.item.ar} تحسم القضية.${herringLines.map((x) => x.ar).join("")} الطريقة: ${method.label.ar}.`,
  );

  return {
    id: o.id,
    kind: o.kind,
    difficulty: o.difficulty,
    crime,
    title,
    setting: setting.name,
    briefing,
    storyText: o.storyText
      ? tl(
          `${o.storyText.en} Tonight the trail picks up ${setting.at.en}: ${crime === "murder" ? `${victim.en} has been found dead.` : `${valuable.name.en} has just vanished.`}`,
          `${o.storyText.fr} Ce soir, la piste reprend ${setting.at.fr} : ${crime === "murder" ? `${victim.fr} a été retrouvé${victimPerson.gender === "f" ? "e" : ""} mort${victimPerson.gender === "f" ? "e" : ""}.` : `${valuable.name.fr} vient de disparaître.`}`,
          `${o.storyText.ar} الليلة يظهر الخيط من جديد ${setting.at.ar}: ${crime === "murder" ? `عُثر على ${victim.ar} جثة هامدة.` : `اختفى ${valuable.name.ar} للتو.`}`,
        )
      : undefined,
    cliffhanger: o.cliffhanger,
    suspects,
    statements: finalStatements,
    evidence: finalEvidence,
    contradictions,
    methods: rng.shuffle(methods).map((m) => ({ id: m.id, label: m.label })),
    solution: { suspectId: C.id, methodId: method.id },
    explanation,
  };
}
