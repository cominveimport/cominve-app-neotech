import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import OrganizationBootstrap from "./organization-bootstrap";

const modules = [
  ["▦", "Inventario"],
  ["↗", "Ventas"],
  ["⇣", "Compras"],
  ["◎", "Clientes"],
  ["◇", "Proveedores"],
  ["▤", "Reportes"],
];

export default async function Dashboard() {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    redirect("/#setup");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) redirect("/login");

  const { data: memberships, error: membershipError } = await supabase
    .from("organization_members")
    .select("organization_id, role, organizations(name)")
    .eq("user_id", data.user.id);

  return (
    <main className="dashboard">
      <aside>
        <Link className="brand" href="/app"><b>N</b> NEOTECH</Link>
        <p className="eyebrow">GESTIÓN</p>
        <div className="selected">▦　Panel general</div>
        <div className="side-modules">
          {modules.map(([icon, name]) => <div key={name}>{icon}　{name}</div>)}
        </div>
        <small>{data.user.email}<br />Cuenta autenticada</small>
      </aside>
      <section>
        <div className="eyebrow">NEOTECH / PANEL GENERAL</div>
        <h1>Resumen del negocio</h1>
        {membershipError ? (
          <div className="notice" role="alert">
            No se pudo consultar la organización. Comprueba que la migración de base de datos esté aplicada y que las políticas RLS estén activas.
          </div>
        ) : memberships.length === 0 ? (
          <OrganizationBootstrap />
        ) : (
          <>
            <div className="notice">
              Organización vinculada. Tu acceso se controla mediante el rol y las políticas de seguridad de la organización.
              <ul>
                {memberships.map((membership) => {
                  const relation = membership.organizations;
                  const organization = Array.isArray(relation) ? relation[0] : relation;
                  return (
                    <li key={membership.organization_id}>
                      {organization?.name ?? "Organización"} — {membership.role}
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="stats">
              {["Inventario", "Ventas", "Compras", "Clientes"].map((name) => (
                <article key={name}>
                  <span>{name}</span>
                  <strong>—</strong>
                  <small>Sin datos conectados</small>
                </article>
              ))}
            </div>
          </>
        )}
        <h2>Módulos de Neotech</h2>
        <div className="cards">
          {modules.map(([icon, name]) => (
            <article key={name}>
              <small>{icon}</small>
              <h3>{name}</h3>
              <p>EN PREPARACIÓN</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
