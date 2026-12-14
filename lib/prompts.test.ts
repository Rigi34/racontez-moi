import { describe, it, expect } from "vitest";
import { SYSTEM_FRAGMENT, construireSystemRelance, echangePourRelance } from "./prompts";

// Garde-fou contre une régression des règles de fidélité (16/11/2026).
describe("SYSTEM_FRAGMENT — fidélité", () => {
  it("les détails des questions ne sont pas des faits", () => {
    expect(SYSTEM_FRAGMENT).toContain("un détail qui n'apparaît que dans une question");
  });
  it("garde les liens de parenté nommés", () => {
    expect(SYSTEM_FRAGMENT).toContain("Garde les liens de parenté");
  });
  it("n'allonge jamais en inventant quand la matière est mince", () => {
    expect(SYSTEM_FRAGMENT).toContain("ne jamais allonger en inventant");
  });
  it("conserve le signal de matière insuffisante", () => {
    expect(SYSTEM_FRAGMENT).toContain("MATIERE_INSUFFISANTE");
  });
});

describe("SYSTEM_FRAGMENT — naturel (11/12/2026)", () => {
  it("interdit d'ajouter pensées, émotions et images", () => {
    expect(SYSTEM_FRAGMENT).toContain("N'ajoute ni pensée, ni émotion, ni image");
    expect(SYSTEM_FRAGMENT).not.toMatch(/écrivain|littéraire/);
  });
  it("laisse au présent ce qui est vrai aujourd'hui", () => {
    expect(SYSTEM_FRAGMENT).toContain("encore aujourd'hui reste au présent");
  });
  it("n'impose plus de longueur minimale", () => {
    expect(SYSTEM_FRAGMENT).not.toMatch(/150 (à|mots)/);
  });
  it("garde le sens des réponses que la question éclaire", () => {
    expect(SYSTEM_FRAGMENT).toContain("Le lecteur ne verra pas les questions");
  });
});

describe("relances (11/12/2026)", () => {
  it("transmet la question posée et tout l'échange", () => {
    expect(
      echangePourRelance("Quel objet gardez-vous ?", [
        { role: "narrateur", text: "Une montre." },
        { role: "relance", text: "À qui était-elle ?" },
        { role: "narrateur", text: "À mon père." },
      ])
    ).toContain("Question posée : Quel objet gardez-vous ?\n\nRéponse : Une montre.\n\nRelance posée : À qui était-elle ?\n\nRéponse : À mon père.");
  });
  it("demande un autre début pour la seconde relance", () => {
    const n = { role: "narrateur", text: "Une montre." };
    expect(echangePourRelance("Quel objet ?", [n])).toBe("Question posée : Quel objet ?\n\nRéponse : Une montre.");
    expect(echangePourRelance("Quel objet ?", [n, { role: "relance", text: "Qu'est-ce que vous en faisiez ?" }, n])).toContain("« Qu'est-ce que »");
  });
  it("ne demande plus de détail supposé", () => {
    expect(construireSystemRelance([])).toContain("Ne suppose rien");
    expect(construireSystemRelance([])).not.toContain("probable");
    expect(construireSystemRelance([])).toContain("n'interroge jamais le drame");
  });
});
