import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import Link from "next/link";
import FormulaireAdresse from "./FormulaireAdresse";
import FormulaireCouverture from "./FormulaireCouverture";
import BoutonCommande from "./BoutonCommande";
import LienFichierLivre from "./LienFichierLivre";
import { compilerInterieur } from "@/lib/manuscrit";
import { chargerFragmentsAvecPhotos } from "@/lib/photos";
import { PAGES_MINIMUM_RELIE } from "@/lib/lulu";
import FondVivant from "@/app/components/FondVivant";

export default async function MonLivrePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in");

  // Accès au manuscrit (aperçu PDF/EPUB, commande) réservé aux comptes
  // payés — trou trouvé le 11/09/2026 : cette page et les deux routes
  // d'export ne vérifiaient que l'authentification, pas le paiement.
  const { data: abonnement } = await supabase
    .from("abonnements")
    .select("status")
    .eq("user_id", user.id)
    .maybeSingle();
  if (abonnement?.status !== "active") redirect("/parcours");

  const [{ fragments, photosManquantes }, { data: adresse }, { data: commande }, { count: nombreRetires }] = await Promise.all([
    chargerFragmentsAvecPhotos(supabase, user.id),
    supabase.from("adresses_livraison").select("nom").eq("user_id", user.id).maybeSingle(),
    supabase.from("commandes_livre").select("statut").eq("user_id", user.id).in("statut", ["en_cours", "confirmee"]).maybeSingle(),
    // Souvenirs « retirés de mon livre » (a_revoir) : rappelés avant la validation.
    supabase.from("fragments").select("id", { count: "exact", head: true }).eq("user_id", user.id).eq("statut", "a_revoir"),
  ]);

  // Le nombre de pages inclut désormais les photos (elles occupent de la
  // place réelle dans la mise en page) — plus une estimation texte seul.
  const nombreFragments = fragments.length;
  const nombrePages = nombreFragments ? compilerInterieur(fragments).nombrePages : 0;
  const assezDePages = nombrePages >= PAGES_MINIMUM_RELIE;

  return (
    <div className="relative isolate min-h-screen bg-papier flex flex-col">
      <FondVivant entete fixe />
      <header className="relative px-8 py-6 flex items-center justify-between">
        <Link href="/" className="font-display text-xl italic text-petrole tracking-wide">
          Racontez-moi
        </Link>
        <Link href="/tableau-de-bord" className="font-sans text-sm text-encre hover:text-petrole transition-colors">
          Retour à mon parcours
        </Link>
      </header>

      <main className="flex-1 max-w-2xl mx-auto w-full px-8 py-16 space-y-12">
        <div>
          <h1 className="font-display text-3xl text-encre">Mon <em className="italic text-ambre-texte">livre</em></h1>
          <p className="font-sans text-base text-grege mt-2">
            {nombreFragments ?? 0} fragment{(nombreFragments ?? 0) > 1 ? "s" : ""} prêt{(nombreFragments ?? 0) > 1 ? "s" : ""} pour votre manuscrit.
          </p>
        </div>

        {!nombreFragments ? (
          <div className="bg-sauge border border-grege p-8 text-center space-y-4">
            <p className="font-display text-xl italic text-encre">
              Votre manuscrit n&apos;a pas encore de matière.
            </p>
            <p className="font-sans text-sm text-grege">
              Continuez vos séances — dès votre premier fragment validé, un aperçu de votre livre apparaîtra ici.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="space-y-3">
              <h2 className="font-display text-lg text-encre">Personnaliser mon livre</h2>
              <p className="font-sans text-sm text-grege">
                Titre, sous-titre et couleur de couverture — modifiables à tout moment avant l&apos;impression.
              </p>
              <FormulaireCouverture />
            </div>

            <div className="bg-sauge border border-grege p-6 space-y-3">
              <h2 className="font-display text-lg text-encre">Aperçu de votre manuscrit</h2>
              {photosManquantes > 0 && (
                <p className="font-sans text-sm text-grege">
                  {photosManquantes > 1
                    ? `${photosManquantes} photos ne sont plus disponibles et ont été retirées automatiquement de votre livre — le reste n'est pas affecté.`
                    : "1 photo n'est plus disponible et a été retirée automatiquement de votre livre — le reste n'est pas affecté."}
                </p>
              )}
              <div className="flex gap-3 flex-wrap">
                <LienFichierLivre
                  href="/api/manuscrit/apercu"
                  nouvelOnglet
                  className="font-sans text-sm border border-grege bg-blanc text-encre px-4 py-2 hover:border-encre transition-colors"
                >
                  Voir le PDF
                </LienFichierLivre>
                {/* Passe de bout en bout du 20/11/2026 : la couverture existait,
                    sans aucun lien pour la voir avant l'impression. */}
                <LienFichierLivre
                  href="/api/manuscrit/couverture"
                  nouvelOnglet
                  className="font-sans text-sm border border-grege bg-blanc text-encre px-4 py-2 hover:border-encre transition-colors"
                >
                  Voir la couverture
                </LienFichierLivre>
                <LienFichierLivre
                  href="/api/manuscrit/epub"
                  className="font-sans text-sm border border-grege bg-blanc text-encre px-4 py-2 hover:border-encre transition-colors"
                >
                  Télécharger l&apos;EPUB
                </LienFichierLivre>
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="font-display text-lg text-encre">Adresse de livraison</h2>
              <p className="font-sans text-sm text-grege">
                Nécessaire pour l&apos;impression du livre relié — vous pourrez la modifier à tout moment.
              </p>
              <FormulaireAdresse />
            </div>

            <div className="space-y-3 border-t border-grege/30 pt-8">
              <h2 className="font-display text-lg text-encre">Impression</h2>
              {commande ? (
                <p className="font-sans text-sm text-petrole">
                  {commande.statut === "confirmee"
                    ? "Votre livre a été envoyé à l'impression."
                    : "Votre commande est en cours de traitement."}
                </p>
              ) : !assezDePages ? (
                <p className="font-sans text-sm text-grege">
                  Votre manuscrit fait {nombrePages} page{nombrePages > 1 ? "s" : ""} pour l&apos;instant — il en faut au moins {PAGES_MINIMUM_RELIE} pour un livre relié. Continuez vos séances, l&apos;impression sera possible dès que vous y serez.
                </p>
              ) : (
                <>
                  <p className="font-sans text-base text-encre leading-relaxed">
                    Votre livre peut déjà être imprimé. Pas besoin d&apos;aller plus loin : vous pouvez le commander maintenant, ou continuer à raconter, à votre rythme.
                  </p>
                  <BoutonCommande adresseRemplie={!!adresse} nombreRetires={nombreRetires ?? 0} />
                </>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
