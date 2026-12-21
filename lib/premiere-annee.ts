// « Sa première année » (21/12/2026) : page d'avis sur une idée de livre,
// maquette validée par Régis. Les libellés vivent ici ; la base ne garde que
// des numéros. Ne jamais réordonner ces choix : ajouter à la fin.
export const QUESTIONS_PREMIERE_ANNEE = [
  {
    titre: "Et vous, vous en êtes où ?",
    choix: [
      "Bébé arrive bientôt",
      "Il est déjà là",
      "C'est pour offrir à de jeunes parents",
      "Mes enfants sont grands, mais j'aurais adoré",
    ],
  },
  {
    titre: "Si vous ne deviez garder qu'une chose de cette année-là ?",
    choix: ["Ses premières fois", "Sa voix, et la nôtre", "Les petits riens de tous les jours", "Ce qu'on ressentait, nous"],
  },
  {
    titre: "Une minute par semaine, à voix haute. Vous le feriez ?",
    choix: [
      "Oui, sans hésiter",
      "Oui, si on me le rappelle",
      "Pas sûr de tenir toute l'année",
      "Non, ce n'est pas pour moi",
    ],
  },
] as const;

export const REPONSE_NON = 3;

export const MERCIS = [
  "Alors on a hâte de le faire avec vous.",
  "C'est noté : une question par semaine, au bon moment.",
  "Merci de votre franchise. Même quelques semaines racontées, c'est déjà beaucoup.",
  "Merci de nous l'avoir dit, ça nous aide vraiment.",
] as const;

export type EnvoiPremiereAnnee =
  | { type: "avis"; situation: number; garder: number; rythme: number }
  | { type: "email"; email: string };

// L'avis et l'adresse arrivent dans deux envois séparés, sans rien qui les
// relie : les réponses restent anonymes.
export function lireEnvoi(corps: unknown): EnvoiPremiereAnnee | null {
  if (typeof corps !== "object" || corps === null) return null;
  const { reponses, email } = corps as { reponses?: unknown; email?: unknown };

  if (Array.isArray(reponses)) {
    const valides =
      reponses.length === QUESTIONS_PREMIERE_ANNEE.length &&
      reponses.every((r, i) => Number.isInteger(r) && r >= 0 && r < QUESTIONS_PREMIERE_ANNEE[i].choix.length);
    if (!valides) return null;
    return { type: "avis", situation: reponses[0], garder: reponses[1], rythme: reponses[2] };
  }

  if (typeof email === "string" && email.length <= 254) {
    const adresse = email.trim().toLowerCase();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adresse)) return { type: "email", email: adresse };
  }
  return null;
}
