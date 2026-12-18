import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import HardwareConsole from "./workspace";

export const dynamic = "force-dynamic";

export default async function HardwarePage() {
  const supabase = await createClient();
  const { data: auth, error } = await supabase.auth.getUser();
  if (error || !auth.user) redirect("/login");
  const { data: memberships } = await supabase
    .from("organization_members")
    .select("organization_id,role")
    .eq("user_id", auth.user.id);
  const organizationIds = (memberships || []).map((m) => m.organization_id);
  let organizations: Array<{ id: string; name: string; role: string }> = [];
  if (organizationIds.length) {
    const { data } = await supabase.from("organizations").select("id,name").in("id", organizationIds);
    organizations = (data || []).map((org) => ({
      ...org,
      role: memberships?.find((m) => m.organization_id === org.id)?.role || "viewer",
    }));
  }
  return <HardwareConsole organizations={organizations} />;
}
