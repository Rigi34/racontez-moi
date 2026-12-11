import { describe, it, expect } from "vitest";
import { contientCommentaireIA, demandesDeRetrait, extraireRecit, refuseLeSujet, rappelRefus, rappelRetrait } from "./refus";

describe("demandes de ne pas écrire", () => {
  it.each([
    "Voilà. Ne mettez pas ça dans le livre, Nicole elle est encore vivante.",
    "Ça, l'écrivez pas.",
    "Martine peut-être, mais je suis pas sûre, ne mettez pas ça.",
    "Ça reste entre nous.",
    "Enlevez ça, s'il vous plaît.",
    "Faut pas le mettre, ça.",
  ])("repère : %s", (t) => expect(demandesDeRetrait(t)).toHaveLength(1));
  it.each([
    "Ma mère disait : mets ton manteau.",
    "On ne mettait pas de chauffage dans les chambres.",
    "Je n'ai pas gardé la maison.",
    "Elle écrivait pas beaucoup.",
  ])("laisse passer : %s", (t) => {
    expect(demandesDeRetrait(t)).toEqual([]);
    expect(rappelRetrait([t])).toBe("");
  });
});

describe("refus d'un sujet", () => {
  it.each(["L'Algérie, je dirai pas.", "Mais ça j'en parle pas.", "C'est tout ce que je dirai là-dessus.", "Ça me concerne pas, cette question.", "Je voulais pas en parler davantage."])(
    "repère : %s",
    (t) => expect(refuseLeSujet(t)).toBe(true)
  );
  it.each(["Il parlait pas beaucoup.", "Je sais pas.", "Voilà, c'est tout.", "On passait par le pont."])("laisse passer : %s", (t) =>
    expect(refuseLeSujet(t)).toBe(false)
  );
});

describe("rappel à l'IA de relance", () => {
  it("garde une demande de retrait pendant tout l'échange", () => {
    expect(rappelRefus(["Ne mettez pas ça dans le livre.", "Elle m'a boudée."])).not.toBe("");
  });
  it("oublie un simple refus dès que la personne reparle", () => {
    expect(rappelRefus(["Ça me concerne pas.", "On allait à la pêche."])).toBe("");
  });
});

describe("notes de l'IA", () => {
  it("ne garde que le récit", () => {
    expect(extraireRecit("Elle vise le cahier.\n<recit>\nOn jouait dans la cour.\n</recit>")).toBe("On jouait dans la cour.");
    expect(extraireRecit("Sans balises.")).toBeNull();
  });
  it("repère un commentaire glissé dans le récit", () => {
    expect(contientCommentaireIA("Je veux d'abord clarifier ce que la personne a demandé.\n\n---\n\nAvant Jean…")).toBe(true);
    expect(contientCommentaireIA("Laissez-moi expliquer — non, je retire ça, le lecteur c'est pas vous.")).toBe(true);
    expect(contientCommentaireIA("On jouait dans la cour.\n\n—\n\nPuis la guerre.")).toBe(false);
    expect(contientCommentaireIA("La personne a raccroché, et je n'ai jamais su qui c'était.")).toBe(false);
    expect(contientCommentaireIA("La personne que j'aimais le plus, c'était Roger.")).toBe(false);
  });
});
