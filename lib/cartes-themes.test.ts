import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CARTES_THEMES } from "./cartes-themes";
import { THEMES, sectionsDuTheme } from "./themes";

const lignes = readFileSync("scripts/data/banque-205-questions.md", "utf-8").split("\n");

describe("cartes des livres à thème (accueil)", () => {
  it("une carte par thème, sauf « toute la vie »", () => {
    expect(CARTES_THEMES.map((c) => c.theme).sort()).toEqual(Object.keys(THEMES).filter((t) => t !== "vie").sort());
  });
  it("chaque question affichée existe, dans une section du thème", () => {
    for (const c of CARTES_THEMES) {
      const ligne = lignes.find((l) => l.endsWith(`] ${c.question}`));
      expect(ligne, c.question).toBeDefined();
      expect(sectionsDuTheme(c.theme)).toContain(ligne!.match(/\[([A-S])\./)![1]);
    }
  });
  it("chaque photo est là", () => {
    for (const c of CARTES_THEMES) expect(existsSync(`public/themes/${c.theme}.webp`)).toBe(true);
  });
});
