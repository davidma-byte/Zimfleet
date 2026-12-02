"use client";

import { DispatchShell } from "@/components/Dispatch";
import { daysChip } from "@/components/Trips";
import { FLEET } from "@/lib/data";

export default function Fleet() {
  return (
    <DispatchShell>
      <div>
        <h1>Vehicles and compliance</h1>
        <div className="muted" style={{ marginTop: 2 }}>Every truck&apos;s papers in one place, with warnings before they run out</div>
      </div>
      <section className="card">
        <div className="tablebox">
          <table className="t" style={{ minWidth: 820 }}>
            <thead>
              <tr><th>Truck</th><th>Type</th><th>ZINARA licence</th><th>Fitness certificate</th><th>Insurance</th><th>Service</th></tr>
            </thead>
            <tbody>
              {FLEET.map((f) => (
                <tr key={f.plate}>
                  <td className="bold">{f.plate}</td>
                  <td className="muted">{f.model}</td>
                  {f.docs.map((d) => <td key={d.doc}>{daysChip(d.daysLeft)}</td>)}
                  <td><span className={"chip " + (f.serviceInKm <= 500 ? "chip-amber" : "chip-gray")}>In {f.serviceInKm.toLocaleString("en-US")} km</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small muted" style={{ margin: "12px 0 0" }}>
          Red is 7 days or less, amber is 30 days or less. In the full product, you and your fleet owner get a WhatsApp or email reminder at each stage.
        </p>
      </section>
    </DispatchShell>
  );
}
