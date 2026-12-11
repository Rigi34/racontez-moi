import { describe, it, expect } from "vitest";
import { SYSTEM_FRAGMENT } from "./prompts";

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
