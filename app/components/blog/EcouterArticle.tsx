// Article lu à voix haute (11/12/2026, demande de Régis). Lecteur natif du
// navigateur : rien n'est chargé ni lancé avant le clic (preload="none").
export default function EcouterArticle({ src, duree }: { src: string; duree: string }) {
  return (
    <section aria-label="Écouter cet article" className="mb-10 rounded-[22px] bg-ambre-clair p-5 md:p-6">
      <p className="mb-3 font-sans text-sm font-medium text-encre">
        Écouter cet article <span className="font-normal text-grege">({duree})</span>
      </p>
      <audio controls preload="none" src={src} className="w-full" />
    </section>
  );
}
