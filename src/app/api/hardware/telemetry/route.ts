import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

export const dynamic = "force-dynamic";

const scalar = z.union([z.string().max(500), z.number().finite(), z.boolean(), z.null()]);
const eventSchema = z.object({
  event_id: z.string().trim().min(1).max(100),
  event_type: z.enum(["heartbeat", "position", "sensor"]),
  observed_at: z.string().datetime({ offset: true }),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  accuracy_m: z.number().min(0).max(100000).optional(),
  battery_pct: z.number().min(0).max(100).optional(),
  signal_dbm: z.number().min(-200).max(100).optional(),
  metadata: z.record(z.string(), scalar).default({}),
}).strict().superRefine((value, ctx) => {
  if ((value.latitude === undefined) !== (value.longitude === undefined)) {
    ctx.addIssue({ code: "custom", message: "latitude y longitude deben enviarse juntas." });
  }
  if (value.event_type === "position" && value.latitude === undefined) {
    ctx.addIssue({ code: "custom", message: "Un evento position requiere coordenadas del propio equipo autorizado." });
  }
});

import { authenticatedClient } from "@/lib/api/auth";

export async function GET(request: NextRequest) {
  const params = new URL(request.url).searchParams;
  const organizationId = params.get("organization_id") || "";
  const deviceId = params.get("device_id");
  if (!z.string().uuid().safeParse(organizationId).success) {
    return NextResponse.json({ error: "organization_id inválido." }, { status: 400 });
  }
  const { supabase, user } = await authenticatedClient();
  if (!user) return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  let query = supabase.from("hardware_telemetry")
    .select("id,device_id,event_type,observed_at,received_at,latitude,longitude,accuracy_m,battery_pct,signal_dbm,metadata")
    .eq("organization_id", organizationId)
    .order("observed_at", { ascending: false })
    .limit(100);
  if (deviceId) {
    if (!z.string().uuid().safeParse(deviceId).success) return NextResponse.json({ error: "device_id inválido." }, { status: 400 });
    query = query.eq("device_id", deviceId);
  }
  const { data, error } = await query;
  if (error) return NextResponse.json({ error: "No se pudo consultar telemetría." }, { status: 403 });
  return NextResponse.json({ data }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const token = request.headers.get("x-neotech-device-token") || "";
  if (token.length < 32 || token.length > 200) {
    return NextResponse.json({ error: "Credencial de dispositivo inválida." }, { status: 401 });
  }
  const bodyText = await request.text();
  if (bodyText.length > 12_000) return NextResponse.json({ error: "Evento demasiado grande." }, { status: 413 });
  let raw: unknown;
  try { raw = JSON.parse(bodyText); } catch { return NextResponse.json({ error: "JSON inválido." }, { status: 400 }); }
  const parsed = eventSchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json({ error: "Evento inválido.", details: parsed.error.flatten() }, { status: 400 });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return NextResponse.json({ error: "Ingesta de hardware no configurada." }, { status: 503 });

  const admin = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const credentialHash = createHash("sha256").update(token).digest("hex");
  const { data: device, error: deviceError } = await admin.from("hardware_devices")
    .select("id,organization_id,asset_id,enabled").eq("credential_hash", credentialHash).maybeSingle();

  if (deviceError || !device || !device.enabled) return NextResponse.json({ error: "Dispositivo no autorizado o deshabilitado." }, { status: 401 });

  const event = parsed.data;
  const { error: insertError } = await admin.from("hardware_telemetry").insert({
    organization_id: device.organization_id,
    device_id: device.id,
    external_event_id: event.event_id,
    event_type: event.event_type,
    observed_at: event.observed_at,
    latitude: event.latitude ?? null,
    longitude: event.longitude ?? null,
    accuracy_m: event.accuracy_m ?? null,
    battery_pct: event.battery_pct ?? null,
    signal_dbm: event.signal_dbm ?? null,
    metadata: event.metadata,
  });

  if (insertError?.code === "23505") {
    return NextResponse.json({ accepted: true, duplicate: true }, { status: 200, headers: { "Cache-Control": "no-store" } });
  }
  if (insertError) return NextResponse.json({ error: "No se pudo almacenar el evento." }, { status: 500 });

  const { error: heartbeatError } = await admin.from("hardware_devices")
    .update({ last_seen_at: new Date().toISOString() }).eq("id", device.id);
  if (heartbeatError) {
    // Telemetry is already committed; do not invite a duplicate retry for a status-only failure.
    return NextResponse.json({ accepted: true, device_status_updated: false }, { status: 202, headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json({ accepted: true, device_status_updated: true }, { status: 202, headers: { "Cache-Control": "no-store" } });
}
