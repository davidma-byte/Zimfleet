"use client";

import Link from "next/link";
import { useState } from "react";
import { DispatchShell } from "@/components/Dispatch";
import { StatusChip } from "@/components/Trips";
import type { TripStatus } from "@/lib/data";
import { useStore } from "@/lib/store";
import { filterTrips, tripCsv } from "@/lib/trip-report";
import { profit, usd2 } from "@/lib/util";

const statuses = ["All", "Scheduled", "In transit", "Delivered", "Closed"] as const;

export default function TripsList() {
  const { trips } = useStore();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<TripStatus | "All">("All");
  const shown = filterTrips(trips, query, status);

  function download() {
    const url = URL.createObjectURL(new Blob(["\uFEFF", tripCsv(shown)], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "zimfleet-trips.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <DispatchShell>
      <div className="row between wrap gap12">
        <h1>Trips</h1>
        <Link href="/dispatch/new" className="btn btn-primary">New trip</Link>
      </div>
      <section className="card">
        <div className="grid2" style={{ marginBottom: 16 }}>
          <div>
            <label className="label" htmlFor="trip-search">Search trips</label>
            <input className="input" id="trip-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Trip, route, customer, vehicle or driver" />
          </div>
          <div>
            <label className="label" htmlFor="trip-status">Status</label>
            <select className="input" id="trip-status" value={status} onChange={(event) => setStatus(event.target.value as TripStatus | "All")}>
              {statuses.map((option) => <option key={option} value={option}>{option === "All" ? "All statuses" : option}</option>)}
            </select>
          </div>
        </div>
        <div className="row between wrap gap8" style={{ marginBottom: 12 }}>
          <span className="muted small" role="status">{shown.length} of {trips.length} trips</span>
          <button type="button" className="btn" disabled={!shown.length} onClick={download}>Export results CSV</button>
        </div>
        {!shown.length ? (
          <p className="muted">{trips.length ? "No trips match these filters." : "No trips have been created yet."}</p>
        ) : <div className="tablebox">
          <table className="t" style={{ minWidth: 760 }}>
            <thead>
              <tr><th scope="col">Trip</th><th scope="col">Route</th><th scope="col">Customer</th><th scope="col">Vehicle and driver</th><th scope="col">Status</th><th scope="col" className="right">Freight</th><th scope="col" className="right">Freight less expenses</th></tr>
            </thead>
            <tbody>
              {shown.map((trip) => (
                <tr key={trip.id}>
                  <td><Link href={`/dispatch/trips/${trip.id}`} className="bold">{trip.id}</Link></td>
                  <td>{trip.from} to {trip.to}</td>
                  <td>{trip.client}</td>
                  <td className="muted">{trip.truck} · {trip.driver}</td>
                  <td><StatusChip status={trip.status} /></td>
                  <td className="right">{usd2(trip.freightUsd)}</td>
                  <td className="right bold">{usd2(profit(trip))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>}
      </section>
    </DispatchShell>
  );
}
