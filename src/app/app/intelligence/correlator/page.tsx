"use client";

import { useMemo, useState } from "react";

type SourceRecord = { id: string; title: string; acquiredAt: string; text: string };
type Indicator = { type: string; value: string; normalized: string };

function extract(text: string): Indicator[] {
  const rules: Array<[string, RegExp]> = [
    ["URL", /https?:\/\/[^\s<>"']+/gi],
    ["Dominio", /\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}\b/gi],
    ["IPv4", /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g],
    ["Correo", /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi],
    ["Coordenada", /-?\d{1,2}\.\d{4,}\s*[,;]\s*-?\d{1,3}\.\d{4,}/g],
    ["Fecha/hora", /\b\d{4}[-/]\d{2}[-/]\d{2}(?:[ T]\d{2}:\d{2}(?::\d{2})?)?\b/g],
    ["Teléfono (patrón)", /(?<!\w)\+?\d[\d ().-]{6,}\d(?!\w)/g],
  ];
  const found: Indicator[] = [];
  for (const [type, regex] of rules) {
    for (const match of text.matchAll(regex)) {
      const value = (match[0] || "").trim().replace(/[),.;]+$/, "");
      if (!value) continue;
      let normalized: string;
      if (type === "Coordenada") {
        const [latitude, longitude] = value.split(/[,;]/).map(part => Number(part.trim()));
        if (!Number.isFinite(latitude) || !Number.isFinite(longitude) ||
            latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) continue;
        normalized = latitude.toFixed(6) + "," + longitude.toFixed(6);
      } else if (type === "URL" || type === "Dominio" || type === "Correo") {
        normalized = value.toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "");
      } else if (type === "Teléfono (patrón)") {
        normalized = value.replace(/\D/g, "");
      } else {
        normalized = value.replace(/\s+/g, " ").trim();
      }
      found.push({ type, value, normalized });
    }
  }
  return found;
}

export default function IndicatorCorrelatorPage() {
  const [records, setRecords] = useState<SourceRecord[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [notice, setNotice] = useState("");
  const grouped = useMemo(() => {
    const map = new Map<string, { type: string; value: string; sources: Array<{ id: string; title: string }>; occurrences: number }>();
    for (const record of records) {
      const perSource = new Set<string>();
      for (const item of extract(record.text)) {
        const key = item.type + "::" + item.normalized;
        const current = map.get(key) || { type: item.type, value: item.value, sources: [], occurrences: 0 };
        current.occurrences += 1;
        if (!perSource.has(key)) current.sources.push({ id: record.id, title: record.title });
        perSource.add(key);
        map.set(key, current);
      }
    }
    return [...map.values()].sort((a, b) => b.sources.length - a.sources.length || b.occurrences - a.occurrences);
  }, [records]);
  const repeated = grouped.filter(x => x.sources.length > 1);

  function addRecord() {
    if (!title.trim() || !body.trim()) { setNotice("Completa el nombre de la fuente y el contenido."); return; }
    setRecords(old => [...old, { id: crypto.randomUUID(), title: title.trim(), acquiredAt: new Date().toISOString(), text: body }]);
    setTitle(""); setBody(""); setNotice("Fuente agregada al análisis local.");
  }
  function exportReport() {
    const report = {
      product: "NEOTECH · Correlacionador de indicadores",
      generatedAt: new Date().toISOString(),
      processing: "Local en el navegador; no se transmiten fuentes ni indicadores.",
      sources: records.map(({ id, title, acquiredAt, text }) => ({ id, title, acquiredAt, characters: text.length })),
      correlations: grouped,
      limitations: "La coincidencia de patrones no demuestra identidad, titularidad, ubicación, relación causal ni actividad. Los teléfonos son patrones de texto; no se consulta a operadores ni se identifica a sus titulares. Verificar cada hallazgo con fuentes independientes y conservar la procedencia original.",
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }));
    const a = document.createElement("a"); a.href = url; a.download = "neotech-correlaciones.json"; a.click(); URL.revokeObjectURL(url);
  }

  return <main style={{ minHeight: "100vh", padding: "28px clamp(16px,4vw,48px)", color: "#edf4ff", background: "#080e19" }}>
    <div style={{ maxWidth: 1120, margin: "0 auto" }}>
      <div style={{ color: "#54e0c1", font: "11px monospace", letterSpacing: ".16em" }}>NEOTECH / INTELIGENCIA DIGITAL</div>
      <h1 style={{ fontSize: "clamp(28px,5vw,44px)", margin: "12px 0 6px" }}>Correlacionador de indicadores</h1>
      <p style={{ color: "#91a2ba", maxWidth: 820, lineHeight: 1.7 }}>Compara indicadores entre fuentes documentales incorporadas por el operador. La correlación se ejecuta en este navegador y conserva el nombre de cada fuente para facilitar la revisión.</p>

      <section style={{ border: "1px solid #23334a", borderRadius: 12, padding: 18, background: "#101a2a", marginTop: 22 }}>
        <h2 style={{ fontSize: 18, marginTop: 0 }}>Añadir fuente de evidencia</h2>
        <label style={{ display: "block", color: "#b9cced", fontSize: 12 }}>Referencia o nombre de la fuente
          <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Ej. Registro de incidente A-014" style={{ display: "block", boxSizing: "border-box", width: "100%", marginTop: 7, padding: 12, borderRadius: 8, border: "1px solid #34445b", background: "#080e19", color: "#edf4ff" }} />
        </label>
        <label style={{ display: "block", color: "#b9cced", fontSize: 12, marginTop: 14 }}>Texto o registro obtenido legítimamente
          <textarea value={body} onChange={e => setBody(e.target.value)} rows={7} placeholder="Pega aquí texto, registros o extractos con procedencia documentada..." style={{ display: "block", boxSizing: "border-box", width: "100%", marginTop: 7, padding: 12, borderRadius: 8, border: "1px solid #34445b", background: "#080e19", color: "#edf4ff", font: "13px/1.6 ui-monospace, monospace" }} />
        </label>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 9, marginTop: 12 }}>
          <button onClick={addRecord} style={{ padding: "10px 14px", border: 0, borderRadius: 8, background: "#54e0c1", color: "#07131a", fontWeight: 800, cursor: "pointer" }}>Agregar fuente</button>
          <button onClick={() => { setTitle(""); setBody(""); }} style={{ padding: "10px 14px", border: "1px solid #34445b", borderRadius: 8, background: "transparent", color: "#b9cced", cursor: "pointer" }}>Limpiar formulario</button>
          <button onClick={exportReport} disabled={!records.length} style={{ padding: "10px 14px", border: 0, borderRadius: 8, background: records.length ? "#83aaff" : "#34445b", color: "#07131a", fontWeight: 800, cursor: records.length ? "pointer" : "not-allowed" }}>Exportar correlaciones JSON</button>
        </div>
        {notice && <p role="status" style={{ color: "#ffca75", fontSize: 12 }}>{notice}</p>}
      </section>

      <section style={{ marginTop: 22 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <h2 style={{ fontSize: 18 }}>Fuentes incorporadas ({records.length})</h2>
          <button onClick={() => { setRecords([]); setNotice("Se eliminaron las fuentes y correlaciones de esta sesión local."); }} disabled={!records.length} style={{ padding: "8px 11px", border: "1px solid #6b4650", borderRadius: 8, background: "transparent", color: "#ffb3bd", cursor: records.length ? "pointer" : "not-allowed" }}>Eliminar datos de sesión</button>
        </div>
        {!records.length ? <p style={{ color: "#91a2ba", padding: 16, border: "1px dashed #34445b", borderRadius: 10 }}>Aún no hay fuentes en el espacio de trabajo.</p> :
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 10 }}>
            {records.map(r => <article key={r.id} style={{ padding: 13, border: "1px solid #23334a", borderRadius: 9, background: "#101a2a" }}><strong style={{ overflowWrap: "anywhere" }}>{r.title}</strong><small style={{ display: "block", color: "#91a2ba", marginTop: 6 }}>{new Date(r.acquiredAt).toLocaleString()} · {extract(r.text).length} patrones</small></article>)}
          </div>}
      </section>

      <section style={{ marginTop: 24 }}>
        <h2 style={{ fontSize: 18 }}>Coincidencias entre fuentes</h2>
        <p style={{ color: "#91a2ba", fontSize: 12 }}>Indicadores repetidos en más de una fuente: {repeated.length} · Indicadores únicos: {grouped.length}</p>
        {!grouped.length ? <p style={{ color: "#91a2ba", padding: 16, border: "1px dashed #34445b", borderRadius: 10 }}>Agrega fuentes para calcular coincidencias.</p> :
          <div style={{ display: "grid", gap: 9 }}>
            {grouped.map((item, i) => <article key={item.type + item.value + i} style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: 12, padding: 13, border: "1px solid #23334a", borderRadius: 9, background: "#101a2a" }}>
              <div style={{ minWidth: 0 }}><small style={{ color: "#54e0c1" }}>{item.type}</small><div style={{ overflowWrap: "anywhere", marginTop: 4 }}>{item.value}</div><small style={{ display: "block", color: "#91a2ba", marginTop: 6 }}>Fuentes: {item.sources.map(source => source.title).join(" · ")}</small></div>
              <div style={{ textAlign: "right", whiteSpace: "nowrap" }}><strong style={{ color: item.sources.length > 1 ? "#ffca75" : "#b9cced" }}>{item.sources.length} fuente(s)</strong><small style={{ display: "block", color: "#91a2ba" }}>{item.occurrences} aparición(es)</small></div>
            </article>)}
          </div>}
      </section>

      <aside style={{ marginTop: 22, padding: 14, borderRadius: 9, background: "#172235", color: "#b9cced", fontSize: 12, lineHeight: 1.7 }}>
        <strong>Control de calidad:</strong> una coincidencia textual no prueba que dos registros correspondan a la misma persona, dispositivo o evento. Las fechas, coordenadas y direcciones IP requieren validación contextual. Los datos permanecen en memoria de esta pantalla; exportar crea un archivo local. No se consulta información privada ni se contacta a operadores o proveedores.
      </aside>
    </div>
  </main>;
}
