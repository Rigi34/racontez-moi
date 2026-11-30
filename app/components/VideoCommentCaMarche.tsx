"use client";

import { useEffect, useRef, useState } from "react";

// Vidéo « Comment ça marche » (30/11/2026, validée par Régis) : servie par le
// site lui-même comme celle de l'accueil (pas de YouTube, pas de cookies
// tiers), rien n'est chargé avant le clic, sous-titres affichés d'office
// (public âgé). Sous la vidéo, quatre gros boutons pour aller directement à
// une partie : utile pour qui revoit la vidéo pour un seul point.
const CHAPITRES = [
  { titre: "La méthode", debut: 27.2 },
  { titre: "La séance", debut: 42.8 },
  { titre: "Votre espace", debut: 116.8 },
  { titre: "Le livre", debut: 195.2 },
] as const;

const minutes = (s: number) => {
  const t = Math.round(s);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
};

export default function VideoCommentCaMarche() {
  const video = useRef<HTMLVideoElement>(null);
  const [actif, setActif] = useState<number | null>(null);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const suivre = () => {
      let i: number | null = null;
      CHAPITRES.forEach((c, k) => {
        if (v.currentTime >= c.debut - 0.05) i = k;
      });
      setActif(i);
    };
    v.addEventListener("timeupdate", suivre);
    return () => v.removeEventListener("timeupdate", suivre);
  }, []);

  const aller = (debut: number) => {
    const v = video.current;
    if (!v) return;
    const lancer = () => {
      v.currentTime = debut;
      void v.play().catch(() => {});
    };
    if (v.readyState >= 1) lancer();
    else {
      v.addEventListener("loadedmetadata", lancer, { once: true });
      v.load();
    }
  };

  return (
    <div>
      <div className="relative aspect-video overflow-hidden rounded-sm bg-encre shadow-sm">
        <video
          ref={video}
          className="absolute inset-0 h-full w-full"
          controls
          preload="none"
          playsInline
          poster="/video/comment-ca-marche.jpg"
        >
          <source src="/video/comment-ca-marche.mp4" type="video/mp4" />
          <track kind="subtitles" src="/video/comment-ca-marche.fr.vtt" srcLang="fr" label="Français" default />
        </video>
      </div>
      <nav aria-label="Aller directement à une partie de la vidéo" className="mt-4">
        <p className="font-sans text-xs tracking-widest uppercase text-grege mb-3">Aller directement à</p>
        <div className="flex flex-wrap gap-2.5">
          {CHAPITRES.map((c, k) => (
            <button
              key={c.titre}
              type="button"
              onClick={() => aller(c.debut)}
              aria-current={actif === k ? "true" : undefined}
              className={`min-h-12 rounded-full border px-5 py-2.5 font-sans text-base transition-colors ${
                actif === k
                  ? "border-petrole bg-petrole text-papier"
                  : "border-grege/40 bg-blanc text-petrole hover:border-petrole"
              }`}
            >
              {c.titre}
              <span className={`ml-2 text-sm ${actif === k ? "text-papier/75" : "text-grege"}`}>{minutes(c.debut)}</span>
            </button>
          ))}
        </div>
      </nav>
      <p className="mt-4 font-sans text-[11px] text-grege">
        Voix de synthèse (Adrien) · Musique&nbsp;: «&nbsp;Opalescent&nbsp;», Eugenio Mininni (Mixkit) · Écrans
        d&apos;un compte de démonstration
      </p>
    </div>
  );
}
