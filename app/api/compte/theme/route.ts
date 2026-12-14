import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";
import { enregistrerTheme, estTheme } from "@/lib/themes";

// Livre à thème (14/12/2026) : toute la vie, ou un seul pan.
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non authentifié." }, { status: 401 });

  let body: { theme?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }
  if (!estTheme(body.theme)) return NextResponse.json({ error: "Thème inconnu." }, { status: 400 });

  const ok = await enregistrerTheme(supabase, user.id, body.theme);
  return ok
    ? NextResponse.json({ theme: body.theme })
    : NextResponse.json({ error: "Enregistrement impossible, réessayez." }, { status: 500 });
}
