import type { Theme } from "./themes";

// Cartes « Toute une vie, ou un seul chapitre » de l'accueil (16/12/2026).
// Chaque question est une vraie question de la banque (vérifié par
// cartes-themes.test.ts). Photos Pexels choisies par Régis : 5278757,
// 5903541, 8507626, 8790972, 2721581, 36874799, 12411385, 28641619.
export type CarteTheme = { theme: Exclude<Theme, "vie">; titre: string; question: string; alt: string };

export const CARTES_THEMES: CarteTheme[] = [
  { theme: "enfance", titre: "Votre enfance", question: "À quoi ressemblait le chemin de l'école, et avec qui le faisiez-vous ?", alt: "Deux fillettes sautent dans une cour de récréation" },
  { theme: "metier", titre: "Votre vie de travail", question: "Quel a été votre tout premier emploi rémunéré ?", alt: "Des mains pétrissent une pâte sur un plan de travail fariné" },
  { theme: "famille", titre: "Votre famille", question: "Quelle qualité admirez-vous le plus chez chacun de vos enfants ?", alt: "Des grands-parents, leur fils et deux enfants cuisinent ensemble" },
  { theme: "amour", titre: "Votre histoire d'amour", question: "Quelle a été la période la plus heureuse de votre vie de couple ?", alt: "Deux personnes âgées se tiennent les mains" },
  { theme: "naissance", titre: "L'arrivée d'un enfant", question: "Comment avez-vous choisi son prénom ?", alt: "La main d'un nouveau-né serre le doigt d'un adulte" },
  { theme: "passions", titre: "Vos passions, vos voyages", question: "Quel voyage ou quelle escapade reste le plus vivant dans votre mémoire ?", alt: "Un ancien appareil photo, un carnet et une carte routière" },
  { theme: "disparu", titre: "Un être cher disparu", question: "Quel geste, quelle habitude, quelle expression lui ressemblaient le plus ?", alt: "Une photo ancienne glissée dans un livre ouvert" },
  { theme: "epreuves", titre: "Les épreuves traversées", question: "Qui, ou qu'est-ce qui, vous a permis de tenir dans les moments difficiles ?", alt: "Des rayons de soleil percent les arbres d'un sous-bois" },
];
