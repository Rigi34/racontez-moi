"use client";

import { useState, useRef, useCallback, useEffect, Dispatch, SetStateAction, ReactNode } from "react";
import { DEBIT_AUDIO_BPS, doitArreterEnregistrement, finEnregistrementProche } from "@/lib/enregistrement";
import Link from "next/link";
import { createClient } from "@/utils/supabase/client";
import { messageErreurAuth } from "@/lib/auth-erreurs";
import { voixChoisieActive } from "@/lib/voix";
import { metadonneesConsentement } from "@/lib/consentement";
import CaseConsentement from "./CaseConsentement";
import { nomFichierAudio } from "@/lib/nom-fichier-audio";
import { typographierFrancais } from "@/lib/typst";
import ChoixVoix, { type Enregistrement } from "./ChoixVoix";
import { EVENEMENT_THEME } from "./LienTheme";
import { estTheme, THEMES, type Theme } from "@/lib/themes";
import { CARTES_THEMES } from "@/lib/cartes-themes";
import { choixEnAttente, lierAuPassage, rangerEnregistrement } from "@/lib/voix-locale";

type Phase = "chargement" | "reprise" | "question" | "relance" | "relance2" | "fragment" | "insuffisant" | "conversion" | "offerteTerminee" | "themeTermine";

// 402 de /api/seance : la séance offerte est déjà faite et aucun Parcours
// n'est actif (décision de Régis du 27/10/2026, une seule séance offerte).
const seanceOfferteTerminee = (res: Response) => res.status === 402;

// Thème raconté en entier : le serveur ne renvoie pas de question, mais les
// thèmes qu'on peut raconter ensuite (16/12/2026).
type FinTheme = { theme: Theme; suite: Theme[] };
const finDeTheme = (data: { type?: string } & Partial<FinTheme>): FinTheme | null =>
  data.type === "theme_termine" && data.theme ? { theme: data.theme, suite: data.suite ?? [] } : null;

// Repli affiché si jamais la question n'a pas pu être récupérée du serveur
// (erreur réseau au chargement) — le serveur reste la source de vérité :
// fixe pour la toute première séance, générée dynamiquement ensuite.
const QUESTION_INITIALE_REPLI = "Quelle est la première maison dont vous vous souvenez ?";
const TITRE_SECTION_REPLI = "Racines et petite enfance";

// Petits carillons de démarrage/arrêt d'enregistrement (demande de Régis,
// 29/07/2026) — synthétisés au vol (deux notes sinusoïdales, enveloppe
// douce) plutôt qu'un fichier audio à héberger, pour rester léger et
// cohérent avec le reste de l'interface (jamais un bip strident).
function jouerCarillon(frequences: [number, number]) {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    frequences.forEach((freq, i) => {
      const debut = ctx.currentTime + i * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, debut);
      gain.gain.linearRampToValueAtTime(0.12, debut + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, debut + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(debut);
      osc.stop(debut + 0.4);
    });
    setTimeout(() => ctx.close(), 700);
  } catch {
    // Web Audio indisponible (navigateur ancien, contexte bloqué) — silence,
    // jamais bloquant pour l'enregistrement lui-même.
  }
}

// Do (C5) → Mi (E5) à l'ouverture de l'écoute, Mi → Do à la fermeture —
// même intervalle, sens inversé, pour que les deux se répondent.
const CARILLON_DEBUT: [number, number] = [523.25, 659.25];
const CARILLON_FIN: [number, number] = [659.25, 523.25];

// Durée d'enregistrement gardée après « J'ai fini de répondre » (cf. stopVoice).
const PROLONGATION_ENREGISTREMENT_MS = 900;

// Phrases affichées après quelques secondes sans reprise de parole —
// purement décoratif à ce stade (basé sur un minuteur, pas sur une vraie
// détection audio du silence). La vraie détection de silence reste un
// chantier séparé, non couvert par cette refonte de l'interface.
const PHRASES_SILENCE = [
  "Prenez votre temps.",
  "Les souvenirs viennent souvent après quelques secondes.",
  "Il n'y a aucune bonne réponse.",
  "Fermez les yeux si cela vous aide.",
];

const HAUTEURS_ONDE_GRANDE = [10, 22, 34, 48, 30, 44, 20, 38, 52, 28, 42, 16, 36, 24, 46, 18];

// Invitation plutôt qu'interrogation — retour du Révélateur du 24 juillet :
// "il manque LE détail qui fera que les gens oublieront qu'ils parlent à une
// IA". Choisie une fois par écran, pas recalculée à chaque rendu.
const INVITATIONS = [
  "Prenons quelques minutes pour retrouver ce souvenir.",
  "Je vais simplement vous écouter.",
  "Laissez venir ce qui vous vient, sans vous presser.",
];

// Approximation légère de l'idée "saisons du livre" (retour du 24 juillet) :
// une seule photo, mais la teinte du voile glisse doucement selon
// l'avancement dans le cycle des 17 sections — jamais nommée, jamais
// écrite. Pas encore de vraies photos saisonnières (idée plus large,
// à discuter séparément si elle mérite sa propre production photo).
const TEINTES_AMBIANCE = ["#EEF0DE", "#F7E9C7", "#F2DAB8", "#E6ECEF"];

function teinteAmbiance(pourcentageCouverture: number): string {
  const index = Math.min(3, Math.floor(pourcentageCouverture / 25));
  return TEINTES_AMBIANCE[index];
}

// État de l'autorisation micro, quand le navigateur sait le dire (Chrome,
// Safari récent, Firefox récent). "inconnu" ailleurs : on n'affiche alors rien.
function usePermissionMicro(): PermissionState | "inconnu" {
  const [etat, setEtat] = useState<PermissionState | "inconnu">("inconnu");
  useEffect(() => {
    let statut: PermissionStatus | null = null;
    const maj = () => statut && setEtat(statut.state);
    navigator.permissions
      ?.query({ name: "microphone" as PermissionName })
      .then((s) => {
        statut = s;
        maj();
        s.addEventListener("change", maj);
      })
      .catch(() => {});
    return () => statut?.removeEventListener("change", maj);
  }, []);
  return etat;
}

function IconeMicro({ souffle = false, className = "w-8 h-8" }: { souffle?: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} ${souffle ? "btn-icone-souffle" : ""}`}
    >
      <path d="M12 15a3.5 3.5 0 0 0 3.5-3.5V6a3.5 3.5 0 0 0-7 0v5.5A3.5 3.5 0 0 0 12 15Z" />
      <path d="M6.5 11.2V12a5.5 5.5 0 0 0 11 0v-.8" />
      <path d="M12 17.5V21" />
      <path d="M9 21h6" />
    </svg>
  );
}

function PanneauEnregistrement({ duree }: { duree: number }) {
  const minutes = Math.floor(duree / 60);
  const secondes = duree % 60;
  const chrono = `${minutes}:${secondes.toString().padStart(2, "0")}`;

  return (
    <div className="space-y-3">
      <div className="flex items-end justify-center gap-[5px] h-12" aria-hidden="true">
        {HAUTEURS_ONDE_GRANDE.map((h, i) => (
          <span
            key={i}
            className="w-[5px] rounded-full bg-petrole origin-bottom barre-onde-grande--active"
            style={{ height: `${h}px`, animationDelay: `${i * 0.09}s` }}
          />
        ))}
      </div>
      <p className="font-sans text-sm text-petrole font-medium tabular-nums">{chrono}</p>
      {finEnregistrementProche(duree) && (
        <p className="font-sans text-sm text-grege max-w-[320px] mx-auto" role="status">
          Dans deux minutes environ, l&apos;écoute s&apos;arrêtera d&apos;elle-même. Rien ne sera perdu&nbsp;: vous
          pourrez reprendre la parole pour continuer.
        </p>
      )}
    </div>
  );
}

// Le "chargement..." affiché en topbar peut être trompeur avant la première
// vraie compilation Typst (coûteuse, cf. lib/manuscrit.ts) : c'est une
// approximation à partir du nombre de mots, d'où le "~" permanent.
function BarreProgression({
  titreSection,
  pagesEstimees,
  pourcentageCouverture,
  modeInvite,
}: {
  titreSection: string | null;
  pagesEstimees: number | null;
  pourcentageCouverture: number;
  modeInvite?: boolean;
}) {
  return (
    <header
      className={`${modeInvite ? "" : "sticky top-0 z-20"} bg-papier/90 backdrop-blur-sm border-b border-sauge/50`}
    >
      <div className="max-w-2xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-4">
          <span className="font-display italic text-petrole text-lg whitespace-nowrap">Racontez-moi</span>
          {/* "Mon parcours" mène au vrai tableau de bord — pas montré avant
              conversion, pour ne pas exposer une page pensée pour un compte
              déjà engagé pendant l'essai gratuit. */}
          {!modeInvite && (
            <Link href="/tableau-de-bord" className="font-sans text-xs text-grege hover:text-encre transition-colors whitespace-nowrap">
              Mon parcours
            </Link>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right leading-tight">
            <p className="font-sans text-xs font-medium text-encre tabular-nums">
              {pagesEstimees !== null ? `~${pagesEstimees} page${pagesEstimees > 1 ? "s" : ""}` : "…"}
            </p>
            <p className="font-sans text-[11px] text-grege uppercase tracking-wide">{titreSection ?? "…"}</p>
          </div>
          <div className="w-16 h-[5px] rounded-full bg-sauge/50 overflow-hidden">
            <div
              className="h-full bg-petrole rounded-full transition-[width] duration-500"
              style={{ width: `${Math.max(4, pourcentageCouverture)}%` }}
            />
          </div>
        </div>
      </div>
    </header>
  );
}

// Message renvoyé par /api/seance (quota, séance introuvable, réponse non
// enregistrée, suite non préparée…) : on l'affiche tel quel plutôt qu'un
// « Une erreur s'est produite » indistinct — audit de clôture du 27/10/2026,
// constat I-4. Une panne réseau garde le message générique.
class ErreurServeur extends Error {}

async function erreurServeur(res: Response): Promise<Error> {
  const data = await res.json().catch(() => null);
  return typeof data?.error === "string" && data.error ? new ErreurServeur(data.error) : new Error();
}

function ZoneEcoute({
  eyebrow,
  question,
  valeur,
  setValeur,
  placeholder,
  isRecording,
  transcribing,
  dureeEnregistrement,
  onToggleVoice,
  ecrireForce,
  setEcrireForce,
  onContinuer,
  continuerLabel,
  continuerLoadingLabel,
  loading,
  silencePhrase,
  silenceVisible,
  pourcentageCouverture,
  error,
  onPasser,
  modeInvite,
}: {
  eyebrow: string;
  question: ReactNode;
  valeur: string;
  setValeur: Dispatch<SetStateAction<string>>;
  placeholder: string;
  isRecording: boolean;
  transcribing: boolean;
  dureeEnregistrement: number;
  onToggleVoice: () => void;
  ecrireForce: boolean;
  setEcrireForce: (v: boolean) => void;
  onContinuer: () => void;
  continuerLabel: string;
  continuerLoadingLabel: string;
  loading: boolean;
  silencePhrase: string;
  silenceVisible: boolean;
  pourcentageCouverture: number;
  error: string;
  // "Jamais forcer" — n'apparaît que sur la question d'ouverture (pas les
  // relances, qui sont déjà des suites personnalisées de ce que la personne
  // vient de dire, pas une question de la banque qu'on pourrait éviter).
  onPasser?: () => void;
  // Séance gratuite intégrée en bas de l'accueil (décision du 26/07/2026) —
  // ajoute la réassurance "sans carte" juste au-dessus du bouton, jamais
  // affichée dans la vraie séance (déjà payée à ce stade).
  modeInvite?: boolean;
}) {
  const montrerTexte = ecrireForce || valeur.trim().length > 0;
  const [invitation] = useState(() => INVITATIONS[Math.floor(Math.random() * INVITATIONS.length)]);
  const permissionMicro = usePermissionMicro();

  return (
    <div
      className={`stage min-h-[58vh] flex items-center justify-center px-6 py-16 ${isRecording ? "stage--recording" : ""}`}
      style={{ "--veil-tint": teinteAmbiance(pourcentageCouverture) } as React.CSSProperties}
    >
      <div className="stage-photo" aria-hidden="true" />
      <div className="stage-light" aria-hidden="true" />
      <div className="stage-photo-veil" aria-hidden="true" />
      <div className="stage-inner max-w-xl w-full text-center space-y-10">
        <div>
          <p className="stage-fade-in font-sans text-xs font-medium text-grege uppercase tracking-widest">{eyebrow}</p>
          <div className="stage-fade-in mt-4" style={{ animationDelay: "0.08s" }}>
            {question}
          </div>
        </div>

        {!montrerTexte ? (
          <div className="stage-fade-in mic-cta mt-16 space-y-5" style={{ animationDelay: "0.18s" }}>
            {/* Le grand micro est lui-même un bouton (17/10/2026) : c'est là qu'on
                appuie d'instinct. Même action que le bouton texte en dessous. */}
            <button
              type="button"
              onClick={onToggleVoice}
              disabled={transcribing}
              aria-label={isRecording ? "J'ai fini de répondre" : "Commencer à parler"}
              className={`mic-ring w-20 h-20 mx-auto rounded-full bg-blanc border flex items-center justify-center shadow-[0_1px_2px_rgba(36,34,32,0.06),0_8px_24px_-12px_rgba(36,34,32,0.2)] cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-petrole ${
                isRecording ? "mic-ring--recording border-petrole text-petrole" : "border-sauge text-petrole hover:border-petrole/50"
              }`}
            >
              <IconeMicro />
            </button>

            {isRecording ? (
              <div className="space-y-5">
                <p className="font-display italic text-xl text-petrole">Je vous écoute.</p>
                <PanneauEnregistrement duree={dureeEnregistrement} />
                <p className={`font-serif italic text-sm text-ambre min-h-[1.4em] silence-phrase ${silenceVisible ? "silence-phrase--visible" : ""}`}>
                  {silencePhrase}
                </p>
              </div>
            ) : transcribing ? (
              <p className="font-display italic text-xl text-petrole">Un instant, je transcris…</p>
            ) : (
              <p className="font-serif text-lg text-encre max-w-sm mx-auto">{invitation}</p>
            )}

            <div className="flex flex-col items-center gap-2.5">
              {!isRecording && !transcribing && (
                <p className="font-sans text-xs text-grege max-w-[280px]">
                  Parlez simplement comme vous parleriez à un proche.
                  <br />
                  Je m&apos;occupe du reste.
                  {modeInvite && (
                    <>
                      <br />
                      Sans carte, sans engagement.
                    </>
                  )}
                </p>
              )}
              <button
                onClick={onToggleVoice}
                disabled={transcribing}
                className={`inline-flex items-center gap-3 rounded-full font-sans font-medium text-[15px] px-8 py-3.5 border transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                  isRecording
                    ? "bg-petrole/10 border-petrole/40 text-petrole"
                    : "bg-blanc border-sauge text-petrole shadow-[0_1px_2px_rgba(36,34,32,0.05),0_6px_18px_-10px_rgba(36,34,32,0.25)] hover:border-petrole/50"
                }`}
              >
                {isRecording ? <span className="rec-dot" /> : <IconeMicro souffle className="w-4 h-4" />}
                {isRecording ? "J'ai fini de répondre" : transcribing ? "Transcription…" : "Commencer à parler"}
              </button>
              {/* Prévenir avant la fenêtre du navigateur (17/10/2026, repris
                  d'Eva / StoriedLife) : seulement si l'autorisation n'a pas
                  encore été donnée. */}
              {permissionMicro === "prompt" && !isRecording && !transcribing && (
                <p className="font-sans text-xs text-grege max-w-[300px]">
                  Votre appareil va vous demander la permission d&apos;utiliser le micro&nbsp;: choisissez
                  «&nbsp;Autoriser&nbsp;».
                </p>
              )}
              {!isRecording && !transcribing && (
                <button
                  onClick={() => setEcrireForce(true)}
                  className="font-sans text-[15px] text-encre underline decoration-sauge underline-offset-4 hover:decoration-grege transition-colors"
                >
                  ou écrire à la place
                </button>
              )}
              {onPasser && !isRecording && !transcribing && (
                <button
                  onClick={onPasser}
                  className="font-sans text-xs text-grege hover:text-encre transition-colors"
                >
                  Passer cette question
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="stage-fade-in space-y-4 text-left" style={{ animationDelay: "0.1s" }}>
            <textarea
              value={valeur}
              onChange={(e) => setValeur(e.target.value)}
              placeholder={placeholder}
              className="w-full min-h-[200px] bg-blanc/95 border border-sauge font-serif text-lg text-encre p-5 rounded-xl resize-none focus:outline-none focus:border-petrole placeholder:text-grege placeholder:text-base leading-relaxed"
              autoFocus
            />
            {isRecording && (
              <div className="flex justify-center">
                <PanneauEnregistrement duree={dureeEnregistrement} />
              </div>
            )}
            <div className="flex gap-3 justify-center flex-wrap pt-1">
              <button
                onClick={onToggleVoice}
                disabled={transcribing}
                className={`inline-flex items-center gap-2.5 rounded-full border font-sans text-[15px] px-6 py-3 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                  isRecording ? "border-petrole/40 bg-petrole/10 text-petrole" : "border-sauge bg-blanc text-grege hover:border-grege hover:text-encre"
                }`}
              >
                {isRecording && <span className="rec-dot" />}
                {isRecording ? "Arrêter l'écoute" : transcribing ? "Transcription…" : "Dicter à la voix"}
              </button>
              <button
                onClick={onContinuer}
                disabled={!valeur.trim() || loading || transcribing || isRecording}
                className="bg-encre text-blanc rounded-full font-sans font-medium px-7 py-3 hover:bg-[#3A3632] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {loading ? continuerLoadingLabel : continuerLabel}
              </button>
            </div>
            <p className="font-display italic text-sm text-grege text-center">Relisez et corrigez si besoin.</p>
          </div>
        )}
        {error && <p className="font-sans text-sm text-red-700">{error}</p>}
      </div>
    </div>
  );
}

export default function Seance({ modeInvite = false }: { modeInvite?: boolean } = {}) {
  const [phase, setPhase] = useState<Phase>("chargement");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [question, setQuestion] = useState(QUESTION_INITIALE_REPLI);
  const [titreSection, setTitreSection] = useState<string | null>(null);
  const [pagesEstimees, setPagesEstimees] = useState<number | null>(null);
  const [pourcentageCouverture, setPourcentageCouverture] = useState(0);
  const [reponse, setReponse] = useState("");
  const [relance, setRelance] = useState("");
  const [reponseRelance, setReponseRelance] = useState("");
  const [relance2, setRelance2] = useState("");
  const [reponseRelance2, setReponseRelance2] = useState("");
  const [fragment, setFragment] = useState("");
  const [fragmentId, setFragmentId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copie, setCopie] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [dureeEnregistrement, setDureeEnregistrement] = useState(0);
  const [ecrireForce, setEcrireForce] = useState(false);
  // "Pour qui racontez-vous ?" puis "Comment aimeriez-vous qu'on vous
  // appelle ?" — deux pseudo-questions posées une seule fois, après le
  // premier souvenir depuis le 17/12/2026 (avant, auparavant), sans
  // séance associée : leur réponse suit le circuit normal d'enregistrement/
  // transcription de la phase "question", mais est envoyée à un step API
  // dédié plutôt qu'à "relance" (cf. submitReponse).
  const [etapeSpeciale, setEtapeSpeciale] = useState<"pour_qui" | "prenom" | null>(null);
  const [themeChoisi, setThemeChoisi] = useState<Theme | null>(null);
  const [themeDemande, setThemeDemande] = useState<Theme | null>(null);
  const [finTheme, setFinTheme] = useState<FinTheme | null>(null);
  const [silencePhrase, setSilencePhrase] = useState("");
  const [silenceVisible, setSilenceVisible] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const tailleEnregistrementRef = useRef(0);
  const arretAutomatiqueRef = useRef<() => void>(() => {});
  const arretDemandeRef = useRef(false);
  const audioChunksRef = useRef<Blob[]>([]);
  const chronoRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const silenceCycleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const silenceIndexRef = useRef(0);
  const dureeSilenceReponseRef = useRef<number | null>(null);
  const dureeSilenceRelanceRef = useRef<number | null>(null);
  const dureeSilenceRelance2Ref = useRef<number | null>(null);
  const chunksRagRef = useRef<string[]>([]);
  const chunksRagRef2 = useRef<string[]>([]);
  const [phaseApresReprise, setPhaseApresReprise] = useState<Phase>("relance");
  // Chantier VOIX-CHOISIE : enregistrements de la séance gardés en mémoire
  // dans le navigateur uniquement, pour proposer à la fin d'en conserver un.
  // Jamais pour l'essai gratuit anonyme ni pour les pseudo-questions
  // (« Pour qui », « Prénom »), et seulement si l'interrupteur est actif.
  const garderVoixPossible = voixChoisieActive() && !modeInvite;
  const enregistrementsRef = useRef<Enregistrement[]>([]);
  const [enregistrementsSeance, setEnregistrementsSeance] = useState<Enregistrement[]>([]);
  const phaseRef = useRef<Phase>("chargement");
  const etapeSpecialeRef = useRef<"pour_qui" | "prenom" | null>(null);
  const sessionIdRef = useRef<string | null>(null);
  useEffect(() => {
    phaseRef.current = phase;
    etapeSpecialeRef.current = etapeSpeciale;
    sessionIdRef.current = sessionId;
  }, [phase, etapeSpeciale, sessionId]);

  // Voix d'un passage précédent restée sans choix (onglet rechargé avant la
  // fin, cf. lib/voix-locale.ts) : on le signale pour qu'elle ne se perde pas.
  const [voixEnAttente, setVoixEnAttente] = useState(false);
  useEffect(() => {
    if (!garderVoixPossible) return;
    (async () => {
      const { data: { user } } = await createClient().auth.getUser();
      if (user) setVoixEnAttente(await choixEnAttente(user.id));
    })();
  }, [garderVoixPossible]);

  useEffect(() => {
    (async () => {
      // Séance gratuite intégrée en bas de l'accueil (décision du
      // 26/07/2026) : aucun compte requis avant de commencer — une session
      // Supabase anonyme est ouverte en silence au premier chargement, avec
      // le même user_id conservé si elle se convertit en compte réel au
      // moment du paiement (cf. bouton "Continuer mon histoire" plus bas).
      if (modeInvite) {
        const supabase = createClient();
        const { data: { session: sessionAuth } } = await supabase.auth.getSession();
        if (!sessionAuth) {
          const { error: erreurAnonyme } = await supabase.auth.signInAnonymously();
          if (erreurAnonyme) {
            setError("Impossible de démarrer la séance gratuite. Veuillez réessayer.");
            setPhase("question");
            return;
          }
        }
      }
      try {
        const res = await fetch("/api/seance");
        const data = await res.json();
        const session = data.session as { id: string; transcript: { role: string; text: string }[] } | null;
        const t = session?.transcript ?? [];
        setTitreSection(data.titre_section ?? null);
        setPagesEstimees(data.progression?.pagesEstimees ?? null);
        setPourcentageCouverture(data.progression?.pourcentageCouverture ?? 0);
        if (session && t.length >= 4) {
          setSessionId(session.id);
          setReponse(t[0].text);
          setRelance(t[1].text);
          setReponseRelance(t[2].text);
          setRelance2(t[3].text);
          setPhaseApresReprise("relance2");
          setPhase("reprise");
        } else if (session && t.length >= 2) {
          setSessionId(session.id);
          setReponse(t[0].text);
          setRelance(t[1].text);
          setPhaseApresReprise("relance");
          setPhase("reprise");
        } else {
          // Pas de séance en cours : on en démarre une tout de suite pour
          // récupérer la vraie question (fixe en 1ère séance, générée
          // dynamiquement ensuite côté serveur) avant de l'afficher.
          try {
            const startRes = await fetch("/api/seance", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ step: "start" }),
            });
            if (seanceOfferteTerminee(startRes)) {
              setPhase("offerteTerminee");
              return;
            }
            if (!startRes.ok) throw new Error();
            const startData = await startRes.json();
            const fin = finDeTheme(startData);
            if (fin) {
              setFinTheme(fin);
              setPhase("themeTermine");
              return;
            }
            const etape = startData.type === "pour_qui" || startData.type === "prenom" ? startData.type : null;
            setEtapeSpeciale(etape);
            setSessionId(startData.session_id);
            setQuestion(startData.question ?? QUESTION_INITIALE_REPLI);
            setTitreSection(etape ? null : startData.titre_section ?? TITRE_SECTION_REPLI);
            setPagesEstimees(startData.progression?.pagesEstimees ?? null);
            setPourcentageCouverture(startData.progression?.pourcentageCouverture ?? 0);
          } catch {
            // Repli silencieux : la question par défaut s'affiche, et la
            // séance sera créée au moment de la première réponse (voir
            // submitReponse).
          }
          setPhase("question");
        }
      } catch {
        setPhase("question");
      }
    })();
  }, [modeInvite]);

  // Phrase de silence : purement décorative (minuteur, pas de vraie
  // détection audio) — apparaît une fois, ~6s après le début de
  // l'enregistrement, pour rassurer sans presser le narrateur.
  useEffect(() => {
    if (!isRecording) return;
    silenceTimerRef.current = setTimeout(() => {
      setSilencePhrase(PHRASES_SILENCE[silenceIndexRef.current % PHRASES_SILENCE.length]);
      silenceIndexRef.current += 1;
      setSilenceVisible(true);
      silenceCycleTimerRef.current = setTimeout(() => setSilenceVisible(false), 3600);
    }, 6000);
    return () => {
      if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
      if (silenceCycleTimerRef.current) clearTimeout(silenceCycleTimerRef.current);
      setSilenceVisible(false);
    };
  }, [isRecording]);

  const startVoice = useCallback(async (
    setter: Dispatch<SetStateAction<string>>,
    dureeSilenceRef: React.MutableRefObject<number | null>
  ) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      tailleEnregistrementRef.current = 0;
      arretDemandeRef.current = false;
      // Débit réduit (cf. lib/enregistrement.ts) : sans lui, une réponse de
      // plus de ~4 min 45 dépassait la limite d'envoi de Vercel et se perdait.
      const recorder = new MediaRecorder(stream, { audioBitsPerSecond: DEBIT_AUDIO_BPS });

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
          tailleEnregistrementRef.current += e.data.size;
          // Filet si le navigateur ignore le débit demandé.
          if (doitArreterEnregistrement(0, tailleEnregistrementRef.current)) arretAutomatiqueRef.current();
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (chronoRef.current) clearInterval(chronoRef.current);
        // Type réel du navigateur (passe de bout en bout du 20/11/2026) :
        // Safari enregistre en mp4, l'étiqueter « webm » risquait un refus
        // de la transcription sur iPhone.
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        const etape = phaseRef.current;
        if (
          garderVoixPossible &&
          !etapeSpecialeRef.current &&
          (etape === "question" || etape === "relance" || etape === "relance2")
        ) {
          // Type réel du navigateur (Safari enregistre en mp4) pour l'extrait
          // éventuellement conservé ; la transcription garde son envoi actuel.
          const enregistrement: Enregistrement = {
            blob: new Blob(audioChunksRef.current, { type: recorder.mimeType || "audio/webm" }),
            etape,
          };
          enregistrementsRef.current.push(enregistrement);
          if (sessionIdRef.current) void rangerEnregistrement(sessionIdRef.current, enregistrement);
        }
        setTranscribing(true);
        try {
          const form = new FormData();
          form.append("audio", blob, nomFichierAudio(blob.type));
          const res = await fetch("/api/transcribe", { method: "POST", body: form });
          if (!res.ok) throw new Error();
          const data = await res.json();
          // Rien d'audible (texte vide, cf. /api/transcribe) : on le dit
          // plutôt que d'insérer un mot inventé dans le récit.
          if (!data.text?.trim()) {
            setError(
              "Je n'ai rien entendu. Vérifiez que le micro est autorisé, rapprochez le téléphone de votre bouche, puis réessayez. Vous pouvez aussi écrire votre réponse."
            );
            return;
          }
          setter((prev) => (prev ? prev + " " + data.text : data.text));
          dureeSilenceRef.current = data.duree_silence_ms ?? null;
        } catch {
          setError("Erreur lors de la transcription. Veuillez réessayer.");
        } finally {
          setTranscribing(false);
        }
      };

      // Morceaux d'une seconde : la taille est suivie pendant l'enregistrement.
      recorder.start(1000);
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setDureeEnregistrement(0);
      let secondes = 0;
      chronoRef.current = setInterval(() => {
        secondes += 1;
        setDureeEnregistrement(secondes);
        if (doitArreterEnregistrement(secondes, tailleEnregistrementRef.current)) arretAutomatiqueRef.current();
      }, 1000);
      jouerCarillon(CARILLON_DEBUT);
    } catch (e) {
      // Messages pensés pour un public âgé (17/10/2026) : dire quoi faire, et
      // rappeler que l'écrit reste possible.
      const nom = e instanceof DOMException ? e.name : "";
      setError(
        nom === "NotFoundError"
          ? "Je ne trouve pas de micro sur cet appareil. Vous pouvez écrire votre réponse à la place."
          : "Je n'ai pas accès à votre micro. Touchez le petit cadenas à gauche de l'adresse du site, autorisez le micro, puis réessayez. Vous pouvez aussi écrire votre réponse."
      );
    }
  }, [garderVoixPossible]);

  // Test vocal du 31/10/2026 : la fin du dernier mot manquait (« souveu… »),
  // le bouton étant touché pendant la dernière syllabe. L'enregistrement
  // continue donc un court instant après le toucher ; « Transcription… »
  // s'affiche aussitôt (et bloque « Continuer »), et le carillon de fin ne
  // sonne qu'une fois le micro coupé, pour ne pas finir dans l'extrait.
  const stopVoice = useCallback(() => {
    const recorder = mediaRecorderRef.current;
    setIsRecording(false);
    setTranscribing(true);
    setTimeout(() => {
      if (recorder?.state === "recording") recorder.stop();
      jouerCarillon(CARILLON_FIN);
    }, PROLONGATION_ENREGISTREMENT_MS);
  }, []);

  // Arrêt automatique à 15 minutes ou près de la limite d'envoi (29/11/2026) :
  // même chemin que « J'ai fini de répondre », la réponse est transcrite.
  useEffect(() => {
    arretAutomatiqueRef.current = () => {
      if (arretDemandeRef.current || mediaRecorderRef.current?.state !== "recording") return;
      arretDemandeRef.current = true;
      stopVoice();
    };
  }, [stopVoice]);

  const reprendreSeance = () => {
    setEcrireForce(false);
    setPhase(phaseApresReprise);
  };

  const passerQuestion = async (changementTheme = false) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/seance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ step: "passer", session_id: sessionId, special: etapeSpeciale, changement_theme: changementTheme }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      const fin = finDeTheme(data);
      if (fin) {
        setFinTheme(fin);
        setPhase("themeTermine");
        return;
      }
      const prochaineEtape = data.type === "pour_qui" || data.type === "prenom" ? data.type : null;
      setEtapeSpeciale(prochaineEtape);
      setSessionId(data.session_id);
      setQuestion(data.question ?? QUESTION_INITIALE_REPLI);
      setTitreSection(prochaineEtape ? null : data.titre_section ?? TITRE_SECTION_REPLI);
      setPagesEstimees(data.progression?.pagesEstimees ?? null);
      setPourcentageCouverture(data.progression?.pourcentageCouverture ?? 0);
      setReponse("");
      setEcrireForce(false);
    } catch {
      setError("Une erreur s'est produite. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  };

  const recommencerSeance = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/seance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ step: "start", fresh: true }),
      });
      if (seanceOfferteTerminee(res)) {
        setPhase("offerteTerminee");
        return;
      }
      if (!res.ok) throw new Error();
      const data = await res.json();
      const fin = finDeTheme(data);
      if (fin) {
        setFinTheme(fin);
        setPhase("themeTermine");
        return;
      }
      const etape = data.type === "pour_qui" || data.type === "prenom" ? data.type : null;
      setEtapeSpeciale(etape);
      setSessionId(data.session_id);
      setQuestion(data.question ?? QUESTION_INITIALE_REPLI);
      setTitreSection(etape ? null : data.titre_section ?? TITRE_SECTION_REPLI);
      setPagesEstimees(data.progression?.pagesEstimees ?? null);
      setPourcentageCouverture(data.progression?.pourcentageCouverture ?? 0);
      setReponse("");
      setRelance("");
      setReponseRelance("");
      setRelance2("");
      setReponseRelance2("");
      setEcrireForce(false);
      setPhase("question");
    } catch {
      setError("Une erreur s'est produite. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  };

  const enregistrerTheme = async (theme: Theme) => {
    const res = await fetch("/api/compte/theme", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ theme }),
    });
    if (!res.ok) throw new Error();
  };

  // Thème choisi sur une carte de l'accueil, ou dans l'adresse
  // (« /?theme=amour ») : uniquement pour la séance offerte.
  useEffect(() => {
    if (!modeInvite) return;
    const dansAdresse = new URLSearchParams(window.location.search).get("theme");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture unique de l'adresse au chargement
    if (estTheme(dansAdresse)) setThemeDemande(dansAdresse);
    const surChoix = (e: Event) => {
      const t = (e as CustomEvent).detail;
      if (estTheme(t)) setThemeDemande(t);
    };
    window.addEventListener(EVENEMENT_THEME, surChoix);
    return () => window.removeEventListener(EVENEMENT_THEME, surChoix);
  }, [modeInvite]);

  const appliquerTheme = async (theme: Theme) => {
    setError("");
    try {
      const { data: { user } } = await createClient().auth.getUser();
      // Compte existant : son livre est déjà commencé, on ne change pas son
      // thème d'un simple clic sur l'accueil — il le fait chez lui.
      if (user && !user.is_anonymous) {
        window.location.href = "/tableau-de-bord#theme-livre-choix";
        return;
      }
      await enregistrerTheme(theme);
      setThemeChoisi(theme);
      // La question affichée n'est remplacée que si rien n'a été répondu, et
      // seulement si ce n'est pas déjà celle de la carte.
      const dejaDansTheme = question === (CARTES_THEMES.find((c) => c.theme === theme)?.question ?? QUESTION_INITIALE_REPLI);
      if (phase === "question" && !etapeSpeciale && sessionId && !reponse.trim() && !isRecording && !transcribing && !dejaDansTheme) {
        await passerQuestion(true);
      }
    } catch {
      setError("Votre choix n'a pas pu être enregistré. Veuillez réessayer.");
    }
  };

  // Appliqué une fois la séance chargée (la session anonyme existe alors).
  useEffect(() => {
    if (!themeDemande || phase === "chargement" || loading) return;
    const t = themeDemande;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- demande consommée une seule fois
    setThemeDemande(null);
    void appliquerTheme(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- appliquerTheme lit l'état courant au moment de la demande
  }, [themeDemande, phase, loading]);

  // Fin d'un thème : la personne choisit la suite.
  const poursuivreAvec = async (theme: Theme) => {
    setLoading(true);
    setError("");
    try {
      await enregistrerTheme(theme);
    } catch {
      setError("Votre choix n'a pas pu être enregistré. Veuillez réessayer.");
      setLoading(false);
      return;
    }
    await recommencerSeance();
  };

  const submitReponse = async () => {
    if (!reponse.trim()) return;
    setLoading(true);
    setError("");
    try {
      if (etapeSpeciale) {
        // Pas de relance IA pour ces pseudo-questions — juste
        // l'enregistrement de la réponse, puis enchaînement direct sur
        // l'étape suivante (cf. steps "pour_qui"/"prenom", app/api/seance/route.ts).
        const res = await fetch("/api/seance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ step: etapeSpeciale, reponse }),
        });
        if (seanceOfferteTerminee(res)) {
          setPhase("offerteTerminee");
          return;
        }
        if (!res.ok) throw new Error();
        const data = await res.json();
        const prochaineEtape = data.type === "pour_qui" || data.type === "prenom" ? data.type : null;
        setEtapeSpeciale(prochaineEtape);
        setSessionId(data.session_id);
        setQuestion(data.question ?? QUESTION_INITIALE_REPLI);
        setTitreSection(prochaineEtape ? null : data.titre_section ?? TITRE_SECTION_REPLI);
        setPagesEstimees(data.progression?.pagesEstimees ?? null);
        setPourcentageCouverture(data.progression?.pourcentageCouverture ?? 0);
        setReponse("");
        setEcrireForce(false);
        return;
      }

      let currentSessionId = sessionId;
      if (!currentSessionId) {
        const startRes = await fetch("/api/seance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ step: "start" }),
        });
        if (seanceOfferteTerminee(startRes)) {
          setPhase("offerteTerminee");
          return;
        }
        if (!startRes.ok) throw new Error();
        const startData = await startRes.json();
        currentSessionId = startData.session_id;
        setSessionId(currentSessionId);
      }

      const res = await fetch("/api/seance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          step: "relance",
          session_id: currentSessionId,
          reponse,
          duree_silence_ms: dureeSilenceReponseRef.current,
        }),
      });
      if (!res.ok) throw await erreurServeur(res);
      const data = await res.json();
      setRelance(data.relance);
      chunksRagRef.current = data.chunks_rag_utilises ?? [];
      setEcrireForce(false);
      setPhase("relance");
    } catch (e) {
      setError(e instanceof ErreurServeur ? e.message : "Une erreur s'est produite. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  };

  const submitRelance = async () => {
    if (!reponseRelance.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/seance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          step: "relance2",
          session_id: sessionId,
          reponseRelance,
          duree_silence_ms: dureeSilenceRelanceRef.current,
          chunks_rag_utilises: chunksRagRef.current,
        }),
      });
      if (!res.ok) throw await erreurServeur(res);
      const data = await res.json();
      setRelance2(data.relance);
      chunksRagRef2.current = data.chunks_rag_utilises ?? [];
      setEcrireForce(false);
      setPhase("relance2");
    } catch (e) {
      setError(e instanceof ErreurServeur ? e.message : "Une erreur s'est produite. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  };

  const submitRelance2 = async () => {
    if (!reponseRelance2.trim()) return;
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/seance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          step: "fragment",
          session_id: sessionId,
          reponseRelance2,
          duree_silence_ms: dureeSilenceRelance2Ref.current,
          chunks_rag_utilises: chunksRagRef2.current,
        }),
      });
      if (!res.ok) throw await erreurServeur(res);
      const data = await res.json();
      // Garde-fou (12/11/2026) : pas assez de matière, aucun souvenir créé.
      if (data.insuffisant) {
        enregistrementsRef.current = [];
        setPhase("insuffisant");
        return;
      }
      setFragment(data.fragment);
      setFragmentId(data.fragment_id ?? null);
      setEnregistrementsSeance([...enregistrementsRef.current]);
      enregistrementsRef.current = [];
      if (garderVoixPossible && sessionId && data.fragment_id) {
        const { data: { user } } = await createClient().auth.getUser();
        void lierAuPassage(sessionId, data.fragment_id, user?.id ?? null);
      }
      setPhase("fragment");
    } catch (e) {
      setError(e instanceof ErreurServeur ? e.message : "Une erreur s'est produite. Veuillez réessayer.");
    } finally {
      setLoading(false);
    }
  };

  const [redirectionPaiement, setRedirectionPaiement] = useState(false);

  // Séance gratuite intégrée : "Continuer mon histoire" ouvre directement le
  // paiement Stripe existant (client_reference_id = user.id, déjà en place
  // pour les comptes réels) — le user_id anonyme créé au chargement de la
  // séance devient le même user_id que celui de l'abonnement, sans rien à
  // migrer.
  const continuerVersPaiement = async () => {
    setRedirectionPaiement(true);
    setError("");
    try {
      const res = await fetch("/api/stripe/checkout", { method: "POST" });
      // Déjà payé (passe de bout en bout du 20/11/2026) : jamais un second
      // paiement, retour au tableau de bord.
      if (res.status === 409) {
        window.location.href = "/tableau-de-bord";
        return;
      }
      if (!res.ok) throw new Error();
      const data = await res.json();
      window.location.href = data.url;
    } catch {
      setError("Une erreur s'est produite. Veuillez réessayer.");
      setRedirectionPaiement(false);
    }
  };

  // Conversion du compte anonyme d'essai (trouvé le 23/09/2026, cf.
  // TRAVAIL-ID AUTH-ANONYME-CONVERSION) : sans email ni mot de passe, un
  // narrateur qui a payé perd définitivement l'accès à son parcours au
  // moindre changement d'appareil ou nettoyage du navigateur — jusqu'ici
  // rien ne le lui demandait jamais. supabase.auth.updateUser() sur la
  // session anonyme encore active convertit ce même utilisateur (même
  // user.id, cf. auth.users) en compte permanent — jamais un second
  // utilisateur, jamais de migration de données puisque rien ne change à
  // la clé étrangère user_id déjà posée sur fragments/sessions.
  //
  // Volontairement placée AVANT la redirection Stripe, pas après : après
  // paiement laisserait une fenêtre où l'argent est déjà engagé sans que
  // le compte soit protégé. Le mot de passe est actif immédiatement ; la
  // confirmation de l'email (même mécanisme que l'inscription classique,
  // cf. app/sign-in/page.tsx et app/auth/callback/route.ts) reste en
  // attente sans jamais bloquer la suite du parcours — la session en cours
  // n'est pas invalidée par un updateUser() non confirmé.
  const [convEmail, setConvEmail] = useState("");
  const [convPassword, setConvPassword] = useState("");
  const [convError, setConvError] = useState("");
  const [convLoading, setConvLoading] = useState(false);
  const [convEnvoyee, setConvEnvoyee] = useState(false);
  // Consentement art. 9 (passe de bout en bout du 20/11/2026) : la page
  // sujets-sensibles le promet à la création du compte ; la plupart des
  // comptes se créent ici, pas sur /sign-in.
  const [convConsentement, setConvConsentement] = useState(false);
  const [verificationCompte, setVerificationCompte] = useState(false);

  // Un compte déjà permanent (narrateur connecté qui rouvre l'essai gratuit
  // par curiosité, is_anonymous déjà false) saute directement au paiement,
  // exactement comme avant ce chantier — aucune régression du parcours déjà
  // authentifié.
  const demarrerConversion = async () => {
    if (verificationCompte) return;
    setVerificationCompte(true);
    setError("");
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    setVerificationCompte(false);
    if (user && !user.is_anonymous) {
      continuerVersPaiement();
      return;
    }
    setPhase("conversion");
  };

  const soumettreConversion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (convLoading) return; // anti double-soumission
    if (convPassword.length < 8) {
      setConvError("Mot de passe trop court (8 caractères minimum).");
      return;
    }
    if (!convConsentement) {
      setConvError("Cochez la case pour continuer.");
      return;
    }
    setConvLoading(true);
    setConvError("");
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser(
      { email: convEmail, password: convPassword, data: metadonneesConsentement() },
      { emailRedirectTo: `${window.location.origin}/auth/callback` }
    );
    setConvLoading(false);
    if (error) {
      // La session anonyme n'est jamais touchée par un échec ici : aucun
      // signOut, aucune création d'un second utilisateur pour contourner
      // l'erreur — l'utilisateur peut simplement corriger et réessayer.
      setConvError(messageErreurAuth(error.message));
      return;
    }
    setConvEnvoyee(true);
  };

  const copierFragment = async () => {
    try {
      await navigator.clipboard.writeText(fragment);
      setCopie(true);
      setTimeout(() => setCopie(false), 2500);
    } catch {
      setError("Impossible de copier automatiquement. Sélectionnez le texte manuellement.");
    }
  };

  return (
    <div>
      {phase !== "chargement" && (
        <BarreProgression
          titreSection={titreSection}
          pagesEstimees={pagesEstimees}
          pourcentageCouverture={pourcentageCouverture}
          modeInvite={modeInvite}
        />
      )}

      <div className="max-w-2xl mx-auto px-6 py-10 space-y-8">
        {/* Chargement initial — vérification d'une séance en cours */}
        {phase === "chargement" && (
          <p className="text-center font-sans text-sm text-grege">Un instant…</p>
        )}

        {/* Reprise d'une séance interrompue */}
        {phase === "reprise" && (
          <div className="text-center space-y-8">
            <h2 className="font-display font-normal text-2xl md:text-3xl text-encre leading-[1.3]">
              Vous avez une séance en cours, jamais terminée.
            </h2>
            <p className="font-serif text-lg text-grege">
              Voulez-vous la reprendre là où vous vous étiez arrêté, ou en commencer une nouvelle ?
            </p>
            <div className="flex gap-3 justify-center flex-wrap">
              <button
                onClick={recommencerSeance}
                disabled={loading}
                className="font-sans text-sm px-5 py-2.5 border border-grege text-grege hover:border-grege transition-colors disabled:opacity-40"
              >
                Recommencer à zéro
              </button>
              <button
                onClick={reprendreSeance}
                disabled={loading}
                className="bg-encre text-blanc rounded-full font-sans font-medium px-7 py-2.5 hover:bg-[#3A3632] transition-colors disabled:opacity-40"
              >
                Reprendre ma séance →
              </button>
            </div>
            {error && <p className="font-sans text-sm text-red-700">{error}</p>}
          </div>
        )}

        {voixEnAttente && phase !== "fragment" && (
          // Test du 31/10/2026 : le rappel passait inaperçu (petit texte gris
          // sur fond blanc) — désormais en couleur, avec un vrai bouton.
          <div className="bg-petrole text-blanc text-center px-5 py-5 mb-6 space-y-3" role="status">
            <p className="font-serif text-lg leading-relaxed">
              Votre voix vous attend&nbsp;: vous n&apos;avez pas encore dit si vous gardez un
              enregistrement de votre dernier passage.
            </p>
            <p className="font-sans text-sm text-blanc/80">Il reste sur cet appareil au plus une semaine.</p>
            <a
              href="/tableau-de-bord"
              className="inline-block bg-blanc text-encre font-sans text-base rounded-full px-6 py-3 min-h-12 hover:bg-papier transition-colors"
            >
              Choisir maintenant
            </a>
          </div>
        )}

        {/* Thème choisi sur l'accueil : rappelé, et toujours réversible. */}
        {themeChoisi && themeChoisi !== "vie" && phase === "question" && (
          <p className="mb-6 text-center font-sans text-base text-encre" role="status">
            Vous avez choisi&nbsp;: <strong className="font-semibold">{typographierFrancais(THEMES[themeChoisi].libelle)}</strong>.{" "}
            <button
              type="button"
              onClick={() => setThemeDemande("vie")}
              disabled={loading}
              className="text-petrole underline decoration-sauge underline-offset-4 hover:decoration-petrole"
            >
              Raconter toute ma vie plutôt
            </button>
          </p>
        )}

        {/* Thème raconté en entier (16/12/2026) : on propose la suite. */}
        {phase === "themeTermine" && finTheme && (
          <div className="text-center space-y-7 max-w-xl mx-auto">
            <h1 className="font-display font-normal text-2xl md:text-3xl text-encre leading-[1.3] text-balance">
              Vous avez fait le tour de ce chapitre.
            </h1>
            <p className="font-serif text-lg text-grege">
              Il n&apos;y a plus de nouvelle question sur «&nbsp;{typographierFrancais(THEMES[finTheme.theme].libelle)}&nbsp;».
              Vous pouvez regarder votre livre, ou continuer avec une autre partie de votre vie&nbsp;: elle s&apos;ajoutera
              au même livre.
            </p>
            <div className="flex flex-col gap-3">
              {finTheme.suite.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => poursuivreAvec(t)}
                  disabled={loading}
                  className="min-h-12 rounded-full border border-grege/40 bg-blanc px-6 py-3 font-sans text-base text-encre hover:border-petrole transition-colors disabled:opacity-40"
                >
                  {typographierFrancais(THEMES[t].libelle)}
                </button>
              ))}
            </div>
            <Link href="/mon-livre" className="inline-block bg-encre text-blanc rounded-full font-sans font-medium text-base px-8 py-3 hover:bg-[#3A3632] transition-colors">
              Voir mon livre →
            </Link>
            {error && <p className="font-sans text-sm text-red-700">{error}</p>}
          </div>
        )}

        {/* Phase 1 — Question initiale */}
        {phase === "question" && (
          <ZoneEcoute
            eyebrow={titreSection ? `Chapitre · ${titreSection}` : "Question du jour"}
            question={
              <h1 className="font-display font-normal text-3xl md:text-4xl text-encre leading-[1.28] text-balance">
                {typographierFrancais(question)}
              </h1>
            }
            valeur={reponse}
            setValeur={setReponse}
            placeholder="Prenez votre temps. Écrivez ou dictez à la voix."
            isRecording={isRecording}
            transcribing={transcribing}
            dureeEnregistrement={dureeEnregistrement}
            onToggleVoice={() => (isRecording ? stopVoice() : startVoice(setReponse, dureeSilenceReponseRef))}
            ecrireForce={ecrireForce}
            setEcrireForce={setEcrireForce}
            onContinuer={submitReponse}
            continuerLabel="Continuer →"
            continuerLoadingLabel="Un instant…"
            loading={loading}
            silencePhrase={silencePhrase}
            silenceVisible={silenceVisible}
            pourcentageCouverture={pourcentageCouverture}
            error={error}
            onPasser={() => passerQuestion()}
            modeInvite={modeInvite}
          />
        )}

        {/* Phase 2 — Première relance */}
        {phase === "relance" && (
          <ZoneEcoute
            eyebrow="Vous continuez de raconter"
            question={<p className="font-display italic text-xl md:text-2xl text-petrole text-balance">{typographierFrancais(relance)}</p>}
            valeur={reponseRelance}
            setValeur={setReponseRelance}
            placeholder="Continuez, prenez votre temps…"
            isRecording={isRecording}
            transcribing={transcribing}
            dureeEnregistrement={dureeEnregistrement}
            onToggleVoice={() => (isRecording ? stopVoice() : startVoice(setReponseRelance, dureeSilenceRelanceRef))}
            ecrireForce={ecrireForce}
            setEcrireForce={setEcrireForce}
            onContinuer={submitRelance}
            continuerLabel="Continuer →"
            continuerLoadingLabel="Un instant…"
            loading={loading}
            silencePhrase={silencePhrase}
            silenceVisible={silenceVisible}
            pourcentageCouverture={pourcentageCouverture}
            error={error}
          />
        )}

        {/* Phase 2bis — Seconde relance */}
        {phase === "relance2" && (
          <ZoneEcoute
            eyebrow="Vous continuez de raconter"
            question={<p className="font-display italic text-xl md:text-2xl text-petrole text-balance">{typographierFrancais(relance2)}</p>}
            valeur={reponseRelance2}
            setValeur={setReponseRelance2}
            placeholder="Continuez, prenez votre temps…"
            isRecording={isRecording}
            transcribing={transcribing}
            dureeEnregistrement={dureeEnregistrement}
            onToggleVoice={() => (isRecording ? stopVoice() : startVoice(setReponseRelance2, dureeSilenceRelance2Ref))}
            ecrireForce={ecrireForce}
            setEcrireForce={setEcrireForce}
            onContinuer={submitRelance2}
            continuerLabel="Terminer la séance →"
            continuerLoadingLabel="Composition en cours…"
            loading={loading}
            silencePhrase={silencePhrase}
            silenceVisible={silenceVisible}
            pourcentageCouverture={pourcentageCouverture}
            error={error}
          />
        )}

        {/* Phase 3 — Rituel de clôture */}
        {phase === "fragment" && (
          <div className="space-y-10">
            <p className="font-sans text-center text-sm text-grege tracking-wider uppercase">
              Voici ce que cette séance vient de créer
            </p>

            <div className="bg-papier border-l-2 border-grege pl-8 pr-4 py-6">
              <p className="font-display text-[19px] leading-[1.85] text-encre whitespace-pre-line">
                {fragment}
              </p>
            </div>

            {garderVoixPossible && fragmentId && (
              <ChoixVoix fragmentId={fragmentId} enregistrements={enregistrementsSeance} />
            )}

            <div className="text-center space-y-6">
              <p className="font-serif text-lg text-grege italic">
                Il reste toute une vie à raconter.
              </p>

              {/* Lisibilité (11/11/2026) : plus de choix « Ça me ressemble /
                  À revoir » — tout souvenir va dans le livre par défaut. */}
              <div className="bg-sauge/40 rounded-lg px-5 py-4 max-w-xl mx-auto space-y-1">
                <p className="font-sans text-base font-semibold text-petrole">
                  ✓ Ce souvenir est ajouté à votre livre.
                </p>
                <p className="font-sans text-[15px] text-encre/80 leading-relaxed">
                  {modeInvite
                    ? "Un détail vous revient plus tard ? Vous pourrez le compléter ou le corriger une fois votre compte créé."
                    : "Un détail vous revient plus tard ? Vous pourrez le compléter ou le corriger depuis votre tableau de bord."}
                </p>
              </div>

              <div className="flex gap-3 justify-center flex-wrap">
                <button
                  onClick={copierFragment}
                  className="border border-grege text-encre font-sans text-sm px-6 py-3 hover:border-grege transition-colors"
                >
                  {copie ? "Copié ✓" : "Copier le texte"}
                </button>
                {modeInvite ? (
                  <button
                    onClick={demarrerConversion}
                    disabled={verificationCompte}
                    className="inline-block bg-encre text-blanc rounded-full font-sans font-medium text-base px-8 py-3 hover:bg-[#3A3632] transition-colors disabled:opacity-40"
                  >
                    {verificationCompte ? "Un instant…" : "Continuer mon histoire →"}
                  </button>
                ) : (
                  <a
                    href="/tableau-de-bord"
                    className="inline-block bg-encre text-blanc rounded-full font-sans font-medium text-base px-8 py-3 hover:bg-[#3A3632] transition-colors"
                  >
                    Retour à mon parcours →
                  </a>
                )}
              </div>

              <p className="font-sans text-xs text-grege max-w-md mx-auto">
                {modeInvite
                  ? "Cette séance est déjà enregistrée. Continuez pour garder votre histoire et poursuivre le récit."
                  : "Cette séance est enregistrée dans votre parcours."}
              </p>
              {error && <p className="font-sans text-sm text-red-700">{error}</p>}
            </div>
          </div>
        )}

        {/* Garde-fou (12/11/2026) : réponses vides ou inaudibles — rien
            n'est ajouté au livre. Textes validés par Régis le 12/11/2026. */}
        {phase === "insuffisant" && (
          <div className="max-w-xl mx-auto space-y-6 text-center">
            <h2 className="font-display font-normal text-2xl md:text-3xl text-encre leading-[1.3]">
              Nous n&apos;avons pas assez entendu pour écrire ce souvenir.
            </h2>
            <p className="font-sans text-[18px] text-encre leading-relaxed">
              Rien n&apos;a été ajouté à votre livre. Ce n&apos;est pas grave&nbsp;: cela arrive quand le micro capte mal,
              ou quand le souvenir ne vient pas encore.
            </p>
            <p className="font-sans text-base italic text-encre/80 leading-relaxed">
              Astuce&nbsp;: parlez près du téléphone, dans un endroit calme. Vous pouvez aussi écrire au lieu de parler.
            </p>
            <div className="flex gap-3 justify-center flex-wrap pt-2">
              <button
                onClick={recommencerSeance}
                disabled={loading}
                className="inline-flex items-center justify-center min-h-12 bg-encre text-blanc rounded-full font-sans font-semibold text-base px-8 py-3 hover:bg-[#3A3632] transition-colors disabled:opacity-40"
              >
                {loading ? "Un instant…" : "Recommencer une séance"}
              </button>
              {!modeInvite && (
                <a
                  href="/tableau-de-bord"
                  className="inline-flex items-center justify-center min-h-12 bg-blanc border border-encre text-encre rounded-full font-sans font-semibold text-base px-8 py-3 hover:bg-papier transition-colors"
                >
                  Retour à mon parcours
                </a>
              )}
            </div>
            {error && <p className="font-sans text-base text-red-700">{error}</p>}
          </div>
        )}

        {/* Séance offerte déjà faite, sans Parcours actif (27/10/2026) :
            même suite que la fin de l'essai — compte, puis paiement. */}
        {phase === "offerteTerminee" && (
          <div className="text-center space-y-6 max-w-md mx-auto">
            <h2 className="font-display font-normal text-2xl md:text-3xl text-encre leading-[1.3]">
              Votre séance offerte est faite.
            </h2>
            <p className="font-serif text-lg text-grege">
              Votre premier souvenir est enregistré. Pour poursuivre le récit, séance après séance,
              jusqu&apos;au livre relié, continuez avec Racontez-moi.
            </p>
            <button
              onClick={demarrerConversion}
              disabled={verificationCompte}
              className="inline-block bg-encre text-blanc rounded-full font-sans font-medium text-base px-8 py-3 hover:bg-[#3A3632] transition-colors disabled:opacity-40"
            >
              {verificationCompte ? "Un instant…" : "Continuer mon histoire →"}
            </button>
            {error && <p className="font-sans text-sm text-red-700">{error}</p>}
          </div>
        )}

        {/* Phase 3bis — Conversion du compte anonyme avant le paiement (essai
            gratuit uniquement) : "sans compte, sans carte" reste vrai jusque-là ;
            cette étape n'intervient qu'au moment où le narrateur décide de
            continuer vers l'offre payante. */}
        {phase === "conversion" && (
          <div className="text-center space-y-8 max-w-sm mx-auto">
            {!convEnvoyee ? (
              <>
                <h2 className="font-display font-normal text-2xl md:text-3xl text-encre leading-[1.3]">
                  Pour garder votre histoire
                </h2>
                <p className="font-serif text-lg text-grege">
                  Un accès à vous, pour la retrouver à tout moment — même depuis un autre appareil.
                </p>
                <form onSubmit={soumettreConversion} className="space-y-4 text-left">
                  <div>
                    <label className="font-sans text-sm text-encre block mb-1.5">Adresse email</label>
                    <input
                      type="email"
                      value={convEmail}
                      onChange={(e) => setConvEmail(e.target.value)}
                      inputMode="email"
                      autoComplete="email"
                      placeholder="votre@email.fr"
                      required
                      className="w-full border border-grege bg-white text-encre px-4 py-3 font-sans text-base focus:outline-none focus:border-petrole transition-colors"
                    />
                  </div>
                  <div>
                    <label className="font-sans text-sm text-encre block mb-1.5">Mot de passe</label>
                    <input
                      type="password"
                      value={convPassword}
                      onChange={(e) => setConvPassword(e.target.value)}
                      autoComplete="new-password"
                      placeholder="Choisissez un mot de passe (8 car. min.)"
                      required
                      className="w-full border border-grege bg-white text-encre px-4 py-3 font-sans text-base focus:outline-none focus:border-petrole transition-colors"
                    />
                  </div>
                  <CaseConsentement coche={convConsentement} onChange={setConvConsentement} />
                  {convError && <p className="font-sans text-sm text-red-600">{convError}</p>}
                  <button
                    type="submit"
                    disabled={convLoading || !convEmail || convPassword.length < 8 || !convConsentement}
                    className="w-full bg-encre text-blanc rounded-full font-sans font-medium text-base py-3.5 hover:bg-[#3A3632] transition-colors disabled:opacity-40"
                  >
                    {convLoading ? "Un instant…" : "Continuer →"}
                  </button>
                </form>
              </>
            ) : (
              <>
                <h2 className="font-display font-normal text-2xl md:text-3xl text-encre leading-[1.3]">
                  Votre accès est prêt.
                </h2>
                <p className="font-serif text-lg text-grege">
                  Un email de confirmation vous a été envoyé — vous pouvez continuer dès maintenant, et le
                  confirmer quand vous le souhaitez.
                </p>
                <button
                  onClick={continuerVersPaiement}
                  disabled={redirectionPaiement}
                  className="inline-block bg-encre text-blanc rounded-full font-sans font-medium text-base px-8 py-3 hover:bg-[#3A3632] transition-colors disabled:opacity-40"
                >
                  {redirectionPaiement ? "Un instant…" : "Continuer vers le paiement →"}
                </button>
                {error && <p className="font-sans text-sm text-red-700">{error}</p>}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
