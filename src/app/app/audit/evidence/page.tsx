"use client";

import { useMemo, useState } from "react";

type Finding = { type: string; value: string; count: number };

function extractFindings(source: string): Finding[] {
  const patterns: Array<[string, RegExp]> = [
    ["URL", /https?:\\/\\/[^\\s<>"']+/gi],
    ["IPv4", /\\b(?:(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\.){3}(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)\\b/g],
    ["Coordenada", /(?:-?\\d{1,2}\\.\\d{4,})\\s*[,;]\\s*(-?\\d{1,3}\\.\\d{4,})/g],
    ["Fecha/hora", /\\b\\d{4}[-/]\\d{2}[-/]\\d{2}(?:[ T]\\d{2}:\\d{2}(?::\\d{2})?)?\\b/g],
    ["Teléfono (patrón)", /(?<!\\w)(?:\\+?\\d[\\d ().-]{7,}\\d)(?!\\w)/g],
    ["Correo", /\\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}\\b/gi],
  ];
  const results: Finding[] = [];
  for (const [type, regex] of patterns) {
    const matches = [...source.matchAll(regex)];
    const counts = new Map<string, number>();
    for (const match of matches) {
      const value = (match[0] ?? "").trim().replace(/[),.;]+$/, "");
      if (value) counts.set(value, (counts.get(value) ?? 0) + 1);
    }
    for (const [value, count] of counts) results.push({ type, value, count });
  }
  return results;
}

export default function EvidenceWorkspacePage() {
  const [source, setSource] = useState("");
  const findings = useMemo(() => extractFindings(source), [source]);
  const grouped = useMemo(() => {
    const groups = new Map<string, Finding[]>();
    for (const finding of findings) groups.set(finding.type, [...(groups.get(finding.type) ?? []), finding]);
    return [...groups.entries()];
  }, [findings]);

  function exportReport() {
    const report = {
      generatedAt: new Date().toISOString(),
      method: "Análisis local de texto aportado por el operador",
      sourceLength: source.length,
      findings,
      limitations: "Los patrones detectados no verifican identidad, titularidad, vigencia, ubicación física ni actividad. Requieren corroboración independiente y procedencia documentada.",
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "neotech-evidence-report.json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main style={{ minHeight: "100vh", padding: "28px clamp(16px,4vw,48px)", color: "#edf4ff", background: "#080e19" }}>
      <div style={{ maxWidth: 1120, margin: "0 auto" }}>
        <div style={{ color: "#54e0c1", font: "11px monospace", letterSpacing: ".16em" }}>NEOTECH / AUDITORÍA FORENSE</div>
        <h1 style={{ fontSize: "clamp(28px,5vw,44px)", margin: "12px 0 6px" }}>Espacio de análisis de evidencias</h1>
        <p style={{ color: "#91a2ba", maxWidth: 780, lineHeight: 1.7 }}>Analiza texto y registros que el operador esté autorizado a examinar. La extracción se ejecuta localmente en esta pantalla; el contenido no se envía a un servicio externo ni se guarda en una base de datos.</p>
        <section style={{ border: "1px solid #23334a", borderRadius: 12, padding: 18, background: "#101a2a", marginTop: 22 }}>
          <label htmlFor="evidence-source" style={{ display: "block", color: "#b9cced", fontSize: 13, marginBottom: 10 }}>Texto o registro de evidencia</label>
          <textarea id="evidence-source" value={source} onChange={e => setSource(e.target.value)} placeholder="Pega aquí un registro, texto o extracto obtenido legítimamente..." rows={12} style={{ width: "100%", resize: "vertical", boxSizing: "border-box", padding: 14, borderRadius: 8, border: "1px solid #34445b", background: "#080e19", color: "#edf4ff", font: "13px/1.6 ui-monospace, monospace" }} />
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12, marginTop: 12 }}>
            <small style={{ color: "#91a2ba" }}>{source.length.toLocaleString()} caracteres · {findings.length} hallazgos únicos</small>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => setSource("")} style={{ padding: "10px 14px", border: "1px solid #34445b", borderRadius: 8, background: "transparent", color: "#b9cced", cursor: "pointer" }}>Limpiar</button>
              <button onClick={exportReport} disabled={!findings.length} style={{ padding: "10px 14px", border: 0, borderRadius: 8, background: findings.length ? "#54e0c1" : "#34445b", color: "#07131a", fontWeight: 800, cursor: findings.length ? "pointer" : "not-allowed" }}>Exportar JSON</button>
            </div>
          </div>
        </section>
        <section style={{ marginTop: 22 }}>
          <h2 style={{ fontSize: 18 }}>Hallazgos extraídos</h2>
          {!findings.length ? <p style={{ color: "#91a2ba", padding: 18, border: "1px dashed #34445b", borderRadius: 10 }}>Los resultados aparecerán aquí al introducir evidencia.</p> : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 12 }}>
              {grouped.map(([type, items]) => <article key={type} style={{ border: "1px solid #23334a", borderRadius: 10, padding: 14, background: "#101a2a", minWidth: 0 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, marginBottom: 10 }}><strong>{type}</strong><small style={{ color: "#54e0c1" }}>{items.length}</small></div>
                <ul style={{ margin: 0, paddingLeft: 18, overflowWrap: "anywhere", color: "#b9cced", fontSize: 12, lineHeight: 1.8 }}>
                  {items.map(item => <li key={item.value}>{item.value}{item.count > 1 ? " ×" + item.count : ""}</li>)}
                </ul>
              </article>)}
            </div>
          )}
        </section>
        <aside style={{ marginTop: 22, padding: 14, borderRadius: 9, background: "#172235", color: "#b9cced", fontSize: 12, lineHeight: 1.7 }}>
          <strong>Limitaciones y cadena de custodia:</strong> este analizador identifica patrones de texto; no consulta IP, no intercepta comunicaciones, no desbloquea dispositivos y no confirma que una coordenada o identificador sea auténtico. Registra por separado la fuente original, fecha de adquisición, responsable y método de obtención antes de usar un hallazgo como evidencia.
        </aside>
      </div>
    </main>
  );
}
