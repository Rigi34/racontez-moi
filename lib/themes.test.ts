import { describe, expect, it } from "vitest";
import { estTheme, sectionsDuTheme, SECTIONS_THEME_SEUL, THEMES } from "./themes";
import { SECTIONS_APRES_OUVERTURE } from "./banque-questions";

describe("thèmes du livre", () => {
  it("reconnaît les thèmes connus seulement", () => {
    expect(estTheme("metier")).toBe(true);
    expect(estTheme("toString")).toBe(false);
    expect(estTheme(null)).toBe(false);
  });
  it("toute la vie = aucune restriction", () => {
    expect(sectionsDuTheme("vie")).toBeNull();
    expect(sectionsDuTheme(null)).toBeNull();
    expect(sectionsDuTheme("inconnu")).toBeNull();
  });
  it("chaque thème ne cite que des sections existantes", () => {
    for (const t of Object.values(THEMES)) for (const s of t.sections ?? []) expect([...SECTIONS_APRES_OUVERTURE, ...SECTIONS_THEME_SEUL]).toContain(s);
    for (const s of SECTIONS_THEME_SEUL) expect(SECTIONS_APRES_OUVERTURE).not.toContain(s);
  });
});
