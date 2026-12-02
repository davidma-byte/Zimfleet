"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { DRIVER_NAME } from "@/lib/data";
import { useStore } from "@/lib/store";
import { BackIcon, HistoryIcon, NoSignalIcon, ReceiptIcon, TripIcon, TruckIcon } from "./Icons";

export function OfflineBanner() {
  const { online, trips } = useStore();
  if (online) return null;
  const waiting = trips.reduce(
    (n, t) => n + t.expenses.filter((e) => !e.synced).length + (t.pod && !t.pod.synced ? 1 : 0),
    0,
  );
  return (
    <div className="banner" role="status">
      <NoSignalIcon color="#6b4a00" />
      <div>
        <strong>No signal.</strong> {waiting === 0 ? "Anything you save" : `${waiting} ${waiting === 1 ? "item is" : "items are"} saved on this phone and`} will upload on its own when you get a connection.
      </div>
    </div>
  );
}

export function DriverHome({ children }: { children: ReactNode }) {
  const initials = DRIVER_NAME.split(/[ .]+/).map((s) => s[0]).join("");
  return (
    <div className="phone">
      <div className="phone-head">
        <Link href="/driver" className="logo">
          <span className="logo-mark"><TruckIcon size={18} color="#F2A900" strokeWidth={2.4} /></span>
          <span className="display" style={{ fontSize: 20 }}>ZimFleet</span>
        </Link>
        <div className="row">
          <span className="bold">{DRIVER_NAME}</span>
          <span className="avatar" aria-hidden="true">{initials}</span>
        </div>
      </div>
      <OfflineBanner />
      {children}
      <DriverTabs />
    </div>
  );
}

export function DriverBack({ title, sub }: { title: string; sub?: string }) {
  return (
    <>
      <div className="row" style={{ padding: "14px 12px 6px" }}>
        <Link href="/driver" className="back" aria-label="Back to trip">
          <BackIcon />
        </Link>
        <div>
          <div className="display" style={{ fontSize: 22 }}>{title}</div>
          {sub && <div className="small muted">{sub}</div>}
        </div>
      </div>
      <OfflineBanner />
    </>
  );
}

export function DriverTabs() {
  const path = usePathname();
  const tab = (href: string, label: string, icon: ReactNode) => (
    <Link href={href} aria-current={path === href ? "page" : undefined}>
      {icon}
      {label}
    </Link>
  );
  return (
    <nav className="tabs" aria-label="Driver navigation">
      {tab("/driver", "Trip", <TripIcon />)}
      {tab("/driver/receipts", "Receipts", <ReceiptIcon />)}
      {tab("/driver/history", "Past trips", <HistoryIcon />)}
    </nav>
  );
}
