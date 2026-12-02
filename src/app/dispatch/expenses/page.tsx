"use client";

import Link from "next/link";
import { useState } from "react";
import { DispatchShell } from "@/components/Dispatch";
import { kindLabel, type ExpenseKind } from "@/lib/data";
import { useStore } from "@/lib/store";
import { usd2 } from "@/lib/util";

const categories: ExpenseKind[] = ["FUEL", "TOLL", "ALLOWANCE", "REPAIR"];

export default function ExpensesPage() {
  const { trips } = useStore();
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState<ExpenseKind | "all">("all");
  const [review, setReview] = useState("all");
  const term = query.trim().toLowerCase();

  const entries = trips.flatMap((trip) => [...trip.expenses].reverse().map((expense) => ({ trip, expense })));
  const shown = entries.filter(({ trip, expense }) =>
    (kind === "all" || expense.kind === kind) &&
    (review === "all" || (expense.check === "pending" ? review === "pending" : review === "reviewed")) &&
    [trip.id, trip.truck, trip.driver, trip.client, trip.from, trip.to].some((value) => value.toLowerCase().includes(term)),
  );
  const pending = shown.filter(({ expense }) => expense.check === "pending").length;
  const total = shown.reduce((sum, { expense }) => sum + expense.amountUsd, 0);

  return <DispatchShell>
    <div className="board-heading">
      <h1>Expenses</h1>
      <p className="muted">Find fuel, tolls, and other trip expenses. Open a trip to review its receipts and close it.</p>
    </div>
    <section className="card">
      <div className="directory-filters">
        <div>
          <label className="label" htmlFor="expense-search">Search expenses</label>
          <input className="input" type="search" id="expense-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Trip, vehicle, driver, customer or route" />
        </div>
        <div>
          <label className="label" htmlFor="expense-kind">Expense type</label>
          <select className="input" id="expense-kind" value={kind} onChange={(event) => setKind(event.target.value as ExpenseKind | "all")}>
            <option value="all">All types</option>
            {categories.map((value) => <option key={value} value={value}>{kindLabel[value]}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="expense-review">Review status</label>
          <select className="input" id="expense-review" value={review} onChange={(event) => setReview(event.target.value)}>
            <option value="all">All statuses</option>
            <option value="pending">Awaiting review</option>
            <option value="reviewed">Reviewed</option>
          </select>
        </div>
      </div>

      <div className="directory-summary row between wrap gap8">
        <p className="muted small" role="status">{shown.length} of {entries.length} expenses · {pending} awaiting review</p>
        <p className="bold">Filtered total {usd2(total)}</p>
      </div>

      {!shown.length ? <p className="muted">
        {entries.length ? "No expenses match these filters." : "Expenses appear here after a driver logs them on a trip."}
      </p> : <div className="tablebox">
        <table className="t" style={{ minWidth: 760 }}>
          <thead><tr>
            <th scope="col">Trip</th><th scope="col">Expense</th><th scope="col">Logged</th>
            <th scope="col">Receipt</th><th scope="col">Review</th><th scope="col" className="right">Amount</th>
          </tr></thead>
          <tbody>{shown.map(({ trip, expense }) => <tr key={trip.id + ":" + expense.id}>
            <td>
              <Link className="board-link" href={`/dispatch/trips/${trip.id}#trip-expenses`}>Trip {trip.id}</Link>
              <div className="small muted">{trip.truck} · {trip.driver}</div>
            </td>
            <td>{kindLabel[expense.kind]}{expense.litres !== undefined && <div className="small muted">{expense.litres} L</div>}</td>
            <td>{expense.at}</td>
            <td>{expense.photo
              ? <a className="board-link" href={expense.photo} target="_blank" rel="noopener noreferrer" aria-label={`View ${kindLabel[expense.kind]} receipt for trip ${trip.id}`}>View receipt</a>
              : <span className="muted">No photo</span>}
            </td>
            <td><span className={"chip " + (expense.check === "pending" ? "chip-amber" : "chip-green")}>
              {expense.check === "pending" ? "Awaiting review" : expense.check === "fixed" ? "Corrected" : "Reviewed"}
            </span></td>
            <td className="right bold">{usd2(expense.amountUsd)}</td>
          </tr>)}</tbody>
        </table>
      </div>}
    </section>
  </DispatchShell>;
}
