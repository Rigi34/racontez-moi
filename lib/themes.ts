// Livre à thème (14/12/2026, décision de Régis, après l'étude des formats :
// les leaders vendent des recueils, et des livres courts à thème — « Ma vie
// de maman », « Souvenirs d'enfance »). Par défaut, toute la vie. Un thème
// restreint les questions de la banque à quelques sections ; elles sont alors
// posées une à une, dans l'ordre, section après section (cf.
// lib/banque-questions.ts). « Épreuves et deuils » ajouté à la demande de
// Régis (14/12/2026) : la veille montre des récits écrits après un deuil.
// Sections propres à un thème, jamais posées dans le parcours « toute la vie ».
export const SECTIONS_THEME_SEUL = ["R", "S"] as const;

import type { SupabaseClient } from "@supabase/supabase-js";

export const THEMES = {
  vie: { libelle: "Toute votre vie", sections: null },
  enfance: { libelle: "Votre enfance et votre jeunesse", sections: ["A", "B", "C"] },
  metier: { libelle: "Votre vie de travail", sections: ["F"] },
  famille: { libelle: "Votre famille : enfants, petits-enfants, ancêtres", sections: ["G", "P"] },
  amour: { libelle: "Votre histoire d'amour", sections: ["E"] },
  passions: { libelle: "Vos passions, vos amis, vos voyages", sections: ["L", "M", "H"] },
  epreuves: { libelle: "Les épreuves et les deuils traversés", sections: ["I"] },
  // Deux thèmes à part (sections R et S, hors parcours « toute la vie ») :
  // le portrait d'un proche disparu, et l'arrivée d'un enfant (14/12/2026).
  disparu: { libelle: "Un être cher disparu", sections: ["R"] },
  naissance: { libelle: "L'arrivée d'un enfant", sections: ["S"] },
} as const satisfies Record<string, { libelle: string; sections: readonly string[] | null }>;

export type Theme = keyof typeof THEMES;

export function estTheme(valeur: unknown): valeur is Theme {
  return typeof valeur === "string" && Object.hasOwn(THEMES, valeur);
}

/** Sections du thème, ou null pour toute la vie. */
export function sectionsDuTheme(theme: string | null | undefined): readonly string[] | null {
  return estTheme(theme) ? THEMES[theme].sections : null;
}

export async function lireTheme(supabase: SupabaseClient, userId: string): Promise<Theme> {
  const { data } = await supabase.from("profil_narrateur").select("theme").eq("user_id", userId).maybeSingle();
  return estTheme(data?.theme) ? data.theme : "vie";
}

export async function enregistrerTheme(supabase: SupabaseClient, userId: string, theme: Theme): Promise<boolean> {
  const { error } = await supabase
    .from("profil_narrateur")
    .upsert({ user_id: userId, theme, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) console.error("enregistrerTheme:", error);
  return !error;
}
