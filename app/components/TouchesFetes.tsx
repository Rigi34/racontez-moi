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
