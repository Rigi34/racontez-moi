import { describe, it, expect } from "vitest";
import {
  DEBIT_AUDIO_BPS,
  DUREE_MAX_REPONSE_S,
  TAILLE_MAX_ENVOI_OCTETS,
  doitArreterEnregistrement,
  finEnregistrementProche,
} from "./enregistrement";

describe("durée d'une réponse vocale", () => {
  it("15 minutes au débit demandé restent sous le plafond d'envoi", () => {
    const octets = (DEBIT_AUDIO_BPS / 8) * DUREE_MAX_REPONSE_S;
    expect(octets).toBeLessThan(TAILLE_MAX_ENVOI_OCTETS);
  });
  it("le plafond d'envoi garde une marge sous la limite Vercel de 4,5 Mo", () => {
    expect(TAILLE_MAX_ENVOI_OCTETS).toBeLessThanOrEqual(4_200_000);
  });
  it("s'arrête à 15 minutes ou près du plafond de taille, pas avant", () => {
    expect(doitArreterEnregistrement(14 * 60 + 59, 1_000_000)).toBe(false);
    expect(doitArreterEnregistrement(15 * 60, 1_000_000)).toBe(true);
    expect(doitArreterEnregistrement(300, TAILLE_MAX_ENVOI_OCTETS)).toBe(true);
  });
  it("prévient deux minutes avant la fin", () => {
    expect(finEnregistrementProche(12 * 60 + 59)).toBe(false);
    expect(finEnregistrementProche(13 * 60)).toBe(true);
  });
});
