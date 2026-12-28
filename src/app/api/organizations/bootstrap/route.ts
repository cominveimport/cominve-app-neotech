import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authenticatedClient } from "@/lib/api/auth";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
});

export async function POST(request: NextRequest) {
  const { supabase, user } = await authenticatedClient();
  if (!user) {
    return NextResponse.json({ error: "No autenticado." }, { status: 401 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "El nombre de la organización debe tener entre 2 y 120 caracteres." },
      { status: 400 },
    );
  }

  const { data, error } = await supabase.rpc(
    "create_organization_for_current_user",
    { p_name: parsed.data.name },
  );

  if (error) {
    const status = error.code === "42501" ? 403 : 400;
    return NextResponse.json(
      { error: "No se pudo crear la organización. Verifica que la migración de configuración inicial esté aplicada." },
      { status },
    );
  }

  return NextResponse.json({ data: data?.[0] ?? null }, { status: 201 });
}
