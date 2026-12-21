// Mesure d'audience anonyme (Vercel Web Analytics, sans cookie). Toutes les
// pages sont comptées, mais on ne transmet que leur chemin : les paramètres
// peuvent contenir un code cadeau, une session de paiement ou un code de
// connexion. Les liens d'écoute (/v/jeton) portent leur secret dans le chemin.
/** Adresse à transmettre, sans paramètres ni ancre ; null = ne rien envoyer. */
export function adresseMesuree(adresse: string): string | null {
  try {
    const { origin, pathname } = new URL(adresse);
    return /^\/v(\/|$)/.test(pathname) ? null : origin + pathname;
  } catch {
    return null;
  }
}
