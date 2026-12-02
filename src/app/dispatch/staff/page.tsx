"use client";

import { useState } from "react";
import { DispatchShell } from "@/components/Dispatch";
import type { DriverAccount } from "@/lib/database";
import { useStore } from "@/lib/store";

export default function StaffPage() {
  const { drivers, trips, reload, online } = useStore();
  const [saving, setSaving] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function changeAccess(driver: DriverAccount) {
    if (saving) return;
    const enabled = !driver.enabled;
    const driving = trips.some((trip) => trip.driverUsername === driver.username && trip.status === "In transit");
    if (!enabled) {
      const description = driving
        ? "This driver has a trip in transit. Disabling access signs them out and pauses their ability to submit receipts or delivery proof."
        : "Disabling access signs this driver out and prevents new assignments.";
      if (!window.confirm(description + " Continue?")) return;
    }
    setMessage("");
    setError("");
    setSaving(driver.username);
    try {
      const response = await fetch("/api/staff", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "setDriverAccess", username: driver.username, enabled }),
      });
      if (!response.ok) {
        setError((await response.json()).error ?? "Could not update driver access.");
        return;
      }
      await reload();
      setMessage(driver.name + (enabled ? " can log in again." : " was signed out and access was disabled."));
    } catch {
      setError("Could not reach the server. Try again when connected.");
    } finally {
      setSaving("");
    }
  }

  return <DispatchShell>
    <h1>Staff</h1>
    <section className="card">
      <h2>Drivers</h2>
      {message && <p className="notice notice-green" role="status">{message}</p>}
      {error && <p className="notice notice-red" role="alert">{error}</p>}
      {drivers.length ? <ul className="board-trip-list">
        {drivers.map((driver) => <li key={driver.username} className="row between wrap gap8" style={{ padding: "12px 0" }}>
          <div><span className="bold">{driver.name}</span><div className="small muted">{driver.username}</div></div>
          <div className="row gap8">
            <span className={"chip " + (driver.enabled ? "chip-green" : "chip-gray")}>{driver.enabled ? "Active" : "Disabled"}</span>
            <button className="btn" disabled={!online || Boolean(saving)} onClick={() => changeAccess(driver)}>
              {saving === driver.username ? "Saving…" : driver.enabled ? "Disable access" : "Enable access"}
            </button>
          </div>
        </li>)}
      </ul> : <p className="muted">No drivers have signed up yet.</p>}
    </section>
  </DispatchShell>;
}
