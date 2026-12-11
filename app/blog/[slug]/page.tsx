import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  getAllSlugs,
  getPostBySlug,
  extractToc,
  splitSources,
  splitIntro,
  slugify,
  dureeLisible,
  donneesStructurees,
} from "@/lib/blog";
import FondVivant from "@/app/components/FondVivant";
import EcouterArticle from "@/app/components/blog/EcouterArticle";
import VideoYoutube from "@/app/components/blog/VideoYoutube";

export function generateStaticParams() {
  return getAllSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return {};
  // Aperçu des liens partagés (Facebook, WhatsApp…) : sans ces champs, chaque
  // article affichait le titre et l'image de l'accueil. Next remplace le bloc
  // openGraph/twitter du layout en entier : tout est donc redonné ici.
  const visuel = post.video?.vignette ?? post.image;
  const image = visuel
    ? { url: visuel, width: 1280, height: 720, alt: post.title }
    : { url: "/og-image.jpg", width: 1200, height: 630, alt: "Une personne tenant le livre Racontez-moi" };
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: `/blog/${slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.description,
      url: `/blog/${slug}`,
      siteName: "Racontez-moi",
      locale: "fr_FR",
      publishedTime: post.date,
      images: [image],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.description,
      images: [image.url],
    },
  };
}

function headingText(children: React.ReactNode): string {
  if (typeof children === "string") return children;
  if (Array.isArray(children)) return children.map(headingText).join("");
  return "";
}

const composants: Components = {
                h1: ({ children }) => (
                  <h1 className="font-display font-normal text-4xl md:text-5xl text-encre mb-10 leading-[1.2]">
                    {children}
                  </h1>
                ),
                h2: ({ children }) => {
                  const id = slugify(headingText(children));
                  return (
                    <h2
                      id={id}
                      className="font-display font-normal text-2xl md:text-3xl text-encre mt-16 mb-6 leading-[1.3] scroll-mt-10"
                    >
                      {children}
                    </h2>
                  );
                },
                h3: ({ children }) => {
                  const id = slugify(headingText(children));
                  return (
                    <h3
                      id={id}
                      className="font-display font-normal text-xl md:text-2xl text-encre mt-10 mb-4 leading-[1.3] scroll-mt-10"
                    >
                      {children}
                    </h3>
                  );
                },
                p: ({ children }) => (
                  <p className="font-serif text-lg leading-[1.85] text-encre mb-7">
                    {children}
                  </p>
                ),
                strong: ({ children }) => (
                  <strong className="font-semibold">{children}</strong>
                ),
                em: ({ children }) => <em className="italic">{children}</em>,
                a: ({ href, children }) => (
                  <Link
                    href={href ?? "#"}
                    className="text-petrole underline decoration-petrole/40 hover:decoration-petrole transition-colors"
                  >
                    {children}
                  </Link>
                ),
                ul: ({ children }) => (
                  <ul className="font-serif text-lg leading-[1.85] text-encre list-disc pl-6 mb-7 space-y-2">
                    {children}
                  </ul>
                ),
                li: ({ children }) => <li>{children}</li>,
                // 23/11/2026 : listes numérotées, tableaux et encadré de fin
                // (article « questions des fêtes »).
                ol: ({ children }) => (
                  <ol className="font-serif text-lg leading-[1.85] text-encre list-decimal pl-7 mb-7 space-y-2">
                    {children}
                  </ol>
                ),
                blockquote: ({ children }) => (
                  <blockquote className="my-10 rounded-2xl bg-ambre-clair px-6 pt-6 pb-1 [&_p]:mb-5">
                    {children}
                  </blockquote>
                ),
                table: ({ children }) => (
                  <div className="mb-8 overflow-x-auto">
                    <table className="w-full border-collapse font-serif text-base md:text-lg text-encre">
                      {children}
                    </table>
                  </div>
                ),
                th: ({ children }) => (
                  <th className="border-b-2 border-sauge py-3 pr-4 text-left font-sans text-sm font-medium uppercase tracking-wide text-grege">
                    {children}
                  </th>
                ),
                td: ({ children }) => (
                  <td className="border-b border-sauge/60 py-3 pr-4 align-top leading-[1.6]">{children}</td>
                ),
              };

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) notFound();

  const { main, sources } = splitSources(post.body);
  const toc = extractToc(main);
  // Avec une vidéo, l'introduction s'affiche d'abord, puis la vidéo, puis la suite.
  const { intro, suite } = post.video ? splitIntro(main) : { intro: main, suite: "" };
  const { audio } = post;
  const Titre = composants.h1 as React.ElementType;
  // Le lecteur audio se place juste sous le titre de l'article.
  const composantsIntro: Components = audio
    ? {
        ...composants,
        h1: ({ children }) => (
          <>
            <Titre>{children}</Titre>
            <EcouterArticle src={audio.fichier} duree={dureeLisible(audio.duree)} />
          </>
        ),
      }
    : composants;
  const jsonLd = JSON.stringify(donneesStructurees(post)).replace(/</g, "\\u003c");

  return (
    <main className="relative isolate min-h-screen bg-blanc">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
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
          {/* Sommaire */}
          {toc.length > 0 && (
            <nav
              aria-label="Sommaire de l'article"
              className="mb-16 rounded-[22px] bg-sauge-clair p-6 md:p-7"
            >
              <p className="font-sans text-sm text-encre tracking-widest uppercase mb-4">
                Dans cet article
              </p>
              <ul className="space-y-2">
                {toc.map((item) => (
                  <li
                    key={item.slug}
                    className={item.level === 3 ? "pl-5 flex gap-2" : ""}
                  >
                    {item.level === 3 && (
                      <span className="text-grege" aria-hidden="true">—</span>
                    )}
                    <a
                      href={`#${item.slug}`}
                      className={
                        item.level === 2
                          ? "font-serif font-semibold text-base text-encre hover:text-petrole transition-colors"
                          : "font-serif text-base text-encre hover:text-petrole transition-colors"
                      }
                    >
                      {item.text}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}

          {/* Corps de l'article */}
          <div className="fr-typography">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={composantsIntro}
            >
              {intro}
            </ReactMarkdown>
            {post.video && (
              <VideoYoutube
                youtube={post.video.youtube}
                titre={post.title}
                vignette={post.video.vignette}
                duree={dureeLisible(post.video.duree)}
              />
            )}
            {suite && (
              <ReactMarkdown remarkPlugins={[remarkGfm]} components={composants}>
                {suite}
              </ReactMarkdown>
            )}
          </div>

          {/* Bloc sources — discret */}
          {sources && (
            <div className="mt-16 bg-sauge p-6">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  p: ({ children }) => (
                    <p className="font-sans text-sm text-grege leading-relaxed">
                      {children}
                    </p>
                  ),
                  em: ({ children }) => <em className="italic">{children}</em>,
                }}
              >
                {sources}
              </ReactMarkdown>
            </div>
          )}

          {/* Retour */}
          <div className="mt-16 pt-10 border-t border-grege flex items-center justify-between">
            <Link
              href="/blog"
              className="font-sans text-sm text-encre hover:text-petrole transition-colors"
            >
              ← Tous les articles
            </Link>
            <Link
              href="/#premiere-question"
              className="inline-block bg-encre text-blanc rounded-full font-sans font-medium text-base px-7 py-3 hover:bg-[#3A3632] transition-colors duration-200"
            >
              Commencer mon histoire →
            </Link>
          </div>
        </div>
      </article>

      {/* ─── FOOTER MINIMAL ───────────────────────────────────────── */}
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
