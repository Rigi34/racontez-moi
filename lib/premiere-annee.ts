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
    // Libellés changés le 22/12/2026, avant toute réponse en production :
    // « une minute par semaine » était trop court pour raconter (Régis).
    titre: "Raconter, à voix haute, quand vous avez un moment. Ça vous irait plutôt…",
    choix: [
      "Une fois par semaine, avec un rappel",
      "Une ou deux fois par mois",
      "Quand j'en ai envie, sans rappel",
      "Je ne sais pas si j'aurais le temps",
    ],
  },
] as const;

export const MERCIS = [
  "C'est noté : un petit rendez-vous chaque semaine.",
  "C'est noté : de temps en temps, sans pression.",
  "C'est noté : jamais de rappel, jamais de retard.",
  "Merci de votre franchise. Même quelques souvenirs racontés, c'est déjà beaucoup.",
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
