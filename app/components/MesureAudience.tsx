"use client";

import { Analytics } from "@vercel/analytics/next";
import { adresseMesuree } from "@/lib/mesure-audience";

export default function MesureAudience() {
  return (
    <Analytics
      beforeSend={(evenement) => {
        const url = adresseMesuree(evenement.url);
        return url ? { ...evenement, url } : null;
      }}
    />
  );
}
