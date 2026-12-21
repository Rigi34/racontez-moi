import { describe, expect, it } from "vitest";
import { lireEnvoi, MERCIS, QUESTIONS_PREMIERE_ANNEE } from "./premiere-annee";

describe("lireEnvoi", () => {
  it("accepte trois réponses dans les bornes", () => {
    expect(lireEnvoi({ reponses: [1, 0, 3] })).toEqual({ type: "avis", situation: 1, garder: 0, rythme: 3 });
  });
  it.each([[[1, 0]], [[1, 0, 4]], [[-1, 0, 0]], [[1.5, 0, 0]], [["1", 0, 0]], [[0, 0, 0, 0]]])("refuse %j", (reponses) => {
    expect(lireEnvoi({ reponses })).toBeNull();
  });
  it("normalise l'adresse e-mail", () => {
    expect(lireEnvoi({ email: " Jeanne@Exemple.fr " })).toEqual({ type: "email", email: "jeanne@exemple.fr" });
  });
  it.each(["", "jeanne", "a@b", `${"a".repeat(250)}@b.fr`])("refuse l'adresse %j", (email) => {
    expect(lireEnvoi({ email })).toBeNull();
  });
  it.each([null, "texte", 3, {}])("refuse le corps %j", (corps) => {
    expect(lireEnvoi(corps)).toBeNull();
  });
  it("ne garde jamais l'adresse avec les réponses", () => {
    expect(lireEnvoi({ reponses: [0, 0, 0], email: "jeanne@exemple.fr" })).not.toHaveProperty("email");
  });
});

it("un remerciement pour chaque réponse à la dernière question", () => {
  expect(MERCIS).toHaveLength(QUESTIONS_PREMIERE_ANNEE[2].choix.length);
});
