# CREAMFIELDS / NEOTECH — implementation notes

## Live environment inspection
- Supabase project responded as active.
- Existing membership table is public.org_members, with org_id, user_id, role, is_active.
- Valid membership roles: owner, admin, manager, staff, read_only.
- Existing migration history contains the three business-operations migrations only; the hardware migration is not recorded as applied.
- Supabase health/security/performance issue query returned no findings at the requested warning threshold.

## Defect corrected
The earlier hardware migration used public.organization_members and organization_id as membership columns. That does not match the live schema. This revision uses org_members.org_id, user_id and is_active.

## Deployment status and gate
- This commit updates the feature/private-recovery-osint-foundation branch.
- The repository is public at the time of this upload. The owner intends to change its visibility to private; until that change is completed, repository contents are publicly accessible.
- This migration has NOT been applied to Supabase.
- No production deployment has been performed.
- Build, typecheck and integration tests remain pending.
- Keep all service-role keys server-side; never commit secrets.

## Operational boundary
Telemetry is for provisioned, owned or explicitly authorized hardware. It is not a mechanism for covertly locating or accessing a person's device.
