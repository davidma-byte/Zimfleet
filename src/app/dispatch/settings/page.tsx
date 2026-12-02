"use client";

import { useState } from "react";
import { DispatchShell } from "@/components/Dispatch";
import { useStore } from "@/lib/store";

export default function SettingsPage() {
  const { zigRate, reload, online } = useStore();
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  return <DispatchShell>
    <h1>Settings</h1>
    <form className="card" key={zigRate ?? "usd"} onSubmit={async (event) => {
      event.preventDefault();
      if (saving) return;
      const value = String(new FormData(event.currentTarget).get("rate") ?? "").trim();
      setSaving(true);
      setMessage("");
      setError("");
      try {
        const response = await fetch("/api/settings", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ zigRate: value ? Number(value) : null }),
        });
        if (!response.ok) {
          setError((await response.json()).error ?? "Could not save settings.");
          return;
        }
        await reload();
        setMessage("Exchange-rate setting saved.");
      } catch {
        setError("Could not reach the server. Try again when connected.");
      } finally {
        setSaving(false);
      }
    }}>
      <h2>Exchange rate</h2>
      <label className="label" htmlFor="rate">ZiG per 1 USD</label>
      <input className="input" id="rate" name="rate" type="number" min="0.0001" max="1000000" step="any" defaultValue={zigRate ?? ""} style={{ maxWidth: 320 }} />
      <p className="muted">Leave this blank to enter new trip amounts in USD only. Saved USD amounts keep their original values.</p>
      {message && <p className="notice notice-green" role="status">{message}</p>}
      {error && <p className="notice notice-red" role="alert">{error}</p>}
      <button className="btn btn-primary" disabled={saving || !online}>{saving ? "Saving…" : "Save exchange rate"}</button>
    </form>
  </DispatchShell>;
}
