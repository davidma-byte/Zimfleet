"use client";

import Link from "next/link";
import { useState } from "react";
import { DeliveryForm } from "@/components/DeliveryForm";
import { ExpenseForm } from "@/components/ExpenseForm";
import { DriverBack, DriverHome } from "@/components/Driver";
import { ArrowRight, CheckIcon, FuelIcon, TollIcon } from "@/components/Icons";
import { kindLabel, type Trip } from "@/lib/data";
import { useStore } from "@/lib/store";
import { driverSpend, usd } from "@/lib/util";

type DriverForm = "FUEL" | "TOLL" | "delivery";

function TripView({ t, open }: { t: Trip; open: (form: DriverForm) => void }) {
  const { deliveryQueued } = useStore();
  const pendingDelivery = deliveryQueued(t.id);
  const used = driverSpend(t);
  const pct = t.floatUsd > 0 ? Math.min(100, Math.round((used / t.floatUsd) * 100)) : 0;
  const logged = t.expenses.filter((e) => e.kind !== "ALLOWANCE");
  return (
    <>
      <div className="card" style={{ borderRadius: 20, padding: "18px 18px 16px" }}>
        <div className="row between">
          <span className="overline">Trip {t.id} · {t.truck}</span>
          <span className="chip chip-ink">In transit</span>
        </div>
        <div className="display" style={{ fontSize: 28, marginTop: 8 }}>{t.from} → {t.to}</div>
        <div className="muted small" style={{ marginTop: 2 }}>{t.tons} t {t.cargo.toLowerCase()} · {t.client}</div>
        <div className="row between small" style={{ marginTop: 14 }}>
          <span className="muted">Float used</span>
          <span className="bold">{usd(used)} of {usd(t.floatUsd)}</span>
        </div>
        <div className="progress" role="img" aria-label={`${pct}% of float used`}><div style={{ width: pct + "%" }} /></div>
      </div>

      <div className="card" style={{ borderRadius: 20, padding: "14px 18px 4px" }}>
        <div className="tl-row">
          <div className="tl-dot"><i><CheckIcon size={12} color="#fff" /></i><s /></div>
          <div className="tl-body">
            <div><div className="bold">Departed</div><div className="small muted">Odometer {t.startOdo.toLocaleString("en-US")} km</div></div>
            <span className="small muted">{t.departedAt}</span>
          </div>
        </div>
        {logged.map((e) => (
          <div className="tl-row" key={e.id}>
            <div className="tl-dot"><i><CheckIcon size={12} color="#fff" /></i><s /></div>
            <div className="tl-body">
              <div>
                <div className="bold">{kindLabel[e.kind]}{e.litres ? ` · ${e.litres} L` : ""}</div>
                <div className="small muted">
                  {usd(e.amountUsd)} · {e.photo ? "receipt photo saved" : "no receipt photo"}
                  {!e.synced && <> · <span className="bold" style={{ color: "var(--amber-ink)" }}>on this phone</span></>}
                </div>
              </div>
              <span className="small muted">{e.at}</span>
            </div>
          </div>
        ))}
        <div className="tl-row">
          <div className="tl-dot"><i className="open" /></div>
          <div className="tl-body">
            <div><div className="bold">Arrive and deliver</div><div className="small muted">{t.to} · due {t.dueBy}</div></div>
          </div>
        </div>
      </div>

      <div className="row gap12">
        <button disabled={pendingDelivery} onClick={() => open("FUEL")} className="btn grow" style={{ minHeight: 56, borderRadius: 14 }}><FuelIcon /> Log fuel</button>
        <button disabled={pendingDelivery} onClick={() => open("TOLL")} className="btn grow" style={{ minHeight: 56, borderRadius: 14 }}><TollIcon /> Log toll</button>
      </div>
      <button disabled={pendingDelivery} onClick={() => open("delivery")} className="btn btn-primary btn-big">
        {pendingDelivery ? "Delivery saved on this device" : <>I&apos;ve arrived · start sign-off <ArrowRight /></>}
      </button>
    </>
  );
}

function NextTrip({ t }: { t: Trip }) {
  const { startTrip, saving, online } = useStore();
  const [enteredOdo, setOdo] = useState<string>();
  const odo = enteredOdo ?? String(t.startOdo);
  const n = parseInt(odo.replace(/\D/g, ""), 10);
  return (
    <div className="card" style={{ borderRadius: 20 }}>
      <div className="row between">
        <span className="overline">Next trip {t.id} · {t.truck}</span>
        <span className="chip chip-gray">Scheduled</span>
      </div>
      <div className="display" style={{ fontSize: 28, marginTop: 8 }}>{t.from} → {t.to}</div>
      <div className="muted small" style={{ marginTop: 2 }}>{t.tons} t {t.cargo.toLowerCase()} · {t.client} · leaves {t.leaves}</div>
      <div className="notice notice-amber small" style={{ marginTop: 12 }}>Float handed to you: <strong>{usd(t.floatUsd)}</strong> cash.</div>
      <label className="label" htmlFor="odo" style={{ marginTop: 14 }}>Odometer now</label>
      <div className="input-affix">
        <input id="odo" className="input" inputMode="numeric" value={odo} onChange={(e) => setOdo(e.target.value)} />
        <span className="affix affix-r">km</span>
      </div>
      <button className="btn btn-primary btn-big btn-block" style={{ marginTop: 14 }} disabled={!Number.isFinite(n) || n < t.startOdo || saving || !online} onClick={() => startTrip(t.id, n)}>
        Start trip
      </button>
    </div>
  );
}

export default function DriverPage() {
  const { activeTrip, nextTrip, trips, ready } = useStore();
  const [form, setForm] = useState<{ type: DriverForm; tripId: string }>();
  const closeForm = () => setForm(undefined);
  const lastDelivered = trips.find((t) => t.status === "Delivered");

  if (form?.type === "delivery" && activeTrip?.id === form.tripId) return <DeliveryForm onDone={closeForm} onBack={closeForm} />;
  if (form && form.type !== "delivery" && activeTrip?.id === form.tripId) return <div className="phone">
    <DriverBack title="Log expense" sub="Fuel and tolls for this trip" onBack={closeForm} />
    <ExpenseForm initialKind={form.type} onDone={closeForm} />
  </div>;

  return (
    <DriverHome>
      <div className="phone-body">
        {!ready ? null : activeTrip ? (
          <TripView t={activeTrip} open={(type) => setForm({ type, tripId: activeTrip.id })} />
        ) : (
          <>
            {lastDelivered && (
              <div className="notice notice-green">
                <strong>Trip {lastDelivered.id} delivered.</strong> Your receipts and signed proof are available for dispatch to review.{" "}
                {lastDelivered.trackingExpiresAt > Date.now() && <Link href={`/track/${lastDelivered.tracking}`} style={{ fontWeight: 600 }}>See the client page</Link>}
              </div>
            )}
            {nextTrip ? (
              <NextTrip key={nextTrip.id} t={nextTrip} />
            ) : (
              <div className="card" style={{ textAlign: "center", padding: "32px 20px" }}>
                <div className="display" style={{ fontSize: 22 }}>No trip right now</div>
                <p className="muted" style={{ margin: "6px 0 0" }}>New trips from your dispatcher appear here.</p>
              </div>
            )}
          </>
        )}
      </div>
    </DriverHome>
  );
}
