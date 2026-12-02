"use client";

import Link from "next/link";
import { DispatchShell } from "@/components/Dispatch";
import { StatusChip } from "@/components/Trips";
import { useStore } from "@/lib/store";
import { profit, usd } from "@/lib/util";

export default function TripsList() {
  const { trips } = useStore();
  return (
    <DispatchShell>
      <div className="row between wrap gap12">
        <div>
          <h1>Trips</h1>
          <div className="muted" style={{ marginTop: 2 }}>{trips.length} trips</div>
        </div>
        <Link href="/dispatch/new" className="btn btn-primary">+ New trip</Link>
      </div>
      <section className="card">
        <div className="tablebox">
          <table className="t" style={{ minWidth: 760 }}>
            <thead>
              <tr><th>Trip</th><th>Route</th><th>Client</th><th>Truck and driver</th><th>Status</th><th className="right">Freight</th><th className="right">Profit so far</th></tr>
            </thead>
            <tbody>
              {trips.map((t) => (
                <tr key={t.id}>
                  <td><Link href={`/dispatch/trips/${t.id}`} className="bold">{t.id}</Link></td>
                  <td>{t.from} → {t.to}</td>
                  <td>{t.client}</td>
                  <td className="muted">{t.truck} · {t.driver}</td>
                  <td><StatusChip status={t.status} /></td>
                  <td className="right">{usd(t.freightUsd)}</td>
                  <td className="right bold">{usd(profit(t))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </DispatchShell>
  );
}
