"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { DispatchShell } from "@/components/Dispatch";
import { CheckIcon } from "@/components/Icons";
import { CLIENTS, DEMO_ZIG_RATE, DRIVERS, FLEET, type Currency } from "@/lib/data";
import { useStore } from "@/lib/store";
import { toUsd, usd } from "@/lib/util";

export default function NewTrip() {
  const router = useRouter();
  const { trips, addTrip } = useStore();

  const [client, setClient] = useState(CLIENTS[0]);
  const [cargo, setCargo] = useState("Fertilizer");
  const [from, setFrom] = useState("Harare");
  const [to, setTo] = useState("Chinhoyi");
  const [tons, setTons] = useState("15");
  const [leaves, setLeaves] = useState("14:00");
  const [dueBy, setDueBy] = useState("17:30 today");
  const [currency, setCurrency] = useState<Currency>("USD");
  const [freight, setFreight] = useState("450");
  const [float, setFloat] = useState("120");
  const [truck, setTruck] = useState(FLEET[0].plate);
  const [driver, setDriver] = useState(DRIVERS[0]);

  const truckInfo = FLEET.find((f) => f.plate === truck)!;
  const freightUsd = Math.round(toUsd(parseFloat(freight) || 0, currency) * 100) / 100;
  const floatUsd = parseFloat(float) || 0;
  const busy = trips.find((t) => t.status === "In transit" && (t.truck === truck || t.driver === driver));
  const expiring = truckInfo.docs.filter((d) => d.daysLeft <= 14);
  const valid = from.trim() && to.trim() && cargo.trim() && freightUsd > 0 && parseFloat(tons) > 0;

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
                <select id="client" className="input" value={client} onChange={(e) => setClient(e.target.value)}>
                  {CLIENTS.map((c) => <option key={c}>{c}</option>)}
                </select>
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
                    <button aria-pressed={currency === "ZiG"} onClick={() => setCurrency("ZiG")} style={{ width: 56, minHeight: 42 }}>ZiG</button>
                  </div>
                  <div className="input-affix grow">
                    <input aria-label="Freight amount" className="input input-strong" inputMode="decimal" style={{ paddingLeft: currency === "USD" ? 30 : 48 }} value={freight} onChange={(e) => setFreight(e.target.value)} />
                    <span className="affix affix-l">{currency === "USD" ? "$" : "ZiG"}</span>
                  </div>
                </div>
                {currency === "ZiG" && <div className="small muted" style={{ marginTop: 6 }}>About {usd(freightUsd)} at the demo rate (1 USD = ZiG {DEMO_ZIG_RATE.toFixed(2)}).</div>}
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
                  {FLEET.map((f) => <option key={f.plate} value={f.plate}>{f.plate}</option>)}
                </select>
                <div className="small muted">{truckInfo.model} · {truckInfo.odometer.toLocaleString("en-US")} km</div>
              </div>
              <div className="pick">
                <label className="overline" htmlFor="driver">Driver</label>
                <select id="driver" className="input display" style={{ marginTop: 6, fontSize: 20, border: "none", padding: 0 }} value={driver} onChange={(e) => setDriver(e.target.value)}>
                  {DRIVERS.map((d) => <option key={d}>{d}</option>)}
                </select>
                <div className="small muted">{driver === "T. Moyo" ? "Signed in on the demo phone" : "Gets this trip on their phone"}</div>
              </div>
            </div>
          </section>
        </div>

        <aside className="b">
          <section className="card">
            <h2>Checks before dispatch</h2>
            <div className="checks">
              {busy ? (
                <div className="notice notice-amber"><strong>{busy.truck === truck ? truck : driver} is on trip {busy.id}.</strong> This trip waits in their queue and starts when they finish.</div>
              ) : (
                <div className="check"><i><CheckIcon size={12} color="#fff" /></i>Truck and driver are not on another trip.</div>
              )}
              {expiring.length === 0 && <div className="check"><i><CheckIcon size={12} color="#fff" /></i>Licence, fitness certificate and insurance are valid.</div>}
              {expiring.map((d) => (
                <div key={d.doc} className="notice notice-amber">
                  <strong>{d.doc} runs out in {d.daysLeft} {d.daysLeft === 1 ? "day" : "days"}.</strong> You can still dispatch. Renew it after this trip.
                </div>
              ))}
            </div>
          </section>

          <section className="profit">
            <div className="small" style={{ color: "#c9ced8", fontWeight: 500 }}>If costs match the float</div>
            <div className="big" style={{ fontSize: 36 }}>{usd(freightUsd - floatUsd)} profit</div>
            <div className="small" style={{ color: "#c9ced8", marginTop: 6 }}>
              {usd(freightUsd)} freight minus {usd(floatUsd)} float. Updated for real once receipts come in.
            </div>
          </section>

          <button
            className="btn btn-primary btn-big btn-block"
            disabled={!valid}
            onClick={() => {
              const id = addTrip({
                client, cargo: cargo.trim(), from: from.trim(), to: to.trim(), tons: parseFloat(tons),
                truck, driver, freightUsd, floatUsd, leaves, dueBy, startOdo: truckInfo.odometer,
              });
              router.push(`/dispatch/trips/${id}`);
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
