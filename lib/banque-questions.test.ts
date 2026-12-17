import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { THEMES } from "./themes";
import { choisirQuestion, choisirSection, questionDansLOrdre, SECTIONS_APRES_OUVERTURE, themesApresFin, type QuestionBanque } from "./banque-questions";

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
  it("lit bien toute la banque", () => expect(banque).toHaveLength(265));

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
        if (!["D", "E", "F", "G", "I", "M"].includes(s)) { // questions ajoutées, rangées par PLACE
          const n = qs.slice(0, 3).map((q) => q.numero);
          expect(n).toEqual([...n].sort((a, b) => a - b));
        }
      }
    }
  });

  it("parcours complet : chaque question une seule fois, sans blocage", () => {
    const posees = parcourir(400);
    expect(posees).toHaveLength(265);
    expect(new Set(posees.map((q) => q.numero)).size).toBe(265);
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

describe("fin d'un thème", () => {
  const b = [{ section: "E", texte: "e1" }, { section: "F", texte: "f1" }, { section: "R", texte: "r1" }];
  it("tant qu'il reste une question, rien à proposer", () => {
    expect(themesApresFin("amour", b, new Map())).toBeNull();
  });
  it("toute la vie : jamais", () => {
    expect(themesApresFin("vie", b, new Map([["E", new Set(["e1"])]]))).toBeNull();
  });
  it("propose seulement les thèmes où il reste des questions", () => {
    expect(themesApresFin("amour", b, new Map([["E", new Set(["e1"])]]))).toEqual(["vie", "metier", "disparu"]);
    expect(themesApresFin("amour", b, new Map([["E", new Set(["e1"])], ["F", new Set(["f1"])]]))).toEqual(["disparu"]);
  });
});

describe("thèmes à une section : 30 questions", () => {
  const toutes: QuestionBanque[] = readFileSync("scripts/data/banque-205-questions.md", "utf-8").split("\n").flatMap((l) => {
    const m = l.match(/^(\d+)\.\s\[([A-S])\.\s([^\]]+)\]\s(?:\[N\]\s)?(.+)$/);
    return m ? [{ numero: Number(m[1]), section: m[2], titre_section: m[3], texte: m[4], est_nucleaire: l.includes("] [N] ") }] : [];
  });
  it("326 questions, textes tous différents au sein d'une section", () => {
    expect(toutes).toHaveLength(326);
    expect(new Set(toutes.map((q) => q.section + q.texte)).size).toBe(326);
  });
  it.each(["E", "F", "I", "R", "S"])("%s : 30 questions, posées chacune une fois", (s) => {
    const posees = new Set<string>();
    const ordre: number[] = [];
    for (let q; (q = questionDansLOrdre(toutes, [s], new Map([[s, posees]]))); posees.add(q.texte)) ordre.push(q.numero);
    expect(ordre).toHaveLength(30);
    if (s === "I") {
      expect(ordre[0]).toBe(110);
      expect(toutes.find((q) => q.numero === ordre[29])!.texte).toMatch(/^Que diriez-vous à quelqu'un/);
    }
  });
});

describe("tous les livres à thème", () => {
  const n = new Map<string, number>();
  for (const l of readFileSync("scripts/data/banque-205-questions.md", "utf-8").split("\n")) {
    const m = l.match(/^(\d+)\.\s\[([A-S])\./);
    if (m && m[1] !== "3") n.set(m[2], (n.get(m[2]) ?? 0) + 1);
  }
  it.each(Object.entries(THEMES).filter(([t]) => t !== "vie"))("%s : au moins 30 questions", (_, t) => {
    expect((t.sections ?? []).reduce((s, x) => s + (n.get(x) ?? 0), 0)).toBeGreaterThanOrEqual(30);
  });
});
