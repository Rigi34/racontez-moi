import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import FormulaireCadeau from "./FormulaireCadeau";
import EnTeteSite from "../components/EnTeteSite";
import BarreCTAMobile from "../components/BarreCTAMobile";
import { ListeCompris } from "../components/OffreParcours";
import FondVivant from "@/app/components/FondVivant";
import { DUREE_SEANCE, RYTHME_SEANCES, DUREE_PARCOURS, PRIX, OFFRE_LANCEMENT } from "@/lib/promesses";
import { OrnementFetes, PhraseFetes } from "@/app/components/TouchesFetes";

export const metadata: Metadata = {
  title: "Cadeau Mémoire — Racontez-moi",
  description:
    "Offrez à vos parents quelques mois de conversations pour raconter leur histoire. Un manuscrit qui leur ressemble, à la fin.",
  alternates: { canonical: "/offrir" },
};

export default function OffrirPage() {
  return (
    <main className="min-h-screen">
      {/* En-tête commun (02/10/2026) : /offrir n'avait ni logo ni navigation. */}
      <div className="relative">
      <FondVivant />
      <EnTeteSite />

      {/* ─── HERO /OFFRIR ─────────────────────────────────────────────── */}
      {/* Hauteur ramenée au contenu (02/10/2026) : le min-h-[80vh] repoussait
          prix et garantie hors du premier écran mobile. */}
      {/* Paquet et étiquette (16/12/2026, idée de Régis) : la page du cadeau
          n'avait aucune image. Dessin des fins de vidéo, vraie couverture du
          livre d'exemple. */}
      <section className="relative px-6 pt-12 pb-16 md:pt-24 md:pb-24 lg:pt-16 lg:pb-20">
        <div className="mx-auto max-w-6xl lg:grid lg:grid-cols-[1.15fr_0.85fr] lg:gap-14 items-center">
        <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
        <h1 className="font-display font-normal text-4xl md:text-5xl lg:text-[3.4rem] leading-[1.15] text-encre max-w-3xl mb-6">
          Vos parents ont une histoire.
          <br />
          Offrez-leur <em className="italic text-ambre-texte">quelqu&apos;un pour la raconter.</em>
        </h1>

        <p className="font-serif text-lg md:text-xl text-grege max-w-xl mb-10 leading-relaxed italic">
          Le Cadeau Mémoire&nbsp;: quelques mois de conversations guidées, chez eux, à leur
          rythme. À la fin, un livre imprimé — le leur. Et le vôtre.
        </p>

        <a
          href="#offrir-cta"
          className="inline-block bg-encre text-blanc rounded-full font-sans font-medium text-lg px-8 py-4 hover:bg-[#3A3632] transition-colors duration-200"
        >
          Offrir Racontez-moi →
        </a>

        <p className="font-sans text-sm text-grege mt-5 max-w-md">
          {PRIX}, tout compris, livre relié inclus. {OFFRE_LANCEMENT} Le certificat arrive
          aussitôt après le paiement.
        </p>
        </div>
        <Image
          src="/cadeau/paquet-etiquette.webp"
          alt="Un paquet cadeau ouvert, d'où sort un livre. Sur l'étiquette : « De la part de : tes enfants. Raconté par : toi. »"
          width={827}
          height={925}
          priority
          sizes="(max-width: 1024px) 320px, 460px"
          className="mx-auto mt-12 w-full max-w-[320px] lg:mt-0 lg:max-w-[460px] h-auto"
        />
        </div>
      </section>
      </div>

      {/* ─── LEAD ─────────────────────────────────────────────────────── */}
      <section className="bg-sauge py-20 px-6">
        <div className="max-w-2xl mx-auto space-y-6 font-serif text-lg leading-[1.85] text-encre">
          <h2 className="font-display font-normal text-3xl md:text-4xl leading-[1.2] text-encre">
            Pas juste des mots. <em className="italic text-[#6E4615]">Leurs mots.</em>
          </h2>
          <p>
            On se dit toujours qu&apos;on posera les questions plus tard. Comment ils
            se sont vraiment rencontrés. À quoi ressemblait la maison de leur enfance.
            Ce qu&apos;ils ont traversé sans jamais le raconter à table. Et puis la vie
            passe, les déjeuners de famille parlent d&apos;autre chose, et les questions
            restent où elles sont.
          </p>
          <p>
            Ce cadeau les pose pour vous. Une par une, avec douceur, sur {DUREE_PARCOURS}.
          </p>
        </div>
      </section>

      {/* ─── POURQUOI ILS N'ONT JAMAIS ÉCRIT ─────────────────────────── */}
      <section className="py-20 px-6 bg-blanc">
        <div className="max-w-2xl mx-auto">
          <h2 className="font-display font-normal text-3xl text-encre mb-8">
            Ce n&apos;est pas l&apos;envie qui leur manque.
          </h2>
          <div className="space-y-6 font-serif text-lg leading-[1.85] text-encre">
            <p>
              Vos parents ne racontent pas d&apos;eux-mêmes. Ce n&apos;est pas
              qu&apos;ils n&apos;ont rien à dire. C&apos;est que personne, jamais, ne le
              leur a vraiment demandé. Demander à voix haute passerait presque pour de la
              curiosité déplacée, ou pire, pour annoncer une mauvaise nouvelle. Alors
              chacun attend que l&apos;autre fasse le premier pas, et personne ne le
              fait.
            </p>
            <p>
              Et même si vous le tentiez — vous l&apos;avez peut-être déjà fait, un
              dimanche, téléphone posé sur la table — ça ne prend pas vraiment. Ce
              n&apos;est pas un manque de confiance envers vous&nbsp;: face à son
              propre enfant, un parent filtre, atténue, protège. Il ne veut ni
              inquiéter, ni décevoir, ni cesser d&apos;être «&nbsp;le parent&nbsp;» le
              temps d&apos;un souvenir. Le même parent se livre souvent plus librement
              à quelqu&apos;un qui ne l&apos;a jamais vu autrement qu&apos;adulte.
            </p>
            <p>
              C&apos;est exactement ce que ce cadeau change&nbsp;: un déclencheur
              autorisé, offert plutôt que demandé — et un interlocuteur neutre, qui
              n&apos;a jamais eu de raison de les protéger de quoi que ce soit.
            </p>
          </div>
        </div>
      </section>

      {/* ─── COMMENT ÇA MARCHE ────────────────────────────────────────── */}
      {/* Aplat pétrole foncé (03/10/2026), cohérent avec la section « La
          séance » de l'accueil. */}
      <section className="relative overflow-hidden bg-petrole-fonce text-papier py-20 px-6">
        <div className="fond-vivant fond-vivant--plein" aria-hidden="true">
          <div className="tache tache--lueur" />
        </div>
        <div className="relative max-w-3xl mx-auto">
          <h2 className="font-display font-normal text-3xl text-papier text-center mb-14">
            En trois <em className="italic text-ambre-doux">temps</em>
          </h2>
          <div className="grid md:grid-cols-3 gap-10">
            <div className="text-center">
              <div className="font-display italic text-5xl text-sauge mb-4">I.</div>
              <h3 className="font-serif font-semibold text-lg text-papier mb-3">
                Vous offrez.
              </h3>
              <p className="font-sans text-base text-papier/80 leading-relaxed">
                Deux minutes&nbsp;: vous recevez un code d&apos;activation et un
                certificat élégant à imprimer chez vous, ou à envoyer vous-même par mail ou SMS.
              </p>
            </div>
            <div className="text-center">
              <div className="font-display italic text-5xl text-sauge mb-4">II.</div>
              <h3 className="font-serif font-semibold text-lg text-papier mb-3">
                Ils racontent.
              </h3>
              <p className="font-sans text-base text-papier/80 leading-relaxed">
                Chez eux, à la voix, {DUREE_SEANCE} par séance, {RYTHME_SEANCES}. La
                première séance peut se faire ensemble&nbsp;: vous à leurs côtés quand
                arrive la première question.
              </p>
            </div>
            <div className="text-center">
              <div className="font-display italic text-5xl text-sauge mb-4">III.</div>
              <h3 className="font-serif font-semibold text-lg text-papier mb-3">
                Le livre arrive.
              </h3>
              <p className="font-sans text-base text-papier/80 leading-relaxed">
                {/* 03/10/2026 : « un exemplaire pour chaque petit-enfant » retiré,
                    l'achat d'exemplaires supplémentaires n'existe pas encore.
                    PDF et ePub, eux, sont bien inclus. */}
                Composé, imprimé, relié. Le leur — et, en PDF et en ePub, à partager
                avec toute la famille.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── LES TROIS FREINS DÉSAMORCÉS ─────────────────────────────── */}
      <section className="py-20 px-6 bg-blanc">
        <div className="max-w-2xl mx-auto space-y-10">
          <h2 className="font-display font-normal text-3xl text-encre">
            Vous vous demandez <em className="italic text-ambre-texte">peut-être…</em>
          </h2>

          <div className="space-y-8">
            <div>
              <p className="font-serif font-semibold text-lg text-encre mb-2">
                «&nbsp;Ils ne seront jamais à l&apos;aise avec une intelligence artificielle.&nbsp;»
              </p>
              <p className="font-sans text-base text-grege leading-relaxed">
                Il n&apos;y a rien à apprendre. On décroche, on parle, c&apos;est
                tout — et la première séance se fait avec vous à côté.
              </p>
            </div>

            <div className="w-full h-px bg-grege" />

            <div>
              <p className="font-serif font-semibold text-lg text-encre mb-2">
                «&nbsp;Est-ce que ce n&apos;est pas trop intime&nbsp;? Je ne veux pas être intrusif.&nbsp;»
              </p>
              <p className="font-sans text-base text-grege leading-relaxed">
                Vous offrez une possibilité, jamais une obligation. Rien de ce
                qu&apos;ils racontent ne vous est partagé sans leur accord explicite —
                leurs souvenirs leur appartiennent, à chaque étape.
              </p>
            </div>

            <div className="w-full h-px bg-grege" />

            <div>
              <p className="font-serif font-semibold text-lg text-encre mb-2">
                «&nbsp;Et s&apos;ils commencent, puis abandonnent&nbsp;?&nbsp;»
              </p>
              <p className="font-sans text-base text-grege leading-relaxed">
                Le rythme leur appartient, l&apos;interlocuteur relance avec délicatesse,
                jamais avec insistance. Et chaque séance produit déjà des pages qui
                restent&nbsp;: même un récit inachevé est un récit sauvé.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── CTA ET PRIX ─────────────────────────────────────────────── */}
      <section id="offrir-cta" className="bg-sauge py-20 px-6 text-center">
        <div className="max-w-xl mx-auto space-y-8">
          <p className="font-serif italic text-lg text-grege">
            Un écrivain public facture entre 1&nbsp;500 et 8&nbsp;000&nbsp;€ pour un
            récit de vie.
          </p>

          <div className="bg-papier p-8 border border-grege">
            <p className="font-display text-2xl text-encre mb-2">
              Jusqu&apos;au livre relié — {DUREE_PARCOURS}
            </p>
            <p className="font-sans text-grege text-base mb-6">
              Entretiens illimités · Manuscrit en PDF et ebook · Livre imprimé et relié couleur inclus
            </p>
            <OrnementFetes className="mb-3" />
            <PhraseFetes texte="À glisser sous le sapin, même le 24 au soir : le certificat arrive aussitôt." className="text-base text-ambre-texte mb-4" />
            <p className="font-display text-4xl text-encre mb-1">
              {PRIX}
            </p>
            <p className="font-sans text-xs uppercase tracking-widest text-ambre-texte mb-2">{OFFRE_LANCEMENT}</p>
            <p className="font-sans text-sm text-grege mb-6">
              Tout compris — même prix quelle que soit la longueur du récit. En une fois ou en
              plusieurs fois via Klarna.
            </p>
            {/* Garantie (décision de Régis, 11/09/2026) — emplacement 2/5,
                priorité sur /parcours : c'est l'acheteur-cadeau qui a motivé
                cette garantie depuis le début (il ne vit jamais l'expérience
                lui-même). 03/10/2026 : garantie ramenée à 30 jours à compter de
                l'activation du code (cf. CGV art. 6). */}
            <p className="font-sans text-sm text-grege mb-6">
              Si le cadeau ne convient pas, vous êtes remboursé intégralement, sans justification&nbsp;:
              tant que le code n&apos;a pas été activé, puis pendant les 30 jours qui suivent son activation.
            </p>
            <FormulaireCadeau />
          </div>

          <details className="bg-papier/60 border border-grege/30 px-6 py-4 text-left group">
            <summary className="cursor-pointer font-display text-lg text-encre list-none flex items-center justify-between [&::-webkit-details-marker]:hidden">
              Ce qui est compris
              <span className="font-sans text-xl text-grege group-open:hidden" aria-hidden="true">+</span>
              <span className="font-sans text-xl text-grege hidden group-open:inline" aria-hidden="true">−</span>
            </summary>
            <div className="pt-5">
              <ListeCompris />
            </div>
          </details>

          <p className="font-sans text-sm text-grege">
            Un certificat à imprimer ou à transmettre vous-même arrive aussitôt après le paiement — même un 24 décembre au soir.
          </p>
        </div>
      </section>

      {/* ─── CERTIFICAT ──────────────────────────────────────────────── */}
      <section className="py-20 px-6">
        <div className="max-w-lg mx-auto">
          <p className="font-sans text-center text-xs text-grege tracking-widest uppercase mb-8">
            Le certificat imprimable
          </p>
          <div className="bg-papier border border-grege p-10 text-center space-y-4">
            <p className="font-display italic text-xl text-encre leading-[1.8]">
              <em>[Prénom],</em>
            </p>
            <p className="font-display italic text-2xl text-encre">
              Raconte-moi.
            </p>
            <p className="font-display text-lg text-encre leading-[1.8]">
              Ce cadeau est une invitation&nbsp;: quelques mois de conversations pour
              raconter ton histoire, à ton rythme, chez toi. À la fin, un manuscrit —
              le tien.
            </p>
            <p className="font-display italic text-lg text-encre">
              On fera la première séance ensemble.
            </p>
            <div className="pt-4 border-t border-grege">
              <p className="font-display italic text-lg text-grege">
                [Votre signature]
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── CONFIDENTIALITÉ ────────────────────────────────────────── */}
      <section className="py-10 px-6 bg-sauge text-center">
        <p className="font-serif text-base text-grege max-w-xl mx-auto leading-relaxed">
          Ce que vous confiez ici vous appartient entièrement. Vos récits ne servent
          jamais à entraîner une intelligence artificielle, et ne sont jamais partagés
          — pas même avec la personne qui vous a offert ce parcours — sans votre accord
          explicite. Vous pouvez les exporter ou les supprimer à tout moment.
        </p>
      </section>

      {/* ─── FOOTER ────────────────────────────────────────────────── */}
      <footer className="pt-12 pb-28 md:pb-12 px-6 bg-encre">
        <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <Link href="/" className="font-display italic text-papier text-xl hover:text-petrole transition-colors">
            Racontez-moi
          </Link>
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 font-sans text-sm text-papier/70">
            <Link href="/" className="hover:text-petrole transition-colors">
              Accueil
            </Link>
            <a href="/confidentialite" className="hover:text-petrole transition-colors">
              Confidentialité (RGPD)
            </a>
            <a href="/mentions-legales" className="hover:text-petrole transition-colors">
              Mentions légales
            </a>
            <a href="/contact" className="hover:text-petrole transition-colors">
              Contact
            </a>
          </div>
        </div>
      </footer>

      <BarreCTAMobile cible="offrir-cta" libelle={`Offrir Racontez-moi — ${PRIX}`} />
    </main>
  );
}
