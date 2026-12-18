-- NEOTECH hardware gateway foundation.
-- Devices must be owned/authorized company equipment; never use this channel for covert person tracking.
create table if not exists public.recovery_assets (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  asset_code text not null,
  asset_type text not null check (asset_type in ('phone','laptop','vehicle','equipment','cargo','camera','other')),
  description text,
  serial_number text,
  status text not null default 'active' check (status in ('active','under_review','recovered','retired')),
  created_at timestamptz not null default now(),
  unique (organization_id, asset_code),
  unique (id, organization_id)
);
create table if not exists public.hardware_devices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  asset_id uuid,
  device_code text not null,
  device_type text not null check (device_type in ('gnss','ble','wifi','lorawan','rf_receiver','cellular_modem','gateway','other')),
  credential_hash text not null unique,
  enabled boolean not null default true,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  unique (organization_id, device_code),
  unique (id, organization_id),
  foreign key (asset_id, organization_id) references public.recovery_assets(id, organization_id)
);
create table if not exists public.hardware_telemetry (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  device_id uuid not null,
  external_event_id text not null,
  event_type text not null check (event_type in ('heartbeat','position','sensor')),
  observed_at timestamptz not null,
  received_at timestamptz not null default now(),
  latitude double precision,
  longitude double precision,
  accuracy_m double precision,
  battery_pct numeric(5,2),
  signal_dbm numeric(7,2),
  metadata jsonb not null default '{}'::jsonb,
  unique (device_id, external_event_id),
  foreign key (device_id, organization_id) references public.hardware_devices(id, organization_id),
  check ((latitude is null and longitude is null) or
    (latitude between -90 and 90 and longitude between -180 and 180)),
  check (accuracy_m is null or accuracy_m >= 0),
  check (battery_pct is null or battery_pct between 0 and 100),
  check (jsonb_typeof(metadata) = 'object')
);
create index if not exists recovery_assets_org_status_idx on public.recovery_assets(organization_id,status);
create index if not exists hardware_devices_org_enabled_idx on public.hardware_devices(organization_id,enabled);
create index if not exists hardware_telemetry_org_received_idx on public.hardware_telemetry(organization_id,received_at desc);
create index if not exists hardware_telemetry_device_observed_idx on public.hardware_telemetry(device_id,observed_at desc);

alter table public.recovery_assets enable row level security;
alter table public.hardware_devices enable row level security;
alter table public.hardware_telemetry enable row level security;

create policy "members read recovery assets" on public.recovery_assets for select to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=recovery_assets.organization_id and m.user_id=(select auth.uid()))
);
create policy "admins manage recovery assets" on public.recovery_assets for all to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=recovery_assets.organization_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','manager'))
) with check (
 exists(select 1 from public.organization_members m where m.organization_id=recovery_assets.organization_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin','manager'))
);
create policy "members read hardware devices" on public.hardware_devices for select to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=hardware_devices.organization_id and m.user_id=(select auth.uid()))
);
create policy "admins manage hardware devices" on public.hardware_devices for all to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=hardware_devices.organization_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin'))
) with check (
 exists(select 1 from public.organization_members m where m.organization_id=hardware_devices.organization_id and m.user_id=(select auth.uid()) and m.role in ('owner','admin'))
);
create policy "members read hardware telemetry" on public.hardware_telemetry for select to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=hardware_telemetry.organization_id and m.user_id=(select auth.uid()))
);
-- No authenticated INSERT/UPDATE/DELETE policy on telemetry: only the server-side device-ingest route may write it.
