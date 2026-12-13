-- Initial Neotech schema. Apply only to a dedicated Neotech Supabase project.
create extension if not exists pgcrypto;
create table public.organizations (
 id uuid primary key default gen_random_uuid(),
 name text not null check (length(trim(name)) between 2 and 120),
 created_at timestamptz not null default now()
);
create table public.organization_members (
 organization_id uuid not null references public.organizations(id) on delete cascade,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null default 'staff' check (role in ('owner','admin','manager','staff','viewer')),
 created_at timestamptz not null default now(),
 primary key (organization_id,user_id)
);
create table public.products (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete cascade,
 sku text not null, name text not null, description text,
 unit text not null default 'unidad',
 min_stock numeric(14,3) not null default 0 check (min_stock>=0),
 active boolean not null default true, created_at timestamptz not null default now(),
 unique (organization_id,sku), unique (id,organization_id)
);
create table public.warehouses (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete cascade,
 code text not null, name text not null, active boolean not null default true,
 created_at timestamptz not null default now(), unique (organization_id,code), unique (id,organization_id)
);
create table public.customers (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete cascade,
 name text not null, tax_id text, email text, phone text, address text,
 created_at timestamptz not null default now(), unique (id,organization_id)
);
create table public.suppliers (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete cascade,
 name text not null, tax_id text, email text, phone text, address text,
 created_at timestamptz not null default now(), unique (id,organization_id)
);
create table public.sales (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete cascade,
 customer_id uuid,
 document_number text,
 status text not null default 'draft' check (status in ('draft','pending','approved','posted','cancelled')),
 currency text not null check (currency in ('PEN','USD')),
 subtotal numeric(14,2) not null default 0 check (subtotal>=0),
 tax_total numeric(14,2) not null default 0 check (tax_total>=0),
 total numeric(14,2) not null default 0 check (total>=0),
 created_at timestamptz not null default now(),
 foreign key (customer_id,organization_id) references public.customers(id,organization_id)
);
create table public.purchases (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete cascade,
 supplier_id uuid,
 document_number text,
 status text not null default 'draft' check (status in ('draft','pending','approved','received','cancelled')),
 currency text not null check (currency in ('PEN','USD')),
 subtotal numeric(14,2) not null default 0 check (subtotal>=0),
 tax_total numeric(14,2) not null default 0 check (tax_total>=0),
 total numeric(14,2) not null default 0 check (total>=0),
 created_at timestamptz not null default now(),
 foreign key (supplier_id,organization_id) references public.suppliers(id,organization_id)
);
create table public.inventory_movements (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete cascade,
 product_id uuid not null,
 warehouse_id uuid not null,
 movement_type text not null check (movement_type in ('in','out','adjustment','transfer_in','transfer_out')),
 quantity numeric(14,3) not null check (quantity>0),
 reference text, status text not null default 'draft' check (status in ('draft','posted','cancelled')),
 created_by uuid references auth.users(id), created_at timestamptz not null default now(),
 foreign key (product_id,organization_id) references public.products(id,organization_id),
 foreign key (warehouse_id,organization_id) references public.warehouses(id,organization_id)
);
create table public.audit_logs (
 id uuid primary key default gen_random_uuid(),
 organization_id uuid not null references public.organizations(id) on delete cascade,
 actor_id uuid references auth.users(id), action text not null, entity_type text not null,
 entity_id uuid, metadata jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create index products_org_name_idx on public.products(organization_id,name);
create index inventory_org_product_idx on public.inventory_movements(organization_id,product_id,created_at desc);
create index sales_org_date_idx on public.sales(organization_id,created_at desc);
create index purchases_org_date_idx on public.purchases(organization_id,created_at desc);

alter table public.organizations enable row level security;
alter table public.organization_members enable row level security;
alter table public.products enable row level security;
alter table public.warehouses enable row level security;
alter table public.customers enable row level security;
alter table public.suppliers enable row level security;
alter table public.sales enable row level security;
alter table public.purchases enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.audit_logs enable row level security;

create policy "read own memberships" on public.organization_members for select to authenticated using (user_id=(select auth.uid()));
create policy "members read organizations" on public.organizations for select to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=id and m.user_id=(select auth.uid()))
);
create policy "members read products" on public.products for select to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=products.organization_id and m.user_id=(select auth.uid()))
);
create policy "managers manage products" on public.products for all to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=products.organization_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','manager'))
) with check (
 exists(select 1 from public.organization_members m where m.organization_id=products.organization_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','manager'))
);
create policy "members read warehouses" on public.warehouses for select to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=warehouses.organization_id and m.user_id=(select auth.uid()))
);
create policy "admins manage warehouses" on public.warehouses for all to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=warehouses.organization_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin'))
) with check (
 exists(select 1 from public.organization_members m where m.organization_id=warehouses.organization_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin'))
);
create policy "members read customers" on public.customers for select to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=customers.organization_id and m.user_id=(select auth.uid()))
);
create policy "staff manage customers" on public.customers for all to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=customers.organization_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','manager','staff'))
) with check (
 exists(select 1 from public.organization_members m where m.organization_id=customers.organization_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','manager','staff'))
);
create policy "members read suppliers" on public.suppliers for select to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=suppliers.organization_id and m.user_id=(select auth.uid()))
);
create policy "managers manage suppliers" on public.suppliers for all to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=suppliers.organization_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','manager'))
) with check (
 exists(select 1 from public.organization_members m where m.organization_id=suppliers.organization_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','manager'))
);
create policy "members read sales" on public.sales for select to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=sales.organization_id and m.user_id=(select auth.uid()))
);
create policy "staff create sales" on public.sales for insert to authenticated with check (
 exists(select 1 from public.organization_members m where m.organization_id=sales.organization_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','manager','staff'))
);
create policy "managers update sales" on public.sales for update to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=sales.organization_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','manager'))
) with check (
 exists(select 1 from public.organization_members m where m.organization_id=sales.organization_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','manager'))
);
create policy "members read purchases" on public.purchases for select to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=purchases.organization_id and m.user_id=(select auth.uid()))
);
create policy "managers manage purchases" on public.purchases for all to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=purchases.organization_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','manager'))
) with check (
 exists(select 1 from public.organization_members m where m.organization_id=purchases.organization_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','manager'))
);
create policy "members read inventory" on public.inventory_movements for select to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=inventory_movements.organization_id and m.user_id=(select auth.uid()))
);
create policy "staff create inventory drafts" on public.inventory_movements for insert to authenticated with check (
 status='draft' and exists(select 1 from public.organization_members m where m.organization_id=inventory_movements.organization_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','manager','staff'))
);
create policy "admins read audit" on public.audit_logs for select to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=audit_logs.organization_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin'))
);
