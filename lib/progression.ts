// Progression affichée en haut de /seance (pages estimées, chapitre en
// cours) — décision du 24 juillet 2026 (refonte de l'interface de séance).
// L'estimation de pages n'est PAS la pagination réelle du livre (celle-ci
// vient de la double passe Typst, cf. lib/manuscrit.ts, trop coûteuse pour
// tourner à chaque chargement de page) : c'est une approximation à partir
// du nombre de mots, cohérente avec la mise en page réelle (Libertinus
// Serif 11pt, format 6x9in — cf. lib/typst.ts), affichée avec un "~" pour
// ne jamais la faire passer pour un décompte définitif.

import type { SupabaseClient } from "@supabase/supabase-js";
import { SECTIONS_APRES_OUVERTURE, QUESTIONS_CIBLE_PAR_SECTION, questionsDistinctesParSection } from "./banque-questions";
import { lireTheme, sectionsDuTheme } from "./themes";

const MOTS_PAR_PAGE = 300;

export type Progression = {
  pagesEstimees: number;
  // 0-100 — moyenne, sur les 17 sections, de l'avancement fractionnel de
  // chacune (questions distinctes posées / QUESTIONS_CIBLE_PAR_SECTION,
  // plafonné à 1) plutôt qu'une couverture binaire section faite/pas faite
  // (décision du 26/07/2026, suite à la revue de Claude Pro : avance à
  // chaque séance plutôt que par paliers de 1/17).
  pourcentageCouverture: number;
};

export async function calculerProgression(supabase: SupabaseClient, userId: string): Promise<Progression> {
  const [{ data: fragments }, parSection, theme] = await Promise.all([
    supabase.from("fragments").select("texte").eq("user_id", userId).neq("statut", "a_revoir"),
    questionsDistinctesParSection(supabase, userId, { statuts: ["completed"] }),
    lireTheme(supabase, userId),
  ]);

  const nombreMots = (fragments ?? []).reduce((total, f) => total + f.texte.trim().split(/\s+/).filter(Boolean).length, 0);
  const pagesEstimees = Math.max(1, Math.round(nombreMots / MOTS_PAR_PAGE));

  // Livre à thème : avancement sur les seules sections du thème, une section
  // comptant pour trois tours de quatre questions (un thème se raconte plus
  // en profondeur) ; sans cela la barre restait presque vide (14/12/2026).
  // Au moins 20 souvenirs en tout : c'est ce que demande un livre relié
  // (16/12/2026) — à 12, la barre se disait pleine trop tôt.
  const duTheme = sectionsDuTheme(theme);
  if (duTheme) {
    const cible = Math.max(3 * QUESTIONS_CIBLE_PAR_SECTION, Math.ceil(20 / duTheme.length));
    const avancement = duTheme.reduce((t, s) => t + Math.min(parSection.get(s)?.size ?? 0, cible) / cible, 0);
    return { pagesEstimees, pourcentageCouverture: Math.round((avancement / duTheme.length) * 100) };
  }

  const avancementTotal = SECTIONS_APRES_OUVERTURE.reduce((total, section) => {
    const nombreQuestions = parSection.get(section)?.size ?? 0;
    return total + Math.min(nombreQuestions, QUESTIONS_CIBLE_PAR_SECTION) / QUESTIONS_CIBLE_PAR_SECTION;
  }, 0);

  const pourcentageCouverture = Math.round((avancementTotal / SECTIONS_APRES_OUVERTURE.length) * 100);

  return { pagesEstimees, pourcentageCouverture };
}
