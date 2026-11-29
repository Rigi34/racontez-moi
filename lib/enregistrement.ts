// Durée d'une réponse vocale (29/11/2026, accord de Régis : « 15 minutes »).
//
// Constaté en ligne le 29/11/2026 : Vercel refuse tout envoi de plus de
// 4,5 Mo (« FUNCTION_PAYLOAD_TOO_LARGE ») avant même le code du site. Or
// l'enregistrement se faisait au débit par défaut du navigateur, mesuré à
// ~0,94 Mo par minute sur Chrome : une réponse de plus de ~4 min 45 était
// perdue. Désormais :
// - débit demandé de 32 kbit/s (~0,24 Mo/min), largement suffisant pour une
//   voix et pour la transcription : 15 minutes ≈ 3,6 Mo ;
// - arrêt automatique à 15 minutes, OU dès que l'enregistrement approche
//   4 Mo (filet si un navigateur ignore le débit demandé). La réponse est
//   transcrite normalement ; la personne peut reprendre la parole pour la
//   continuer (le texte s'ajoute à la suite) ;
// - deux minutes avant la fin, un message doux le dit.
// Vaut aussi pour l'extrait de voix gardé (même fichier, même plafond).
export const DEBIT_AUDIO_BPS = 32_000;
export const DUREE_MAX_REPONSE_S = 15 * 60;
export const AVERTISSEMENT_AVANT_FIN_S = 2 * 60;
export const TAILLE_MAX_ENVOI_OCTETS = 4_000_000;

export function doitArreterEnregistrement(dureeS: number, tailleOctets: number): boolean {
  return dureeS >= DUREE_MAX_REPONSE_S || tailleOctets >= TAILLE_MAX_ENVOI_OCTETS;
}

export function finEnregistrementProche(dureeS: number): boolean {
  return dureeS >= DUREE_MAX_REPONSE_S - AVERTISSEMENT_AVANT_FIN_S;
}
