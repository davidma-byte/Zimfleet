"use client";

import Link from "next/link";
import { useState } from "react";
import { DispatchShell } from "@/components/Dispatch";
import { StatusChip } from "@/components/Trips";
import { kindLabel, type Expense } from "@/lib/data";
import { useStore } from "@/lib/store";
import { profit, spent, usd, usd2 } from "@/lib/util";

function CheckChip({ e }: { e: Expense }) {
  if (!e.synced) return <span className="chip chip-red">Not uploaded yet</span>;
  if (e.check === "matches") return <span className="chip chip-green">Receipt matches</span>;
  if (e.check === "fixed") return <span className="chip chip-gray">Fixed amount</span>;
  return <span className="chip chip-amber">Waiting for your check</span>;
}

export function TripDetail({ id }: { id: string }) {
  const { getTrip, closeTrip } = useStore();
  const t = getTrip(id);
  const [odo, setOdo] = useState("");

  if (!t) {
    return (
      <DispatchShell>
        <div className="card"><h2>Trip not found</h2><Link href="/dispatch" className="btn">Back to the live board</Link></div>
      </DispatchShell>
    );
  }

  const share = () => {
    const link = `${window.location.origin}/track/${t.id}`;
    const text =
      t.status === "Delivered" || t.status === "Closed"
        ? `Hello, your delivery (${t.cargo}, trip ${t.id}) has arrived. See the signed proof of delivery here: ${link}`
        : `Hello, your delivery (${t.cargo}, trip ${t.id}) is on its way to ${t.to}. Follow it here: ${link}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };

  const fuel = t.expenses.filter((e) => e.kind === "FUEL");
  const litres = fuel.reduce((s, e) => s + (e.litres ?? 0), 0);
  const km = t.closingOdo ? t.closingOdo - t.startOdo : 0;
  const returns = t.floatUsd - spent(t);
  const odoN = parseInt(odo.replace(/\D/g, ""), 10);
  const odoBad = !!odo && (!odoN || odoN <= t.startOdo);

  const costLine = (label: string, kinds: Expense["kind"][]) => (
    <div className="line"><span>{label}</span><span className="bold">− {usd2(spent(t, kinds))}</span></div>
  );

  return (
    <DispatchShell>
      <div className="row between wrap gap12">
        <div>
          <Link href="/dispatch" className="muted bold small" style={{ textDecoration: "none" }}>← Live board</Link>
          <div className="row wrap gap12" style={{ marginTop: 6 }}>
            <h1>Trip {t.id} · {t.from} → {t.to}</h1>
            <StatusChip status={t.status} />
          </div>
          <div className="muted" style={{ marginTop: 4 }}>
            {t.tons} t {t.cargo.toLowerCase()} · {t.client} · {t.truck} · {t.driver} · leaves {t.leaves}
          </div>
        </div>
        <div className="row wrap gap8">
          <button className="btn" onClick={share}>Send WhatsApp to client</button>
          {t.status === "Delivered" && (
            <button className="btn btn-primary" disabled={odoBad} onClick={() => closeTrip(t.id, odoN || undefined)}>
              Verify and close trip
            </button>
          )}
        </div>
      </div>

      {t.status === "Scheduled" && (
        <div className="notice notice-green">
          <strong>Dispatched.</strong> This trip is on {t.driver}&apos;s phone. They press Start trip when they leave.
        </div>
      )}
      {t.status === "In transit" && (
        <div className="notice notice-amber">
          On the road. Receipts show here as the driver saves them, even if they reach you later.
        </div>
      )}

      <div className="two">
        <div className="a">
          <section className="card">
            <div className="row between" style={{ marginBottom: 8 }}>
              <h2 style={{ margin: 0 }}>Expenses and receipts</h2>
              <span className="small muted">Float issued: {usd(t.floatUsd)} cash</span>
            </div>
            {t.expenses.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>No expenses yet.</p>
            ) : (
              <div className="tablebox">
                <table className="t" style={{ minWidth: 560 }}>
                  <thead>
                    <tr><th>Receipt</th><th>Item</th><th>Logged</th><th className="right">Amount</th><th>Check</th></tr>
                  </thead>
                  <tbody>
                    {t.expenses.map((e) => (
                      <tr key={e.id}>
                        <td>
                          <div className={"thumb" + (e.photo ? " has-img" : "")} style={{ width: 52, height: 52, borderRadius: 10, padding: 0 }}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            {e.photo && <img src={e.photo} alt={`${kindLabel[e.kind]} receipt`} />}
                          </div>
                        </td>
                        <td>
                          <div className="bold">{kindLabel[e.kind]}</div>
                          <div className="small muted">
                            {e.kind === "FUEL" && e.litres ? `${e.litres} L · odometer ${e.odometer?.toLocaleString("en-US")} km` : e.kind === "ALLOWANCE" ? "Set by company rate" : "Paid in cash"}
                          </div>
                        </td>
                        <td className="muted">{e.at}</td>
                        <td className="right bold">{usd2(e.amountUsd)}</td>
                        <td><CheckChip e={e} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="card">
            <h2>Proof of delivery</h2>
            {t.pod ? (
              <div className="row wrap gap16" style={{ alignItems: "flex-start" }}>
                <div style={{ flex: "1 1 200px", height: 110, borderRadius: 12, border: "1px solid var(--field)", background: "#faf9f5", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {t.pod.signature ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={t.pod.signature} alt="Receiver's signature" style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                  ) : (
                    <span className="small muted">Signature on file</span>
                  )}
                </div>
                <div className={"thumb" + (t.pod.photo ? " has-img" : "")} style={{ flex: "1 1 200px", height: 110 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {t.pod.photo ? <img src={t.pod.photo} alt="Offloaded goods" /> : <span className="xs bold" style={{ background: "var(--ink)", color: "#fff", padding: "3px 7px", borderRadius: 6 }}>Cargo photo</span>}
                </div>
                <div style={{ flex: "1 1 220px", lineHeight: 1.7 }}>
                  <div><span className="muted">Received by </span><strong>{t.pod.receivedBy}</strong></div>
                  <div><span className="muted">Time </span><strong>{t.pod.at}{t.pod.synced ? "" : " (not uploaded yet)"}</strong></div>
                  <div><span className="muted">Condition </span><strong>{t.pod.condition}</strong></div>
                </div>
              </div>
            ) : (
              <p className="muted" style={{ margin: 0 }}>Not delivered yet.</p>
            )}
          </section>
        </div>

        <aside className="b">
          <section className="profit">
            <div className="small" style={{ color: "#c9ced8", fontWeight: 500 }}>
              {t.status === "Closed" ? "Net profit on this trip" : "Profit so far"}
            </div>
            <div className="big">{usd(profit(t))}</div>
            <hr />
            <div className="line"><span>Freight</span><span className="bold">{usd2(t.freightUsd)}</span></div>
            {costLine("Fuel", ["FUEL"])}
            {costLine("Tolls", ["TOLL"])}
            {costLine("Driver allowance", ["ALLOWANCE"])}
            {costLine("Repairs", ["REPAIR"])}
          </section>

          <section className="card">
            <h2>Driver float</h2>
            <div className="row between small"><span className="muted">Issued</span><span className="bold">{usd2(t.floatUsd)}</span></div>
            <div className="row between small" style={{ marginTop: 8 }}><span className="muted">Expenses logged</span><span className="bold">− {usd2(spent(t))}</span></div>
            <div className="row between" style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid var(--line-2)" }}>
              <span className="bold">{returns >= 0 ? "Driver returns" : "Owed to driver"}</span>
              <span className="bold" style={{ fontSize: 16 }}>{usd2(Math.abs(returns))}</span>
            </div>
          </section>

          {t.status === "Delivered" && (
            <section className="card">
              <h2>Close the trip</h2>
              <label className="label" htmlFor="close-odo">Closing odometer (optional)</label>
              <div className="input-affix">
                <input id="close-odo" className="input input-strong" inputMode="numeric" placeholder="Enter km" value={odo} onChange={(e) => setOdo(e.target.value)} />
                <span className="affix affix-r">km</span>
              </div>
              {odoBad && <div className="err">Must be higher than the starting {t.startOdo.toLocaleString("en-US")} km.</div>}
              <p className="small muted" style={{ margin: "10px 0 0" }}>
                Starting odometer was {t.startOdo.toLocaleString("en-US")} km. Fuel use per kilometre is worked out from this.
              </p>
            </section>
          )}

          {t.status === "Closed" && km > 0 && litres > 0 && (
            <section className="card">
              <h2>Fuel use</h2>
              <div className="row between small"><span className="muted">Distance</span><span className="bold">{km.toLocaleString("en-US")} km</span></div>
              <div className="row between small" style={{ marginTop: 8 }}><span className="muted">Diesel</span><span className="bold">{litres} L</span></div>
              <div className="row between" style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid var(--line-2)" }}>
                <span className="bold">Km per litre</span>
                <span className="bold" style={{ fontSize: 16 }}>{(km / litres).toFixed(1)}</span>
              </div>
            </section>
          )}
        </aside>
      </div>
    </DispatchShell>
  );
}
