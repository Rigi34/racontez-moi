// Promesses affichées au public sur la durée et le rythme (16/11/2026,
// décision de Régis) : une seule source, pour ne plus avoir à corriger sept
// pages à la main. Base du calcul : ~69 séances pour un parcours complet
// (17 sections × QUESTIONS_CIBLE_PAR_SECTION + ouverture, cf.
// lib/banque-questions.ts), séance mesurée à ~10 min (TEST, médiane 9,7 min,
// 16/11/2026). À 2-3 séances par semaine : environ six mois. Le livre reste
// imprimable dès PAGES_MINIMUM_RELIE pages (lib/lulu.ts).
export const DUREE_SEANCE = "une dizaine de minutes";
export const DUREE_SEANCE_MAX = "45 minutes";
export const RYTHME_SEANCES = "deux à trois fois par semaine";
export const DUREE_PARCOURS = "environ six mois";
export const IMPRESSION_LIBRE = "Votre livre peut être imprimé quand vous le décidez.";
// Délai Lulu relevé le 13-14/11/2026 (envoi MAIL vers la France = La Poste,
// suivi inclus, 9 à 11 jours de la commande à la livraison).
export const DELAI_LIVRAISON = "Comptez environ dix jours entre la validation et la réception en France (envoi par La Poste, avec suivi).";

// Prix de lancement des fêtes (05/12/2026, décision de Régis) : 99 € au lieu
// de 155 €, jusqu'au 31 janvier 2027 — même échéance que le code −20 % des
// vidéos et articles (coupon CYR1D8cF), qui reste actif et se cumule.
// Le montant réellement payé vient du prix Stripe (STRIPE_PRICE_ID_PARCOURS) :
// changer les deux ensemble. Pas de prix barré (règle du prix de référence).
export const PRIX = "99\u00a0€";
export const OFFRE_LANCEMENT = "Prix de lancement, jusqu'au 31 janvier 2027.";
// Code de lancement affiché sur l'accueil (22/12/2026, demande de Régis :
// « façon cadeau, subtilement »). Code Stripe RACONTEZ20, coupon CYR1D8cF
// (−20 %, se cumule au prix de lancement), actif jusqu'au 31/01/2027 23 h 59.
export const CODE_LANCEMENT = "RACONTEZ20";

export const majuscule = (texte: string) => texte.charAt(0).toUpperCase() + texte.slice(1);
