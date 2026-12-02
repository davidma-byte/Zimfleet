"use client";

import Link from "next/link";
import { DispatchShell } from "@/components/Dispatch";
import { StatusChip, daysChip } from "@/components/Trips";
import { FLEET } from "@/lib/data";
import { useStore } from "@/lib/store";
import { usd } from "@/lib/util";

export default function Board() {
  const { trips } = useStore();

  const onRoad = trips.filter((t) => t.status === "In transit");
  const noSignal = onRoad.filter((t) => t.seenAlert).length;
  const toVerify = trips.filter((t) => t.status === "Delivered");
  const floatOut = trips.filter((t) => t.status === "In transit" || t.status === "Scheduled").reduce((s, t) => s + t.floatUsd, 0);

  const docs = FLEET.flatMap((f) => f.docs.filter((d) => d.daysLeft <= 30).map((d) => ({ plate: f.plate, label: d.doc, days: d.daysLeft })))
    .sort((a, b) => a.days - b.days);
  const services = FLEET.filter((f) => f.serviceInKm <= 500);
  const urgent = docs.filter((d) => d.days <= 3).length;

  const flagged = trips.filter((t) => t.fuelFlag);

  return (
    <DispatchShell>
      <div className="row between wrap gap12">
        <div>
          <h1>Live board</h1>
          <div className="muted" style={{ marginTop: 2 }}>Every trip, where it stands and what needs you</div>
        </div>
        <Link href="/dispatch/new" className="btn btn-primary">+ New trip</Link>
      </div>

      <div className="grid4">
        <div className="kpi"><div className="small muted bold">On the road</div><div className="n">{onRoad.length}</div><div className="small muted">{noSignal} with no signal</div></div>
        <div className="kpi"><div className="small muted bold">ePODs to verify</div><div className="n">{toVerify.length}</div><div className="small muted">{toVerify.length ? "Waiting for you" : "All checked"}</div></div>
        <div className="kpi"><div className="small muted bold">Float out with drivers</div><div className="n">{usd(floatOut)}</div><div className="small muted">Across {onRoad.length + trips.filter((t) => t.status === "Scheduled").length} trips</div></div>
        <div className="kpi"><div className="small muted bold">Documents expiring</div><div className="n" style={{ color: docs.length ? "var(--red)" : undefined }}>{docs.length}</div><div className="small muted">{urgent} within 3 days</div></div>
      </div>

      <div className="two">
        <section className="card a">
          <div className="row between" style={{ marginBottom: 6 }}>
            <h2 style={{ margin: 0 }}>Today&apos;s trips</h2>
            <span className="small muted">{trips.length} shown</span>
          </div>
          <div className="tablebox">
            <table className="t">
              <thead>
                <tr><th>Trip</th><th>Route</th><th>Truck and driver</th><th>Status</th><th>Last seen</th></tr>
              </thead>
              <tbody>
                {trips.map((t) => (
                  <tr key={t.id}>
                    <td><Link href={`/dispatch/trips/${t.id}`} className="bold">{t.id}</Link></td>
                    <td>{t.from} → {t.to}</td>
                    <td className="muted">{t.truck} · {t.driver}</td>
                    <td><StatusChip status={t.status} /></td>
                    <td style={{ color: t.seenAlert ? "var(--red)" : "var(--muted)" }}>{t.seen}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="b">
          <section className="card">
            <h2>Needs your attention</h2>
            <div className="col gap8">
              {flagged.map((t) => (
                <Link key={t.id} href={`/dispatch/trips/${t.id}`} className="notice notice-red" style={{ textDecoration: "none" }}>
                  <strong>Trip {t.id}.</strong> {t.fuelFlag}
                </Link>
              ))}
              {toVerify.map((t) => (
                <Link key={t.id} href={`/dispatch/trips/${t.id}`} className="notice notice-amber" style={{ textDecoration: "none" }}>
                  <strong>Trip {t.id}</strong> is delivered. The receipts and the ePOD are waiting for your check.
                </Link>
              ))}
              {flagged.length + toVerify.length === 0 && <div className="muted">Nothing waiting. Nice.</div>}
            </div>
          </section>

          <section className="card">
            <h2 style={{ marginBottom: 6 }}>Expiring soon</h2>
            {docs.map((d) => (
              <div key={d.plate + d.label} className="row between" style={{ padding: "11px 0", borderTop: "1px solid var(--line-2)" }}>
                <div><div className="bold">{d.plate}</div><div className="small muted">{d.label}</div></div>
                {daysChip(d.days)}
              </div>
            ))}
            {services.map((f) => (
              <div key={f.plate} className="row between" style={{ padding: "11px 0", borderTop: "1px solid var(--line-2)" }}>
                <div><div className="bold">{f.plate}</div><div className="small muted">Service due</div></div>
                <span className="chip chip-gray">In {f.serviceInKm} km</span>
              </div>
            ))}
          </section>
        </div>
      </div>
    </DispatchShell>
  );
}
