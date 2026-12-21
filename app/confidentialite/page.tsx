import type { Metadata } from "next";
import { voixChoisieActive } from "@/lib/voix";
import Link from "next/link";
import FondVivant from "@/app/components/FondVivant";

export const metadata: Metadata = {
  title: "Confidentialité — Racontez-moi",
  description:
    "Ce que nous collectons, ce que nous ne conservons pas, et pourquoi.",
  alternates: { canonical: "/confidentialite" },
};

export default function Confidentialite() {
  return (
    <main className="relative isolate min-h-screen bg-blanc">
      {/* ─── EN-TÊTE ───────────────────────────────────────────────── */}
      <FondVivant entete />
      <header className="relative px-6 py-8">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <Link
            href="/"
            className="font-display italic text-xl text-encre hover:text-grege transition-colors"
          >
            Racontez-moi
          </Link>
          <Link
            href="/#premiere-question"
            className="font-sans text-sm text-encre hover:text-petrole transition-colors"
          >
            Commencer mon histoire →
          </Link>
        </div>
      </header>

      <article className="py-20 px-6">
        <div className="max-w-2xl mx-auto">
          <h1 className="font-display font-normal text-4xl md:text-5xl text-encre mb-10 leading-[1.2]">
            <em className="italic text-ambre-texte">Confidentialité</em>
          </h1>

          <div className="space-y-7 font-serif text-lg leading-[1.85] text-encre">
            <p>
              Cette page dit précisément ce qui est collecté aujourd&apos;hui sur
              Racontez-moi, ce qui ne l&apos;est pas, et par qui vos données
              transitent. Pas de texte générique&nbsp;: c&apos;est l&apos;état réel
              du service.
            </p>

            <h2 className="font-display font-normal text-2xl text-encre mt-12 mb-4">
              Ce que nous collectons à la création d&apos;un compte
            </h2>
            <p>
              Une adresse e-mail et un mot de passe, gérés par Supabase (notre
              hébergeur d&apos;authentification). C&apos;est tout ce qui est
              nécessaire pour vous reconnaître d&apos;une visite à l&apos;autre.
            </p>

            <h2 className="font-display font-normal text-2xl text-encre mt-12 mb-4">
              Ce qui se passe pendant une séance vocale
            </h2>
            <p>
              Votre voix est envoyée à Groq (fournisseur de transcription) pour
              être convertie en texte, puis ce texte est envoyé à Anthropic
              (fournisseur du modèle qui vous relance et compose vos fragments).
              Ces échanges sont nécessaires au fonctionnement de la conversation.
            </p>
            {/* Contre-audit Grok du 18/11/2026 : prestataire utilisé
                (lib/embeddings.ts) mais absent de cette page. */}
            <p>
              Pour que la conversation puisse s&apos;appuyer sur les souvenirs que
              vous avez déjà racontés, le texte de chaque souvenir est aussi envoyé
              à Hugging Face, qui le transforme en repères permettant de le
              retrouver.
            </p>
            {/* Chantier VOIX-CHOISIE : la promesse ne change qu'au moment où la
                fonction est réellement activée (interrupteur), jamais avant. */}
            {voixChoisieActive() ? (
              <p>
                <strong className="font-semibold">
                  Votre voix n&apos;est jamais conservée sans votre accord explicite.
                </strong>{" "}
                Pour la transcription, l&apos;audio est envoyé à Groq puis immédiatement
                supprimé de leur côté. À la fin d&apos;une séance, vous pouvez choisir de garder
                un extrait de votre voix pour le passage qui vient d&apos;être composé&nbsp;: il est
                alors conservé dans un espace privé (Supabase, en Europe), vous pouvez le
                réécouter, le supprimer ou désactiver son écoute à tout moment depuis votre
                parcours, et il est accessible à vos proches par un QR code imprimé dans votre
                livre. Votre accord est enregistré pour chaque extrait. Les extraits sont
                supprimés avec votre compte et inclus dans l&apos;export de vos données.
              </p>
            ) : null}
            <p>
              {!voixChoisieActive() && (
                <>
                  <strong className="font-semibold">
                    L&apos;audio de votre voix n&apos;est jamais conservé
                  </strong>{" "}
                  — il est envoyé à Groq pour être transcrit en texte, puis
                  immédiatement supprimé de leur côté.{" "}
                </>
              )}
              Le texte de vos séances et les
              fragments composés à partir de vos réponses sont, eux, enregistrés
              dans notre base de données (hébergée par Supabase, en Europe), pour
              que votre parcours se poursuive d&apos;une séance à l&apos;autre et
              que votre livre puisse être assemblé.
            </p>
            <p>
              Racontez-moi ne fabrique jamais de fausse voix&nbsp;: aucune imitation,
              aucun clonage.
              {!voixChoisieActive() && <> Votre voix sert à écrire votre récit, rien d&apos;autre.</>}
            </p>

            <h2 className="font-display font-normal text-2xl text-encre mt-12 mb-4">
              Sujets sensibles abordés pendant l&apos;entretien
            </h2>
            <p>
              Certaines questions posées au fil des séances touchent délibérément à des sujets
              personnels&nbsp;: votre santé, vos convictions religieuses ou philosophiques, votre vie
              affective. C&apos;est le prix d&apos;un récit de vie honnête&nbsp;— nous préférons vous le dire
              clairement plutôt que de le passer sous silence. Votre accord explicite est demandé à la
              création de votre compte avant toute séance. Le détail complet (bases légales, durées de
              conservation, prestataires concernés, vos droits spécifiques) est sur la page{" "}
              <Link href="/confidentialite/sujets-sensibles" className="text-petrole hover:text-encre transition-colors">
                Sujets sensibles et données de santé
              </Link>
              .
            </p>

            <h2 className="font-display font-normal text-2xl text-encre mt-12 mb-4">
              La mesure des visites
            </h2>
            <p>
              Pour savoir combien de personnes visitent le site et d&apos;où elles
              viennent, nous utilisons Vercel Web Analytics, l&apos;outil de notre
              hébergeur. Il fonctionne sans cookie et produit des statistiques
              anonymes&nbsp;: page vue, site de provenance, zone géographique
              approximative, type d&apos;appareil et navigateur. Rien de ce que vous
              racontez ne lui est transmis.
            </p>

            <h2 className="font-display font-normal text-2xl text-encre mt-12 mb-4">
              La page «&nbsp;Sa première année&nbsp;»
            </h2>
            <p>
              Vos trois réponses sont enregistrées sans rien qui permette de savoir
              qui les a données. Si vous laissez votre adresse e-mail, elle est
              gardée à part, sans lien avec vos réponses, et sert à un seul
              message&nbsp;: vous prévenir si ce livre voit le jour. Elle est
              supprimée après cet envoi, au plus tard au bout de douze mois, ou
              avant sur simple demande depuis la page Contact.
            </p>

            <h2 className="font-display font-normal text-2xl text-encre mt-12 mb-4">
              Ce que nous ne faisons jamais
            </h2>
            <p>
              Nous ne vendons aucune donnée à un tiers. Nous ne partageons rien de
              ce que vous racontez avec qui que ce soit sans votre accord explicite.
              Il n&apos;y a aujourd&apos;hui aucun outil de suivi publicitaire sur
              le site. Vos séances ne servent jamais à entraîner un modèle d&apos;IA.
            </p>

            <h2 className="font-display font-normal text-2xl text-encre mt-12 mb-4">
              Vos droits
            </h2>
            <p>
              Depuis votre{" "}
              <Link href="/tableau-de-bord" className="text-petrole hover:text-encre transition-colors">
                tableau de bord
              </Link>
              , vous pouvez à tout moment télécharger l&apos;intégralité de vos
              données (droit à la portabilité) ou supprimer définitivement votre
              compte et toutes vos séances (droit à l&apos;effacement), en libre
              accès, sans avoir à nous écrire. Pour toute autre question sur vos
              données, la page{" "}
              <Link href="/contact" className="text-petrole hover:text-encre transition-colors">
                Contact
              </Link>{" "}
              reste ouverte.
            </p>
          </div>
        </div>
      </article>

      {/* ─── FOOTER ───────────────────────────────────────────────── */}
      <footer className="py-10 px-6 bg-encre">
        <div className="max-w-2xl mx-auto flex items-center justify-between">
          <Link
            href="/"
            className="font-sans text-sm text-papier/70 hover:text-petrole transition-colors"
          >
            ← Retour à l&apos;accueil
          </Link>
          <p className="font-display italic text-papier text-lg">
            Racontez-moi
          </p>
        </div>
      </footer>
    </main>
  );
}
