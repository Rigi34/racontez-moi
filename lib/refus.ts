// Refus du narrateur (11/12/2026, test de bout en bout) : « ne mettez pas ça
// dans le livre » était recopié dans le récit, et la relance revenait sur le
// sujet. Une consigne générale ne suffisait pas : on repère la phrase et on
// la rappelle explicitement à l'IA.

const DEMANDE_DE_RETRAIT = [
  /(?<!\p{L})(ne |n')?(le |la |les |l')?(mettez|écrivez|notez|marquez|gardez|racontez|répétez)[- ](le |la |les |l')?pas\b/iu,
  /(?<!\p{L})(faut|faudra|faudrait|vaut mieux|je (ne )?veux|je (ne )?voudrais|j'aimerais|préfère) (surtout )?(ne )?pas (que (ce|ça|vous) .{0,25})?(l'|le |la |les )?(écri|mett|publi|not)/iu,
  /(?<!\p{L})(enlevez|effacez|supprimez|retirez)[- ](moi )?(ça|cela|le|la|les|ce|cette)\b/iu,
  /(?<!\p{L})(reste|restera?) entre nous\b/iu,
  /(?<!\p{L})pas (ça |cela )?(dans|pour) (le|mon|votre) livre\b/iu,
];

const SUJET_REFUSE = [
  /(?<!\p{L})j(e n)?'en (parle|parlerai|dirai|dis)(rai)? (pas|jamais|plus)\b/iu,
  /(?<!\p{L})je (ne )?(veux|voulais|voudrais|préfère|souhaite)(rais)? (pas|plus|ne pas) (trop |vraiment )?(en |vous en )?(parler|dire|raconter|répondre)/iu,
  /(?<!\p{L})c'est tout ce que je (dirai|dirais|peux dire|veux dire)\b/iu,
  /(?<!\p{L})je (ne )?(dirai|réponds|répondrai) (pas|rien)\b/iu,
  /(?<!\p{L})je (ne )?vais pas (parler|répondre)/iu,
  /(?<!\p{L})(ça|cela|cette question)( ne)? me (concerne|regarde) pas\b/iu,
  /(?<!\p{L})(je passe|passons|on passe|parlons d'autre chose)\b/iu,
];

const phrases = (texte: string) => texte.match(/[^.!?…\n]+[.!?…]*/g)?.map((p) => p.trim()).filter(Boolean) ?? [];

/** Phrases où la personne demande de ne pas écrire quelque chose. */
export function demandesDeRetrait(texte: string): string[] {
  return phrases(texte).filter((p) => DEMANDE_DE_RETRAIT.some((m) => m.test(p)));
}

/** La personne refuse ou clôt le sujet, ou demande de ne pas l'écrire. */
export function refuseLeSujet(texte: string): boolean {
  return phrases(texte).some((p) => [...DEMANDE_DE_RETRAIT, ...SUJET_REFUSE].some((m) => m.test(p)));
}

/** Rappel ajouté à ce que lit l'IA de rédaction, ou chaîne vide. */
export function rappelRetrait(reponses: string[]): string {
  const demandes = reponses.flatMap(demandesDeRetrait);
  if (!demandes.length) return "";
  return `\n\nIMPORTANT — la personne a demandé de ne pas écrire certaines choses : ${demandes
    .map((d) => `« ${d} »`)
    .join(" ; ")}.
Procède en deux temps.
1. En quelques lignes, pour chaque demande, note ce qu'elle vise :
   - un fait, une scène, une confidence : tout ce qu'elle vient de raconter à ce sujet et ce qu'elle en redit ensuite (la scène, ses causes, ses suites, les noms) sera absent du récit. « ça », « tout ça » désigne par défaut tout ce qui précède sur ce sujet dans sa réponse, et pas seulement la dernière phrase. Si elle dit que quelqu'un pourrait lire ou en souffrir, retire tout ce qui pourrait peiner cette personne ou mettre en cause un de ses proches. Dans le doute, retire plutôt trop que pas assez ;
   - une façon de présenter les choses (« ne mettez pas ça comme si c'était un mauvais homme », « pas comme une belle histoire d'amour ») : les faits restent, écrits sans donner cette impression.
   La demande elle-même n'est jamais écrite.
2. Écris ensuite le récit, et lui seul, entre <recit> et </recit>. S'il ne reste presque rien, écris <recit>MATIERE_INSUFFISANTE</recit>.`;
}

/** Rappel ajouté à ce que lit l'IA de relance, ou chaîne vide. */
export function rappelRefus(reponses: string[]): string {
  // Une demande de ne pas écrire vaut pour tout l'échange ; un simple refus,
  // pour la dernière réponse seulement.
  const refus = reponses.some((r) => demandesDeRetrait(r).length) || refuseLeSujet(reponses.at(-1) ?? "");
  return refus
    ? "\n\n(La personne a refusé ou clos un sujet. Ta question ne doit plus porter dessus, ni sur ses suites, ni sur les personnes de cette scène : prends un autre fil qu'elle a évoqué, ou demande-lui de quoi elle préfère parler à propos de cette période.)"
    : "";
}

/** Le récit seul, sans les notes de travail demandées par rappelRetrait. */
export function extraireRecit(texte: string): string | null {
  return texte.match(/<recit>([\s\S]*?)<\/recit>/)?.[1].trim() ?? null;
}

/** Commentaire de l'IA glissé dans un récit (essai du 11/12/2026 : « Je veux
 *  d'abord clarifier ce que la personne a demandé… »). */
export function contientCommentaireIA(texte: string): boolean {
  return (
    /<\/?recit>/.test(texte) ||
    /^\s*(-{3,}|#{1,3} )/m.test(texte) ||
    /(?<!\p{L})(la personne|le narrateur|la narratrice) (a|m'a|avait) demandé (de ne pas|que)(?!\p{L})/iu.test(texte) ||
    /(?<!\p{L})(je retire ça, le lecteur|le lecteur c'est pas)(?!\p{L})/iu.test(texte) ||
    /^(je veux d'abord (clarifier|préciser)|je vais (donc )?(écrire|composer|rédiger) (le|un|ce) (texte|récit|fragment)|voici (le|votre|un) (texte|récit|fragment))/i.test(texte.trim())
  );
}
