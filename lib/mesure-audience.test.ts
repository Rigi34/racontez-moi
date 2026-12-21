import { describe, expect, it } from "vitest";
import { adresseMesuree } from "./mesure-audience";

const site = "https://racontez-moi.com";

describe("adresseMesuree", () => {
  it("garde le chemin des pages", () => {
    for (const p of ["/", "/offrir", "/blog/un-article", "/seance", "/tableau-de-bord"]) {
      expect(adresseMesuree(site + p)).toBe(site + p);
    }
  });

  it("retire les paramètres et l'ancre, qui peuvent contenir un code", () => {
    expect(adresseMesuree(`${site}/?code=secret#prix`)).toBe(`${site}/`);
    expect(adresseMesuree(`${site}/activer?code=X`)).toBe(`${site}/activer`);
    expect(adresseMesuree(`${site}/offrir/merci?session_id=X`)).toBe(`${site}/offrir/merci`);
  });

  it("n'envoie rien pour un lien d'écoute ou une adresse illisible", () => {
    expect(adresseMesuree(`${site}/v/jeton`)).toBeNull();
    expect(adresseMesuree("pas une adresse")).toBeNull();
  });
});
