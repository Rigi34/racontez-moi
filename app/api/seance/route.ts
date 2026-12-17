import { NextRequest, NextResponse, after } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@/utils/supabase/server";
import { QUESTION_INITIALE, QUESTION_POUR_QUI, QUESTION_PRENOM, construireSystemRelance, echangePourRelance } from "@/lib/prompts";
import { embedText } from "@/lib/embeddings";
import {
  lireProfil,
  resumerProfilPourPrompt,
  mettreAJourProfil,
  lirePourQui,
  enregistrerPourQui,
  lirePrenom,
  enregistrerPrenom,
  extrairePrenom,
} from "@/lib/profil-narrateur";
import { prochaineQuestionBanque, themesProposes, titreSection, TITRE_SECTION_A } from "@/lib/banque-questions";
import { lireTheme, sectionsDuTheme } from "@/lib/themes";
import { CARTES_THEMES } from "@/lib/cartes-themes";
import { composerFragment, genererResumeSession } from "@/lib/redaction";
import { MatiereInsuffisante, relanceSure } from "@/lib/garde-fou";
import { calculerProgression } from "@/lib/progression";
import { verifierQuotaNarrateur } from "@/lib/rate-limit";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

type TranscriptEntry = { role: string; text: string };

// Question fixe pour la toute première séance d'un narrateur (aucun
// fragment produit jusqu'ici, thématiquement section A) ; au-delà,
// sélection adaptative dans la banque de questions (sections B à Q,
// cf. lib/banque-questions.ts) — partagé entre "start" (nouvelle séance) et
// "passer" (question actuelle abandonnée sans réponse).
async function choisirQuestionOuverture(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const [{ count: nombreFragments }, themeChoisi] = await Promise.all([
    supabase.from("fragments").select("id", { count: "exact", head: true }).eq("user_id", userId),
    lireTheme(supabase, userId),
  ]);

  // « Pour qui » et le prénom : après le premier souvenir, et non plus avant
  // (17/12/2026, accord de Régis). Posées d'entrée, elles arrivaient avant que
  // la personne ait pu raconter quoi que ce soit.
  if ((nombreFragments ?? 0) > 0) {
    // "Pour qui racontez-vous ?" — posée une seule fois (ajout du
    // 29/07/2026, cf. lib/profil-narrateur.ts).
    // Type "pour_qui" signale au frontend de ne créer aucune séance tant
    // qu'elle n'a pas été répondue (cf. step "pour_qui" ci-dessous).
    const pourQui = await lirePourQui(supabase, userId);
    if (pourQui === null) {
      return {
        question: QUESTION_POUR_QUI,
        sectionOuverture: null as string | null,
        titreSectionOuverture: null as string | null,
        estNucleaire: false,
        type: "pour_qui" as const,
      };
    }
    // "Comment aimeriez-vous qu'on vous appelle ?" — juste après
    // (ajout du 29/07/2026). Sert uniquement à
    // personnaliser l'interface, jamais injecté dans les relances IA.
    const prenom = await lirePrenom(supabase, userId);
    if (prenom === null) {
      return {
        question: QUESTION_PRENOM,
        sectionOuverture: null as string | null,
        titreSectionOuverture: null as string | null,
        estNucleaire: false,
        type: "prenom" as const,
      };
    }
  }

  if ((nombreFragments ?? 0) === 0) {
    // Carte touchée sur l'accueil : on commence par la question qu'elle
    // affiche (17/12/2026), sauf si elle a déjà été posée.
    const carte = CARTES_THEMES.find((c) => c.theme === themeChoisi);
    if (carte) {
      const [{ count: dejaPosee }, { data: q }] = await Promise.all([
        supabase.from("sessions").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("question_ouverture", carte.question),
        supabase.from("banque_questions").select("section, titre_section, est_nucleaire").eq("texte", carte.question).maybeSingle(),
      ]);
      if (q && !dejaPosee) {
        return {
          question: carte.question,
          sectionOuverture: q.section as string | null,
          titreSectionOuverture: q.titre_section as string | null,
          estNucleaire: q.est_nucleaire as boolean,
          type: "normale" as const,
        };
      }
    }
    // Livre à thème sans la petite enfance (métier, amour…) : la première
    // question vient directement du thème (cf. lib/themes.ts). Et si la
    // première question a déjà été passée, on ne la repropose pas : avant le
    // 14/12/2026, elle revenait sans fin tant qu'aucun souvenir n'existait.
    const [duTheme, { count: initialeDejaPosee }] = await Promise.all([
      sectionsDuTheme(themeChoisi),
      supabase
        .from("sessions")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("question_ouverture", QUESTION_INITIALE),
    ]);
    if ((duTheme && !duTheme.includes("A")) || (initialeDejaPosee ?? 0) > 0) {
      const pickTheme = await prochaineQuestionBanque(supabase, userId);
      if (pickTheme) {
        return {
          question: pickTheme.texte,
          sectionOuverture: pickTheme.section,
          titreSectionOuverture: pickTheme.titre_section,
          estNucleaire: pickTheme.est_nucleaire,
          type: "normale" as const,
        };
      }
    }
    return {
      question: QUESTION_INITIALE,
      sectionOuverture: null as string | null,
      titreSectionOuverture: TITRE_SECTION_A,
      estNucleaire: false,
      type: "normale" as const,
    };
  }

  const pick = await prochaineQuestionBanque(supabase, userId);
  if (!pick) {
    return {
      question: QUESTION_INITIALE,
      sectionOuverture: null as string | null,
      titreSectionOuverture: TITRE_SECTION_A,
      estNucleaire: false,
      type: "normale" as const,
    };
  }
  return {
    question: pick.texte,
    sectionOuverture: pick.section,
    titreSectionOuverture: pick.titre_section,
    estNucleaire: pick.est_nucleaire,
    type: "normale" as const,
  };
}

// Une seule séance offerte (décision de Régis du 27/10/2026, audit I-5 ;
// promesse du site : « Première séance offerte ») : sans Parcours actif,
// plus de nouvelle séance dès qu'un souvenir a été composé. Une séance
// abandonnée sans souvenir ne compte pas ; une séance en cours reste
// reprenable (seule la création passe par ici).
const SEANCE_OFFERTE_TERMINEE = "seance_offerte_terminee";

async function seanceOfferteEpuisee(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  const [{ data: abonnement }, { count }] = await Promise.all([
    supabase.from("abonnements").select("status").eq("user_id", userId).maybeSingle(),
    supabase.from("fragments").select("id", { count: "exact", head: true }).eq("user_id", userId),
  ]);
  return abonnement?.status !== "active" && (count ?? 0) > 0;
}

// Séance laissée en plan (16/11/2026, décision de Régis) : reprise telle
// quelle pendant 24 h ; au-delà, on la classe « passee » (pas de souvenir,
// pas de progression) et une nouvelle question est proposée — revenir sur la
// question d'il y a cinq jours surprenait plus qu'elle n'aidait. Le
// transcript reste conservé dans la ligne.
export const DELAI_REPRISE_MS = 24 * 60 * 60 * 1000;
export function seancePerimee(startedAt: string | null | undefined, maintenant = Date.now()): boolean {
  if (!startedAt) return false;
  return maintenant - new Date(startedAt).getTime() > DELAI_REPRISE_MS;
}

async function classerPassee(supabase: Awaited<ReturnType<typeof createClient>>, sessionId: string) {
  await supabase
    .from("sessions")
    .update({ status: "passee", ended_at: new Date().toISOString() })
    .eq("id", sessionId);
}

// Partagé entre "start", "pour_qui", "prenom" et "passer" : choisit la
// prochaine étape (une des deux pseudo-questions d'ouverture, ou une vraie
// question) et ne crée une ligne sessions que pour une vraie question —
// jamais pour "pour qui racontez-vous ?" / "comment vous appeler ?".
async function demarrerProchaineEtape(supabase: Awaited<ReturnType<typeof createClient>>, userId: string) {
  if (await seanceOfferteEpuisee(supabase, userId)) {
    return NextResponse.json(
      { error: "Votre séance offerte est terminée.", code: SEANCE_OFFERTE_TERMINEE },
      { status: 402 }
    );
  }

  // Thème raconté en entier : on propose la suite au lieu de répéter.
  const finTheme = await themesProposes(supabase, userId);
  if (finTheme) {
    const progression = await calculerProgression(supabase, userId);
    return NextResponse.json({ session_id: null, question: null, titre_section: null, progression, type: "theme_termine", ...finTheme });
  }

  const { question, sectionOuverture, titreSectionOuverture, estNucleaire, type } = await choisirQuestionOuverture(
    supabase,
    userId
  );

  if (type === "pour_qui" || type === "prenom") {
    const progression = await calculerProgression(supabase, userId);
    return NextResponse.json({ session_id: null, question, titre_section: null, progression, type });
  }

  const { data: created, error } = await supabase
    .from("sessions")
    .insert({ user_id: userId, question_ouverture: question, section_ouverture: sectionOuverture, question_est_nucleaire: estNucleaire })
    .select("id")
    .single();

  if (error || !created) {
    return NextResponse.json({ error: "Impossible de démarrer la séance." }, { status: 500 });
  }

  // Doublon (constat du 16/11/2026 : deux séances créées à 0,3 s d'écart le
  // 11/11, double chargement) : si une autre séance en cours vient d'être
  // créée pour ce narrateur, on garde la plus ancienne et on classe celle-ci
  // « passee ».
  const { data: recentes } = await supabase
    .from("sessions")
    .select("id, started_at, question_ouverture")
    .eq("user_id", userId)
    .eq("status", "in_progress")
    .gte("started_at", new Date(Date.now() - 10_000).toISOString())
    .order("started_at", { ascending: true });
  const premiere = recentes?.[0];
  if (premiere && premiere.id !== created.id) {
    await classerPassee(supabase, created.id);
    const progression = await calculerProgression(supabase, userId);
    return NextResponse.json({
      session_id: premiere.id,
      question: premiere.question_ouverture ?? question,
      titre_section: titreSectionOuverture,
      progression,
    });
  }

  const progression = await calculerProgression(supabase, userId);
  return NextResponse.json({ session_id: created.id, question, titre_section: titreSectionOuverture, progression });
}

// Écritures qui portent le récit (réponse du narrateur, relance, souvenir) :
// un échec ne doit jamais passer en silence (audit de clôture du 27/10/2026,
// constat B-5). On répond 500 pour que le narrateur réessaie ; les gardes
// d'idempotence sur le dernier élément du transcript évitent alors tout
// doublon.
function echecEnregistrement(contexte: string, message: string) {
  console.error(`${contexte} échouée:`, message);
  return NextResponse.json({ error: "Votre réponse n'a pas pu être enregistrée. Réessayez." }, { status: 500 });
}

// Appel Anthropic en échec (panne, surcharge, réponse inattendue) : la
// réponse du narrateur est déjà sauvegardée à ce stade, on le lui dit plutôt
// qu'une erreur générique indistincte d'un quota ou d'une séance perdue
// (audit de clôture du 27/10/2026, constat I-4 — erreur « relance2 »).
function echecRedaction(contexte: string, e: unknown) {
  console.error(`${contexte} échouée:`, e);
  return NextResponse.json(
    { error: "La suite n'a pas pu être préparée. Votre réponse est bien enregistrée : réessayez dans un instant." },
    { status: 502 }
  );
}

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  const [{ data }, progression] = await Promise.all([
    supabase
      .from("sessions")
      .select("id, transcript, started_at, section_ouverture")
      .eq("user_id", user.id)
      .eq("status", "in_progress")
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    calculerProgression(supabase, user.id),
  ]);

  if (data && seancePerimee(data.started_at)) {
    await classerPassee(supabase, data.id);
    return NextResponse.json({ session: null, titre_section: null, progression });
  }

  const titre_section = data ? await titreSection(supabase, data.section_ouverture ?? "") ?? TITRE_SECTION_A : null;

  return NextResponse.json({ session: data ?? null, titre_section, progression });
}

export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  let body: {
    step: string;
    session_id?: string;
    special?: string;
    reponse?: string;
    reponseRelance?: string;
    reponseRelance2?: string;
    fresh?: boolean;
    changement_theme?: boolean;
    duree_silence_ms?: number | null;
    chunks_rag_utilises?: string[];
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const { step } = body;

  if (step === "start") {
    const { data: existing } = await supabase
      .from("sessions")
      .select("id, transcript, started_at, question_ouverture, section_ouverture")
      .eq("user_id", user.id)
      .eq("status", "in_progress")
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const perimee = !!existing && seancePerimee(existing.started_at);
    if (existing && !body.fresh && !perimee) {
      const titre_section = await titreSection(supabase, existing.section_ouverture ?? "") ?? TITRE_SECTION_A;
      const progression = await calculerProgression(supabase, user.id);
      return NextResponse.json({
        session_id: existing.id,
        question: existing.question_ouverture ?? QUESTION_INITIALE,
        titre_section,
        progression,
      });
    }

    if (existing && (body.fresh || perimee)) {
      // Séance précédente abandonnée sans fragment — on la clôture pour qu'elle
      // n'apparaisse plus comme reprenable. « passee » et non plus
      // « completed » (bug relevé le 16/11/2026) : sans souvenir, elle ne doit
      // compter ni dans la progression ni dans les durées.
      await classerPassee(supabase, existing.id);
    }

    return demarrerProchaineEtape(supabase, user.id);
  }

  // Réponse à "pour qui racontez-vous ?" — enregistrée dans le profil
  // narrateur, jamais dans une séance ; enchaîne sur la question suivante
  // (le prénom, puis la vraie première question) pour ne pas demander un
  // aller-retour de plus au narrateur.
  if (step === "pour_qui") {
    const { reponse } = body;
    if (!reponse?.trim()) {
      return NextResponse.json({ error: "Réponse manquante." }, { status: 400 });
    }
    await enregistrerPourQui(supabase, user.id, reponse.trim());
    return demarrerProchaineEtape(supabase, user.id);
  }

  // Réponse à "comment aimeriez-vous qu'on vous appelle ?" — même logique,
  // enchaîne directement sur la vraie première question.
  if (step === "prenom") {
    const { reponse } = body;
    if (!reponse?.trim()) {
      return NextResponse.json({ error: "Réponse manquante." }, { status: 400 });
    }
    // Une phrase demande un appel au modèle (cf. extrairePrenom) : soumis au
    // même quota quotidien que la séance ; sans quota, aucun prénom plutôt
    // que la phrase entière.
    let prenom = "";
    try {
      if (await verifierQuotaNarrateur(supabase, user, req, "seance")) {
        prenom = await extrairePrenom(client, reponse);
      }
    } catch (e) {
      console.error("verifierQuota (seance/prenom) échouée:", e);
    }
    await enregistrerPrenom(supabase, user.id, prenom);
    return demarrerProchaineEtape(supabase, user.id);
  }

  // "Jamais forcer" (cf. FAQ) : abandonne la question d'ouverture en cours
  // sans relance ni fragment, et en propose aussitôt une autre. Marquée
  // "passee" (pas "completed") pour ne jamais compter dans la progression,
  // tout en restant connue de prochaineQuestionBanque pour ne pas la
  // reproposer immédiatement dans la même section.
  if (step === "passer") {
    const { session_id, special } = body;
    if (session_id && body.changement_theme) {
      // Autre carte touchée avant toute réponse : la question n'a pas été
      // passée, elle doit pouvoir revenir. On retire la séance vide.
      await supabase
        .from("sessions")
        .delete()
        .eq("id", session_id)
        .eq("user_id", user.id)
        .eq("status", "in_progress")
        .eq("transcript", "[]");
    } else if (session_id) {
      await supabase
        .from("sessions")
        .update({ status: "passee", ended_at: new Date().toISOString() })
        .eq("id", session_id)
        .eq("user_id", user.id)
        .eq("status", "in_progress");
    } else if (special === "prenom") {
      // Pas de session_id : une des deux pseudo-questions d'ouverture est
      // passée (jamais de séance créée pour elles, cf. step "start") —
      // "special" indique laquelle, envoyé par le frontend qui sait ce qui
      // est affiché. Enregistrer une réponse vide satisfait le garde-fou de
      // choisirQuestionOuverture sans forcer de réponse.
      await enregistrerPrenom(supabase, user.id, "");
    } else if (special === "pour_qui") {
      await enregistrerPourQui(supabase, user.id, "");
    }

    return demarrerProchaineEtape(supabase, user.id);
  }

  if (step === "relance") {
    const { session_id, reponse } = body;
    if (!session_id || !reponse?.trim()) {
      return NextResponse.json({ error: "Réponse manquante." }, { status: 400 });
    }

    // Quota quotidien avant tout appel Anthropic (A4, 21/08/2026) — vérifié
    // avant même la lecture de la séance pour échouer au plus tôt.
    // verifierQuota lève une exception si la vérification elle-même échoue
    // (réseau, base) : fail-closed délibéré, l'appel facturé n'a pas lieu
    // tant que le quota n'a pas pu être garanti (cf. lib/rate-limit.ts).
    try {
      if (!(await verifierQuotaNarrateur(supabase, user, req, "seance"))) {
        return NextResponse.json({ error: "Quota quotidien atteint. Réessayez demain." }, { status: 429 });
      }
    } catch (e) {
      console.error("verifierQuota (seance/relance) échouée:", e);
      return NextResponse.json({ error: "Vérification du quota impossible. Réessayez plus tard." }, { status: 500 });
    }

    const { data: session } = await supabase
      .from("sessions")
      .select("id, transcript, status, question_ouverture, question_est_nucleaire")
      .eq("id", session_id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!session || session.status !== "in_progress") {
      return NextResponse.json({ error: "Séance introuvable." }, { status: 404 });
    }

    // Sauvegarde la réponse brute avant l'appel Anthropic (A7, 26/08/2026) :
    // si l'appel échoue même après les retries du SDK, ce que le narrateur
    // vient de dire n'est plus jamais perdu. Garde d'idempotence sur le
    // dernier élément pour ne pas dupliquer l'entrée si le client retente la
    // même requête après un échec précédent.
    const transcriptBase = session.transcript ?? [];
    const dernierePriseEnCompte = transcriptBase[transcriptBase.length - 1];
    const reponseDejaSauvegardee = dernierePriseEnCompte?.role === "narrateur" && dernierePriseEnCompte.text === reponse;
    const transcriptAvecReponse: TranscriptEntry[] = reponseDejaSauvegardee
      ? transcriptBase
      : [...transcriptBase, { role: "narrateur", text: reponse }];
    if (!reponseDejaSauvegardee) {
      const { error: erreurReponse } = await supabase.from("sessions").update({ transcript: transcriptAvecReponse }).eq("id", session_id);
      if (erreurReponse) return echecEnregistrement("sauvegarde de la réponse (seance/relance)", erreurReponse.message);
    }

    const [profil, derniereSession] = await Promise.all([
      lireProfil(supabase, user.id),
      supabase
        .from("sessions")
        .select("resume_session")
        .eq("user_id", user.id)
        .eq("status", "completed")
        .not("resume_session", "is", null)
        .order("ended_at", { ascending: false })
        .limit(1)
        .maybeSingle()
        .then((r) => r.data),
    ]);

    let relance: string;
    try {
      const message = await client.messages.create({
        model: "claude-sonnet-4-6",
        max_tokens: 80,
        system: construireSystemRelance(
          [],
          resumerProfilPourPrompt(profil),
          derniereSession?.resume_session ?? "",
          session.question_est_nucleaire ?? false
        ),
        messages: [
          { role: "user", content: echangePourRelance(session.question_ouverture ?? QUESTION_INITIALE, transcriptAvecReponse) },
        ],
      });
      relance = relanceSure((message.content[0] as { type: string; text: string }).text.trim());
    } catch (e) {
      return echecRedaction("relance Anthropic (seance/relance)", e);
    }

    const transcript: TranscriptEntry[] = [...transcriptAvecReponse, { role: "relance", text: relance }];

    const { error: erreurTranscript } = await supabase.from("sessions").update({ transcript }).eq("id", session_id);
    if (erreurTranscript) return echecEnregistrement("sauvegarde de la relance", erreurTranscript.message);

    // Tour 1 : la question d'ouverture (fixe pour la 1ère séance, générée
    // dynamiquement ensuite — cf. étape "start"), pas de RAG ici, on trace
    // juste la réponse et le silence qui l'a précédée.
    await supabase.from("tours_conversation").insert({
      session_id,
      user_id: user.id,
      tour_index: 0,
      question: session.question_ouverture ?? QUESTION_INITIALE,
      reponse_brute: reponse,
      duree_silence_ms: body.duree_silence_ms ?? null,
      chunks_rag_utilises: null,
    });

    return NextResponse.json({ relance, chunks_rag_utilises: [] });
  }

  if (step === "relance2") {
    // Deuxième relance — correctif rapide du 15 juillet (transmission Le
    // Révélateur, section 2.4) : une seule relance donnait des séances trop
    // courtes. Ce n'est qu'une étape transitoire, pas encore le vrai moteur
    // de session à clôture naturelle (Session 3 du system prompt).
    const { session_id, reponseRelance, chunks_rag_utilises: chunksRelance1 } = body;
    if (!session_id || !reponseRelance?.trim()) {
      return NextResponse.json({ error: "Réponse manquante." }, { status: 400 });
    }

    // Quota quotidien avant appel Anthropic — même compteur "seance" que
    // "relance"/"fragment" (cf. lib/rate-limit.ts).
    try {
      if (!(await verifierQuotaNarrateur(supabase, user, req, "seance"))) {
        return NextResponse.json({ error: "Quota quotidien atteint. Réessayez demain." }, { status: 429 });
      }
    } catch (e) {
      console.error("verifierQuota (seance/relance2) échouée:", e);
      return NextResponse.json({ error: "Vérification du quota impossible. Réessayez plus tard." }, { status: 500 });
    }

    const { data: session } = await supabase
      .from("sessions")
      .select("id, transcript, status, question_ouverture, question_est_nucleaire")
      .eq("id", session_id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!session || session.status !== "in_progress") {
      return NextResponse.json({ error: "Séance introuvable." }, { status: 404 });
    }

    const relance1 = session.transcript?.find((e: TranscriptEntry) => e.role === "relance")?.text ?? "";

    // Même garde qu'à l'étape "relance" (A7, 26/08/2026) : sauvegarde avant
    // l'appel Anthropic, idempotente si le client retente la requête.
    const transcriptBase = session.transcript ?? [];
    const dernierePriseEnCompte = transcriptBase[transcriptBase.length - 1];
    const reponseDejaSauvegardee = dernierePriseEnCompte?.role === "narrateur" && dernierePriseEnCompte.text === reponseRelance;
    const transcriptAvecReponse: TranscriptEntry[] = reponseDejaSauvegardee
      ? transcriptBase
      : [...transcriptBase, { role: "narrateur", text: reponseRelance }];
    if (!reponseDejaSauvegardee) {
      const { error: erreurReponse } = await supabase.from("sessions").update({ transcript: transcriptAvecReponse }).eq("id", session_id);
      if (erreurReponse) return echecEnregistrement("sauvegarde de la réponse (seance/relance)", erreurReponse.message);
    }

    const [profil, derniereSession] = await Promise.all([
      lireProfil(supabase, user.id),
      supabase
        .from("sessions")
        .select("resume_session")
        .eq("user_id", user.id)
        .eq("status", "completed")
        .not("resume_session", "is", null)
        .order("ended_at", { ascending: false })
        .limit(1)
        .maybeSingle()
        .then((r) => r.data),
    ]);

    let relance2: string;
    try {
      const message = await client.messages.create({
        model: "claude-sonnet-4-6",
        max_tokens: 80,
        system: construireSystemRelance(
          [],
          resumerProfilPourPrompt(profil),
          derniereSession?.resume_session ?? "",
          session.question_est_nucleaire ?? false
        ),
        messages: [
          { role: "user", content: echangePourRelance(session.question_ouverture ?? QUESTION_INITIALE, transcriptAvecReponse) },
        ],
      });
      relance2 = relanceSure((message.content[0] as { type: string; text: string }).text.trim());
    } catch (e) {
      return echecRedaction("relance Anthropic (seance/relance2)", e);
    }

    const transcript: TranscriptEntry[] = [...transcriptAvecReponse, { role: "relance", text: relance2 }];

    const { error: erreurTranscript } = await supabase.from("sessions").update({ transcript }).eq("id", session_id);
    if (erreurTranscript) return echecEnregistrement("sauvegarde de la relance", erreurTranscript.message);

    // Tour 1 : la question posée est la première relance, avec les chunks
    // RAG qui ont servi à la formuler (retournés par l'étape "relance").
    await supabase.from("tours_conversation").insert({
      session_id,
      user_id: user.id,
      tour_index: 1,
      question: relance1,
      reponse_brute: reponseRelance,
      duree_silence_ms: body.duree_silence_ms ?? null,
      chunks_rag_utilises: chunksRelance1?.length ? chunksRelance1 : null,
    });

    return NextResponse.json({ relance: relance2, chunks_rag_utilises: [] });
  }

  if (step === "fragment") {
    const { session_id, reponseRelance2, chunks_rag_utilises } = body;
    if (!session_id || !reponseRelance2?.trim()) {
      return NextResponse.json({ error: "Réponse manquante." }, { status: 400 });
    }

    // Quota quotidien avant appel Anthropic — cette étape déclenche en
    // réalité 2 appels Anthropic (composerFragment + genererResumeSession,
    // cf. lib/redaction.ts) mais ne consomme qu'1 unité de quota,
    // simplification assumée (cf. lib/rate-limit.ts).
    try {
      if (!(await verifierQuotaNarrateur(supabase, user, req, "seance"))) {
        return NextResponse.json({ error: "Quota quotidien atteint. Réessayez demain." }, { status: 429 });
      }
    } catch (e) {
      console.error("verifierQuota (seance/fragment) échouée:", e);
      return NextResponse.json({ error: "Vérification du quota impossible. Réessayez plus tard." }, { status: 500 });
    }

    const { data: session } = await supabase
      .from("sessions")
      .select("id, transcript, status, question_ouverture, section_ouverture")
      .eq("id", session_id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!session || session.status !== "in_progress") {
      return NextResponse.json({ error: "Séance introuvable." }, { status: 404 });
    }

    // Transcript attendu à ce stade : [narrateur(réponse), relance(relance1),
    // narrateur(réponse relance1), relance(relance2)] — la réponse à
    // relance2 arrive dans cette requête, pas encore dans le transcript.
    const t = session.transcript ?? [];
    const reponse = t[0]?.text ?? "";
    const relance1 = t[1]?.text ?? "";
    const reponseRelance = t[2]?.text ?? "";
    const relance2 = t[3]?.text ?? "";

    // Même garde qu'aux étapes "relance"/"relance2" (A7, 26/08/2026) :
    // sauvegarde la réponse à relance2 avant les appels Anthropic
    // (composerFragment/genererResumeSession), idempotente sur retry. Les
    // index t[0..3] ci-dessus restent valides même après un ajout en fin de
    // tableau.
    const dernierePriseEnCompte = t[t.length - 1];
    const reponseDejaSauvegardee = dernierePriseEnCompte?.role === "narrateur" && dernierePriseEnCompte.text === reponseRelance2;
    const tAvecReponse: TranscriptEntry[] = reponseDejaSauvegardee ? t : [...t, { role: "narrateur", text: reponseRelance2 }];
    if (!reponseDejaSauvegardee) {
      const { error: erreurReponse } = await supabase.from("sessions").update({ transcript: tAvecReponse }).eq("id", session_id);
      if (erreurReponse) return echecEnregistrement("sauvegarde de la réponse (seance/fragment)", erreurReponse.message);
    }

    const tours = [
      { question: session.question_ouverture ?? QUESTION_INITIALE, reponse },
      { question: relance1, reponse: reponseRelance },
      { question: relance2, reponse: reponseRelance2 },
    ];

    // Les anciens souvenirs ne sont plus transmis à la rédaction (11/12/2026,
    // test de bout en bout) : des faits d'une autre séance passaient dans le
    // récit. Un récit = ce qui a été dit pendant cette séance.
    let fragment: string;
    try {
      fragment = await composerFragment(client, { tours });
    } catch (e) {
      if (e instanceof MatiereInsuffisante) {
        // Garde-fou (12/11/2026) : rien n'entre dans le livre. Séance
        // marquée "passee" comme une question passée : elle ne compte pas
        // dans la progression et ne consomme pas la séance offerte.
        await supabase
          .from("sessions")
          .update({ transcript: tAvecReponse, status: "passee", ended_at: new Date().toISOString() })
          .eq("id", session_id);
        return NextResponse.json({ insuffisant: true });
      }
      return echecRedaction("rédaction du souvenir (seance/fragment)", e);
    }
    const embeddingFragment = await embedText(fragment);
    const resumeSession = await genererResumeSession(client, { tours }).catch((e) => {
      console.error("génération résumé de séance échouée:", e);
      return null;
    });

    const transcript: TranscriptEntry[] = [...tAvecReponse, { role: "fragment", text: fragment }];

    const { data: fragmentCree, error: erreurFragment } = await supabase
      .from("fragments")
      .insert({
        session_id,
        user_id: user.id,
        texte: fragment,
        embedding: embeddingFragment,
      })
      .select("id")
      .single();
    if (erreurFragment || !fragmentCree) {
      return echecEnregistrement("enregistrement du souvenir", erreurFragment?.message ?? "aucune ligne créée");
    }

    // Le souvenir est enregistré : un échec de clôture est seulement
    // journalisé — répondre 500 ferait recomposer et réinsérer le souvenir
    // au nouvel essai.
    const { error: erreurCloture } = await supabase
      .from("sessions")
      .update({
        transcript,
        status: "completed",
        ended_at: new Date().toISOString(),
        resume_session: resumeSession,
      })
      .eq("id", session_id);
    if (erreurCloture) console.error("clôture de la séance après souvenir échouée:", erreurCloture.message);

    // Tour 2 : la question posée est la deuxième relance, avec les chunks
    // RAG qui ont servi à la formuler et le silence avant cette réponse-ci.
    await supabase.from("tours_conversation").insert({
      session_id,
      user_id: user.id,
      tour_index: 2,
      question: relance2,
      reponse_brute: reponseRelance2,
      duree_silence_ms: body.duree_silence_ms ?? null,
      chunks_rag_utilises: chunks_rag_utilises?.length ? chunks_rag_utilises : null,
    });

    // Mise à jour du profil narrateur (périodes/ancrages/profondeur) — ne
    // doit pas retarder la réponse à l'utilisateur, mais un simple appel non
    // attendu ("fire and forget") n'a aucune garantie de se terminer sur une
    // fonction serverless Vercel : l'exécution peut être gelée dès que la
    // réponse part, avant que l'appel Anthropic + l'upsert n'aient eu le
    // temps d'aboutir. `after()` garde la fonction active jusqu'à la fin de
    // cet appel tout en renvoyant la réponse immédiatement au client.
    after(async () => {
      await mettreAJourProfil(supabase, user.id, `${reponse}\n${reponseRelance}\n${reponseRelance2}\n${fragment}`).catch((e) =>
        console.error("mise à jour profil narrateur échouée:", e)
      );
    });

    return NextResponse.json({ fragment, fragment_id: fragmentCree.id });
  }

  return NextResponse.json({ error: "Étape inconnue." }, { status: 400 });
}
