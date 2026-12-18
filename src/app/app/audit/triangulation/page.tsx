"use client";

import { useMemo, useState } from "react";

type Anchor = { x: number; y: number; label: string };
const anchors: Anchor[] = [
  { x: 12, y: 14, label: "RX-01" },
  { x: 88, y: 18, label: "RX-02" },
  { x: 18, y: 86, label: "RX-03" },
  { x: 84, y: 84, label: "RX-04" },
];
const truth = { x: 57, y: 53 };

function solveLeastSquares(points: Anchor[], ranges: number[]) {
  const base = points[0];
  let a11 = 0, a12 = 0, a22 = 0, b1 = 0, b2 = 0;
  for (let i = 1; i < points.length; i++) {
    const p = points[i];
    const rowX = 2 * (p.x - base.x);
    const rowY = 2 * (p.y - base.y);
    const rhs = ranges[0] ** 2 - ranges[i] ** 2 + p.x ** 2 - base.x ** 2 + p.y ** 2 - base.y ** 2;
    a11 += rowX * rowX; a12 += rowX * rowY; a22 += rowY * rowY;
    b1 += rowX * rhs; b2 += rowY * rhs;
  }
  const det = a11 * a22 - a12 * a12;
  if (Math.abs(det) < 1e-8) return null;
  return { x: (b1 * a22 - b2 * a12) / det, y: (a11 * b2 - a12 * b1) / det };
}

export default function TriangulationAuditPage() {
  const [method, setMethod] = useState<"toa" | "rssi">("toa");
  const [noise, setNoise] = useState(2);
  const [run, setRun] = useState(1);
  const result = useMemo(() => {
    const measured = anchors.map((a, i) => {
      const exact = Math.hypot(truth.x - a.x, truth.y - a.y);
      const deterministicNoise = Math.sin(run * 1.73 + i * 2.41) * noise;
      if (method === "toa") return Math.max(0.1, exact + deterministicNoise);
      const referenceDbm = -40;
      const pathLossExponent = 2.2;
      const rssi = referenceDbm - 10 * pathLossExponent * Math.log10(Math.max(exact, 0.1)) + deterministicNoise * 1.8;
      return 10 ** ((referenceDbm - rssi) / (10 * pathLossExponent));
    });
    const estimate = solveLeastSquares(anchors, measured);
    if (!estimate) return { estimate: null, error: null, residual: null, measured };
    const error = Math.hypot(estimate.x - truth.x, estimate.y - truth.y);
    const residual = Math.sqrt(measured.reduce((sum, range, i) => {
      const predicted = Math.hypot(estimate.x - anchors[i].x, estimate.y - anchors[i].y);
      return sum + (predicted - range) ** 2;
    }, 0) / measured.length);
    return { estimate, error, residual, measured };
  }, [method, noise, run]);

  const scale = 5.2;
  const px = (v: number) => 20 + v * scale;
  const py = (v: number) => 20 + v * scale;
  return (
    <main style={{ minHeight: "100vh", padding: "28px clamp(16px,4vw,48px)", color: "#edf4ff", background: "#080e19" }}>
      <div style={{ maxWidth: 1120, margin: "0 auto" }}>
        <div style={{ color: "#54e0c1", font: "11px monospace", letterSpacing: ".16em" }}>NEOTECH / AUDITORÍA TÉCNICA</div>
        <h1 style={{ fontSize: "clamp(28px,5vw,44px)", margin: "12px 0 6px" }}>Simulador de triangulación</h1>
        <p style={{ color: "#91a2ba", maxWidth: 760, lineHeight: 1.7 }}>Entorno reproducible con coordenadas y mediciones sintéticas para validar geometría, ruido y error del estimador. No captura ni consulta señales reales.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(230px,1fr))", gap: 14, margin: "24px 0" }}>
          <section style={{ border: "1px solid #23334a", borderRadius: 12, padding: 18, background: "#101a2a" }}>
            <label style={{ display: "block", color: "#91a2ba", fontSize: 12, marginBottom: 9 }}>Método convencional</label>
            <select value={method} onChange={e => setMethod(e.target.value as "toa" | "rssi")} style={{ width: "100%", padding: 12, background: "#080e19", color: "#edf4ff", border: "1px solid #34445b", borderRadius: 8 }}>
              <option value="toa">TOA / rangos simulados</option>
              <option value="rssi">RSSI / modelo log-distancia</option>
            </select>
            <p style={{ color: "#91a2ba", fontSize: 11, lineHeight: 1.5, marginBottom: 0 }}>{method === "toa" ? "Distancias sintéticas equivalentes a mediciones de tiempo de llegada." : "Conversión RSSI-distancia con exponente de pérdida configurable en el modelo."}</p>
          </section>
          <section style={{ border: "1px solid #23334a", borderRadius: 12, padding: 18, background: "#101a2a" }}>
            <label style={{ display: "flex", justifyContent: "space-between", color: "#91a2ba", fontSize: 12 }}>Ruido simulado <strong style={{ color: "#54e0c1" }}>{noise.toFixed(1)} u</strong></label>
            <input type="range" min="0" max="8" step=".5" value={noise} onChange={e => setNoise(Number(e.target.value))} style={{ width: "100%", margin: "18px 0" }} />
            <button onClick={() => setRun(v => v + 1)} style={{ width: "100%", padding: 11, border: 0, borderRadius: 8, background: "#54e0c1", color: "#07131a", fontWeight: 800, cursor: "pointer" }}>Nueva iteración</button>
          </section>
          <section style={{ border: "1px solid #23334a", borderRadius: 12, padding: 18, background: "#101a2a" }}>
            <div style={{ color: "#91a2ba", fontSize: 12 }}>Error de posición simulado</div>
            <strong style={{ display: "block", fontSize: 32, margin: "9px 0", color: result.error !== null && result.error < 10 ? "#54e0c1" : "#ffca75" }}>{result.error === null ? "N/D" : result.error.toFixed(2) + " u"}</strong>
            <small style={{ color: "#91a2ba" }}>RMSE de rangos: {result.residual?.toFixed(2) ?? "N/D"} u</small>
          </section>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 16 }}>
          <section style={{ border: "1px solid #23334a", borderRadius: 12, padding: 16, background: "#101a2a" }}>
            <h2 style={{ fontSize: 16, margin: "0 0 12px" }}>Geometría de estaciones</h2>
            <svg viewBox="0 0 560 560" role="img" aria-label="Plano sintético de cuatro receptores, posición real y estimada" style={{ width: "100%", height: "auto", background: "#0a1422", borderRadius: 8 }}>
              {Array.from({ length: 11 }, (_, i) => <g key={i}><line x1={20 + i * 52} y1="20" x2={20 + i * 52} y2="540" stroke="#1c2b40" /><line x1="20" y1={20 + i * 52} x2="540" y2={20 + i * 52} stroke="#1c2b40" /></g>)}
              {anchors.map((a, i) => <g key={a.label}><circle cx={px(a.x)} cy={py(a.y)} r="7" fill="#83aaff" /><text x={px(a.x) + 10} y={py(a.y) - 10} fill="#b9cced" fontSize="12">{a.label}</text><circle cx={px(a.x)} cy={py(a.y)} r={result.measured[i] * 2.6} fill="none" stroke="#83aaff" strokeOpacity=".22" strokeDasharray="5 5" /></g>)}
              <path d={"M " + (px(truth.x)-7) + " " + py(truth.y) + " L " + (px(truth.x)+7) + " " + py(truth.y) + " M " + px(truth.x) + " " + (py(truth.y)-7) + " L " + px(truth.x) + " " + (py(truth.y)+7)} stroke="#54e0c1" strokeWidth="3" />
              {result.estimate && <g><circle cx={px(result.estimate.x)} cy={py(result.estimate.y)} r="7" fill="#ffca75" /><line x1={px(truth.x)} y1={py(truth.y)} x2={px(result.estimate.x)} y2={py(result.estimate.y)} stroke="#ffca75" strokeDasharray="4 4" /></g>}
              <text x="30" y="32" fill="#54e0c1" fontSize="11">× Real</text><text x="100" y="32" fill="#ffca75" fontSize="11">● Estimada</text>
            </svg>
            <small style={{ color: "#91a2ba" }}>Plano cartesiano artificial; unidades arbitrarias. Círculos ilustran rangos, no cobertura RF real.</small>
          </section>
          <section style={{ border: "1px solid #23334a", borderRadius: 12, padding: 18, background: "#101a2a" }}>
            <h2 style={{ fontSize: 16, margin: "0 0 12px" }}>Resultado de auditoría</h2>
            <div style={{ display: "grid", gap: 12, fontSize: 13 }}>
              <div><span style={{ color: "#91a2ba" }}>Posición real sintética</span><strong style={{ display: "block" }}>X {truth.x.toFixed(1)} / Y {truth.y.toFixed(1)}</strong></div>
              <div><span style={{ color: "#91a2ba" }}>Estimación</span><strong style={{ display: "block" }}>{result.estimate ? "X " + result.estimate.x.toFixed(2) + " / Y " + result.estimate.y.toFixed(2) : "No disponible"}</strong></div>
              <div><span style={{ color: "#91a2ba" }}>Receptores simulados</span><strong style={{ display: "block" }}>4 estaciones · 2D</strong></div>
              <div><span style={{ color: "#91a2ba" }}>Método de solución</span><strong style={{ display: "block" }}>Mínimos cuadrados linealizados</strong></div>
              <div><span style={{ color: "#91a2ba" }}>Iteración</span><strong style={{ display: "block" }}>#{run}</strong></div>
            </div>
            <div style={{ marginTop: 22, padding: 13, borderRadius: 8, background: "#0a1422", color: "#91a2ba", fontSize: 11, lineHeight: 1.6 }}>La prueba solo valida el estimador bajo datos sintéticos. No demuestra cobertura, alcance, identificación de transmisores ni precisión de campo. Para una auditoría RF real se requieren mediciones de laboratorio y receptores autorizados.</div>
          </section>
        </div>
      </div>
    </main>
  );
}
