import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import HardwareConsole from "./workspace";

export const dynamic = "force-dynamic";

export default async function HardwarePage() {
  const supabase = await createClient();
  const { data: auth, error } = await supabase.auth.getUser();
  if (error || !auth.user) redirect("/login");

  const { data: memberships, error: membershipError } = await supabase
    .from("org_members")
    .select("org_id,role,is_active")
    .eq("user_id", auth.user.id)
    .eq("is_active", true);

  if (membershipError) {
    throw new Error("No se pudieron cargar las organizaciones autorizadas.");
  }

  const organizationIds = (memberships || []).map((m) => m.org_id);
  let organizations: Array<{ id: string; name: string; role: string }> = [];
  if (organizationIds.length) {
    const { data, error: organizationsError } = await supabase
      .from("organizations")
      .select("id,name")
      .in("id", organizationIds);
    if (organizationsError) {
      throw new Error("No se pudieron cargar los datos de organización.");
    }
    organizations = (data || []).map((org) => ({
      ...org,
      role: memberships?.find((m) => m.org_id === org.id)?.role || "read_only",
    }));
  }

  return <HardwareConsole organizations={organizations} />;
}
