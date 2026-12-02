"use client";

import Link from "next/link";
import { useState } from "react";
import { DispatchShell } from "@/components/Dispatch";
import { StatusChip } from "@/components/Trips";
import type { Trip } from "@/lib/data";
import { useStore } from "@/lib/store";

export default function CustomersPage() {
  const { trips } = useStore();
  const [query, setQuery] = useState("");
  const byName = new Map<string, { name: string; trips: Trip[] }>();

  for (const trip of trips) {
    const name = trip.client.trim().replace(/\s+/g, " ");
    const key = name.toLowerCase();
    const customer = byName.get(key);
    if (customer) customer.trips.push(trip);
    else byName.set(key, { name, trips: [trip] });
  }

  const term = query.trim().replace(/\s+/g, " ").toLowerCase();
  const shown = Array.from(byName.values())
    .filter(({ name }) => name.toLowerCase().includes(term))
    .sort((a, b) => a.name.localeCompare(b.name));

  return <DispatchShell>
    <div className="board-heading">
      <h1>Customers</h1>
      <p className="muted">Find customers from your trip records and open their scheduled and past deliveries.</p>
    </div>
    <section className="card">
      <label className="label" htmlFor="customer-search">Find a customer</label>
      <input className="input" style={{ maxWidth: 420 }} type="search" id="customer-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by customer name" />
      <p className="muted small" role="status">{shown.length} of {byName.size} customers</p>
      {!shown.length ? <p className="muted">
        {byName.size ? "No customers match this search." : "Customers appear here after you create their first trip."}
      </p> : <div className="customer-directory">
        {shown.map((customer) => {
          const open = customer.trips.filter((trip) => trip.status === "Scheduled" || trip.status === "In transit").length;
          return <details key={customer.name.toLowerCase()}>
            <summary>
              <span className="bold">{customer.name}</span>
              <span className="muted small">{customer.trips.length} {customer.trips.length === 1 ? "trip" : "trips"} · {open} open</span>
            </summary>
            <ul className="board-trip-list" aria-label={`Trips for ${customer.name}`}>
              {customer.trips.map((trip) => <li key={trip.id}>
                <Link className="customer-trip-link" href={`/dispatch/trips/${trip.id}`}>
                  <div><div className="bold">{trip.from} to {trip.to}</div><div className="small muted">Trip {trip.id} · {trip.cargo}</div></div>
                  <StatusChip status={trip.status} />
                </Link>
              </li>)}
            </ul>
          </details>;
        })}
      </div>}
    </section>
  </DispatchShell>;
}
