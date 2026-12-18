"use client";

import { useCallback, useEffect, useState } from "react";

type Organization = { id: string; name: string; role: string };
type Device = { id: string; device_code: string; device_type: string; enabled: boolean; last_seen_at: string | null; created_at: string; asset_id: string | null };
type Telemetry = { id: string; device_id: string; event_type: string; observed_at: string; received_at: string; latitude: number | null; longitude: number | null; accuracy_m: number | null; battery_pct: number | null; signal_dbm: number | null; metadata: Record<string, unknown> };

export default function HardwareConsole({ organizations }: { organizations: Organization[] }) {
  const [orgId, setOrgId] = useState(organizations[0]?.id || "");
  const [devices, setDevices] = useState<Device[]>([]);
  const [events, setEvents] = useState<Telemetry[]>([]);
  const [code, setCode] = useState("");
  const [kind, setKind] = useState("gateway");
  const [token, setToken] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!orgId) return;
    const response = await fetch("/api/hardware/devices?organization_id=" + encodeURIComponent(orgId), { cache: "no-store" });
    const json = await response.json().catch(() => ({}));
    if (response.ok) setDevices(json.data || []);
    else setNotice(json.error || "No se pudo cargar el inventario de hardware.");
    const telemetryResponse = await fetch("/api/hardware/telemetry?organization_id=" + encodeURIComponent(orgId), { cache: "no-store" });
    const telemetryJson = await telemetryResponse.json().catch(() => ({}));
    if (telemetryResponse.ok) setEvents(telemetryJson.data || []);
  }, [orgId]);

  useEffect(() => { void load(); }, [load]);

  async function register() {
    setNotice(""); setToken("");
    if (!orgId || code.trim().length < 2) { setNotice("Selecciona organización e introduce un código de dispositivo."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/hardware/devices", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organization_id: orgId, device_code: code.trim(), device_type: kind, asset_id: null }),
      });
      const json = await response.json().catch(() => ({}));
      if (!response.ok) { setNotice(json.error || "No se pudo registrar el equipo."); return; }
      setToken(json.device_token);
      setCode("");
      setNotice("Equipo registrado. Copia el token ahora; no volverá a mostrarse.");
      await load();
    } catch { setNotice("Error de conexión al registrar el equipo."); }
    finally { setBusy(false); }
  }

  async function copyToken() {
    try { await navigator.clipboard.writeText(token); setNotice("Token copiado al portapapeles."); }
    catch { setNotice("No se pudo copiar automáticamente. Selecciona y copia el token manualmente."); }
  }

  const endpoint = "/api/hardware/telemetry";

  return <main style={{ minHeight: "100vh", padding: "28px clamp(16px,4vw,48px)", color: "#edf4ff", background: "#080e19" }}>
    <div style={{ maxWidth: 1120, margin: "0 auto" }}>
      <div style={{ color: "#54e0c1", font: "11px monospace", letterSpacing: ".16em" }}>NEOTECH / HARDWARE INTEGRATION</div>
      <h1 style={{ fontSize: "clamp(28px,5vw,44px)", margin: "12px 0 6px" }}>Consola de hardware</h1>
      <p style={{ color: "#91a2ba", maxWidth: 820, lineHeight: 1.7 }}>Registro de gateways y nodos de telemetría. Esta consola entrega credenciales individuales y recibe eventos enviados por equipos autorizados.</p>

      {!organizations.length ? <section style={{ padding: 18, border: "1px solid #6b4650", borderRadius: 12, background: "#241820", marginTop: 22 }}>
        No hay una organización vinculada a tu usuario. Primero debe crearse la organización y asignarte como owner o admin.
      </section> : <>
        <section style={{ border: "1px solid #23334a", borderRadius: 12, padding: 18, background: "#101a2a", marginTop: 22 }}>
          <h2 style={{ fontSize: 18, marginTop: 0 }}>Organización y registro</h2>
          <label style={{ display: "block", color: "#b9cced", fontSize: 12 }}>Organización
            <select value={orgId} onChange={e => { setOrgId(e.target.value); setToken(""); }} style={{ display: "block", width: "100%", marginTop: 7, padding: 12, borderRadius: 8, border: "1px solid #34445b", background: "#080e19", color: "#edf4ff" }}>
              {organizations.map(o => <option key={o.id} value={o.id}>{o.name} · {o.role}</option>)}
            </select>
          </label>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 12, marginTop: 14 }}>
            <label style={{ color: "#b9cced", fontSize: 12 }}>Código único
              <input value={code} onChange={e => setCode(e.target.value)} placeholder="NEO-GW-0001" style={{ display: "block", boxSizing: "border-box", width: "100%", marginTop: 7, padding: 12, borderRadius: 8, border: "1px solid #34445b", background: "#080e19", color: "#edf4ff" }} />
            </label>
            <label style={{ color: "#b9cced", fontSize: 12 }}>Tipo de hardware
              <select value={kind} onChange={e => setKind(e.target.value)} style={{ display: "block", width: "100%", marginTop: 7, padding: 12, borderRadius: 8, border: "1px solid #34445b", background: "#080e19", color: "#edf4ff" }}>
                <option value="gateway">Gateway</option><option value="gnss">GNSS</option><option value="ble">BLE</option><option value="wifi">Wi-Fi</option><option value="lorawan">LoRaWAN</option><option value="rf_receiver">Receptor RF</option><option value="cellular_modem">Módem celular</option><option value="other">Otro</option>
              </select>
            </label>
          </div>
          <button onClick={register} disabled={busy || !["owner","admin"].includes(organizations.find(o => o.id === orgId)?.role || "")} style={{ marginTop: 14, padding: "11px 15px", border: 0, borderRadius: 8, background: busy ? "#34445b" : "#54e0c1", color: "#07131a", fontWeight: 800, cursor: busy ? "wait" : "pointer" }}>{busy ? "Registrando…" : "Registrar hardware"}</button>
          {!["owner","admin"].includes(organizations.find(o => o.id === orgId)?.role || "") && <small style={{ display: "block", color: "#ffca75", marginTop: 8 }}>Solo owner/admin puede provisionar credenciales.</small>}
          {token && <div style={{ marginTop: 16, padding: 14, border: "1px solid #54e0c1", borderRadius: 9, background: "#0b2022" }}>
            <strong>Token del dispositivo — mostrar una sola vez</strong>
            <code style={{ display: "block", margin: "10px 0", overflowWrap: "anywhere", color: "#b9cced" }}>{token}</code>
            <button onClick={copyToken} style={{ padding: "9px 12px", border: 0, borderRadius: 7, background: "#54e0c1", color: "#07131a", fontWeight: 800 }}>Copiar token</button>
          </div>}
          {notice && <p role="status" style={{ color: "#ffca75", fontSize: 12, lineHeight: 1.6 }}>{notice}</p>}
        </section>

        <section style={{ border: "1px solid #23334a", borderRadius: 12, padding: 18, background: "#101a2a", marginTop: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h2 style={{ fontSize: 18, margin: 0 }}>Dispositivos registrados ({devices.length})</h2>
            <button onClick={() => void load()} style={{ padding: "8px 11px", border: "1px solid #34445b", borderRadius: 7, background: "transparent", color: "#b9cced" }}>Actualizar</button>
          </div>
          {!devices.length ? <p style={{ color: "#91a2ba", fontSize: 13 }}>Todavía no hay gateways ni nodos registrados.</p> :
            <div style={{ display: "grid", gap: 9, marginTop: 12 }}>
              {devices.map(d => <article key={d.id} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: 12, padding: 12, border: "1px solid #23334a", borderRadius: 8 }}>
                <div><strong>{d.device_code}</strong><small style={{ display: "block", color: "#91a2ba", marginTop: 5 }}>{d.device_type} · {d.id}</small><small style={{ display: "block", color: "#91a2ba" }}>Último contacto: {d.last_seen_at ? new Date(d.last_seen_at).toLocaleString() : "Sin conexión registrada"}</small></div>
                <strong style={{ color: d.enabled ? "#54e0c1" : "#ffca75" }}>{d.enabled ? "Habilitado" : "Deshabilitado"}</strong>
              </article>)}
            </div>}
        </section>

        <section style={{ border: "1px solid #23334a", borderRadius: 12, padding: 18, background: "#101a2a", marginTop: 16 }}>
          <h2 style={{ fontSize: 18, marginTop: 0 }}>Últimos eventos recibidos ({events.length})</h2>
          {!events.length ? <p style={{ color: "#91a2ba", fontSize: 13 }}>Sin telemetría recibida todavía.</p> : <div style={{ display: "grid", gap: 9 }}>
            {events.map(event => <article key={event.id} style={{ padding: 12, border: "1px solid #23334a", borderRadius: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}><strong>{event.event_type.toUpperCase()}</strong><small style={{ color: "#91a2ba" }}>{new Date(event.observed_at).toLocaleString()}</small></div>
              {event.latitude !== null && event.longitude !== null && <div style={{ color: "#54e0c1", marginTop: 7, fontSize: 13 }}>Lat {event.latitude.toFixed(6)} · Lon {event.longitude.toFixed(6)}{event.accuracy_m !== null ? " · ±" + event.accuracy_m + " m" : ""}</div>}
              <small style={{ display: "block", color: "#91a2ba", marginTop: 5 }}>Device {event.device_id} · Batería {event.battery_pct ?? "—"}% · Señal {event.signal_dbm ?? "—"} dBm</small>
              <small style={{ display: "block", color: "#91a2ba", marginTop: 4 }}>Recibido: {new Date(event.received_at).toLocaleString()}</small>
            </article>)}
          </div>}
        </section>

        <section style={{ border: "1px solid #23334a", borderRadius: 12, padding: 18, background: "#101a2a", marginTop: 16 }}>
          <h2 style={{ fontSize: 18, marginTop: 0 }}>Endpoint de telemetría</h2>
          <code style={{ display: "block", overflowWrap: "anywhere", color: "#54e0c1" }}>{endpoint}</code>
          <p style={{ color: "#91a2ba", fontSize: 12, lineHeight: 1.7 }}>Método POST · HTTPS · Cabecera <code>x-neotech-device-token</code> · JSON. El firmware debe validar certificados TLS y guardar su token en almacenamiento protegido.</p>
          <a href="https://github.com/cominveimport/cominve-app-neotech/blob/feature/private-recovery-osint-foundation/docs/HARDWARE_GATEWAY_PROTOCOL.md" target="_blank" rel="noreferrer" style={{ color: "#83aaff" }}>Especificación de integración v1 →</a>
        </section>
      </>}
      <aside style={{ marginTop: 18, padding: 14, borderRadius: 9, background: "#172235", color: "#b9cced", fontSize: 12, lineHeight: 1.7 }}>
        Registrar únicamente hardware propio o expresamente autorizado para activos empresariales. Las credenciales son individuales; no las incluyas en firmware público ni repositorios. La telemetría de ubicación debe responder a una finalidad documentada de recuperación del activo.
      </aside>
    </div>
  </main>;
}
