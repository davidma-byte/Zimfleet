"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { DEMO_ZIG_RATE } from "@/lib/data";
import { TruckIcon } from "./Icons";

export function DispatchShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const nav = (href: string, label: string, match: (p: string) => boolean) => (
    <Link href={href} aria-current={match(path) ? "page" : undefined}>
      {label}
    </Link>
  );
  return (
    <div className="dx">
      <aside className="side">
        <div className="row" style={{ padding: "0 8px 22px" }}>
          <span className="logo-tile"><TruckIcon size={19} color="#15181E" strokeWidth={2.4} /></span>
          <span className="logo-text">ZimFleet</span>
        </div>
        {nav("/dispatch", "Live board", (p) => p === "/dispatch")}
        {nav("/dispatch/trips", "Trips", (p) => p.startsWith("/dispatch/trips") || p === "/dispatch/new")}
        {nav("/dispatch/fleet", "Vehicles and compliance", (p) => p === "/dispatch/fleet")}
        <span className="soon">Expenses and floats <span className="xs">soon</span></span>
        <span className="soon">Invoices <span className="xs">soon</span></span>
        <div className="rate">
          <div className="bold" style={{ color: "#fff" }}>Today&apos;s rate (demo)</div>
          1 USD = ZiG {DEMO_ZIG_RATE.toFixed(2)}
        </div>
      </aside>
      <main className="dmain">{children}</main>
    </div>
  );
}
