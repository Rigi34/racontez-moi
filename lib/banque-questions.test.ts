import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { choisirQuestion, choisirSection, questionDansLOrdre, SECTIONS_APRES_OUVERTURE, type QuestionBanque } from "./banque-questions";

// La vraie banque, pour vérifier un parcours entier.
const banque: QuestionBanque[] = readFileSync("scripts/data/banque-205-questions.md", "utf-8")
  .split("\n")
  .flatMap((ligne) => {
    const m = ligne.match(/^(\d+)\.\s\[([A-Q])\.\s([^\]]+)\]\s(?:\[N\]\s)?(.+)$/);
    return m
      ? [{ numero: Number(m[1]), section: m[2], titre_section: m[3], texte: m[4], est_nucleaire: ligne.includes("] [N] ") }]
      : [];
  })
  .filter((q) => q.numero !== 3);
const totaux = new Map<string, number>();
for (const q of banque) totaux.set(q.section, (totaux.get(q.section) ?? 0) + 1);

function parcourir(n: number, parSection = new Map<string, Set<string>>()) {
  const posees: QuestionBanque[] = [];
  for (let i = 0; i < n; i++) {
    const section = choisirSection(parSection, totaux);
    if (!section) break;
    const deja = parSection.get(section) ?? new Set<string>();
    const q = choisirQuestion(banque.filter((b) => b.section === section), deja)!;
    parSection.set(section, deja.add(q.texte));
    posees.push(q);
  }
  return posees;
}

describe("parcours dans la banque de questions", () => {
  it("lit bien toute la banque", () => expect(banque).toHaveLength(211));

  it("premier tour : toutes les sections dans l'ordre, petite enfance comprise", () => {
    const suite = parcourir(68).map((q) => q.section).join("");
    expect(suite).toBe(SECTIONS_APRES_OUVERTURE.map((s) => s.repeat(4)).join(""));
  });

  it("dans une section : contexte dans l'ordre, question nucléaire en dernier", () => {
    for (let essai = 0; essai < 50; essai++) {
      const posees = parcourir(68);
      for (const s of SECTIONS_APRES_OUVERTURE) {
        const qs = posees.filter((q) => q.section === s);
        expect(qs.map((q) => q.est_nucleaire)).toEqual([false, false, false, true]);
        if (!["D", "E", "I", "M"].includes(s)) { // I : 110 placée en tête (14/12/2026)
          const n = qs.slice(0, 3).map((q) => q.numero);
          expect(n).toEqual([...n].sort((a, b) => a - b));
        }
      }
    }
  });

  it("parcours complet : chaque question une seule fois, sans blocage", () => {
    const posees = parcourir(400);
    expect(posees).toHaveLength(211);
    expect(new Set(posees.map((q) => q.numero)).size).toBe(211);
  });

  it("un récit déjà commencé ne repart pas à la petite enfance", () => {
    const enCours = new Map([
      ["B", new Set(["1", "2", "3", "4"])],
      ["C", new Set(["1"])],
    ]);
    expect(choisirSection(enCours, totaux)).toBe("C");
  });

  it("revient compléter la petite enfance une fois arrivé au bout", () => {
    const fini = new Map(SECTIONS_APRES_OUVERTURE.slice(1).map((s) => [s, new Set(["1", "2", "3", "4"])]));
    expect(choisirSection(fini, totaux)).toBe("A");
  });
});

describe("livre à thème", () => {
  it("ne choisit que dans les sections du thème, dans l'ordre", () => {
    const totaux = new Map(SECTIONS_APRES_OUVERTURE.map((s) => [s, 10]));
    const metier = ["D", "F"];
    expect(choisirSection(new Map(), totaux, metier)).toBe("D");
    const dFaite = new Map([["D", new Set(["1", "2", "3", "4"])]]);
    expect(choisirSection(dFaite, totaux, metier)).toBe("F");
    const deuxFaites = new Map([
      ["D", new Set(["1", "2", "3", "4"])],
      ["F", new Set(["1", "2", "3", "4"])],
    ]);
    expect(choisirSection(deuxFaites, totaux, metier)).toBe("D");
  });
});

describe("ordre dans un thème", () => {
  const q = (numero: number, section: string): QuestionBanque => ({ numero, section, titre_section: section, texte: `q${numero}`, est_nucleaire: false });
  const banque = [q(58, "E"), q(56, "E"), q(206, "E"), q(57, "E"), q(30, "D"), q(29, "D")];
  it("pose les questions une à une, dans l'ordre, section après section", () => {
    expect(questionDansLOrdre(banque, ["E"], new Map())?.numero).toBe(56);
    expect(questionDansLOrdre(banque, ["E"], new Map([["E", new Set(["q56", "q57", "q58"])]]))?.numero).toBe(206);
    expect(questionDansLOrdre(banque, ["D", "E"], new Map([["D", new Set(["q29"])]]))?.numero).toBe(30);
    expect(questionDansLOrdre(banque, ["D", "E"], new Map([["D", new Set(["q29", "q30"])]]))?.numero).toBe(56);
    expect(questionDansLOrdre(banque, ["D"], new Map([["D", new Set(["q29", "q30"])]]))).toBeNull();
  });
});

describe("thèmes à part (R, S)", () => {
  it("ne sont jamais dans le parcours « toute la vie »", () => {
    expect(SECTIONS_APRES_OUVERTURE).not.toContain("R");
    expect(SECTIONS_APRES_OUVERTURE).not.toContain("S");
  });
});
