import type { Trip, TripStatus } from "./data";
import { profit, spent } from "./util";

export function filterTrips(trips: Trip[], query: string, status: TripStatus | "All") {
  const terms = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  return trips.filter((trip) => {
    if (status !== "All" && trip.status !== status) return false;
    const text = [trip.id, trip.from, trip.to, trip.client, trip.cargo, trip.truck, trip.driver, trip.driverUsername]
      .join(" ").toLowerCase();
    return terms.every((term) => text.includes(term));
  });
}

function csvCell(value: string | number) {
  const text = String(value);
  const safe = typeof value === "string" && /^(?:[\t\r\n]|\s*[=+@-])/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function tripCsv(trips: Trip[]) {
  const header = ["Trip", "Origin", "Destination", "Customer", "Cargo", "Vehicle", "Driver", "Status", "Freight USD", "Expenses USD", "Freight less recorded expenses USD"];
  const rows = trips.map((trip) => [
    trip.id, trip.from, trip.to, trip.client, trip.cargo, trip.truck, trip.driver, trip.status,
    Number(trip.freightUsd.toFixed(2)), Number(spent(trip).toFixed(2)), Number(profit(trip).toFixed(2)),
  ]);
  return [header, ...rows].map((cells) => cells.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
