import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@myriaddreamin/typst-ts-node-compiler"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
  // L'ancienne adresse technique affichait tout le site en double du vrai
  // domaine (constat du 05/11/2026). Seule l'adresse de production est visée :
  // les aperçus Vercel ont chacun leur propre adresse et restent accessibles.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "racontez-moi.vercel.app" }],
        destination: "https://racontez-moi.com/:path*",
        permanent: true,
      },
      // Article Q1 retiré du blog le 04/12/2026 (décision de Régis : il ne
      // remplissait pas son rôle). Les anciens liens mènent à l'article le plus proche.
      {
        source: "/blog/quelles-questions-poser-a-vos-parents-pendant-les-fetes",
        destination: "/blog/qu-offrir-a-ses-parents-quand-ils-ont-deja-tout",
        permanent: true,
      },
    ];
  },
  // En-têtes de sécurité sur toutes les réponses (A-2026-10-16-01,
  // 17/10/2026). Le site ne s'intègre jamais dans un cadre (aucun iframe) et
  // seule la séance utilise le micro ; le paiement passe par la page Stripe
  // hébergée. Une CSP complète sera construite et testée à part
  // (Next, Supabase, Sentry), d'abord en mode rapport seul.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "microphone=(self), camera=(), geolocation=(), payment=()" },
        ],
      },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  silent: true,
  disableLogger: true,
});
