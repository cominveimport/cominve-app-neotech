"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function OrganizationBootstrap() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/organizations/bootstrap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        setError(payload?.error ?? "No se pudo completar la configuración.");
        return;
      }
      router.refresh();
    } catch {
      setError("No se pudo conectar con el servidor. Inténtalo nuevamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="notice" onSubmit={submit}>
      <h2>Configura tu organización</h2>
      <p>La primera organización se vinculará a tu cuenta con el rol de propietario.</p>
      <label htmlFor="organization-name">Nombre de la empresa u organización</label>
      <input
        id="organization-name"
        name="name"
        autoComplete="organization"
        maxLength={120}
        minLength={2}
        required
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      {error ? <p role="alert">{error}</p> : null}
      <button type="submit" disabled={busy}>
        {busy ? "Creando…" : "Crear organización"}
      </button>
    </form>
  );
}
