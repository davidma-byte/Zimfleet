"use client";

import Link from "next/link";
import { useState } from "react";
import { DispatchShell } from "@/components/Dispatch";
import { StatusChip, daysChip } from "@/components/Trips";
import type { Trip } from "@/lib/data";
import { useStore } from "@/lib/store";
import { usd } from "@/lib/util";
import { complianceDates, serviceRemaining } from "@/lib/vehicles";

const filters = ["Active", "Scheduled", "In transit", "Delivered", "All"] as const;
type Filter = (typeof filters)[number];

export default function Board() {
  const { trips, vehicles } = useStore();
  const [filter, setFilter] = useState<Filter>("Active");

  const onRoad = trips.filter((trip) => trip.status === "In transit");
  const scheduled = trips.filter((trip) => trip.status === "Scheduled");
  const toVerify = trips.filter((trip) => trip.status === "Delivered");
  const floatOut = [...onRoad, ...scheduled].reduce((total, trip) => total + trip.floatUsd, 0);
  const flagged = trips.filter((trip) => trip.fuelFlag);
  const documents = vehicles.flatMap((vehicle) => complianceDates(vehicle).flatMap((doc) =>
    doc.days !== null && doc.days <= 30 ? [{ plate: vehicle.plate, label: doc.label, days: doc.days }] : [],
  )).sort((a, b) => a.days - b.days);
  const services = vehicles.flatMap((vehicle) => {
    const remaining = serviceRemaining(vehicle);
    return remaining !== null && remaining <= 500 ? [{ plate: vehicle.plate, remaining }] : [];
  });
  const shown = trips.filter((trip) => filter === "All" || (filter === "Active" ? trip.status !== "Closed" : trip.status === filter));

  return (
    <DispatchShell>
      <div className="board-heading row between wrap gap12">
        <div>
          <h1>Dispatch board</h1>
          <p className="muted">Manage trips, review deliveries, and track vehicle compliance.</p>
        </div>
        <Link href="/dispatch/new" className="btn btn-primary">New trip</Link>
      </div>

      <dl className="board-metrics">
        <div><dt>Scheduled</dt><dd>{scheduled.length}</dd></div>
        <div><dt>In transit</dt><dd>{onRoad.length}</dd></div>
        <div><dt>Deliveries to review</dt><dd>{toVerify.length}</dd></div>
        <div><dt>Trip float committed</dt><dd>{usd(floatOut)}</dd></div>
      </dl>

      <div className="board-grid">
        <section className="card board-queue">
          <div className="board-section-head">
            <h2>Trip queue</h2>
            <Link href="/dispatch/trips" className="board-link">Trip history</Link>
          </div>
          <div className="board-filters" role="group" aria-label="Filter trips by status">
            {filters.map((status) => <button type="button" key={status} aria-pressed={filter === status} onClick={() => setFilter(status)}>
              {status === "Delivered" ? "To review" : status}
            </button>)}
          </div>
          {shown.length ? (
            <ul className="board-trip-list" aria-label="Trips">
              {shown.map((trip) => <TripRow key={trip.id} trip={trip} />)}
            </ul>
          ) : (
            <div className="board-empty">
              <strong>{trips.length ? "No trips in this view" : "No trips yet"}</strong>
              <p className="muted">{trips.length ? "Choose a different status to see more trips." : "Create a trip to assign a vehicle and driver."}</p>
              {!trips.length && <Link className="board-link" href="/dispatch/new">Create a trip</Link>}
            </div>
          )}
        </section>

        <aside className="board-alerts" aria-label="Operational alerts">
          <section className="card">
            <h2>Needs attention</h2>
            <div className="col gap8">
              {flagged.map((trip) => <Link key={trip.id} href={`/dispatch/trips/${trip.id}`} className="notice notice-red board-alert">
                <strong>Trip {trip.id}</strong> {trip.fuelFlag}
              </Link>)}
              {toVerify.map((trip) => <Link key={trip.id} href={`/dispatch/trips/${trip.id}`} className="notice notice-amber board-alert">
                <strong>Trip {trip.id}</strong> Review receipts and proof of delivery
              </Link>)}
              {!flagged.length && !toVerify.length && <p className="muted board-note">No trips need attention.</p>}
            </div>
          </section>

          <section className="card">
            <div className="board-section-head">
              <h2>Fleet compliance</h2>
              <Link className="board-link" href="/dispatch/fleet">Vehicles</Link>
            </div>
            {documents.map((doc) => <div key={doc.plate + doc.label} className="board-alert-row">
              <div><div className="bold">{doc.plate}</div><div className="small muted">{doc.label}</div></div>
              {daysChip(doc.days)}
            </div>)}
            {services.map((vehicle) => <div key={vehicle.plate} className="board-alert-row">
              <div><div className="bold">{vehicle.plate}</div><div className="small muted">Scheduled service</div></div>
              <span className="chip chip-amber">{vehicle.remaining <= 0 ? "Due" : vehicle.remaining + " km left"}</span>
            </div>)}
            {!documents.length && !services.length && <p className="muted board-note">
              {vehicles.length ? "No recorded deadlines approaching." : "Add vehicles to track document and service deadlines."}
            </p>}
          </section>
        </aside>
      </div>
    </DispatchShell>
  );
}

function TripRow({ trip }: { trip: Trip }) {
  return <li>
    <Link href={`/dispatch/trips/${trip.id}`} className="board-trip">
      <div><div className="bold">{trip.from} to {trip.to}</div><div className="small muted">Trip {trip.id} · {trip.cargo}</div></div>
      <div><div>{trip.truck}</div><div className="small muted">{trip.driver}</div></div>
      <div className="board-trip-status"><StatusChip status={trip.status} /><span className="small muted">{trip.seen}</span></div>
    </Link>
  </li>;
}
