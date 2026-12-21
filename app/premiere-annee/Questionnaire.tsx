"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MERCIS, QUESTIONS_PREMIERE_ANNEE, REPONSE_NON } from "@/lib/premiere-annee";
import { typographierFrancais } from "@/lib/typst";

const envoyer = (corps: object) =>
  fetch("/api/premiere-annee", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(corps),
  });

export default function Questionnaire() {
  const [reponses, setReponses] = useState<number[]>([]);
  const [email, setEmail] = useState("");
  const [etat, setEtat] = useState<"libre" | "envoi" | "merci" | "erreur">("libre");
  const titre = useRef<HTMLHeadingElement>(null);
  const premierAffichage = useRef(true);

  // La question suivante est annoncée aux lecteurs d'écran.
  useEffect(() => {
    if (premierAffichage.current) {
      premierAffichage.current = false;
      return;
    }
    titre.current?.focus({ preventScroll: true });
  }, [reponses.length]);

  const etape = reponses.length;
  const question = QUESTIONS_PREMIERE_ANNEE[etape];

  const repondre = (i: number) => {
    const suite = [...reponses, i];
    setReponses(suite);
    // Un avis perdu ne doit pas gêner la personne : rien ne lui est signalé.
    if (suite.length === QUESTIONS_PREMIERE_ANNEE.length) void envoyer({ reponses: suite }).catch(() => {});
  };

  const prevenir = async (e: React.FormEvent) => {
    e.preventDefault();
    setEtat("envoi");
    const ok = await envoyer({ email }).then((r) => r.ok, () => false);
    setEtat(ok ? "merci" : "erreur");
  };

  const classeTitre = "font-display font-normal text-2xl md:text-3xl text-encre leading-[1.25] mb-5 text-balance outline-none";

  return (
    <div className="mt-10 rounded-[22px] bg-ambre-clair px-5 py-7 sm:px-8 sm:py-9">
      {question ? (
        <>
          <p className="font-sans text-[15px] text-ambre-texte mb-2">
            {etape + 1} sur {QUESTIONS_PREMIERE_ANNEE.length}
          </p>
          <h2 ref={titre} tabIndex={-1} className={classeTitre}>
            {typographierFrancais(question.titre)}
          </h2>
          <div className="space-y-3">
            {question.choix.map((c, i) => (
              <button
                key={c}
                type="button"
                onClick={() => repondre(i)}
                className="block w-full min-h-[58px] rounded-2xl border border-ambre/40 bg-blanc px-5 py-3.5 text-left font-sans text-lg leading-snug text-encre transition-colors hover:border-petrole focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-petrole"
              >
                {c}
              </button>
            ))}
          </div>
          {etape > 0 && (
            <button
              type="button"
              onClick={() => setReponses(reponses.slice(0, -1))}
              className="mt-4 min-h-[44px] font-sans text-base text-encre underline decoration-encre/30 underline-offset-4 hover:decoration-encre"
            >
              Revenir à la question précédente
            </button>
          )}
        </>
      ) : (
        <>
          <h2 ref={titre} tabIndex={-1} className={classeTitre}>
            {typographierFrancais(MERCIS[reponses[2]])}
          </h2>
          {reponses[2] !== REPONSE_NON &&
            (etat === "merci" ? (
              <p role="status" className="font-serif text-lg leading-[1.7] text-encre">
                Merci, votre adresse est bien gardée. À bientôt&nbsp;!
              </p>
            ) : (
              <form onSubmit={prevenir}>
                <p className="font-serif text-lg leading-[1.7] text-encre mb-4">
                  On vous prévient si ce livre voit le jour&nbsp;? Un seul message, rien d&apos;autre.
                </p>
                <label htmlFor="email-premiere-annee" className="block font-sans text-base text-encre mb-2">
                  Votre e-mail (facultatif)
                </label>
                <input
                  id="email-premiere-annee"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[56px] rounded-2xl border border-grege bg-blanc px-5 font-sans text-lg text-encre focus:outline-2 focus:outline-offset-2 focus:outline-petrole"
                />
                <button
                  type="submit"
                  disabled={etat === "envoi"}
                  className="mt-3 w-full rounded-full bg-encre px-8 py-4 font-sans text-lg font-medium text-blanc transition-colors hover:bg-[#3A3632] disabled:opacity-40"
                >
                  {etat === "envoi" ? "Un instant…" : "Prévenez-moi"}
                </button>
                {etat === "erreur" && (
                  <p role="alert" className="mt-3 font-sans text-base text-red-700">
                    L&apos;envoi n&apos;a pas marché. Réessayez dans un moment.
                  </p>
                )}
                <p className="mt-3 font-sans text-[15px] leading-relaxed text-grege">
                  Votre adresse ne sert qu&apos;à cela.{" "}
                  <Link href="/confidentialite" className="underline underline-offset-4 hover:text-encre">
                    Confidentialité
                  </Link>
                </p>
              </form>
            ))}
        </>
      )}
    </div>
  );
}
