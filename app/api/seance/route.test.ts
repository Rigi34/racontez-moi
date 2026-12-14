import { describe, it, expect, vi, beforeEach } from "vitest";

// Audit de clôture du 27/10/2026, constat B-5 : les écritures qui portent le
// récit ne doivent plus échouer en silence. Ces tests couvrent l'étape
// "fragment" (souvenir composé), la plus coûteuse à perdre.
const {
  getUserMock,
  sessionLueMock,
  sessionsUpdateMock,
  fragmentsSingleMock,
  toursInsertMock,
  anthropicCreateMock,
  abonnementLuMock,
  nombreFragmentsMock,
  sessionsInsertMock,
  sessionsRecentesMock,
} = vi.hoisted(() => ({
  sessionsRecentesMock: vi.fn(),
  abonnementLuMock: vi.fn(),
  nombreFragmentsMock: vi.fn(),
  sessionsInsertMock: vi.fn(),
  getUserMock: vi.fn(),
  anthropicCreateMock: vi.fn(),
  sessionLueMock: vi.fn(),
  sessionsUpdateMock: vi.fn(),
  fragmentsSingleMock: vi.fn(),
  toursInsertMock: vi.fn(),
}));

vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: vi.fn(),
}));

vi.mock("@anthropic-ai/sdk", () => ({
  default: class {
    messages = { create: anthropicCreateMock };
  },
}));

// Lecture de sessions : chaîne eq/not/order/limit quelconque terminée par
// maybeSingle (séance en cours, ou dernière séance close pour le contexte).
function chaineLecture() {
  const chaine: Record<string, unknown> = { maybeSingle: sessionLueMock };
  for (const m of ["eq", "not", "order", "limit", "gte"]) chaine[m] = () => chaine;
  // Lecture directe (await sans maybeSingle) : séances en cours récentes,
  // contrôle anti-doublon (16/11/2026).
  chaine.then = (ok: (v: unknown) => unknown, ko?: (e: unknown) => unknown) =>
    Promise.resolve(sessionsRecentesMock()).then(ok, ko);
  return chaine;
}

vi.mock("@/utils/supabase/server", () => ({
  createClient: vi.fn(() => ({
    auth: { getUser: getUserMock },
    rpc: vi.fn(),
    from: vi.fn((table: string) => {
      if (table === "sessions") {
        return {
          select: chaineLecture,
          update: (valeurs: unknown) => ({ eq: () => sessionsUpdateMock(valeurs) }),
          insert: () => ({ select: () => ({ single: sessionsInsertMock }) }),
        };
      }
      if (table === "fragments") {
        return {
          insert: () => ({ select: () => ({ single: fragmentsSingleMock }) }),
          select: () => ({ eq: nombreFragmentsMock }),
        };
      }
      if (table === "tours_conversation") return { insert: toursInsertMock };
      if (table === "abonnements") return { select: () => ({ eq: () => ({ maybeSingle: abonnementLuMock }) }) };
      throw new Error(`Table inattendue dans le mock: ${table}`);
    }),
  })),
}));

vi.mock("@/lib/rate-limit", () => ({ verifierQuotaNarrateur: vi.fn().mockResolvedValue(true) }));
vi.mock("@/lib/banque-questions", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/banque-questions")>()),
  prochaineQuestionBanque: vi.fn().mockResolvedValue(null),
  titreSection: vi.fn().mockResolvedValue(null),
}));
vi.mock("@/lib/progression", () => ({ calculerProgression: vi.fn().mockResolvedValue(null) }));
vi.mock("@/lib/embeddings", () => ({ embedText: vi.fn().mockResolvedValue(null) }));
vi.mock("@/lib/retrieval", () => ({ retrieverTechniques: vi.fn().mockResolvedValue([]) }));
const { composerFragmentMock } = vi.hoisted(() => ({ composerFragmentMock: vi.fn() }));
vi.mock("@/lib/redaction", () => ({
  composerFragment: composerFragmentMock,
  genererResumeSession: vi.fn().mockResolvedValue("Résumé."),
}));
vi.mock("@/lib/themes", () => ({ lireTheme: vi.fn().mockResolvedValue("vie"), sectionsDuTheme: vi.fn().mockReturnValue(null) }));
vi.mock("@/lib/profil-narrateur", () => ({
  lireProfil: vi.fn().mockResolvedValue(null),
  resumerProfilPourPrompt: vi.fn(),
  mettreAJourProfil: vi.fn().mockResolvedValue(undefined),
  lirePourQui: vi.fn(),
  enregistrerPourQui: vi.fn(),
  lirePrenom: vi.fn(),
  enregistrerPrenom: vi.fn(),
  extrairePrenom: vi.fn().mockResolvedValue(""),
}));

const { POST } = await import("./route");

const TRANSCRIPT = [
  { role: "narrateur", text: "Le figuier de la cour." },
  { role: "relance", text: "Qui s'en occupait ?" },
  { role: "narrateur", text: "Mon grand-père." },
  { role: "relance", text: "Que vous disait-il ?" },
];

function requeteFragment() {
  return new Request("http://localhost/api/seance", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ step: "fragment", session_id: "s-1", reponseRelance2: "De ne jamais cueillir trop tôt." }),
  }) as unknown as Parameters<typeof POST>[0];
}

beforeEach(() => {
  vi.clearAllMocks();
  getUserMock.mockResolvedValue({ data: { user: { id: "user-1" } } });
  sessionLueMock.mockResolvedValue({
    data: { id: "s-1", transcript: TRANSCRIPT, status: "in_progress", question_ouverture: null, section_ouverture: "A" },
  });
  sessionsUpdateMock.mockResolvedValue({ error: null });
  fragmentsSingleMock.mockResolvedValue({ data: { id: "frag-1" }, error: null });
  toursInsertMock.mockResolvedValue({ error: null });
  abonnementLuMock.mockResolvedValue({ data: null });
  nombreFragmentsMock.mockResolvedValue({ count: 0 });
  sessionsInsertMock.mockResolvedValue({ data: { id: "s-nouvelle" }, error: null });
  composerFragmentMock.mockResolvedValue("Le souvenir composé.");
});

describe("POST /api/seance — étape fragment", () => {
  // Garde-fou du 12/11/2026 : réponses vides ou inaudibles.
  it("ne crée aucun souvenir quand il n'y a pas assez de matière", async () => {
    const { MatiereInsuffisante } = await import("@/lib/garde-fou");
    composerFragmentMock.mockRejectedValueOnce(new MatiereInsuffisante());

    const res = await POST(requeteFragment());

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ insuffisant: true });
    expect(fragmentsSingleMock).not.toHaveBeenCalled();
    expect(sessionsUpdateMock).toHaveBeenLastCalledWith(expect.objectContaining({ status: "passee" }));
  });

  it("enregistre le souvenir et clôt la séance", async () => {
    const res = await POST(requeteFragment());

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ fragment: "Le souvenir composé.", fragment_id: "frag-1" });
    expect(sessionsUpdateMock).toHaveBeenLastCalledWith(expect.objectContaining({ status: "completed" }));
  });

  it("répond 500 sans clore la séance si le souvenir n'a pas pu être enregistré", async () => {
    fragmentsSingleMock.mockResolvedValue({ data: null, error: { message: "connexion perdue" } });

    const res = await POST(requeteFragment());

    expect(res.status).toBe(500);
    expect(sessionsUpdateMock).not.toHaveBeenCalledWith(expect.objectContaining({ status: "completed" }));
  });

  it("répond 500 avant toute rédaction si la réponse du narrateur n'a pas pu être sauvegardée", async () => {
    sessionsUpdateMock.mockResolvedValueOnce({ error: { message: "connexion perdue" } });

    const res = await POST(requeteFragment());

    expect(res.status).toBe(500);
    expect(fragmentsSingleMock).not.toHaveBeenCalled();
  });

  it("renvoie le souvenir même si la clôture échoue (il est déjà enregistré)", async () => {
    sessionsUpdateMock
      .mockResolvedValueOnce({ error: null })
      .mockResolvedValueOnce({ error: { message: "connexion perdue" } });

    const res = await POST(requeteFragment());

    expect(res.status).toBe(200);
    expect((await res.json()).fragment_id).toBe("frag-1");
  });
});

function requeteRelance2() {
  return new Request("http://localhost/api/seance", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ step: "relance2", session_id: "s-1", reponseRelance: "Mon grand-père." }),
  }) as unknown as Parameters<typeof POST>[0];
}

// Constat I-4 (erreur « relance2 ») : une panne Anthropic remontait en
// exception nue ; le narrateur voyait le même message que pour un quota.
describe("POST /api/seance — étape relance2", () => {
  beforeEach(() => {
    sessionLueMock.mockResolvedValue({
      data: { id: "s-1", transcript: TRANSCRIPT.slice(0, 2), status: "in_progress", question_est_nucleaire: false },
    });
  });

  it("renvoie la deuxième relance", async () => {
    anthropicCreateMock.mockResolvedValue({ content: [{ type: "text", text: " Que vous disait-il ? " }] });

    const res = await POST(requeteRelance2());

    expect(res.status).toBe(200);
    expect((await res.json()).relance).toBe("Que vous disait-il ?");
  });

  it("répond 502 avec un message clair si Anthropic échoue, la réponse étant déjà sauvegardée", async () => {
    anthropicCreateMock.mockRejectedValue(new Error("overloaded_error"));

    const res = await POST(requeteRelance2());

    expect(res.status).toBe(502);
    expect((await res.json()).error).toMatch(/bien enregistrée/);
    expect(sessionsUpdateMock).toHaveBeenCalledTimes(1);
  });
});

function requeteStart() {
  return new Request("http://localhost/api/seance", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ step: "start" }),
  }) as unknown as Parameters<typeof POST>[0];
}

// Constat I-5, décision de Régis du 27/10/2026 : une seule séance offerte.
describe("POST /api/seance — étape start, séance offerte", () => {
  beforeEach(() => {
    sessionLueMock.mockResolvedValue({ data: null });
    sessionsRecentesMock.mockReturnValue({ data: [] });
  });

  it("ouvre la première séance d'un compte sans Parcours", async () => {
    const res = await POST(requeteStart());

    expect(res.status).toBe(200);
    expect((await res.json()).session_id).toBe("s-nouvelle");
  });

  it("refuse une deuxième séance (402) à un compte sans Parcours qui a déjà un souvenir", async () => {
    nombreFragmentsMock.mockResolvedValue({ count: 1 });

    const res = await POST(requeteStart());

    expect(res.status).toBe(402);
    expect((await res.json()).code).toBe("seance_offerte_terminee");
    expect(sessionsInsertMock).not.toHaveBeenCalled();
  });

  it("ouvre une nouvelle séance pour un Parcours actif, quel que soit le nombre de souvenirs", async () => {
    nombreFragmentsMock.mockResolvedValue({ count: 12 });
    abonnementLuMock.mockResolvedValue({ data: { status: "active" } });

    const res = await POST(requeteStart());

    expect(res.status).not.toBe(402);
    expect(sessionsInsertMock).toHaveBeenCalled();
  });

  it("laisse reprendre une séance en cours même sans Parcours", async () => {
    nombreFragmentsMock.mockResolvedValue({ count: 1 });
    sessionLueMock.mockResolvedValue({
      data: { id: "s-1", transcript: [], question_ouverture: "Q ?", section_ouverture: "A" },
    });

    const res = await POST(requeteStart());

    expect(res.status).toBe(200);
    expect((await res.json()).session_id).toBe("s-1");
  });
});

// Séances laissées en plan et doublons (16/11/2026).
describe("POST /api/seance — étape start, reprise et doublons", () => {
  function requete(corps: object) {
    return new Request("http://localhost/api/seance", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(corps),
    }) as unknown as Parameters<typeof POST>[0];
  }
  const ilYa = (heures: number) => new Date(Date.now() - heures * 3600_000).toISOString();

  beforeEach(() => {
    sessionsUpdateMock.mockReset().mockResolvedValue({ error: null });
    sessionsInsertMock.mockReset().mockResolvedValue({ data: { id: "s-nouvelle" }, error: null });
    sessionsRecentesMock.mockReturnValue({ data: [] });
    nombreFragmentsMock.mockResolvedValue({ count: 0 });
    abonnementLuMock.mockResolvedValue({ data: { status: "active" } });
  });

  it("reprend une séance commencée il y a moins de 24 h", async () => {
    sessionLueMock.mockResolvedValue({ data: { id: "s-hier", started_at: ilYa(3), question_ouverture: "Q ?", section_ouverture: "B" } });
    const res = await POST(requete({ step: "start" }));
    expect((await res.json()).session_id).toBe("s-hier");
    expect(sessionsInsertMock).not.toHaveBeenCalled();
  });

  it("au-delà de 24 h : classe l'ancienne « passee » et propose une nouvelle séance", async () => {
    sessionLueMock.mockResolvedValue({ data: { id: "s-vieille", started_at: ilYa(30), question_ouverture: "Q ?", section_ouverture: "B" } });
    const res = await POST(requete({ step: "start" }));
    expect(sessionsUpdateMock).toHaveBeenCalledWith(expect.objectContaining({ status: "passee" }));
    expect((await res.json()).session_id).toBe("s-nouvelle");
  });

  it("« Recommencer » classe l'ancienne séance « passee », jamais « completed »", async () => {
    sessionLueMock.mockResolvedValue({ data: { id: "s-abandon", started_at: ilYa(1), question_ouverture: "Q ?", section_ouverture: "B" } });
    await POST(requete({ step: "start", fresh: true }));
    expect(sessionsUpdateMock).toHaveBeenCalledWith(expect.objectContaining({ status: "passee" }));
    expect(sessionsUpdateMock).not.toHaveBeenCalledWith(expect.objectContaining({ status: "completed" }));
  });

  it("doublon : garde la séance créée juste avant et classe la nouvelle « passee »", async () => {
    sessionLueMock.mockResolvedValue({ data: null });
    sessionsRecentesMock.mockReturnValue({ data: [{ id: "s-premiere", started_at: ilYa(0), question_ouverture: "Q1 ?" }, { id: "s-nouvelle" }] });
    const res = await POST(requete({ step: "start" }));
    const corps = await res.json();
    expect(corps.session_id).toBe("s-premiere");
    expect(corps.question).toBe("Q1 ?");
    expect(sessionsUpdateMock).toHaveBeenCalledWith(expect.objectContaining({ status: "passee" }));
  });
});
