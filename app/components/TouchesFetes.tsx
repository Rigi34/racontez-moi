// Touche « fêtes de fin d'année » autour du prix de lancement (05/12/2026,
// demande de Régis : sympathique, pas grossièrement commercial). Un filet
// ambre avec trois petites étoiles qui scintillent doucement (immobiles si
// l'utilisateur a demandé moins d'animations), et une phrase.
// À retirer avec l'offre de lancement (lib/promesses.ts OFFRE_LANCEMENT).

export function OrnementFetes({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-3 text-ambre ${className}`} aria-hidden="true">
      <span className="h-px w-12 bg-current opacity-50" />
      <svg width="64" height="16" viewBox="0 0 64 16" fill="currentColor">
        <path className="etoile-fetes" d="M8 4l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" />
        <path className="etoile-fetes etoile-fetes--2" d="M32 0l1.6 4.8L38.4 6.4l-4.8 1.6L32 12.8l-1.6-4.8L25.6 6.4l4.8-1.6z" />
        <path className="etoile-fetes etoile-fetes--3" d="M56 4l1 3 3 1-3 1-1 3-1-3-3-1 3-1z" />
      </svg>
      <span className="h-px w-12 bg-current opacity-50" />
    </div>
  );
}

export function PhraseFetes({ texte, className = "" }: { texte: string; className?: string }) {
  return <p className={`font-serif italic ${className}`}>{texte}</p>;
}

// Étiquette cadeau du code de lancement (22/12/2026) : discrète, sous le prix.
export function EtiquetteCode({ code, className = "" }: { code: string; className?: string }) {
  return (
    <p className={`inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-full border border-ambre/40 px-4 py-1.5 font-sans text-sm text-papier/85 ${className}`}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="text-ambre" aria-hidden="true">
        <rect x="3" y="9" width="18" height="12" rx="1.5" />
        <path d="M2 9h20M12 9v12M12 9c-1.5-3-5-4-5-1.5S10 9 12 9zM12 9c1.5-3 5-4 5-1.5S14 9 12 9z" />
      </svg>
      <span>Un petit cadeau en plus&nbsp;:</span>
      <span>
        <strong className="font-medium tracking-wider text-papier">{code}</strong>, −20&nbsp;% au paiement
      </span>
    </p>
  );
}
