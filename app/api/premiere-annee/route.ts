import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { lireEnvoi } from "@/lib/premiere-annee";
import { extraireIp, verifierQuotaAnonyme } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  const envoi = lireEnvoi(await req.json().catch(() => null));
  if (!envoi) return NextResponse.json({ error: "Requête invalide." }, { status: 400 });

  try {
    if (!(await verifierQuotaAnonyme(extraireIp(req), "premiere_annee"))) {
      return NextResponse.json({ error: "Trop de tentatives. Réessayez demain." }, { status: 429 });
    }
  } catch (e) {
    console.error("verifierQuotaAnonyme (premiere_annee) échouée:", e);
    return NextResponse.json({ error: "Enregistrement impossible. Réessayez plus tard." }, { status: 500 });
  }

  // Tables fermées au public (RLS sans politique) : seul le serveur écrit.
  const service = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
  const { error } =
    envoi.type === "avis"
      ? await service
          .from("premiere_annee_avis")
          .insert({ situation: envoi.situation, garder: envoi.garder, rythme: envoi.rythme })
      : await service
          .from("premiere_annee_emails")
          .upsert({ email: envoi.email }, { onConflict: "email", ignoreDuplicates: true });
  if (error) {
    console.error("premiere_annee, enregistrement échoué:", error.message);
    return NextResponse.json({ error: "Enregistrement impossible. Réessayez plus tard." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
