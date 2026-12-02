"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useStore } from "@/lib/store";
import { TruckIcon } from "./Icons";

export function DispatchShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { staff, signOut, zigRate } = useStore();
  const nav = (href: string, label: string, match: (p: string) => boolean) => (
    <Link href={href} aria-current={match(path) ? "page" : undefined}>
      {label}
    </Link>
  );
  return (
    <div className="dx">
      <aside className="side" aria-label="Dispatcher workspace">
        <Link className="side-brand" href="/">
          <span className="logo-tile"><TruckIcon size={19} color="var(--ink)" strokeWidth={2.4} /></span>
          <span className="logo-text">ZimFleet</span>
        </Link>
        <nav className="side-nav" aria-label="Dispatcher navigation">
          {nav("/dispatch", "Dispatch board", (p) => p === "/dispatch")}
          {nav("/dispatch/trips", "Trips", (p) => p.startsWith("/dispatch/trips") || p === "/dispatch/new")}
          {nav("/dispatch/expenses", "Expenses", (p) => p === "/dispatch/expenses")}
          {nav("/dispatch/customers", "Customers", (p) => p === "/dispatch/customers")}
          {nav("/dispatch/fleet", "Vehicles and compliance", (p) => p === "/dispatch/fleet")}
          {nav("/dispatch/staff", "Staff", (p) => p === "/dispatch/staff")}
          {nav("/dispatch/settings", "Settings", (p) => p === "/dispatch/settings")}
        </nav>
        <div className="rate">
          <div className="bold" style={{ color: "#fff" }}>Exchange rate</div>
          {zigRate ? "1 USD = " + zigRate.toLocaleString("en-US", { maximumFractionDigits: 6 }) + " ZiG" : "USD only"}
        </div>
        <div className="side-account">
          <span className="bold">{staff?.name}</span>
          <button className="btn btn-dark" onClick={signOut}>Sign out</button>
        </div>
      </aside>
      <main className="dmain">{children}</main>
    </div>
  );
}
