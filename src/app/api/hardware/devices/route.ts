import { randomBytes, createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authenticatedClient } from "@/lib/api/auth";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  organization_id: z.string().uuid(),
  device_code: z.string().trim().min(2).max(80).regex(/^[a-zA-Z0-9._-]+$/),
  device_type: z.enum(["gnss","ble","wifi","lorawan","rf_receiver","cellular_modem","gateway","other"]),
  asset_id: z.string().uuid().nullable().optional(),
}).strict();

export async function GET(request: NextRequest) {
  const organizationId = new URL(request.url).searchParams.get("organization_id");
  if (!organizationId || !z.string().uuid().safeParse(organizationId).success) {
    return NextResponse.json({ error: "organization_id inválido." }, { status: 400 });
  }
  const { supabase, user } = await authenticatedClient();
  if (!user) return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  const { data, error } = await supabase.from("hardware_devices")
    .select("id,organization_id,asset_id,device_code,device_type,enabled,last_seen_at,created_at")
    .eq("organization_id", organizationId).order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: "No se pudieron consultar los dispositivos." }, { status: 403 });
  return NextResponse.json({ data }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const { supabase, user } = await authenticatedClient();
  if (!user) return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > 4_096) {
    return NextResponse.json({ error: "Solicitud demasiado grande." }, { status: 413 });
  }
  const bodyText = await request.text();
  if (bodyText.length > 4_096) {
    return NextResponse.json({ error: "Solicitud demasiado grande." }, { status: 413 });
  }
  let raw: unknown;
  try { raw = JSON.parse(bodyText); }
  catch { return NextResponse.json({ error: "JSON inválido." }, { status: 400 }); }
  const parsed = createSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: "Datos de dispositivo inválidos.", details: parsed.error.flatten() }, { status: 400 });

  const token = randomBytes(32).toString("base64url");
  const credentialHash = createHash("sha256").update(token).digest("hex");
  const { data, error } = await supabase.from("hardware_devices").insert({
    ...parsed.data,
    credential_hash: credentialHash,
  }).select("id,organization_id,asset_id,device_code,device_type,enabled,created_at").single();

  if (error) return NextResponse.json({ error: "No se pudo registrar. Verifica que seas administrador y que el código no exista." }, { status: 403 });
  return NextResponse.json({
    data,
    device_token: token,
    warning: "Copia el token ahora. Solo se muestra una vez y no puede recuperarse.",
  }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
