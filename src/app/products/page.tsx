import Link from "next/link";
import {redirect} from "next/navigation";
import {createClient} from "@/lib/supabase/server";

export default async function ProductsPage() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) redirect("/#setup");

  const supabase = await createClient();
  const {data: auth, error: authError} = await supabase.auth.getUser();
  if (authError || !auth.user) redirect("/login");

  const {data: memberships} = await supabase
    .from("organization_members")
    .select("organization_id,role")
    .eq("user_id",auth.user.id)
    .limit(1);

  const membership = memberships?.[0];
  let organizationName = "Sin organización";
  let products: Array<{id:string;sku:string;name:string;description:string|null;unit:string;min_stock:number;active:boolean}> = [];

  if (membership) {
    const [{data: organization},{data: productRows}] = await Promise.all([
      supabase.from("organizations").select("name").eq("id",membership.organization_id).single(),
      supabase.from("products").select("id,sku,name,description,unit,min_stock,active").eq("organization_id",membership.organization_id).order("name"),
    ]);
    organizationName = organization?.name ?? organizationName;
    products = productRows ?? [];
  }

  return (
    <main className="dashboard">
      <aside>
        <Link className="brand" href="/app"><b>N</b> NEOTECH</Link>
        <p className="eyebrow">GESTIÓN</p>
        <Link className="selected" href="/products">▦　Inventario</Link>
        <div className="side-modules">
          <Link href="/app">↗　Ventas</Link>
          <Link href="/app">⇣　Compras</Link>
          <Link href="/app">◎　Clientes</Link>
          <Link href="/app">◇　Proveedores</Link>
        </div>
        <small>{auth.user.email}<br/>Cuenta autenticada</small>
      </aside>
      <section>
        <div className="eyebrow">NEOTECH / INVENTARIO / PRODUCTOS</div>
        <div className="page-heading">
          <div>
            <h1>Productos</h1>
            <p>{organizationName}</p>
          </div>
        </div>
        {!membership ? (
          <div className="notice">Aún no perteneces a una organización. Crea una organización y aplica el esquema de Supabase para comenzar.</div>
        ) : (
          <div className="table-shell">
            {products.length === 0 ? (
              <div className="empty-state">
                <strong>No hay productos registrados</strong>
                <p>Los productos aparecerán aquí cuando se agreguen a la organización.</p>
              </div>
            ) : (
              <table>
                <thead><tr><th>SKU</th><th>Producto</th><th>Unidad</th><th>Stock mínimo</th><th>Estado</th></tr></thead>
                <tbody>{products.map((product) => (
                  <tr key={product.id}>
                    <td><code>{product.sku}</code></td>
                    <td><strong>{product.name}</strong>{product.description && <small>{product.description}</small>}</td>
                    <td>{product.unit}</td>
                    <td>{product.min_stock}</td>
                    <td><span className={product.active ? "status active" : "status"}>{product.active ? "Activo" : "Inactivo"}</span></td>
                  </tr>
                ))}</tbody>
              </table>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
