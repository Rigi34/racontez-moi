import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import Link from "next/link";
import BoutonParcours from "./BoutonParcours";
import FondVivant from "@/app/components/FondVivant";
import { RYTHME_SEANCES, DUREE_PARCOURS, IMPRESSION_LIBRE, PRIX, OFFRE_LANCEMENT } from "@/lib/promesses";

export default async function ParcoursPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  const { data: abonnement } = await supabase
    .from("abonnements")
    .select("status")
    .eq("user_id", user.id)
    .maybeSingle();

  if (abonnement?.status === "active") redirect("/tableau-de-bord");

  return (
    <div className="relative isolate min-h-screen bg-papier flex flex-col">
      <FondVivant entete fixe />
      <header className="relative px-8 py-6 flex items-center justify-between">
        <Link href="/" className="font-display text-xl italic text-petrole tracking-wide">
          Racontez-moi
        </Link>
      </header>

      <main className="flex-1 max-w-xl mx-auto w-full px-6 py-20 text-center space-y-10">
        <div className="space-y-4">
          <h1 className="font-display text-3xl md:text-4xl text-encre leading-[1.25]">
            Jusqu&apos;à votre <em className="italic text-ambre-texte">livre relié</em>
          </h1>
          <p className="font-serif text-lg text-grege leading-relaxed">
            Un interlocuteur mémorial à votre rythme, séance après séance, pour composer le récit de votre vie.
          </p>
        </div>

        <div className="bg-blanc border border-sauge rounded-2xl px-8 py-10 space-y-2">
          <p className="font-display text-4xl text-encre">{PRIX}</p>
          <p className="font-sans text-xs uppercase tracking-widest text-ambre-texte">{OFFRE_LANCEMENT}</p>
          <p className="font-sans text-sm text-grege">Tout compris, aucun palier — en une fois ou en plusieurs fois via Klarna.</p>
        </div>

        <p className="font-sans text-sm text-grege">
          Pas d&apos;engagement caché, pas de facture surprise selon la longueur de votre récit : le prix total ne changera jamais, que vous le régliez en une fois ou en plusieurs fois.
        </p>

        {/* Garantie (décision de Régis, 11/09/2026, ramenée à 30 jours le
            03/10/2026) — emplacement 4/5. */}
        <p className="font-sans text-sm text-grege">
          Remboursement intégral, sans justification, dans les 30 jours qui suivent le paiement.
        </p>

        <div className="text-left space-y-4">
          <h2 className="font-display text-xl text-encre text-center">Ce qui est inclus</h2>
          <ul className="space-y-3 font-serif text-base text-grege leading-relaxed">
            <li>Des séances illimitées, {RYTHME_SEANCES}, pendant {DUREE_PARCOURS}. {IMPRESSION_LIBRE}</li>
            <li>Une mémoire qui vous suit d&apos;une séance à l&apos;autre — jamais deux fois la même question.</li>
            <li>Vous relisez, vous corrigez, vous validez : le livre reste fidèle à vos mots.</li>
            <li>Votre manuscrit complet en PDF et ebook, à la fin de votre récit.</li>
            <li>Le livre imprimé et relié couleur, envoyé chez vous — inclus, quelle que soit la longueur de votre récit.</li>
          </ul>
        </div>

        <BoutonParcours />
      </main>
    </div>
  );
}
