-- Persistent, atomic per-device telemetry rate limit. Apply only after review.
create table if not exists public.hardware_telemetry_rate_limits (
  device_id uuid not null references public.hardware_devices(id) on delete cascade,
  window_started_at timestamptz not null,
  request_count integer not null check (request_count > 0),
  primary key (device_id, window_started_at)
);

alter table public.hardware_telemetry_rate_limits enable row level security;
-- No client policies: only the server-side service role can execute the limiter.

create or replace function public.consume_hardware_telemetry_rate_limit(
  p_device_id uuid,
  p_limit integer default 60
)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_window timestamptz := date_trunc('minute', now());
  v_count integer;
begin
  if p_device_id is null or p_limit < 1 or p_limit > 600 then
    raise exception 'invalid rate-limit arguments';
  end if;

  -- Keep only the current and immediately preceding windows for this device.
  delete from public.hardware_telemetry_rate_limits
  where device_id = p_device_id
    and window_started_at < v_window - interval '1 minute';

  insert into public.hardware_telemetry_rate_limits(device_id, window_started_at, request_count)
  values (p_device_id, v_window, 1)
  on conflict (device_id, window_started_at)
  do update set request_count = public.hardware_telemetry_rate_limits.request_count + 1
  returning request_count into v_count;

  return v_count <= p_limit;
end;
$$;

revoke all on public.hardware_telemetry_rate_limits from anon, authenticated;
revoke all on function public.consume_hardware_telemetry_rate_limit(uuid, integer) from public, anon, authenticated;
grant execute on function public.consume_hardware_telemetry_rate_limit(uuid, integer) to service_role;
