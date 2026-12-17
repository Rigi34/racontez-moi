// Sélection adaptative dans la banque de 326 questions (chapitre 6, étude
// HÉRITAGE 2026) — remplace la génération 100% dynamique de la question
// d'ouverture des séances suivantes (décision du 22 juillet 2026). La toute
// première séance d'un narrateur reste QUESTION_INITIALE (cf. lib/prompts.ts,
// thématiquement section A) ; cette sélection ne s'applique donc qu'à
// partir de la 2e séance, sur toutes les sections.

import type { SupabaseClient } from "@supabase/supabase-js";
import { lireTheme, sectionsDuTheme, THEMES, type Theme } from "./themes";

// P (lignée/transmission) placée en dernier plutôt que Q (argent/matériel) —
// correction du 29/07/2026 suite à l'audit des 14 ouvrages de référence :
// terminer un cycle sur l'inventaire matériel juste après le bilan de vie
// (section O) est un anticlimax narratif documenté par la littérature
// (Rainer, Gornick, Zinsser, Erikson) ; la transmission intergénérationnelle
// referme mieux le cycle.
// A ajoutée le 11/12/2026 : ses questions n'étaient jamais posées, la petite
// enfance se réduisait à la question d'ouverture.
export const SECTIONS_APRES_OUVERTURE = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "Q", "P"];

// Nombre de questions visées par section avant de considérer une section
// comme "faite" et de passer à la suivante (1 question nucléaire [N] + 3 de
// contexte) — cf. étude de cadence du 26/07/2026. Valeur fixe et unique,
// volontairement indépendante de toute durée de parcours choisie (aucune
// durée n'est imposée à l'entrée) : dénominateur connu d'avance, sert aussi
// au calcul de progression (lib/progression.ts).
export const QUESTIONS_CIBLE_PAR_SECTION = 4;

export type QuestionBanque = { numero: number; section: string; titre_section: string; texte: string; est_nucleaire: boolean };

// Questions distinctes déjà posées par section, dérivées de l'historique
// réel des séances (sessions.section_ouverture/question_ouverture) plutôt
// que d'un compteur séparé à maintenir en double — une seule source de
// vérité, réutilisée pour choisir la prochaine section ET pour la
// progression affichée au narrateur.
export async function questionsDistinctesParSection(
  supabase: SupabaseClient,
  userId: string,
  options?: { statuts?: string[] }
): Promise<Map<string, Set<string>>> {
  let query = supabase
    .from("sessions")
    .select("section_ouverture, question_ouverture")
    .eq("user_id", userId)
    .not("section_ouverture", "is", null);
  if (options?.statuts) query = query.in("status", options.statuts);
  const { data } = await query;

  const parSection = new Map<string, Set<string>>();
  for (const s of data ?? []) {
    if (!s.section_ouverture || !s.question_ouverture) continue;
    const ensemble = parSection.get(s.section_ouverture) ?? new Set<string>();
    ensemble.add(s.question_ouverture);
    parSection.set(s.section_ouverture, ensemble);
  }
  return parSection;
}

// « La maison où vous avez grandi, pièce par pièce » : trop proche de
// QUESTION_INITIALE, posée à tout le monde en première séance.
const NUMEROS_ECARTES = new Set([3]);

// Place, dans l'ordre de la vie, des questions ajoutées en fin de banque
// (206 à 212, puis 237 à 326) ; les autres suivent leur numéro. 110 (« Qui
// vous a permis de tenir ? ») ouvre la section I, plus douce que « l'épreuve
// la plus difficile de votre vie » (décision de Régis, 14/12/2026) ; 116
// (« le moment le plus bas ») quitte la fin du thème, refermé par un conseil à
// quelqu'un d'autre (16/12/2026).
const PLACE: Record<number, number> = {
  110: 105.5, 116: 110.5, 206: 58.5, 207: 149.5, 208: 147.5, 209: 148.5, 210: 49.5, 211: 48.5, 212: 47.5,
  // E. Amour, couple, mariage
  237: 55.5, 238: 56.1, 239: 58.6, 240: 60.1, 241: 61.1, 242: 61.2, 243: 62.1, 244: 66.1, 245: 66.2, 246: 67.1,
  // F. Vie professionnelle et vocation
  247: 69.1, 248: 70.1, 249: 70.2, 250: 73.1, 251: 74.1, 252: 74.2, 253: 79.1, 254: 80.5, 255: 82.1,
  // I. Épreuves, pertes et résilience
  256: 105.6, 257: 106.1, 258: 106.2, 259: 107.5, 260: 108.1, 261: 108.2, 262: 108.3, 263: 110.8, 264: 111.1, 265: 112.1, 266: 112.2, 267: 115.1, 268: 117,
  // R. Un être cher disparu
  269: 213.1, 270: 214.1, 271: 215.1, 272: 215.2, 273: 216.1, 274: 217.1, 275: 217.2, 276: 218.1, 277: 218.2, 278: 218.3, 279: 221.1, 280: 222.1,
  // S. L'arrivée d'un enfant
  281: 226.1, 282: 227.1, 283: 229.1, 284: 230.1, 285: 230.2, 286: 231.1, 287: 232.1, 288: 232.2, 289: 233.1, 290: 233.2, 291: 235.1, 292: 235.2,
  // 293 à 326 (17/12/2026)
  293: 57.5, 294: 60.2, 295: 61.3, 296: 61.4, 297: 66.3, 298: 58.7,
  299: 70.3, 300: 73.2, 301: 73.3, 302: 74.3, 303: 78.5, 304: 80.2,
  305: 89.1, 306: 89.2, 307: 89.3, 308: 91.5,
  309: 106.3, 310: 106.4, 311: 108.4, 312: 110.9, 313: 112.3, 314: 115.2,
  315: 213.2, 316: 215.3, 317: 217.3, 318: 217.4, 319: 218.4, 320: 222.2,
  321: 225.5, 322: 227.2, 323: 227.3, 324: 231.2, 325: 232.3, 326: 235.3,
};
const place = (q: QuestionBanque) => PLACE[q.numero] ?? q.numero;

// Section suivante. Premier tour : on avance dans l'ordre, sans revenir en
// arrière tant qu'il reste une section plus loin (un récit déjà commencé à
// l'adolescence ne repart pas à la petite enfance), puis on complète ce qui
// manque. Tours suivants : quatre questions de plus par section, dans
// l'ordre, jusqu'à épuisement de la banque (avant le 11/12/2026, le second
// tour restait bloqué sur la première section).
export function choisirSection(
  parSection: Map<string, Set<string>>,
  totaux: Map<string, number>,
  sections: readonly string[] = SECTIONS_APRES_OUVERTURE
): string | null {
  const posees = (s: string) => parSection.get(s)?.size ?? 0;
  const total = (s: string) => totaux.get(s) ?? 0;
  const tourMax = Math.ceil(Math.max(0, ...sections.map(total)) / QUESTIONS_CIBLE_PAR_SECTION);
  for (let tour = 1; tour <= tourMax; tour++) {
    const incomplete = (s: string) => posees(s) < Math.min(total(s), tour * QUESTIONS_CIBLE_PAR_SECTION);
    let debut = 0;
    sections.forEach((s, i) => {
      if (posees(s) > (tour - 1) * QUESTIONS_CIBLE_PAR_SECTION) debut = i;
    });
    const suivante =
      sections.slice(debut).find(incomplete) ?? sections.find(incomplete);
    if (suivante) return suivante;
  }
  return null;
}

// Question suivante dans une section : trois questions de contexte, tirées
// l'une dans le début, l'autre dans le milieu, la dernière dans la fin de la
// section (dans l'ordre de la vie, 11/12/2026 ; tirage au hasard auparavant,
// qui pouvait demander le mariage avant la rencontre), puis la question
// nucléaire [N], point d'ancrage de clôture (décision du 26/07/2026).
// Ensuite, les questions restantes, dans l'ordre.
export function choisirQuestion(
  questions: QuestionBanque[],
  dejaPosees: Set<string>,
  hasard: () => number = Math.random
): QuestionBanque | null {
  if (!questions.length) return null;
  const tirer = (liste: QuestionBanque[]) => liste[Math.floor(hasard() * liste.length)];
  const triees = [...questions].sort((a, b) => place(a) - place(b));
  const contexte = triees.filter((q) => !q.est_nucleaire);
  const nucleaires = triees.filter((q) => q.est_nucleaire);
  const etapes = QUESTIONS_CIBLE_PAR_SECTION - 1;
  const etape = contexte.filter((q) => dejaPosees.has(q.texte)).length;

  if (etape < etapes) {
    const borne = (n: number) => Math.round((n * contexte.length) / etapes);
    const dernierePosee = contexte.reduce((max, q, i) => (dejaPosees.has(q.texte) ? i : max), -1);
    const libres = contexte
      .slice(borne(etape), borne(etape + 1))
      .filter((q) => !dejaPosees.has(q.texte) && contexte.indexOf(q) > dernierePosee);
    const suite = contexte.filter((q, i) => i > dernierePosee && !dejaPosees.has(q.texte));
    const reste = contexte.filter((q) => !dejaPosees.has(q.texte));
    if (libres.length) return tirer(libres);
    if (suite.length) return suite[0];
    if (reste.length) return reste[0];
  }
  const nucleaireLibre = nucleaires.find((q) => !dejaPosees.has(q.texte));
  if (nucleaireLibre) return nucleaireLibre;
  return triees.find((q) => !dejaPosees.has(q.texte)) ?? tirer(triees);
}

// Première question pas encore posée, section après section, dans l'ordre.
export function questionDansLOrdre(
  banque: QuestionBanque[],
  sections: readonly string[],
  parSection: Map<string, Set<string>>
): QuestionBanque | null {
  for (const section of sections) {
    const dejaPosees = parSection.get(section) ?? new Set<string>();
    const libre = banque
      .filter((q) => q.section === section && !dejaPosees.has(q.texte))
      .sort((a, b) => place(a) - place(b))[0];
    if (libre) return libre;
  }
  return null;
}

// Thème raconté en entier (toutes ses questions déjà proposées) : on ne
// répète pas, la séance propose un autre thème (16/12/2026). Renvoie les
// thèmes où il reste des questions, ou null si le thème en cours n'est pas
// fini (toujours null pour « toute la vie »).
export function themesApresFin(
  theme: Theme,
  banque: { section: string; texte: string }[],
  parSection: Map<string, Set<string>>
): Theme[] | null {
  const reste = (sections: readonly string[]) =>
    banque.some((q) => sections.includes(q.section) && !parSection.get(q.section)?.has(q.texte));
  const enCours = sectionsDuTheme(theme);
  if (!enCours || !banque.length || reste(enCours)) return null;
  return (Object.keys(THEMES) as Theme[]).filter(
    (t) => t !== theme && reste(sectionsDuTheme(t) ?? SECTIONS_APRES_OUVERTURE)
  );
}

export async function themesProposes(supabase: SupabaseClient, userId: string): Promise<{ theme: Theme; suite: Theme[] } | null> {
  const theme = await lireTheme(supabase, userId);
  if (theme === "vie") return null;
  const [parSection, { data }] = await Promise.all([
    questionsDistinctesParSection(supabase, userId),
    supabase.from("banque_questions").select("numero, section, texte"),
  ]);
  const banque = (data ?? []).filter((q) => !NUMEROS_ECARTES.has(q.numero));
  const suite = themesApresFin(theme, banque, parSection);
  return suite ? { theme, suite } : null;
}

export async function prochaineQuestionBanque(
  supabase: SupabaseClient,
  userId: string
): Promise<QuestionBanque | null> {
  // Toutes les séances (y compris passées/abandonnées) comptent ici, pour ne
  // pas reproposer immédiatement la même question dans une section — mais
  // pas pour la progression (cf. lib/progression.ts, qui ne garde que les
  // séances "completed").
  const [parSection, { data }, theme] = await Promise.all([
    questionsDistinctesParSection(supabase, userId),
    supabase.from("banque_questions").select("numero, section, titre_section, texte, est_nucleaire"),
    lireTheme(supabase, userId),
  ]);
  // Livre à thème : seules les sections du thème, dans l'ordre de la vie.
  const duTheme = sectionsDuTheme(theme);
  const sections = duTheme
    ? [...SECTIONS_APRES_OUVERTURE.filter((s) => duTheme.includes(s)), ...duTheme.filter((s) => !SECTIONS_APRES_OUVERTURE.includes(s))]
    : SECTIONS_APRES_OUVERTURE;
  const banque = ((data ?? []) as QuestionBanque[]).filter((q) => !NUMEROS_ECARTES.has(q.numero));
  if (!banque.length) return null;

  const totaux = new Map<string, number>();
  for (const q of banque) totaux.set(q.section, (totaux.get(q.section) ?? 0) + 1);

  // Livre à thème : chaque section est racontée en entier, question après
  // question dans l'ordre de la vie, avant de passer à la suivante (le tirage
  // par tiers d'une vie entière faisait passer « premier rendez-vous » avant
  // « comment vous êtes-vous rencontrés », 14/12/2026).
  if (duTheme) {
    const suivante = questionDansLOrdre(banque, sections, parSection);
    if (suivante) return suivante;
  }

  // Banque épuisée : on repart du début plutôt que de ne plus rien proposer.
  const section = choisirSection(parSection, totaux, sections) ?? sections[0];
  return choisirQuestion(
    banque.filter((q) => q.section === section),
    parSection.get(section) ?? new Set<string>()
  );
}

// Titre lisible pour la toute première séance (section A, thématiquement
// "Racines et petite enfance") — la question elle-même reste fixe
// (QUESTION_INITIALE, cf. lib/prompts.ts), seul le titre affiché en chapitre
// vient de la banque.
export const TITRE_SECTION_A = "Racines et petite enfance";

export async function titreSection(supabase: SupabaseClient, section: string): Promise<string | null> {
  const { data } = await supabase
    .from("banque_questions")
    .select("titre_section")
    .eq("section", section)
    .limit(1)
    .maybeSingle();
  return data?.titre_section ?? null;
}
