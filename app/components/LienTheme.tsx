"use client";

import type { ReactNode } from "react";
import type { Theme } from "@/lib/themes";

// Carte cliquable de l'accueil (16/12/2026) : le choix est transmis à la
// séance offerte de la même page (cf. Seance.tsx), sans recharger. Sans
// JavaScript, ou depuis un autre site, l'adresse « /?theme=amour#premiere-question »
// donne le même résultat.
export const EVENEMENT_THEME = "racontez-moi:theme";

export default function LienTheme({ theme, className, children }: { theme: Theme; className?: string; children: ReactNode }) {
  return (
    <a
      href={`/?theme=${theme}#premiere-question`}
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        window.dispatchEvent(new CustomEvent(EVENEMENT_THEME, { detail: theme }));
        document.getElementById("premiere-question")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }}
    >
      {children}
    </a>
  );
}
