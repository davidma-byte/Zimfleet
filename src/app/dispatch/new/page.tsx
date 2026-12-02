"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DispatchShell } from "@/components/Dispatch";
import { CheckIcon } from "@/components/Icons";
import { type Currency } from "@/lib/data";
import { complianceDates } from "@/lib/vehicles";
import { useStore } from "@/lib/store";
import { toUsd, usd } from "@/lib/util";

export default function NewTrip() {
  const router = useRouter();
  const { trips, addTrip, drivers: staffDrivers, vehicles, zigRate, saving, online } = useStore();

  const drivers = staffDrivers.filter((driver) => driver.enabled);
  const [client, setClient] = useState("");
  const [cargo, setCargo] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [tons, setTons] = useState("");
  const [leaves, setLeaves] = useState("");
  const [dueBy, setDueBy] = useState("");
  const [currency, setCurrency] = useState<Currency>("USD");
  const [freight, setFreight] = useState("");
  const [float, setFloat] = useState("");
  const [truck, setTruck] = useState("");
  const [driver, setDriver] = useState("");

  const truckInfo = vehicles.find((f) => f.plate === truck);
  const freightUsd = Math.round(toUsd(parseFloat(freight) || 0, currency, zigRate) * 100) / 100;
  const floatUsd = parseFloat(float) || 0;
  const busy = trips.find((t) => t.status === "In transit" && (t.truck === truck || t.driverUsername === driver));
  const documents = truckInfo ? complianceDates(truckInfo) : [];
  const expiring = documents.filter((doc) => doc.days === null || doc.days <= 14);
  const valid = truckInfo && drivers.some((entry) => entry.username === driver) && client.trim() && leaves.trim() && dueBy.trim() && from.trim() && to.trim() && cargo.trim() && freightUsd > 0 && parseFloat(tons) > 0;

  const field = (id: string, label: string, value: string, set: (v: string) => void, extra?: string) => (
    <div>
      <label className="label" htmlFor={id}>{label}</label>
      <div className="input-affix">
        <input id={id} className="input" value={value} onChange={(e) => set(e.target.value)} />
        {extra && <span className="affix affix-r">{extra}</span>}
      </div>
    </div>
  );

  return (
    <DispatchShell>
      <div>
        <Link href="/dispatch" className="muted bold small" style={{ textDecoration: "none" }}>← Live board</Link>
        <h1 style={{ marginTop: 6 }}>New trip</h1>
        <div className="muted" style={{ marginTop: 2 }}>Fill in the load, pick a truck and driver, and hand over the float.</div>
      </div>

      <div className="two">
        <div className="a">
          <section className="card">
            <h2>The load</h2>
            <div className="grid2">
              <div>
                <label className="label" htmlFor="client">Client</label>
                <input id="client" className="input" value={client} onChange={(e) => setClient(e.target.value)} />
              </div>
              {field("cargo", "Cargo", cargo, setCargo)}
              {field("from", "From", from, setFrom)}
              {field("to", "To", to, setTo)}
              {field("tons", "Weight", tons, setTons, "tons")}
              <div className="row gap8">
                <div className="grow">{field("leaves", "Leaves", leaves, setLeaves)}</div>
                <div className="grow">{field("due", "Must arrive by", dueBy, setDueBy)}</div>
              </div>
            </div>
          </section>

          <section className="card">
            <h2>Price and float</h2>
            <div className="grid2" style={{ alignItems: "end" }}>
              <div>
                <div className="label">Freight rate</div>
                <div className="row gap8">
                  <div className="seg" role="group" aria-label="Currency" style={{ flex: "none" }}>
                    <button aria-pressed={currency === "USD"} onClick={() => setCurrency("USD")} style={{ width: 56, minHeight: 42 }}>USD</button>
                    <button aria-pressed={currency === "ZiG"} disabled={zigRate === null} onClick={() => setCurrency("ZiG")} style={{ width: 56, minHeight: 42 }}>ZiG</button>
                  </div>
                  <div className="input-affix grow">
                    <input aria-label="Freight amount" className="input input-strong" inputMode="decimal" style={{ paddingLeft: currency === "USD" ? 30 : 48 }} value={freight} onChange={(e) => setFreight(e.target.value)} />
                    <span className="affix affix-l">{currency === "USD" ? "$" : "ZiG"}</span>
                  </div>
                </div>
                {currency === "ZiG" && zigRate !== null && <div className="small muted" style={{ marginTop: 6 }}>About {usd(freightUsd)} at 1 USD = {zigRate} ZiG.</div>}
                {zigRate === null && <Link className="small" href="/dispatch/settings">Set the exchange rate to use ZiG</Link>}
              </div>
              <div>
                <label className="label" htmlFor="float">Float for the driver (cash, USD)</label>
                <div className="input-affix">
                  <input id="float" className="input input-strong" inputMode="decimal" style={{ paddingLeft: 30 }} value={float} onChange={(e) => setFloat(e.target.value)} />
                  <span className="affix affix-l">$</span>
                </div>
              </div>
            </div>
          </section>

          <section className="card">
            <h2>Truck and driver</h2>
            <div className="grid2">
              <div className="pick">
                <label className="overline" htmlFor="truck">Truck</label>
                <select id="truck" className="input display" style={{ marginTop: 6, fontSize: 20, border: "none", padding: 0 }} value={truck} onChange={(e) => setTruck(e.target.value)}>
                  <option value="">Select a vehicle</option>
                  {vehicles.map((f) => <option key={f.plate} value={f.plate}>{f.plate}</option>)}
                </select>
                {truckInfo && <div className="small muted">{truckInfo.model} · {truckInfo.odometer.toLocaleString("en-US")} km</div>}
                {!vehicles.length && <Link href="/dispatch/fleet" className="small">Add a vehicle to dispatch a trip</Link>}
              </div>
              <div className="pick">
                <label className="overline" htmlFor="driver">Driver</label>
                <select id="driver" className="input display" style={{ marginTop: 6, fontSize: 20, border: "none", padding: 0 }} value={driver} onChange={(e) => setDriver(e.target.value)}>
                  <option value="">Select a driver</option>
                  {drivers.map((d) => <option key={d.username} value={d.username}>{d.name}</option>)}
                </select>
                <div className="small muted">{drivers.length ? "Only the assigned driver can open this trip." : "Create a driver account before dispatching."}</div>
              </div>
            </div>
          </section>
        </div>

        <aside className="b">
          <section className="card">
            <h2>Checks before dispatch</h2>
            <div className="checks">
              {busy ? (
                <div className="notice notice-amber"><strong>{busy.truck === truck ? truck : driver} is on trip {busy.id}.</strong> The driver can start this trip after the current one finishes.</div>
              ) : truckInfo && driver ? (
                <div className="check"><i><CheckIcon size={12} color="#fff" /></i>Truck and driver are available.</div>
              ) : null}
              {truckInfo && expiring.length === 0 && <div className="check"><i><CheckIcon size={12} color="#fff" /></i>No recorded documents expire within 14 days.</div>}
              {expiring.map((doc) => (
                <div key={doc.key} className={"notice " + (doc.days !== null && doc.days < 0 ? "notice-red" : "notice-amber")}>
                  <strong>{doc.label}.</strong> {doc.days === null ? "Expiry date missing." : doc.days < 0 ? "Expired." : doc.days === 0 ? "Expires today." : "Expires in " + doc.days + (doc.days === 1 ? " day." : " days.")}
                </div>
              ))}
            </div>
          </section>

          <section className="profit">
            <div className="small" style={{ color: "var(--on-charcoal)", fontWeight: 500 }}>If costs match the float</div>
            <div className="big" style={{ fontSize: 36 }}>{usd(freightUsd - floatUsd)} profit</div>
            <div className="small" style={{ color: "var(--on-charcoal)", marginTop: 6 }}>
              {usd(freightUsd)} freight minus {usd(floatUsd)} float. Updated for real once receipts come in.
            </div>
          </section>

          <button
            className="btn btn-primary btn-big btn-block"
            disabled={!valid || saving || !online}
            onClick={async () => {
              const id = await addTrip({
                client, cargo: cargo.trim(), from: from.trim(), to: to.trim(), tons: parseFloat(tons),
                truck, driver, freightUsd, floatUsd, leaves, dueBy,
              });
              if (id) router.push(`/dispatch/trips/${id}`);
            }}
          >
            Dispatch trip
          </button>
          <Link href="/dispatch" className="btn btn-block">Cancel</Link>
        </aside>
      </div>
    </DispatchShell>
  );
}
