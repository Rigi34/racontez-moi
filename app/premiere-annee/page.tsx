import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import FondVivant from "@/app/components/FondVivant";
import Questionnaire from "./Questionnaire";

export const metadata: Metadata = {
  title: "Sa première année — Racontez-moi",
  description:
    "Vous racontez à voix haute, une question après l'autre, et la première année de votre bébé devient un livre. Une idée à imaginer avec vous.",
  alternates: { canonical: "/premiere-annee" },
};

export default function PremiereAnnee() {
  return (
    <main className="relative isolate min-h-screen bg-blanc">
      <FondVivant entete />
      <header className="relative px-6 py-8">
        <div className="max-w-2xl mx-auto">
          <Link href="/" className="font-display italic text-xl text-encre hover:text-grege transition-colors">
            Racontez-moi
          </Link>
        </div>
      </header>

      <article className="px-6 pb-20">
        <div className="max-w-2xl mx-auto">
          <Image
            src="/themes/naissance.webp"
            alt="La main d'un nouveau-né serre le doigt d'un adulte"
            width={1200}
            height={764}
            priority
            sizes="(max-width: 720px) 100vw, 672px"
            className="w-full h-[250px] sm:h-[360px] object-cover rounded-[22px]"
          />
          <h1 className="mt-8 mb-5 font-display font-normal text-4xl md:text-5xl text-encre leading-[1.15]">
            Son premier sourire, <em className="italic text-ambre-texte">c&apos;était quel jour&nbsp;?</em>
          </h1>
          <div className="space-y-4 font-serif text-lg leading-[1.75] text-encre">
            <p>
              Aujourd&apos;hui, vous le savez par cœur. Et dans dix ans&nbsp;? Lui ne s&apos;en souviendra pas&nbsp;: personne
              ne garde de souvenir de sa toute première année.
            </p>
            <p>
              Alors vous racontez, à voix haute, quand vous avez un moment. Une question, puis une autre, qui part de ce
              que vous venez de dire. À son premier anniversaire, sa première année devient un livre.
            </p>
            <p>
              Ce livre n&apos;existe pas encore.{" "}
              <strong className="font-semibold">Vous nous aidez à l&apos;imaginer&nbsp;?</strong> Trois questions, trente
              secondes.
            </p>
          </div>
          <Questionnaire />
        </div>
      </article>

      <footer className="py-10 px-6 bg-encre">
        <div className="max-w-2xl mx-auto">
          <Link href="/" className="font-sans text-base text-papier/80 hover:text-papier transition-colors">
            ← Retour à l&apos;accueil
          </Link>
        </div>
      </footer>
    </main>
  );
}
