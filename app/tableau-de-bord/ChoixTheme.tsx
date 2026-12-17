"use client"

import { useState } from "react"
import { THEMES, type Theme } from "@/lib/themes"

// Livre à thème (14/12/2026) : toute la vie par défaut, ou un seul pan.
// Modifiable à tout moment ; les souvenirs déjà racontés restent dans le livre.
export default function ChoixTheme({ initial }: { initial: Theme }) {
  const [theme, setTheme] = useState<Theme>(initial)
  const [etat, setEtat] = useState<"" | "envoi" | "ok" | "erreur">("")

  async function changer(nouveau: Theme) {
    const avant = theme
    setTheme(nouveau)
    setEtat("envoi")
    const r = await fetch("/api/compte/theme", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ theme: nouveau }),
    }).catch(() => null)
    if (r?.ok) setEtat("ok")
    else {
      setTheme(avant)
      setEtat("erreur")
    }
  }

  return (
    <div id="theme-livre-choix" className="bg-blanc border border-grege rounded-lg p-6 sm:p-8 space-y-3 scroll-mt-4">
      <label htmlFor="theme-livre" className="block font-sans text-sm font-semibold uppercase tracking-widest text-grege">
        Votre livre raconte
      </label>
      <select
        id="theme-livre"
        value={theme}
        disabled={etat === "envoi"}
        onChange={(e) => changer(e.target.value as Theme)}
        className="w-full min-h-12 bg-papier border border-encre rounded-md font-sans text-[18px] text-encre px-4"
      >
        {(Object.keys(THEMES) as Theme[]).map((t) => (
          <option key={t} value={t}>
            {THEMES[t].libelle}
          </option>
        ))}
      </select>
      <p className="font-sans text-base text-grege leading-relaxed" aria-live="polite">
        {etat === "ok"
          ? "C'est noté. Les prochaines questions porteront sur ce thème."
          : etat === "erreur"
            ? "Le changement n'a pas pu être enregistré. Réessayez dans un instant."
            : "Pas besoin de raconter toute une vie : un seul pan suffit pour faire un beau livre. Vous pouvez changer quand vous voulez, vos souvenirs déjà racontés restent dans le livre."}
      </p>
    </div>
  )
}
