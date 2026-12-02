"use client";

import { useState, type FormEvent } from "react";
import { DispatchShell } from "@/components/Dispatch";
import { daysChip } from "@/components/Trips";
import type { Vehicle } from "@/lib/data";
import { useStore } from "@/lib/store";
import { complianceDates, serviceRemaining, vehicleDocuments } from "@/lib/vehicles";

export default function FleetPage() {
  const { vehicles, reload, online } = useStore();
  const [editing, setEditing] = useState<Vehicle | "new">();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const vehicle = editing && editing !== "new" ? editing : undefined;

  function open(value: Vehicle | "new") {
    setError("");
    setNotice("");
    setEditing(value);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const fields = new FormData(event.currentTarget);
    const read = (name: string) => String(fields.get(name) ?? "").trim();
    const service = read("serviceOdometer");
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/vehicles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: vehicle ? "edit" : "add",
          plate: vehicle?.plate ?? read("plate"),
          model: read("model"), tankLitres: Number(read("tankLitres")), odometer: Number(read("odometer")),
          serviceOdometer: service ? Number(service) : null,
          licence: read("licence") || null, fitness: read("fitness") || null, insurance: read("insurance") || null,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "The vehicle could not be saved.");
        return;
      }
      await reload();
      setEditing(undefined);
      setNotice(`Vehicle ${data.plate} saved.`);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return <DispatchShell>
    <div className="row between wrap gap8">
      <h1>Vehicles and compliance</h1>
      <button className="btn btn-primary" disabled={saving} onClick={() => open("new")}>Add vehicle</button>
    </div>
    {notice && <p className="notice notice-green" role="status">{notice}</p>}
    {editing && <form className="card" key={vehicle?.plate ?? "new"} onSubmit={save}>
      <h2>{vehicle ? `Edit ${vehicle.plate}` : "Add a vehicle"}</h2>
      <div className="grid2">
        <div>
          <label className="label" htmlFor="plate">Registration plate</label>
          <input className="input" id="plate" name="plate" required maxLength={20} defaultValue={vehicle?.plate} readOnly={Boolean(vehicle)} />
        </div>
        <div>
          <label className="label" htmlFor="model">Vehicle model or type</label>
          <input className="input" id="model" name="model" required maxLength={100} defaultValue={vehicle?.model} />
        </div>
        <div>
          <label className="label" htmlFor="tankLitres">Tank capacity (litres)</label>
          <input className="input" id="tankLitres" name="tankLitres" type="number" step="any" min={1} max={20_000} defaultValue={vehicle?.tankLitres} required />
        </div>
        <div>
          <label className="label" htmlFor="odometer">Current odometer (km)</label>
          <input className="input" id="odometer" name="odometer" type="number" min={vehicle?.odometer ?? 0} max={1_000_000_000} defaultValue={vehicle?.odometer} required />
        </div>
        <div>
          <label className="label" htmlFor="serviceOdometer">Next service odometer (km)</label>
          <input className="input" id="serviceOdometer" name="serviceOdometer" type="number" min={0} max={1_000_000_000} defaultValue={vehicle?.serviceOdometer ?? ""} />
        </div>
        {Object.entries(vehicleDocuments).map(([key, label]) => (
          <div key={key}>
            <label className="label" htmlFor={key}>{label} expiry</label>
            <input className="input" id={key} name={key} type="date" defaultValue={vehicle?.[key as keyof typeof vehicleDocuments] ?? ""} />
          </div>
        ))}
      </div>
      {error && <p className="notice notice-amber" role="alert">{error}</p>}
      <div className="row wrap gap8" style={{ marginTop: 16 }}>
        <button className="btn btn-primary" disabled={saving || !online}>{saving ? "Saving…" : "Save vehicle"}</button>
        <button className="btn" type="button" disabled={saving} onClick={() => setEditing(undefined)}>Cancel</button>
      </div>
    </form>}
    <section className="card">
      {vehicles.length === 0 ? <p className="muted">Add your first vehicle to start assigning trips.</p> : <div className="tablebox">
        <table className="t" style={{ minWidth: 880 }}>
          <thead><tr><th>Vehicle</th><th>Odometer</th><th>Licence</th><th>Fitness</th><th>Insurance</th><th>Service</th><th>Actions</th></tr></thead>
          <tbody>{vehicles.map((entry) => {
            const service = serviceRemaining(entry);
            return <tr key={entry.plate}>
              <td><div className="bold">{entry.plate}</div><div className="small muted">{entry.model} · {entry.tankLitres} L</div></td>
              <td>{entry.odometer.toLocaleString("en-US")} km</td>
              {complianceDates(entry).map((doc) => <td key={doc.key}>
                {doc.days === null ? <span className="muted">Missing</span> : <><div>{daysChip(doc.days)}</div><span className="small muted">{doc.date}</span></>}
              </td>)}
              <td>{service === null ? <span className="muted">Unscheduled</span> : service <= 0 ? "Due" : `${service.toLocaleString("en-US")} km left`}</td>
              <td><button className="btn" disabled={saving} onClick={() => open(entry)}>Edit</button></td>
            </tr>;
          })}</tbody>
        </table>
      </div>}
    </section>
  </DispatchShell>;
}
