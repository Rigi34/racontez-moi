import Image from "next/image";
import Link from "next/link";
import { CARTES_THEMES } from "@/lib/cartes-themes";
import { typographierFrancais } from "@/lib/typst";
import LienTheme from "./LienTheme";

const TEINTES = [
  { fond: "bg-ambre-clair", texte: "text-ambre-texte" },
  { fond: "bg-sauge-clair", texte: "text-[#6B6035]" },
  { fond: "bg-petrole-clair", texte: "text-petrole" },
];

// « Toute une vie, ou un seul chapitre » (16/12/2026, maquette validée par
// Régis) : juste après les trois étapes, quand le visiteur se demande si sa
// vie entière n'est pas trop à raconter. Sur téléphone, les cartes glissent.
export default function SectionThemes() {
  return (
    <section className="pb-16 md:pb-24 px-6" aria-labelledby="titre-themes">
      <div className="max-w-6xl mx-auto">
        <h2 id="titre-themes" className="font-display font-normal text-3xl md:text-4xl text-encre text-center mb-4 text-balance">
          Toute une vie, ou <em className="italic text-ambre-texte">un seul chapitre</em>
        </h2>
        <p className="font-serif text-lg leading-[1.75] text-encre/85 text-center max-w-2xl mx-auto mb-9 text-balance">
          Pas besoin de tout raconter. Vous pouvez choisir une seule partie de votre vie, et en faire un livre à
          part entière. Touchez un thème pour commencer.
        </p>
        <ul className="-mx-6 px-6 scroll-pl-6 flex gap-4 overflow-x-auto snap-x snap-mandatory pb-3 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-2 lg:grid-cols-4 sm:gap-5 sm:overflow-visible sm:pb-0">
          {CARTES_THEMES.map((c, i) => {
            const t = TEINTES[i % TEINTES.length];
            return (
              <li key={c.theme} className="snap-start shrink-0 w-[72%] sm:w-auto">
                <LienTheme
                  theme={c.theme}
                  className={`group flex h-full flex-col overflow-hidden rounded-[22px] ${t.fond} focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-petrole`}
                >
                  <span className="relative block aspect-[1.57] overflow-hidden">
                    <Image
                      src={`/themes/${c.theme}.webp`}
                      alt={c.alt}
                      fill
                      sizes="(max-width: 640px) 72vw, (max-width: 1024px) 45vw, 280px"
                      className="object-cover saturate-[.85] transition-transform duration-500 motion-safe:group-hover:scale-[1.03]"
                    />
                  </span>
                  <span className="flex flex-1 flex-col px-5 pt-4 pb-5">
                    <span className="font-display text-xl text-encre leading-snug mb-2">{typographierFrancais(c.titre)}</span>
                    <span className={`font-serif italic text-base leading-[1.5] ${t.texte} mb-4`}>
                      {typographierFrancais(`« ${c.question} »`)}
                    </span>
                    <span className="mt-auto font-sans text-sm font-medium text-encre underline decoration-encre/30 underline-offset-4 group-hover:decoration-encre">
                      Commencer ce chapitre →
                    </span>
                  </span>
                </LienTheme>
              </li>
            );
          })}
        </ul>
        {/* Le livre entier reste le choix de départ (Régis, 17/12/2026). */}
        <p className="mt-9 text-center font-serif text-lg text-encre">
          Vous préférez raconter toute votre histoire&nbsp;?{" "}
          <LienTheme
            theme="vie"
            className="font-sans text-base font-medium text-petrole underline decoration-sauge underline-offset-4 hover:decoration-petrole"
          >
            Commencez par le premier souvenir →
          </LienTheme>
        </p>
        <p className="mt-5 font-sans text-[15px] leading-relaxed text-grege text-center max-w-2xl mx-auto text-balance">
          Un chapitre en appelle souvent un autre&nbsp;: ajoutez-en autant que vous voulez, dans le même livre et
          au même prix. Livre relié à partir de 24 pages.
        </p>
        <p className="mt-5 text-center font-serif text-lg text-encre text-balance">
          Un bébé vient d&apos;arriver&nbsp;?{" "}
          <Link
            href="/premiere-annee"
            className="font-sans text-base font-medium text-petrole underline decoration-sauge underline-offset-4 hover:decoration-petrole"
          >
            Imaginez avec nous le livre de sa première année →
          </Link>
        </p>
      </div>
    </section>
  );
}
