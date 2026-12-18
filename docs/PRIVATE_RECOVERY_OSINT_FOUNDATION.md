# NEOTECH PRIVATE RECOVERY — OSINT Foundation

## Purpose

Build a proprietary, multi-tenant service for locating and recovering customer-registered assets. The first delivery is the intelligence and case-management foundation; subsequent deliveries add device telemetry, fleet operations, and recovery workflows.

This document is an independent product specification. Tracklink is used only as a public-market benchmark for service categories and customer experience; this project must not copy its code, branding, text, UI, or confidential processes.

## Product boundary

Supported assets:
- Vehicles and motorcycles.
- Laptops and managed computers.
- Mobile devices enrolled by their owner or administrator.
- Cameras, NVRs, and other customer-owned IoT equipment.
- Cargo, machinery, and tagged business assets.

All location collection and device access must be based on customer ownership, documented authorization, or a legitimate administrative relationship. No covert camera/microphone activation, private-account access, interception of private communications, carrier-network intrusion, or tracking of unrelated people.

## Phase 1 — Intelligence & case foundation

### 1. Asset registry
- Tenant / organization.
- Asset category, make, model, serial number, IMEI or device identifier where applicable.
- Proof-of-ownership / authorization reference.
- Assigned customer, custodian, and authorized operators.
- Installed modules, capabilities, firmware, and last health check.
- Lifecycle state: registered, active, incident, recovery, recovered, retired.

### 2. Case intake
- Incident type: theft, loss, tampering, connectivity loss, or suspected movement.
- Reporter identity and authority.
- Incident time and last-known location, with source and timestamp.
- Police / insurer report reference when supplied by the customer.
- Case priority, assigned operator, timeline, tasks, and status.
- Evidence attachments with integrity hashes and access history.

### 3. Open-information correlation
The internal research workspace may correlate:
- Information supplied by the customer.
- Publicly accessible records and announcements, where lawful to use.
- Public business contact/location information relevant to a recovery case.
- Public listings that appear to reference the registered asset, subject to human verification.
- Customer-owned telemetry, enrolled-device reports, and authorized partner feeds.

For every observation, store:
- Source type and source reference.
- Retrieval timestamp.
- Original observation and normalized value.
- Geographic precision, if any.
- Reliability assessment and analyst notes.
- Whether the observation is independently corroborated.

Do not treat a name, phone number, IP address, public post, or approximate geolocation as proof that a particular person possesses an asset. Do not infer a person's home address or expose unrelated personal information. No credential-gated data, leaked datasets, private accounts, or unauthorized access.

### 4. Entity resolution
- Match candidate observations to an asset using stable asset identifiers where lawfully available.
- Score matches using explainable factors.
- Keep candidate matches separate from confirmed matches.
- Require human review before an observation changes a case status or triggers a field action.

### 5. Geospatial workspace
- Map verified and candidate observations in separate layers.
- Preserve the original coordinate, timestamp, source, and stated accuracy.
- Display uncertainty radius; never display a false 10 m accuracy.
- Distinguish last-known position, live device-reported position, and inferred area.
- Maintain a chronological movement / observation timeline.

### 6. Evidence and audit
- Append-only case events.
- File hashes and upload metadata.
- Role-based access and tenant isolation.
- Exportable case report with source provenance and confidence labels.
- Retention and deletion rules configured per contract and applicable requirements.

## Tracklink-inspired service benchmark

Public Tracklink Peru materials describe a customer-facing model that combines:
- Real-time vehicle location and route history.
- Theft-recovery service and an emergency monitoring center.
- Geofences / parking zones and movement alerts.
- Battery disconnection, tamper, ignition, speed, harsh-braking, stop, and route-deviation alerts.
- Fleet views, reports, odometer, and maintenance reminders.
- Optional hardware / sensor integrations and service tiers.

NEOTECH should translate these categories into original modules:
1. Protect — asset enrollment, health monitoring, geofences, tamper alerts.
2. Monitor — live status, route history, notifications, fleet dashboard.
3. Respond — incident intake, operator queue, escalation and recovery case.
4. Verify — evidence, source provenance, confidence and final report.
5. Manage — contracts, subscriptions, installations, device inventory and customer portal.

Reference pages reviewed:
- https://www.tracklink.com.pe/
- https://www.tracklink.pe/TracklinkPeru/PlanEmpresa.aspx
- https://www.tracklink.pe/TracklinkPeru/Empresa.aspx

## Proposed application modules

- asset-registry
- case-management
- public-source-workspace
- entity-resolution
- geospatial-workspace
- evidence-vault
- operator-console
- customer-portal
- notification-service
- billing-and-contracts
- device-connectors (later phase)
- fleet-telemetry (later phase)

## Initial data model

Core tables (all tenant-scoped):
- organizations
- org_members (org_id, user_id, role, is_active)
- assets
- asset_identifiers
- asset_modules
- recovery_cases
- case_events
- observations
- observation_sources
- observation_asset_matches
- evidence_files
- operator_assignments
- service_plans
- subscriptions
- audit_events

Every tenant-owned row must carry org_id; enforce tenant isolation in database policies and server-side authorization. Sensitive evidence must be stored in private object storage, not public buckets.

## Confidence model

Each observation carries an evidence class:
- customer_verified
- device_reported
- public_source
- partner_feed
- analyst_inference

Each location also carries:
- observed_at
- received_at
- latitude / longitude (when available)
- accuracy_m (only when provided or defensibly calculated)
- confidence
- corroboration_count

A case summary must not merge these classes into a single unqualified “live location”.

## Delivery sequence

1. OSINT / public-information workspace, asset registry, case intake, evidence provenance, and audit.
2. Customer portal and operator console.
3. Fleet telemetry and device health.
4. Authorized RF / GNSS / cellular hardware adapters, each with documented capabilities.
5. Recovery workflow, escalation, and service-level reporting.
6. Commercial plans, billing, and partner integrations.

## Acceptance criteria for Phase 1

- A customer can register an asset and attach ownership / authorization evidence.
- An operator can open a recovery case and record observations with source, timestamp, precision, and confidence.
- Candidate matches are visibly distinct from verified matches.
- A map never presents inferred or stale data as a live device location.
- Every access and material case change is audited.
- Tenant isolation is tested.
- No connector or feature can access a device, account, camera, or communication channel without an authorized integration and explicit access grant.
